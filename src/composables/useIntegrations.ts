/**
 * Backend integrations as host functions. Where the builder needs a backend (upload, link lookup, section data,
 * form submission) it calls a function the host passes as a prop; the REST-style config objects
 * (`imageUpload.url`, `action-url`) are the defaults when none is given.
 * See docs/page-builder/backend-hooks.md.
 */
import { provide, type PropType } from 'vue';
import type { TDataSourceFetchFn } from '../core/interfaces';
import { PB_FORM_SUBMIT_KEY, type FormSubmitFn } from './useFormSubmit';
import { CACHE_KEY, FETCH_FN_KEY, LOCALE_PARAM_KEY, type IDataSourceCache } from './useDataSource';
import { PB_RESOLVE_URL_KEY, PB_ROUTER_KEY } from './useLinks';
import type { IHostRouter, TResolveUrlFn } from '../utils/links';
import { PB_CONSENT_KEY, PB_CONSENT_REQUEST_KEY, type TConsentFn, type TConsentRequestHook } from './useEmbedConsent';
import { STRUCTURED_DATA_HOOK_KEY, type TStructuredDataHook } from './useStructuredData';
import {
  PB_INPUT_REGISTRY_KEY,
  PB_SEARCH_SUBMIT_KEY,
  type IInputRegistry,
  type TSearchSubmitHook
} from './useSearchForm';

/** One suggestion of the link picker. */
export interface PbLink {
  /** Shown to the user. */
  label: string;
  /** What is stored in the field (an absolute URL, a path, `#anchor`, `mailto:`...). */
  url: string;
  /** Optional second line (the page's path, its type). */
  description?: string;
}

/** `(query) => suggestions`: called as the user types in a link field (debounced); an empty query asks for the defaults. */
export type ResolveLinksFn = (query: string) => Promise<PbLink[]> | PbLink[];

/** The injection key of the link-search function. */
export const PB_RESOLVE_LINKS_KEY = 'pb-resolve-links';

/** Props of the EDITOR (links are picked while editing). */
export const editorIntegrationProps = {
  /** `(query) => Promise<PbLink[]>`: suggestions for link fields (buttons, menus, logos). Without it a link field is a plain text box. */
  resolveLinks: {
    type: Function as PropType<ResolveLinksFn | null>,
    default: null
  }
};

