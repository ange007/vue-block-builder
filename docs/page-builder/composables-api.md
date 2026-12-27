# Composables API

Reference for every composable exported by `vue-block-builder`. Each entry covers signature, when to call, what it returns, and a short example.

All composables are Vue 3 composables (the Vue 2.7 line was removed in 0.3.0).

---

## `usePageBuilder`

High-level builder factory. Returns a `PageBuilder` instance — the top-level container that wraps a `SchemaElementList`.

```ts
function usePageBuilder(): PageBuilder;
```

**When**: rare in host code. Internal use only — `usePageBuilderRoot` already wires this up. Use this only if mounting a custom editor that bypasses `<pb-editor>`.

---

## `usePageBuilderRoot`

Root-level setup used by `Editor.vue` and `Render.vue`. Constructs a builder, watches schema/structure props, and exposes reactive accessors.

```ts
function usePageBuilderRoot(props: {
    schema?: TBaseElementStructure[];
    structure?: IBaseSchemaElement[];
}): {
    builder: PageBuilder;
    currentStructure: ComputedRef<IBaseSchemaElement[]>;
    readStructure: () => boolean;
    schemaProvided: Ref<boolean>;
};
```

**When**: in `setup()` of any component that hosts the page tree.

**Pattern**:

```ts
import { usePageBuilderRoot, pageBuilderRootProps } from 'vue-block-builder';

export default defineComponent({
    props: { ...pageBuilderRootProps },
    setup(props) {
        const { builder, currentStructure, schemaProvided } = usePageBuilderRoot(props);
        return { builder, currentStructure, schemaProvided };
    }
});
```

`schemaProvided` flips to `true` once host has provided real data — wait on this before initializing history (otherwise the placeholder empty array becomes the first history entry).

---

## `usePageBuilderI18n`

Locale resolution. Reads from the host's i18n via `inject(PB_I18N_KEY)` if provided, else falls back to the bundled `locales/en.json` / `locales/uk.json`.

```ts
function usePageBuilderI18n(): {
    t: (key: string, params?: Record<string, unknown>) => string;
    locale: ComputedRef<string>;
};
```

**When**: any component that needs translated strings. Most components use `this.$t()` instead (works because the host registers `vue-i18n`); use `usePageBuilderI18n` in script-only contexts.

```ts
const { t } = usePageBuilderI18n();
const label = t('page-builder.editor.help.title');
```

---

## `useUIAdapter`

Resolves the current PB chrome adapter. Reads via `inject(PB_ADAPTER_KEY)` first, then `getAdapter()` registry, then hard-fallback to bootstrap-vue3.

```ts
function useUIAdapter(): UIAdapter;
```

**When**: in render functions or templates that need adapter-bound components.

```ts
import { useUIAdapter } from 'vue-block-builder';

setup() {
    const ui = useUIAdapter().components;
    return { ui };
}
```

```vue
<component :is="ui.button" variant="primary" @click="...">Save</component>
<component :is="ui.modal" v-model="visible">…</component>
```

---

## `useBlock`

Render-side helper for blocks (and section render templates). Computes data, classes, attrs, hover/select state.

```ts
function useBlock(props: { element: IBaseSchemaElement; ... }): {
    element: ComputedRef<IBaseSchemaElement>;
    main: ComputedRef<Record<string, unknown>>;
    additional: ComputedRef<Record<string, unknown>>;
    readClasses: () => string[];
    readStyles:  () => Record<string, unknown>;
    readAttrs:   () => Record<string, unknown>;
    findChildByRole: (role: string) => IBaseSchemaElement | undefined;
};
```

**When**: in every section/block/element render template.

```ts
import { useBlock, blockProps } from 'vue-block-builder';

setup(props) {
    const block = useBlock(props);
    return block;
}
```

```vue
<template>
  <section :class="['pb-hero', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
    …
  </section>
</template>
```

---

## `useEditBlock`

Editor-side counterpart of `useBlock`. Adds selection / hover / sidebar wiring.

