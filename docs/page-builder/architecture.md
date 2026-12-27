# Architecture

How the package is organized, how data flows from a host app to the rendered page, and which extension points exist.

## High-level diagram

```
                        ┌──────────────────────────────┐
   Host app             │ <pb-editor> / <pb-render>    │
   ──────────────────► │ (entry components)           │
   :structure / :schema│                              │
   :settings           └────────────┬─────────────────┘
   :adapter                         │ usePageBuilderRoot
                                    ▼
                          ┌──────────────────┐
                          │  PageBuilder     │  (core/PageBuilder.ts)
                          │  + SchemaParser  │
                          └────────┬─────────┘
                                   │ list() / parse() / set()
                                   ▼
                         SchemaElementList<IBaseSchemaElement>
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        ▼                          ▼                          ▼
   BaseSection                BaseElement                   ...
   (sections/*.ts)            (elements/*.ts, blocks/*.ts)
        │
        │ getRenderTemplate()  ←───────  adapter chooses
        ▼
   Vue render template          (sections/render/<adapter>/<Type>.vue)
        │
        │ readClasses() / readStyles() / readAttrs()
        ▼
   Rendered DOM
```

In editor mode, `<pb-editor>` adds:
- `pageBuilderStore` (Pinia) — selection / hover / history / brand / SEO / RTL / modals
- `<pb-toolbar>`, `<pb-element-sidebar>`, `<pb-layers-panel>`, `<pb-status-bar>`, modals
- `useKeyboardShortcuts`, `useAnimationObserver`, `useUIAdapter`

In render mode, `<pb-render>` skips all of the above. Render templates work the same in both modes.

## Adapter system

Two parallel adapter registries, bridged via the `adapter` prop on `<pb-editor>`:

### 1. PB chrome adapter (`adapters/registry.ts`)

Maps abstract UI slot names (modal, button, icon, sidebar, tabs, …) to actual Vue components from a CSS framework. `useUIAdapter()` resolves the active adapter via:

```
inject(PB_ADAPTER_KEY) → getAdapter() registry → hard-fallback to bootstrap-vue3
```

Adapters live in `src/adapters/`:
- `vue3/bootstrap-vue3.ts`
- `vue3/tailwind-vue3.ts`
- `base/native.ts`

Plus per-adapter render-template maps for sections / blocks / elements (each adapter ships its own Vue templates).

### 2. EditFormInputs (EFI) adapter

Separate registry inside the `vue-edit-form-inputs` package — drives the Settings sidebar's form inputs. `<pb-editor adapter="...">` looks up the matching EFI adapter name via `EFI_ADAPTER_MAP` and `provide('pb-efi-adapter', name)`. `ElementSidebar.vue` injects this and passes it as `:ui-adapter` to both `<edit-form-inputs>` instances.

Mapping (`src/views/Editor.vue`):

```ts
const EFI_ADAPTER_MAP = {
  'tailwind-vue3':  'tailwind3',
  'bootstrap-vue3': 'bootstrap-vue3',
  'native':         'native'
};
```

## Plugin registry overlay

`vue-edit-form-inputs` ships a global plugin registry (text, select, textarea, color, etc.). Editor-only inputs (Quill rich-text, CodeMirror) and host-project-specific overrides should not pollute either side.

Solution: `createPluginRegistry(parent)` returns a scoped registry that falls back to `parent` on lookup miss. `Editor.vue` mounts a builder-scoped registry and provides it via `provide('pbPluginRegistry', registry)`. `EditFormInputs.vue` injects this with the global registry as default.

```ts
// src/views/Editor.vue setup()
const builderRegistry = createPluginRegistry(globalPluginRegistry);
initializeBuilderPlugins(builderRegistry, { uploadConfig: imageUpload });
provide('pbPluginRegistry', builderRegistry);
```

`initializeBuilderPlugins` is in `src/editor-inputs/index.ts`. It registers heavy editor-side input plugins (image with upload, code-editor, rich-text editor).

## Schema flow

Host passes `:structure` (an array of element instances, when restoring from a previous edit session) or `:schema` (a JSON-shaped array, on first load).

`usePageBuilderRoot`:
1. Constructs a `PageBuilder` instance.
2. On schema/structure change, calls `builder.parse(schema)` (JSON) or `builder.set(structure)` (live elements).
3. Marks `schemaProvided = true` once the host has provided real data — Editor.vue waits for this before initializing history (prevents capturing an empty placeholder as the first history entry).

The `PageBuilder` wraps a `SchemaElementList`. Each list entry is an `IBaseSchemaElement` instance (typically a `BaseSection` subclass). Sections may have `getItems()` returning their own `SchemaElementList`, recursing.

## Store responsibilities (`usePageBuilderStore.ts`)

Single Pinia store, scoped to one editor instance. Owns:

