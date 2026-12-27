import { computed, getCurrentInstance, inject, PropType, ref, toRaw, type Ref } from 'vue';
import type { IBaseElement, IBaseSchemaElement } from '../core/interfaces';
import PbElement from '../components/PbElement.vue';
import DataListState from '../components/DataListState.vue';
import { useResponsiveData } from './useResponsiveData';
import { sanitizeHtml, safeUrl, safeCssUrl } from '../core/sanitize';
import { pickLocale } from '../utils/multiLang';
import { useLinks } from './useLinks';
import { resolveImageAttrs, type ImageData } from '../utils/imageAttrs';
import { inPrioritySection, PB_PRIORITY_SECTIONS_KEY } from '../utils/imagePriority';

// Registers pb-element and pb-data-list-state on the app of the first component that uses it; every render template imports
// useBlock, so it exists before any template renders. Tracked per registry, not per process: SSR creates an
// app per request and test-utils one per mount, and a single flag would leave later apps with an unknown
// `<pb-element>` (on the server, markup that hydration does not match).
const _registries = new WeakSet<Record<string, unknown>>();

function ensurePbElementRegistered(): void {
  const instance = getCurrentInstance() as any;

  const registry = instance?.appContext?.app;

  if (!registry || typeof registry.component !== 'function' || _registries.has(registry)) {
    return;
  }

  registry.component('PbElement', PbElement);
  registry.component('PbDataListState', DataListState);
  _registries.add(registry);
}

/** Props shared by every block render component */
export const blockProps = {
  id: {
    type: [String, Number] as PropType<string | number>,
    required: true as const,
    default: 0
  },
  element: {
    type: Object as PropType<IBaseElement>,
    required: true as const
  }
};

/**
 * The counter a data source bumps when it puts rows into an element after the first render. It is kept on the raw
 * element and read from there: through the reactive proxy an element usually is, a ref comes back unwrapped (a plain
 * number), which nothing can watch or bump.
 */
export function childrenRevOf(element: IBaseElement): Ref<number> {
  const raw = toRaw(element) as any;

  return raw.__pbChildrenRev ?? (raw.__pbChildrenRev = ref(0));
}

/** Registers element.initForView() and exposes the render helpers as computed values. Call inside setup(). */
export function useBlock(props: { id: string | number; element: IBaseElement }) {
  const instance = getCurrentInstance()?.proxy as any;

  ensurePbElementRegistered();

  if (props.element && instance) {
    props.element.initForView(instance);
  }

  // SchemaElementList is a plain array, so mutations after first render (useDataSource applying fetched rows)
  // do not invalidate the children computeds. useDataSource bumps this counter, stashed on the element.
  const childrenRev = childrenRevOf(props.element);

  const items = computed(() => props.element.getItems());

  const itemList = computed({
    get: (): IBaseSchemaElement[] => {
      void childrenRev.value; // reactive dep

      return items.value.list();
    },
    set: (value: IBaseSchemaElement[]) => items.value.set(value)
  });

  // Structural children only (repeater items), not fixed slots (anything with a `role`): templates render
  // slots via getChild(role), so iterating the raw list would double-render them as stray "cards".
  const structuralChildren = computed((): IBaseSchemaElement[] =>
    itemList.value.filter((child: any) => !child?.getProp?.('role'))
  );

  function getProp(key: string): any {
    return props.element.getProp(key);
  }

  function getData(key: string, defaultValue?: any): any {
    // A data source that fills element data (not child items) bumps this counter: reading it here re-runs whatever
    // read the data, a template or a computed, once the rows arrive.
    void childrenRev.value;

    return props.element.getData(key, defaultValue);
  }

  function getMultiLangData(key: string, defaultValue?: any): any {
    const value = getData(key, defaultValue);

    return pickLocale(value, instance?.$i18n?.locale, instance?.$i18n?.fallbackLocale, defaultValue);
  }

  /**
   * The ONE way page content reaches `v-html`: every template binds `v-html="safeHtml(x)"`.
   * Always sanitised (core/sanitize); only the `raw` element can opt out, through rawHtml().
   */
  function safeHtml(value: unknown): string {
    return sanitizeHtml(value);
  }

  /** Same, for the `raw` element only: full HTML when the host passed `:allow-raw-html="true"`. */
  const allowRawHtml = getCurrentInstance() ? inject<boolean>('pb-allow-raw-html', false) : false;

  const prioritySections = getCurrentInstance()
    ? inject<(() => string[]) | null>(PB_PRIORITY_SECTIONS_KEY, null)
    : null;

  /**
   * The `<img>` attributes of a picture a section or block draws on its own (not an `image` element), for `v-bind`:
   * the page language's `src` / `alt` (a string or `{ en, uk }`), lazy and async-decoded, the size when the data has
   * one. `decorative` gives `alt=""` on purpose; `lead` marks the section's main picture, which is eager with high
   * priority when the section leads the page.
   */
  function mediaAttrs(data: ImageData & { lead?: boolean }): Record<string, unknown> {
    const { lead, ...image } = data;
    const { style, ...attrs } = resolveImageAttrs(image, {
      locale: instance?.$i18n?.locale,
      fallbackLocale: instance?.$i18n?.fallbackLocale,
      isPriority: !!lead && inPrioritySection(props.element as IBaseSchemaElement, prioritySections?.())
    });

    return { ...attrs, src: safeUrl(attrs.src, 'src'), ...(Object.keys(style).length ? { style } : {}) };
  }

  function rawHtml(value: unknown): string {
    return allowRawHtml ? (typeof value === 'string' ? value : '') : sanitizeHtml(value);
  }

  function readStyles(): Record<string, string> {
    return props.element.readStyles() as Record<string, string>;
  }

  function readClass(): string {
    return getData('custom.class') ?? '';
  }

  function readClasses(): string[] {
    const fn = (props.element as any).readClasses;

    return typeof fn === 'function' ? fn.call(props.element) : [];
  }

  function readAttrs(): Record<string, any> {
    const fn = (props.element as any).readAttrs;

    return typeof fn === 'function' ? fn.call(props.element) : {};
  }

  // Named getChild, not child: vue-test-utils reads node.child to detect component wrappers.
  function getChild(role: string) {
    return computed(() => (props.element as any).findChildByRole?.(role) ?? null);
  }

  const { getResponsiveData } = useResponsiveData(props.element);
  const { linkUrl, linkAttrs } = useLinks(() => props.element);

  return {
    items,
    itemList,
    structuralChildren,
    getProp,
    getData,
    getMultiLangData,
    mediaAttrs,
    safeHtml,
    rawHtml,
    safeUrl,
    linkUrl,
    linkAttrs,
    safeCssUrl,
    readStyles,
    readClass,
    readClasses,
    readAttrs,
    getChild,
    getResponsiveData
  };
}