```ts
function useEditBlock(props: { element: IBaseSchemaElement; ... }): {
    /* everything from useBlock, plus: */
    isSelected: ComputedRef<boolean>;
    isHovered:  ComputedRef<boolean>;
    select: (event?: Event) => void;
    hover:  (on: boolean) => void;
};
```

**When**: in edit-mode render templates or editor sub-components that wrap a block.

---

## `useElementActions`

Move / duplicate / remove / insert / edit / show-code on the currently selected element. Backed by the page-builder store.

```ts
function useElementActions(
    t: (key: string) => string,
    getRootStructure: () => SchemaElementList | null
): {
    currentElement(): IBaseSchemaElement | null;
    parentLocked(): boolean;
    canInsert(): boolean;
    isMovable(): boolean;
    selectParent(): void;
    moveUp(): void;
    moveDown(): void;
    remove(): void;
    duplicate(): void;
    edit(): void;
    showCode(): void;
    insert(): void;
};
```

**When**: in editor toolbar components (`ElementToolBar.vue`, `ElementContextMenu.vue`, `LayerNode.vue`).

```ts
const actions = useElementActions(this.$t, () => rootStructure);
actions.duplicate();
actions.moveUp();
```

`getRootStructure` is required so root-level (parentless) operations can resolve the section list. Pass `() => null` if you only operate on nested elements.

---

## `useClipboard`

Copy / cut / paste elements. State persists to `localStorage['pb_clipboard']` so paste survives page reload.

```ts
function useClipboard(getRootStructure: () => SchemaElementList | null): {
    copyElement(): void;
    cutElement(): void;
    pasteElement(): void;
    hasClipboard(): boolean;
};
```

**When**: in `useKeyboardShortcuts` and `ElementContextMenu.vue`.

```ts
const clipboard = useClipboard(getRootStructure);
clipboard.copyElement();   // copies pageBuilderStore.selected.element
clipboard.pasteElement();  // inserts after selected, or at root end
```

Behavior:
- `copyElement` strips IDs (so paste creates fresh tree) and persists to localStorage
- `cutElement` copies + removes from parent + unselects
- `pasteElement` inserts after the currently selected element, or at root end if nothing selected

---

## `useExporter`

Schema → JSON / HTML / CSS exporter.

```ts
function useExporter(opts?: { canvasSelector?: string }): {
    exportPage(getStructure: () => any[], brand: BrandKit | null): {
        schema: string;   // pretty JSON
        html:   string;   // scraped + cleaned canvas DOM
        css:    string;   // brand-kit CSS vars
    };
};
```

**When**: in `ExportModal.vue` (already wired). Use directly for headless export, e.g. CLI / SSR.

```ts
const { exportPage } = useExporter();
const result = exportPage(() => builder.toArray(), pageBuilderStore.brandKit);
fs.writeFileSync('export.html', result.html);
```

Strategy:
- HTML via `document.querySelector('.pb-editor').cloneNode(true)`, then strip editor chrome (`.pb-section-divider`, `.pb-element-tools`, etc.) and Vue scoped attrs (`data-v-*`)
- CSS = brand kit only (v1) — adapter render CSS is shipped separately via `dist/style.css`

---

## `useContrastScanner`

Walks the rendered canvas DOM, computes contrast ratio for each text node, returns issues.

```ts
function useContrastScanner(opts?: {
    rootSelector?: string;
    failOn?: WCAGLevel[];
}): {
    scan(): ContrastIssue[];
};

interface ContrastIssue {
    text: string;       // truncated to 80 chars
    fg: string;         // computed color
    bg: string;         // first non-transparent ancestor bg
    ratio: number;      // WCAG contrast ratio
    level: WCAGLevel;   // 'AAA' | 'AA' | 'AA-large' | 'fail'
    selector: string;   // CSS path for "scroll to" UX
}
```

**When**: in `ContrastReportModal.vue`. Use directly for headless audits.

```ts
const { scan } = useContrastScanner({ failOn: ['fail'] });
const issues = scan();
console.table(issues);
```