/** Props of the RENDERER (sections load their data and take submissions on the public page). */
export const renderIntegrationProps = {
  /**
   * The host's own transport for data-source sections: `(request, { path, locale, ssr, element }) => Promise<body>`.
   * Replaces `fetch`; `dataSourceRequestFn` still runs first and `path` is applied to the result.
   */
  dataSourceFetch: {
    type: Function as PropType<TDataSourceFetchFn | null>,
    default: null
  },
  /**
   * Opt-in query parameter for the page language on data-source requests: `true` adds `lang=<locale>`,
   * a string names the parameter, `false` (default) adds nothing. A host that wants the language
   * somewhere else (a header, a path segment) does it in `dataSourceRequestFn` or `dataSourceFetch`.
   */
  dataSourceLocaleParam: {
    type: [String, Boolean] as PropType<string | boolean>,
    default: false
  },
  /**
   * `{ get, set, delete }` that travels from the server to the browser with the page (a store serialised into
   * the HTML). The server leaves each data-source section's data there; the browser renders it on its first
   * render, so a server-rendered page hydrates without a mismatch and without fetching the data again.
   */
  dataSourceCache: {
    type: Object as PropType<IDataSourceCache | null>,
    default: null
  },
  /**
   * `(payload) => Promise`: receives every submission of the form, newsletter and "with form" hero sections instead of
   * the builtin POST to the section's `action-url`. Resolve to show the success message, reject to show an error.
   */
  onFormSubmit: {
    type: Function as PropType<FormSubmitFn | null>,
    default: null
  },
  /**
   * `(blocks) => void | false`: receives the page's JSON-LD blocks (schema.org objects, `@context` included) once the
   * sections have their data: on the server after every section is loaded, in the browser on mount and when rows
   * arrive later. Return `false` to have the host place them (a head manager) and the builder draw no script;
   * otherwise the builder draws one `<script type="application/ld+json">` after the sections.
   */
  onStructuredData: {
    type: Function as PropType<TStructuredDataHook | null>,
    default: null
  },
  /**
   * `(values, { url, labels }) => string | false | void`: called when the search section is submitted with valid
   * values. A string is the URL to go to instead of the section's templates (through the host router when the
   * app has one, else `location`); `false` means the host handled it; nothing uses the section's URL templates.
   */
  onSearchSubmit: {
    type: Function as PropType<TSearchSubmitHook | null>,
    default: null
  },
  /**
   * `(url, { locale, element }) => string`: called for every link the page draws, after `{locale}` is filled and
   * before the address is sanitised. Map a CMS reference (`page:pricing`) to a path, or add a language prefix.
   */
  resolveUrl: {
    type: Function as PropType<TResolveUrlFn | null>,
    default: null
  },
  /**
   * `(category: 'media' | 'maps' | 'embeds') => boolean`: whether third-party embeds of that category may load.
   * Video players are `media`, the contacts map `maps`, an embedded form `embeds`. Without the prop nothing is gated
   * (videos still wait for a click); when it returns `false` the embed is replaced by a notice with a "Load" button.
   */
  consent: {
    type: Function as PropType<TConsentFn | null>,
    default: null
  },
  /**
   * `(category) => void`: called when a visitor clicks a video that `consent` does not allow, so the host can open its
   * own consent banner. The notice stays until the host's `consent` says yes or the visitor presses "Load".
   */
  onConsentRequest: {
    type: Function as PropType<TConsentRequestHook | null>,
    default: null
  },
  /**
   * The host router (anything with `push(path)`). Plain clicks on internal links go through it; without the prop the
   * app's `$router` is used, and without either the browser follows the link.
   */
  router: {
    type: Object as PropType<IHostRouter | null>,
    default: null
  },
  /**
   * Where a search field of a custom `type` finds its component: anything with `get(type)`, such as the
   * `pluginRegistry` of vue-edit-form-inputs the host registered its picker in. Unknown types are a text box.
   */
  inputRegistry: {
    type: Object as PropType<IInputRegistry | null>,
    default: null
  }
};

export function provideEditorIntegrations(props: { resolveLinks?: ResolveLinksFn | null }): void {
  provide(PB_RESOLVE_LINKS_KEY, props.resolveLinks ?? null);
}

export function provideRenderIntegrations(props: {
  dataSourceFetch?: TDataSourceFetchFn | null;
  dataSourceLocaleParam?: string | boolean;
  dataSourceCache?: IDataSourceCache | null;
  onFormSubmit?: FormSubmitFn | null;
  onStructuredData?: TStructuredDataHook | null;
  onSearchSubmit?: TSearchSubmitHook | null;
  inputRegistry?: IInputRegistry | null;
  resolveUrl?: TResolveUrlFn | null;
  consent?: TConsentFn | null;
  onConsentRequest?: TConsentRequestHook | null;
  router?: IHostRouter | null;
}): void {
  provide(FETCH_FN_KEY, props.dataSourceFetch ?? null);
  provide(LOCALE_PARAM_KEY, props.dataSourceLocaleParam ?? false);
  provide(CACHE_KEY, props.dataSourceCache ?? null);
  provide(PB_FORM_SUBMIT_KEY, props.onFormSubmit ?? null);
  provide(STRUCTURED_DATA_HOOK_KEY, props.onStructuredData ?? null);
  provide(PB_SEARCH_SUBMIT_KEY, props.onSearchSubmit ?? null);
  provide(PB_INPUT_REGISTRY_KEY, props.inputRegistry ?? null);
  provide(PB_RESOLVE_URL_KEY, props.resolveUrl ?? null);
  provide(PB_CONSENT_KEY, props.consent ?? null);
  provide(PB_CONSENT_REQUEST_KEY, props.onConsentRequest ?? null);
  provide(PB_ROUTER_KEY, props.router ?? null);
}
