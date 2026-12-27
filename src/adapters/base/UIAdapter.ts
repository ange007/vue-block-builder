import type { Component, defineAsyncComponent } from 'vue';

/**
 * The contract of the overlay components an adapter supplies, as types instead of prose. The
 * editor binds them with `v-model` and expects the same behaviour from every adapter; the
 * conformance spec (src/__tests__/component/adapter-conformance.spec.ts) mounts the editor's own
 * overlays with each supported adapter and checks the runtime half (visible when open, dialog role,
 * Escape closes).
 */

/** What the editor passes to `ui.modal`. */
export interface PbModalProps {
  /** `v-model` open state; `value` is accepted as an alias. */
  modelValue?: boolean;
  value?: boolean;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | string;
  hideFooter?: boolean;
  okTitle?: string;
  cancelTitle?: string;
}

/** What `ui.modal` emits. Closing (X button, Escape, backdrop) MUST emit the update for the binding in use. */
export interface PbModalEmits {
  'update:modelValue': (open: boolean) => void;
  /** Alias update event, emitted alongside `update:modelValue`. */
  input?: (open: boolean) => void;
  ok?: () => void;
  hidden?: () => void;
}

/** The accessibility half: checked by the conformance spec, not by the type system. */
export interface PbOverlayA11y {
  /** The element that holds the modal has `role="dialog"` (and `aria-modal="true"`). */
  role: 'dialog';
  /** Escape closes it by emitting the update event with `false`. */
  closesOnEscape: true;
}

export interface PbModalContract {
  props: PbModalProps;
  emits: PbModalEmits;
  a11y: PbOverlayA11y;
}

/** What the editor passes to `ui.sidebar` (drawer mode of the options panel). */
export interface PbSidebarProps {
  modelValue?: boolean;
  value?: boolean;
  /** Alias of the open flag. */
  visible?: boolean;
  title?: string;
  right?: boolean;
}

export interface PbSidebarEmits {
  'update:modelValue': (open: boolean) => void;
  input?: (open: boolean) => void;
  shown?: () => void;
  hidden?: () => void;
}

export interface PbSidebarContract {
  props: PbSidebarProps;
  emits: PbSidebarEmits;
}

/** `ui.icon`: a logical icon name; an adapter without an icon set renders the name as text (with a title). */
export interface PbIconProps {
  icon: string;
  size?: string | number;
  scale?: string | number;
}

export interface PbIconContract {
  props: PbIconProps;
}

/**
 * How well an adapter is supported. `supported` adapters are covered by the conformance spec;
 * `experimental` ones are published but not verified against the contract.
 */
export type PbAdapterSupport = 'supported' | 'experimental';

export interface UIAdapterComponents {
  button: Component | string;
  buttonGroup: Component | string;
  card: Component | string;
  cardBody: Component | string;
  cardText: Component | string;
  dropdown: Component | string;
  dropdownItem: Component | string;
  dropdownDivider: Component | string;
  /** Props: {@link PbIconContract}. */
  icon: Component | string;
  /** Props and events: {@link PbModalContract}. */
  modal: Component | string;
  /** Props and events: {@link PbSidebarContract}. */
  sidebar: Component | string;
  tabs: Component | string;
  tab: Component | string;
  link: Component | string;
  tooltip: Component | string;
  row: Component | string;
  col: Component | string;
  container: Component | string;
  avatar: Component | string;
  badge: Component | string;
  listGroup: Component | string;
  listGroupItem: Component | string;
  formCheckbox?: Component | string;
  formInput?: Component | string;
  collapse?: Component | string;
}

export type TemplateFn = () => Promise<Component | { default: Component }>;

/**
 * One template in an adapter's map: a loader or a component. Use `defineAsyncComponent` for async ones:
 * a bare loader would be drawn as a functional component and show "[object Promise]".
 */
export type TemplateEntry = TemplateFn | Component | ReturnType<typeof defineAsyncComponent>;

export interface UIAdapterTemplates {
  sections: {
    render: Record<string, TemplateEntry>;
    edit: Record<string, TemplateEntry>;
  };
  blocks: {
    render: Record<string, TemplateEntry>;
    edit: Record<string, TemplateEntry>;
  };
  elements: {
    render: Record<string, TemplateEntry>;
    edit: Record<string, TemplateEntry>;
  };
}

/**
 * Describes a theme color token exposed by the adapter. The PB color-palette
 * input reads colors at *runtime* (so theme overrides at any cascade level
 * still apply) — the adapter only declares *where* to look, not the value.
 *
 * Resolution order:
 *   1. If `cssVar` set — read `getComputedStyle(:root).getPropertyValue(cssVar)`
 *   2. Else if `probeClass` set — create temp element with that class, read
 *      `getComputedStyle(probe)[probeProp]` (default 'color'), remove probe
 *   3. Both unset — token is skipped (warning logged)
 *
 * Storage when user picks a theme swatch:
 *   - `var(${cssVar})` if cssVar is available — keeps live theme link
 *   - resolved hex otherwise — snapshot at pick time
 */
export interface ThemeColorToken {
  /** Semantic name, e.g. 'primary', 'secondary', 'success' */
  name: string;
  /** CSS custom property at :root level, e.g. '--bs-primary' */
  cssVar?: string;
  /** Class to apply to a probe element, e.g. 'text-primary' */
  probeClass?: string;
  /** Which CSS property to read from the probe. Default: 'color' */
  probeProp?: 'color' | 'background-color';
  /**
   * Optional human label for the swatch tooltip. May be an i18n key (resolved via
   * `pbT()` in `getColorVariants()`) — the built-in Bootstrap/Tailwind token sets
   * use this so labels stay reactive to a language switch. A host-supplied custom
   * adapter may pass plain text instead; an unresolvable key falls back to itself
   * unchanged, so plain text passes through safely either way.
   */
  label?: string;
}

export interface UIAdapter {
  name: string;
  vueVersion: 2 | 3;
  components: UIAdapterComponents;
  templates?: UIAdapterTemplates;
  themeUrl?: string;
  directives?: Record<string, string>;
  install?: (Vue: any) => void;
  /**
   * Theme color tokens for the color-palette input. PB reads them at runtime
   * via `cssVar` or DOM probe (see ThemeColorToken). Default: empty.
   */
  getThemeColorTokens?: () => ThemeColorToken[];
  /**
   * Resolves a logical icon name (e.g. 'rocket-takeoff', 'people-fill') to
   * the CSS class string an `<i>` element needs in this adapter's icon set.
   * Bootstrap → `bi bi-rocket-takeoff`, Tailwind/Heroicons → adapter's own
   * convention. If unset, render templates fall back to the raw name (which
   * is a no-op without an icon library — adapter authors should provide).
   */
  iconClass?: (name: string) => string;
}

export type AdapterFactory = () => UIAdapter;

export const PB_ADAPTER_KEY = Symbol('pbUIAdapter');

export function createEmptyTemplates(): UIAdapterTemplates {
  return {
    sections: { render: {}, edit: {} },
    blocks: { render: {}, edit: {} },
    elements: { render: {}, edit: {} }
  };
}
