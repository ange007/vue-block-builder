import { getCurrentInstance, inject, onServerPrefetch, ref, watch, type Ref } from 'vue';
import { childrenRevOf } from './useBlock';
import { isBrowser } from '../core/ssr';
import { sanitizeHtml } from '../core/sanitize';
import { pickLocale } from '../utils/multiLang';
import { useEditorMode } from './useEditorMode';
import type { IBaseElement, IBaseSchemaElement } from '../core/interfaces';

/** The collector the renderer provides to its sections. */
export const STRUCTURED_DATA_KEY = 'pb-structured-data';
/** The host's `onStructuredData` hook, as the renderer provides it. */
export const STRUCTURED_DATA_HOOK_KEY = 'pb-structured-data-hook';

/** schema.org data a section adds to the page: a JSON-LD object (`@context` included). */
export type TStructuredData = Record<string, unknown>;

/** `(blocks) => void | false`: the host's hand to take the JSON-LD blocks of the page. Return `false` to stop the builder drawing them. */
export type TStructuredDataHook = (blocks: TStructuredData[]) => boolean | void;

export interface IFaqEntry {
  question: string;
  answer: string;
}

/** What a contacts section that opted in tells the page about the organisation behind it. */
export interface IOrganizationEntry {
  /** The schema.org type: `Organization` (default) or `LocalBusiness`. */
  type: 'Organization' | 'LocalBusiness';
  name: string;
  url?: string;
  telephone?: string;
  email?: string;
  /** Free-text address, written as `PostalAddress.streetAddress`. */
  address?: string;
  /** Profiles (social links), written as `sameAs`. */
  sameAs?: string[];
}

/** The kinds of structured data a section can opt in to. One block of each kind is drawn per page. */
export type TStructuredDataKind = 'faq' | 'organization';

/**
 * Where the sections of one rendered page leave their structured data. One per renderer: the page then gets one
 * `FAQPage` however many FAQ sections opt in, and one `Organization` / `LocalBusiness` (the first opted-in
 * contacts section that names the organisation).
 */
export interface IStructuredDataCollector {
  /** Bumped on every change, for a browser render that follows the page. */
  version: Ref<number>;
  /**
   * A section that will report entries. The renderer announces every opted-in section before anything renders
   * (their templates load lazily, so a section may set up long after the end of the page did); on the server
   * `settled()` then waits for the section's `setFaq`.
   */
  expectFaq(sectionId: string): void;
  setFaq(sectionId: string, entries: IFaqEntry[]): void;
  /** Same as `expectFaq`, for a contacts section that opted in to `Organization` / `LocalBusiness`. */
  /**
   * `initial` is what the section's own settings say, for the first render of a browser that hydrates the server's
   * HTML: the script is there only when the organisation has a name, and the server decided that from the final data.
   */
  expectOrganization(sectionId: string, initial?: IOrganizationEntry): void;
  setOrganization(sectionId: string, entry: IOrganizationEntry | null): void;
  /** Resolves when every announced section has reported (server), giving up with a warning after `timeoutMs`. */
  settled(timeoutMs?: number): Promise<void>;
  hasSections(): boolean;
  /**
   * The blocks to draw, at most one per type: a `FAQPage` with the questions of all opted-in FAQ sections in page
   * order, and the `Organization` / `LocalBusiness` of the first opted-in contacts section with a name.
   */
  blocks(): TStructuredData[];
}

/** The schema.org object of an organisation entry: only the fields the author filled. */
function organizationBlock(entry: IOrganizationEntry): TStructuredData {
  return {
    '@context': 'https://schema.org',
    '@type': entry.type,
    name: entry.name,
    ...(entry.url ? { url: entry.url } : {}),
    ...(entry.telephone ? { telephone: entry.telephone } : {}),
    ...(entry.email ? { email: entry.email } : {}),
    ...(entry.address ? { address: { '@type': 'PostalAddress', streetAddress: entry.address } } : {}),
    ...(entry.sameAs?.length ? { sameAs: entry.sameAs } : {})
  };
}

export function createStructuredDataCollector(options: { wait?: boolean } = {}): IStructuredDataCollector {
  const wait = options.wait ?? !isBrowser;
  const faq = new Map<string, IFaqEntry[]>();
  const organization = new Map<string, IOrganizationEntry | null>();
  const waiting = new Set<string>();
  const version = ref(0);
  const expect = (kind: string, id: string, has: boolean, init: () => void): void => {
    if (has) {
      return;
    }

    init();

    if (wait) {
      waiting.add(`${kind}:${id}`);
    }
  };

  return {
    version,
    expectFaq: id => expect('faq', id, faq.has(id), () => faq.set(id, [])),
    setFaq: (id, entries) => {
      faq.set(id, entries);
      waiting.delete(`faq:${id}`);
      version.value++;
    },
    expectOrganization: (id, initial) =>
      expect('organization', id, organization.has(id), () => organization.set(id, initial ?? null)),
    setOrganization: (id, entry) => {
      organization.set(id, entry);
      waiting.delete(`organization:${id}`);
      version.value++;
    },
    async settled(timeoutMs = 5000) {
      const deadline = Date.now() + timeoutMs;

      while (waiting.size && Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 1));
      }

      if (waiting.size) {
        console.warn(
          `[PB][StructuredData] ${waiting.size} section(s) did not report in ${timeoutMs} ms; the page's JSON-LD leaves them out.`
        );
      }
    },
    hasSections: () => faq.size + organization.size > 0,
    blocks: () => {
      const blocks: TStructuredData[] = [];

      if (faq.size) {
        blocks.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [...faq.values()].flat().map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer }
          }))
        });
      }

      const entry = [...organization.values()].find(candidate => candidate?.name);

      if (entry) {
        blocks.push(organizationBlock(entry));
      }

      return blocks;
    }
  };
}