Default `failOn` is `['fail', 'AA-large']` (everything below AA).

---

## `useAnimationObserver`

Mounts a global `IntersectionObserver` that watches `.pb-anim-trigger-scroll` elements and adds `.is-visible` when they enter the viewport. Re-scans on DOM mutations so dynamically inserted sections are observed too.

```ts
function useAnimationObserver(rootSelector?: string): void;
```

**When**: at the editor / renderer root, once. Wired in `Editor.vue` and `Render.vue` already.

```ts
setup() {
    useAnimationObserver();   // default rootSelector: '.pb-canvas-frame, .pb-render'
}
```

Sections are visible by default: the hidden start state applies only under , which this composable adds once it is running (so server HTML, a failed bundle and crawlers see the content).

Respects `prefers-reduced-motion: reduce` — short-circuits + marks all targets visible immediately so no animation runs.

---

## `useKeyboardShortcuts`

Editor keydown handler. Binds Delete/Backspace, ArrowUp/Down, `?`, Esc.

```ts
function useKeyboardShortcuts(
    t: (key: string) => string,
    getRootStructure: () => any,
    onSave: () => void
): void;
```

**When**: at the editor root, once. Wired in `Editor.vue` already.

Binds:
- `Delete` / `Backspace` → `actions.remove()` (skip in inputs)
- `ArrowUp` / `ArrowDown` → `actions.moveUp()` / `moveDown()` (when selection exists + isMovable)
- `?` / `Shift+/` → `store.showShortcutsHelp()` (skip in inputs)
- `Esc` → close help modal → exit fullscreen → deselect

`Ctrl`/`Cmd` shortcuts are bound at page level and guarded by `isEditableTarget()` so they never hijack native text-editing while a form field is focused (`Ctrl`+`S` fires before the guard — save is expected to work inside inputs). `preventDefault()` suppresses the browser default (e.g. Ctrl+D bookmark, Ctrl+S save-page dialog).

Binds:
- `Ctrl`/`Cmd`+`Z` → `store.undo()`
- `Ctrl`/`Cmd`+`Shift`+`Z` or `Ctrl`/`Cmd`+`Y` → `store.redo()`
- `Ctrl`/`Cmd`+`C` → `clipboard.copyElement()` (requires selection)
- `Ctrl`/`Cmd`+`X` → `clipboard.cutElement()` (requires selection)
- `Ctrl`/`Cmd`+`V` → `clipboard.pasteElement()` (after selected, or at root end)
- `Ctrl`/`Cmd`+`D` → `actions.duplicate()` (requires selection)
- `Ctrl`/`Cmd`+`S` → `onSave()` (fires even while a field is focused)
- `Ctrl`/`Cmd`+`K` → `store.toggleCommandPalette()`

---

## Internal composables (not in public API but documented for plugin authors)

- `useViewport(breakpoint)` — reactive `isWide` / viewport width tracking
- `useElementActions` (covered above)
- `useFaqStructuredData(() => props.element, () => dataSource.ready)` — a FAQ-like section's hand to the page's JSON-LD collector (see backend-hooks.md, "Structured data"); `useDataSource` returns `ready` for it
- `useDataSource(() => props.element)` — fetches dynamic data for sections that opt into `getDataSourceConfig()`; takes a getter so the rows follow the element when the host replaces it under a mounted section (a plain element is still accepted, captured once)
- `useEditorMode()` — `true` inside the editor, `false` on a rendered page (safe without Pinia)
- `useResponsiveData(bucket, key, device)` — read/write per-device overrides
- `useThemeColor(name)` — resolves a theme color token to its current value at runtime
- `useTimeAgo(ts)` — formats unix timestamp to "5 minutes ago" via i18n
- `useHistoryStorage` — read/write history snapshot to localStorage
- `useIcon(name)` — resolves an icon name to the adapter's CSS class
- `useWindowWidth()` — reactive window width tracking

These are exported but internal-leaning — APIs may change without bumping major version.