- **Selection / hover** — `selected`, `hovered`, `selectElement`, `unselectedElement`, `doHover`
- **History** — `history.entries[]`, `currentIndex`, `commitHistory(scope)`, `undo`, `redo`, `canUndo/canRedo`, `isDirty` (saved marker = the saved entry's `seq`, `history.savedSeq`; `lastSavedIndex` is derived), at most `historyLimit` entries; save state `saveState`/`lastSavedAt` with `beginSave`/`markSaved`/`markSaveFailed`/`markSent`
- **Modal visibility** — `optionsModal`, `codeModal`, `optionsPanel`, `shortcutsHelp`, `exportModal`, `contrastModal`, `importModal`, `insertModal`
- **Layout** — `layoutMode` ('push' | 'drawer'), `layersPanel.isShow`
- **Device + responsive** — `activeDevice` ('desktop' | 'tablet' | 'mobile'), getters `isDesktop` / `isTablet` / `isMobile`
- **Brand kit** — `brandKit: { colors, fonts, radius }`, `setBrandKit()`, `_applyBrandKitVars()` (writes to `:root`)
- **SEO** — `seo: { title, description, ogImage, canonical, robots }`, `setSeo()`
- **RTL** — `rtl: boolean`, `toggleRtl()`, `setRtl()`
- **Editor mode flags** — `isEditorMode`, `isPreviewMode`, `isFullscreen`
- **Component data buckets** — `componentsData[id]`, `getComponentData`, `saveComponentData`

Renderer (`<pb-render>`) does **not** use the store at all — sections and elements read from `getAllData()` (their own data bag) and the host-provided schema.

## SSR-safe Renderer

`Render.vue` is intentionally minimal:
- No Pinia store import
- No drag-drop
- No DOM access — `useAnimationObserver` is the only DOM hook, and it short-circuits when `typeof document === 'undefined'`
- No editor-specific composables

All `window` / `document` access in section render templates and core code goes through `core/ssr.ts` — `isBrowser`, `safeWindow`, `safeDocument`.

## Layers

Dependencies point one way: `views` and `editor` may use `store`, `composables` and `core`; `core` and every `render/` directory (`src/core/**`, `src/**/render/**`) must not import the store (`usePageBuilderStore`, `src/store/**`), the editor (`src/editor/**`) or the views (`src/views/**`). This is what keeps the renderer free of the editor. The rule is enforced by `no-restricted-imports` in `eslint.config.js` and tested in `src/__tests__/unit/eslint-layer-boundaries.spec.ts`.

Two imports break it today (`core/BaseElement.ts`, `elements/render/native/Unknown.vue`); they are recorded in `eslint-suppressions.json` and must only be removed, never added. The same file records the existing `@ts-nocheck` files: `@typescript-eslint/ban-ts-comment` is an error, so a new `@ts-nocheck` fails lint.

## File layout

```
src/
├── views/
│   ├── Editor.vue          ← editor entry component
│   └── Render.vue          ← SSR-safe renderer entry
├── editor/                 ← editor-only UI (toolbar, sidebar, modals, layers)
├── core/
│   ├── PageBuilder.ts      ← top-level container
│   ├── SchemaParser.ts     ← SchemaElementList implementation
│   ├── BaseElement.ts      ← base class for all elements
│   ├── BaseSection.ts      ← base class for sections (extends BaseElement)
│   ├── PluginRegistry.ts   ← createPluginRegistry + register helpers
│   ├── interfaces.ts       ← public TypeScript types
│   ├── ssr.ts              ← isBrowser / safeWindow / safeDocument
│   ├── treeUtils.ts        ← deepFindById, walkTree
│   └── resolveAllData.ts   ← cascade desktop → tablet → mobile
├── adapters/
│   ├── base/native.ts
│   ├── base/UIAdapter.ts   ← interface
│   ├── registry.ts         ← setAdapter / getAdapter / register*
│   ├── vue3/bootstrap-vue3.ts
│   └── vue3/tailwind-vue3.ts
├── sections/
│   ├── Hero.ts, Cta.ts, ...
│   └── render/
│       ├── bootstrap/Hero.vue, ...
│       └── tailwind/Hero.vue, ...
├── blocks/
│   ├── Card.ts, FaqItem.ts, ...
│   └── render/
├── elements/
│   ├── Text.ts, Button.ts, ...
│   └── render/
├── composables/            ← public + internal composables
├── editor-inputs/          ← form-input plugins for the editor (image, icon, link pickers)
├── style/                  ← SCSS (index.scss for editor, render.scss for runtime)
└── locales/                ← en.json, uk.json
```

## Extension points

- **Add a section, block or element type** → `defineBlock({ identifier, fields, render })`. See [extending.md](./extending.md). A hand-written class: [creating-sections.md](./creating-sections.md) + `registerPlugin({ sections: [MyClass] })`.
- **Limit the insert catalog of one editor** → the `allowed-blocks` / `hidden-blocks` props.
- **Add a CSS framework adapter** → `registerAdapter(adapterObject)`. See [creating-adapters.md](./creating-adapters.md).
- **Override a render template** → `overrideTemplate('sections', 'render', 'hero', 'my-adapter', myTemplate)`.
- **Add an input plugin** (sidebar field type) → `pluginRegistry.register({ name, type, component, kind: 'input' })` from `vue-edit-form-inputs`.
- **Add an editor toolbar action** → no public API yet; PR-only currently.

## Reactive boundaries

`SchemaElementList` wraps its internal `_items` array in `reactive()` (Vue 3). Mutations via `splice`, `set`, `addByName`, `reorder`, etc. trigger Vue reactivity. Direct `_items.push()` would NOT — always go through the public API.

History snapshots use structural cloning of `builder.toArray()` — no shared references between entries.