/** The text of rich text: sanitised first, then tags dropped (a block's end is a space) and entities decoded. */
export function richTextToPlain(html: unknown): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

  return sanitizeHtml(html)
    .replace(/<\/(p|div|li|ul|ol|h[1-6]|blockquote|tr|table|details|summary|figure|figcaption)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, ref: string) => {
      if (ref[0] === '#') {
        const code = ref[1].toLowerCase() === 'x' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);

        return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
      }

      return named[ref.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * JSON for a `<script type="application/ld+json">` body. Every `<` is escaped, so neither `</script` nor `<!--` can
 * occur in the output whatever the text holds; U+2028/2029 are escaped for older script parsers.
 */
export function serializeJsonLd(blocks: TStructuredData[]): string {
  return JSON.stringify(blocks.length === 1 ? blocks[0] : blocks)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** The questions and answers of a FAQ element, as plain text, in the page language. */
export function faqEntries(element: IBaseElement, locale?: string, fallback?: string): IFaqEntry[] {
  const children: IBaseSchemaElement[] = element.getItems().list();

  return children
    .filter(child => !(child as any)?.getProp?.('role'))
    .map(child => {
      const text = (key: string): string => String(pickLocale(child.getData(key, ''), locale, fallback, '') ?? '');

      return { question: richTextToPlain(text('main.question')), answer: richTextToPlain(text('main.answer')) };
    })
    .filter(entry => entry.question && entry.answer);
}

/**
 * Wires a section that opted in to the page's collector: it announces itself, and reports through `collect` once its
 * own rows are in (server) or whenever rows arrive (browser). Nothing in the editor or without a collector.
 */
function useSectionStructuredData(
  getElement: () => IBaseElement,
  kind: TStructuredDataKind,
  ready: (() => Promise<void>) | undefined,
  report: (collector: IStructuredDataCollector, id: string, element: IBaseElement, instance: any) => void
): void {
  const collector = inject<IStructuredDataCollector | null>(STRUCTURED_DATA_KEY, null);
  const instance = getCurrentInstance()?.proxy as any;

  if (!collector || useEditorMode().value || !getElement().getData('main.json-ld', false)) {
    return;
  }

  const id = String(getElement().getId());
  const collect = (): void => report(collector, id, getElement(), instance);

  if (kind === 'faq') {
    collector.expectFaq(id);
  } else {
    collector.expectOrganization(id);
  }

  if (!isBrowser) {
    // Reports once the section's own rows are in, so the page's script is drawn from complete data.
    onServerPrefetch(async () => {
      try {
        await ready?.();
      } finally {
        collect();
      }
    });

    return;
  }

  // Browser: follows the rows a data source brings in after mount.
  collect();
  watch(() => childrenRevOf(getElement()).value, collect);
}

/**
 * A FAQ section that opted in (`main.json-ld`) leaves its questions with the page's collector; the renderer draws
 * one `FAQPage` for all of them. Call in setup(), after `useDataSource`, passing its `ready`. Nothing in the editor
 * or without a collector (sections drawn outside the renderer).
 */
export function useFaqStructuredData(getElement: () => IBaseElement, ready?: () => Promise<void>): void {
  useSectionStructuredData(getElement, 'faq', ready, (collector, id, element, instance) =>
    collector.setFaq(id, faqEntries(element, instance?.$i18n?.locale, instance?.$i18n?.fallbackLocale))
  );
}

/** The organisation a contacts section describes, from its own settings (a single-object data source writes there). */
export function organizationEntry(element: IBaseElement, locale?: string, fallback?: string): IOrganizationEntry {
  const text = (key: string): string => String(pickLocale(element.getData(key, ''), locale, fallback, '') ?? '').trim();
  // The address is shown as rich text, so it is read as such; the other fields are plain strings.
  const address = richTextToPlain(text('main.address'));
  const social: unknown = element.getData('main.social', []);

  return {
    type: element.getData('main.json-ld-type', 'organization') === 'localbusiness' ? 'LocalBusiness' : 'Organization',
    name: text('main.json-ld-name'),
    url: text('main.json-ld-url'),
    telephone: text('main.phone'),
    email: text('main.email'),
    address,
    sameAs: (Array.isArray(social) ? social : [])
      .map(link => String((link as any)?.url ?? '').trim())
      .filter(url => /^https?:\/\//i.test(url))
  };
}

/**
 * A contacts section that opted in (`main.json-ld`) leaves its organisation with the page's collector; the renderer
 * draws one `Organization` or `LocalBusiness` (`main.json-ld-type`). Same rules as `useFaqStructuredData`.
 */
export function useOrganizationStructuredData(getElement: () => IBaseElement, ready?: () => Promise<void>): void {
  useSectionStructuredData(getElement, 'organization', ready, (collector, id, element, instance) =>
    collector.setOrganization(id, organizationEntry(element, instance?.$i18n?.locale, instance?.$i18n?.fallbackLocale))
  );
}

/** Announces every opted-in section of the page to the collector, before the sections render. */
export function announceStructuredData(collector: IStructuredDataCollector, elements: IBaseSchemaElement[]): void {
  for (const element of elements) {
    if (typeof (element as any).hasStructuredData === 'function' && (element as any).hasStructuredData()) {
      const id = String(element.getId());

      if (
        typeof (element as any).structuredDataKind === 'function' &&
        (element as any).structuredDataKind() === 'organization'
      ) {
        collector.expectOrganization(id, organizationEntry(element as unknown as IBaseElement));
      } else {
        collector.expectFaq(id);
      }
    }

    const children = (element as any).getItems?.()?.list?.();

    if (Array.isArray(children)) {
      announceStructuredData(collector, children);
    }
  }
}
