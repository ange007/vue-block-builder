# vue-block-builder

CSS-framework-agnostic page builder for Vue 3. Adapter-based UI (Bootstrap / Tailwind / native), plugin-extensible, schema-driven.

## Table of Contents

- [Install](#install)
- [Basic Usage](#basic-usage)
- [Quick Start (5 minutes)](#quick-start-5-minutes)
- [Toolbar Reference](#toolbar-reference)
- [Layers Panel](#layers-panel)
- [Working with Sections](#working-with-sections)
- [Adapters](#adapters)
- [Schema](#schema)
- [Identifier Reference](#identifier-reference)
- [Import / Export](#import--export)
- [AI Prompt — Schema Generation](#ai-prompt--schema-generation)
- [Events & Hooks](#events--hooks)
- [Composables Reference](#composables-reference)
- [Plugins](#plugins)
- [Extending: your own blocks](#extending-your-own-blocks)
- [Backend hooks](#backend-hooks)
- [Host API: integrate and customise the editor](#host-api-integrate-and-customise-the-editor)
- [Keyboard](#keyboard)
- [FAQ](#faq)
- [Troubleshooting](#troubleshooting)
- [Migrating Schemas](#migrating-schemas)
- [Testing](#testing)
- [Architecture](#architecture)
- [Further Documentation](#further-documentation)
- [License](#license)

## Install

```bash
npm install vue-block-builder vue
```

That is all a page that only **renders** needs (`vue` is the one required peer; `pinia` and `uuid` come
with the package). The editor needs a few more packages, see [Install the editor](#install-the-editor).
Vue 2.7 is not supported.

### Quick start: render a page (fresh Vite + Vue 3 app)

```bash
npm create vite@latest my-site -- --template vue
cd my-site
npm install
npm install vue-block-builder
```

```vue
<!-- src/App.vue -->
<script setup>
import PageRenderer from 'vue-block-builder/renderer';
import 'vue-block-builder/style.css';

// A page is an array of sections. The editor produces and saves it; a section with only its
// identifier draws its neutral default content.
const page = [
  { identifier: 'hero' },
  { identifier: 'faq' },
];
</script>

<template>
  <PageRenderer :schema="page" />
</template>
```

`vue-block-builder/renderer` registers the built-in sections itself, draws with plain HTML and CSS (the
`native` adapter: no UI framework, no Bootstrap) and pulls no editor code, so it is safe for server-side
rendering (`renderToString`, Nuxt, Vite SSR). Re-theme it with the `--pb-*` CSS variables, or import one of
the optional token themes: `vue-block-builder/themes/default.css`, `bootstrap.css`, `tailwind.css`.
To draw with Bootstrap or Tailwind classes instead, pass `adapter="bootstrap-vue3"` (the host loads
Bootstrap CSS and registers `bootstrap-vue-next`, see below) or `adapter="tailwind-vue3"` (experimental).

### Install the editor

```bash
npm install vue-block-builder vue-edit-form-inputs vuedraggable vue-codemirror codemirror bootstrap-vue-next bootstrap bootstrap-icons
```

```ts
// src/main.ts
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import * as bootstrapVueNext from 'bootstrap-vue-next';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css';
import 'vue-edit-form-inputs/adapters/bootstrap-vue3'; // the form fields the editor sidebar draws
import 'vue-edit-form-inputs/style.css';
import 'vue-block-builder/style.css';
import App from './App.vue';

const app = createApp(App);

app.use(createPinia());                  // the editor's store
app.use(bootstrapVueNext.createBootstrap());
// bootstrap-vue-next 1.x does not register its components by itself; the editor's chrome names them
// ('BModal', 'BOffcanvas', ...) and Vue resolves those names at render time:
for (const [name, component] of Object.entries(bootstrapVueNext)) {
  if (/^B[A-Z]/.test(name) && component && typeof component === 'object') app.component(name, component as never);
}

app.mount('#app');
```

Then mount `<PageBuilderEditor>` (see [Quick Start](#quick-start-5-minutes)). The editor and the form library
are in separate packages that must share ONE copy of `vue-edit-form-inputs` (the editor registers its own
inputs into that package's registry) - install it once, in the app.

### Peer dependencies

| Package | Range | Needed for | Required? |
|---|---|---|---|
| `vue` | `^3.3.0` | everything | yes (peer) |
| `pinia` | `^2 \|\| ^3 \|\| ^4` | the editor's store; the renderer uses the host's Pinia when there is one (page profiles, dark mode) and works without | installed with the package (a dependency); an app that has its own Pinia gets one copy when its version is in range |
| `vue-edit-form-inputs` | `^0.4.0` | the editor's sidebar forms (`/editor`, the root `PageBuilderEditor`) | optional peer: the editor only |
| `vuedraggable` | `^4.1.0` | the editor (layers panel, children lists) | optional peer: the editor only |
| `vue-codemirror` (+ `codemirror`) | `^5 \|\| ^6` | the editor's "element code" modal | optional peer: the editor only |
| `bootstrap-vue-next` | `^1.2.0` | the editor's chrome and the `bootstrap-vue3` adapter (also for pages drawn with it) | optional peer |
| `vue-i18n` | `^9 \|\| ^10 \|\| ^11` | your own `$t`/`$i18n` for the editor's texts and the content language; without it the built-in English texts and the page's own language are used | optional peer, not needed |

`vue-block-builder/renderer` imports none of the optional peers. CSS: `vue-block-builder/style.css` once
(everything the renderer and the editor draw); `vue-edit-form-inputs/style.css` for the editor.

### Subpath exports

| Import | What it is |
|---|---|
| `vue-block-builder` | the full barrel: editor, renderer, adapters, registry, composables |
| `vue-block-builder/renderer` | the render-only component (default export), SSR-safe |
| `vue-block-builder/editor` | the editor component alone |
| `vue-block-builder/register-all` | side effect only: registers every built-in element, section and block |
| `vue-block-builder/adapters/{bootstrap-vue3,native}` | one adapter factory each |
| `vue-block-builder/style.css`, `vue-block-builder/themes/*.css` | the CSS |
| `vue-block-builder/page.schema.json` | JSON Schema (2020-12) of a saved page, for backends in any language |

ES modules (`.mjs`) and CommonJS (`.cjs`) with matching declarations (`.d.ts` / `.d.cts`); Node >= 18.

### Local development (working on this repo)

`npm run verify` runs everything CI runs: lint, the type check, the test suite, the
build, the declarations and the tarball check (`publint` and `@arethetypeswrong/cli` included).
`npm run smoke:consumer` installs the packed tarball into a scratch Vite + Vue 3 app (renderer only, then
the editor with `vue-edit-form-inputs`) and builds and SSR-renders it.

`npm install` is all a clone needs: `vue-edit-form-inputs` comes from npm like every other
devDependency. To work on both libraries at once, `npm link` a local checkout of it and rebuild it
after changing its sources.

## Basic Usage

### Editor

```vue
<template>
  <pb-editor
    adapter="bootstrap-vue3"
    :schema="page.schema"
    :settings="page.settings"
    :image-upload="{ url: '/api/upload', headers: { Authorization: '...' } }"
    @save="onSave"
  />
</template>

<script>
import { PageBuilderEditor as PbEditor } from 'vue-block-builder';

export default {
  components: { PbEditor },
  data: () => ({ page: { schema: [], settings: {} } }),
  methods: {
    onSave({ schema, settings, seo }) {
      // POST to backend
    }
  }
};
</script>
```

### Renderer (read-only)

```vue
<template>
  <pb-render :schema="page.schema" />
</template>

<script>
import { PageBuilderRenderer as PbRender } from 'vue-block-builder';
</script>
```

## Quick Start (5 minutes)

Goal: get a working editor mounted in your Vue app, with save round-trip.

### 1. Install and set up the app

Follow [Install the editor](#install-the-editor): the packages, Pinia, the Bootstrap CSS and
`bootstrap-vue-next`, and the form library's adapter.

### 2. Mount the editor

```vue
<!-- PageEditor.vue -->
<template>
  <pb-editor
    adapter="bootstrap-vue3"
    :schema="schema"
    :settings="settings"
    :save-handler="savePage"
  />
</template>

<script setup>
import { ref } from 'vue';
import { PageBuilderEditor as PbEditor } from 'vue-block-builder';
import 'vue-block-builder/style.css';

const schema = ref([]);          // host loads from API or starts empty
const settings = ref({           // page-level options (title, brand, seo, custom)
  main: { title: 'New Page', slug: 'new-page', lang: 'en', status: 'pending' },
  brand: { color1: '#3b82f6' },
  seo:   { title: 'New Page', description: '' }
});

// payload: { schema, settings, seo }. Return the request: the editor marks the page saved when
// it resolves and keeps it unsaved (with a Retry) when it rejects. `fetch` resolves on HTTP
// errors too, so turn those into a rejection.
async function savePage(payload) {
  const res = await fetch('/api/pages', { method: 'POST', body: JSON.stringify(payload) });
  if (!res.ok) throw new Error(`Save failed: ${res.status}`);
}
</script>
```

The older `@save="onSave"` listener still works, but the editor then never learns whether the
request succeeded - see [Events & Hooks](#events--hooks).

### 3. Persist + reload

On reload, pass the same `:schema` and `:settings`. The store keeps an autosaved draft and undo history in `localStorage` under a per-page key (pass `:page-key` to `<pb-editor>` to make the key explicit). On load the editor compares the stored draft with the schema you pass in; a recovery modal offers to restore it only when both hold: the stored draft differs from the schema you passed in, and (if you pass `:server-updated-at`) the draft is newer than that server timestamp.

### 4. Render published pages

Use `<pb-render>` (no editor chrome, SSR-safe; it works without a Pinia in the app) on the public-facing route:

```vue
<pb-render :schema="page.schema" />
```

That's it. Iterate via the toolbar (top bar), Settings sidebar (right edge), or right-click context menu.

## Toolbar Reference

Top bar, left to right:

| Icon              | Action            | Notes                                          |
|-------------------|-------------------|------------------------------------------------|
| Gear              | Page Settings     | Opens OptionsModal — title, slug, brand, SEO   |
| Layers            | Toggle Layers     | Side tree of section/block hierarchy           |
| Counter-clockwise | Undo              | Steps back through history                     |
| Clockwise         | Redo              | Steps forward through history                  |
| Clock             | History dropdown  | Jump to any past state                         |
| Eye               | Preview           | Hides editor chrome                            |
| Fullscreen        | Toggle fullscreen | CSS-only (works inside iframes)                |
| Text-right        | Toggle RTL        | Flips canvas direction                         |
| Droplet-half      | Contrast Check    | Scans canvas for WCAG-fail color pairs         |
| Question          | Keyboard help     | Lists all bound shortcuts                      |
| Box-arrow-in-down | Import schema     | Paste JSON, append/replace                     |
| Box-arrow-up      | Export            | Schema JSON / HTML / Brand CSS                 |
| Save              | Save              | Calls `save-handler({ schema, settings, seo })`, or emits `@save` with it |

Center: device toggle (Desktop / Tablet / Mobile) — switches edit context, applies responsive overrides.

Right (when an element is selected): per-element ToolBar from `ElementInfoBar.vue` — move up/down, duplicate, delete, edit, show schema/code.

## Layers Panel

Toggle from toolbar. Tree of all sections + blocks + elements.

- **Click** a row → selects the element (sidebar opens)
- **Double-click** a label → inline rename (writes `meta.name`, undo-friendly)
- **Drag handle** on row → reorder within the same parent (uses `vuedraggable`; cross-parent drag intentionally disabled — section schemas are not interchangeable)
- **Duplicate / Trash** buttons on hover → element actions

Custom names (`meta.name`) override default class titles in the layer tree only — they do not affect saved data semantics.

## Working with Sections

When a section is selected, the right sidebar shows its options across tabs:

### Settings tab
Section-specific main fields (title, subtitle, button text, etc.). Schema location: `data.main.*`.

### Style
Background color / gradient / image, text color, image overlay, full-height toggle. Schema location: `data.additional.style.*`.

### Spacing
Padding (top/right/bottom/left), margins, border (style/color/width/radius). Schema location: `data.additional.{paddings,margins,border}`.

### Animation
Type (fade / slide-* / zoom), trigger (load / scroll), duration, delay. Schema location: `data.additional.animation.*`. Implementation: CSS `@keyframes` + `IntersectionObserver` for scroll trigger. Respects `prefers-reduced-motion`.

### Custom CSS
Free-form CSS rules applied to the section's outer element (parsed and merged into inline style). Schema location: `data.custom.style` (raw CSS string).

### Responsive overrides
Inside any tab, switch device mode (toolbar center) to record overrides. Saved under `data.{main,additional}.responsive.{tablet,mobile}.*`.

## Adapters

The `adapter` prop on `<pb-editor>` activates both:
- **PB chrome adapter** (toolbar, modals, icons)
- **EditFormInputs adapter** (sidebar form inputs)

Available:

| Adapter name      | CSS framework | Vue | Support |
|-------------------|---------------|-----|---------|
| `bootstrap-vue3`  | Bootstrap 5   | 3   | supported (production line; checked against the real `bootstrap-vue-next` by the adapter conformance spec) |
| `tailwind-vue3`   | Tailwind CSS  | 3   | experimental |
| `native`          | none (HTML)   | 3   | minimal (modal and sidebar contract) |

**Experimental adapters.** `tailwind-vue3` draws every built-in section, block and element and honours the section
preset, hide-on, animation and anchor like the bootstrap adapter, but it is not covered by the adapter conformance
spec. The editor's modal, sidebar, dropdowns and tooltips are `bootstrap-vue-next` components it expects the host to
register (`BModal`, `BOffcanvas`, ...); a host that only renders pages does not need them. Prefer `bootstrap-vue3`
for the editor.
The `native` adapter is the minimum the test suite runs on: its modal and sidebar accept `modelValue`, `value`
and `visible`, emit both update events, and the modal has `role="dialog" aria-modal="true"` and closes on Escape.
The contract is typed in `src/adapters/base/UIAdapter.ts` (`PbModalContract`, `PbSidebarContract`, `PbIconContract`).

Without the prop, host project must call `setAdapter()` manually before mount.

To write your own adapter for a different CSS framework, see [docs/page-builder/creating-adapters.md](docs/page-builder/creating-adapters.md).

## Schema

A page is an array of section objects. Each section may contain blocks; blocks contain elements; elements may have child elements (e.g. columns).

```json
[
  {
    "identifier": "hero",
    "data": {
      "main": { "title": "Welcome", "subtitle": "Build pages fast" },
      "additional": {
        "style": { "bg-color": "#0f172a", "text-color": "#ffffff" },
        "paddings": { "top": "80", "bottom": "80" },
        "animation": { "type": "fade", "trigger": "load", "duration": 600, "delay": 0 }
      }
    },
    "items": []
  }
]
```

**Field map:**

- `identifier` — registered type name (see reference below). Required.
- `data.main` — primary edit fields (title, text, urls, etc.)
- `data.additional.style` — bg/text colors, fonts, etc.
- `data.additional.paddings` / `margins` / `border` — spacing & border
- `data.additional.animation` — fade/slide/zoom + trigger + timing
- `data.responsive.{mobile|tablet}` — overrides per device
- `meta.name` — custom layer-tree name (overrides default title)
- `items` — child sections/blocks/elements (nested schema)
- `id` — auto-generated; safe to omit on import

Full per-section reference: [docs/page-builder/schema-reference.md](docs/page-builder/schema-reference.md).

### The format as a contract: types, `validatePage`, JSON Schema

The saved page is also machine-readable, so a backend (or a seeder, an importer, CI) can check what it stores:

```ts
import { validatePage, getRegisteredBlocks, type PageDocument } from 'vue-block-builder';

const known = new Set(getRegisteredBlocks().map(b => b._identifier));
const { valid, errors, warnings } = validatePage(page as unknown, { registry: known });
// errors:   [{ path: '/1/items/0/identifier', message: '"identifier" is required ...' }]
// warnings: unknown identifiers (kept as placeholders, so still valid) and repeated ids
```

`validatePage` is pure (no DOM, no Vue state). For a server that is not JavaScript, ship
`vue-block-builder/page.schema.json` (JSON Schema draft 2020-12: the root is the page, `#/$defs/settings` and
`#/$defs/savePayload` describe the rest; unknown keys are allowed, and the per-node `v` version field is accepted).
Types: `PageDocument`, `PageNode`, `PageSettings`, `PageSavePayload`.

## Identifier Reference

### Sections (32)
<!-- registry:start -->
`about`, `announcement-bar`, `blog-list`, `cards`, `cards-row`, `comparison`, `contacts`, `cta`, `faq`, `feature-rows`, `features`, `footer`, `form`, `gallery`, `global-section`, `hero`, `link-list`, `logo-cloud`, `newsletter`, `price`, `pricing-table`, `search`, `section`, `section-card`, `slider`, `statistics`, `steps`, `table`, `team`, `testimonial`, `timeline`, `vertical-cards`
<!-- registry:end -->

### Blocks (12) — go inside section `items`
<!-- registry:start -->
`blog-post`, `card`, `faq-item`, `feature-row`, `footer-column`, `icon-card`, `price-card`, `slide-item`, `step-item`, `team-member`, `testimonial-item`, `timeline-item`
<!-- registry:end -->

### Elements (8) — primitive children
<!-- registry:start -->
`badge`, `button`, `column`, `header`, `image`, `raw`, `text`, `video`
<!-- registry:end -->

## Import / Export

Editor toolbar provides:
- **Export** (`box-arrow-up`) — Schema (JSON) / HTML scrape / Brand-kit CSS. Copy-to-clipboard or download.
- **Import** (`box-arrow-in-down`) — Paste JSON, choose Append or Replace, validate, apply. Hooked into history (undo/redo).

## AI Prompt — Schema Generation

Use this prompt with any frontier LLM (Claude, GPT-4+, Gemini) to generate page schemas from a design description, screenshot, or existing page reference. The output is paste-ready into the Import modal.

```
You are a page-builder schema generator for the vue-block-builder library.
Output ONLY a valid JSON array of section objects — no markdown fences, no
prose. Each top-level item is a section.

# Output format

[
  {
    "identifier": "<section-type>",
    "data": {
      "main":       { /* section-specific text/url fields */ },
      "additional": {
        "style":     { "bg-color": "#hex", "text-color": "#hex" },
        "paddings":  { "top": "n", "right": "n", "bottom": "n", "left": "n" },
        "margins":   { "top": "n", "right": "n", "bottom": "n", "left": "n" },
        "border":    { "style": "none|solid|dashed", "width": "n",
                       "color": "#hex", "radius-tl": "n", "radius-tr": "n",
                       "radius-bl": "n", "radius-br": "n" },
        "animation": { "type": "fade|slide-up|slide-down|slide-left|slide-right|zoom",
                       "trigger": "load|scroll", "duration": 600, "delay": 0 }
      },
      "responsive": {
        "mobile": { /* overrides for <768px */ },
        "tablet": { /* overrides for 768-1023px */ }
      }
    },
    "meta": { "name": "Optional layer-tree label" },
    "items": [ /* nested blocks / elements */ ]
  }
]

# Allowed identifiers

Sections:  about, announcement-bar, blog-list, cards, cards-row, comparison,
           contacts, cta, faq, feature-rows, features, footer, form, gallery,
           hero, link-list, logo-cloud, newsletter, price, pricing-table,
           search, section, section-card, slider, statistics, steps, table,
           team, testimonial, timeline, vertical-cards
Blocks:    blog-post, card, faq-item, feature-row, footer-column, icon-card,
           price-card, slide-item, step-item, team-member, testimonial-item,
           timeline-item
Elements:  badge, button, column, header, image, raw, text, video

# Rules

1. Every section needs "identifier". `data` and `items` are optional but
   recommended.
2. Numeric fields (paddings, margins, border width/radius) are STRINGS, not
   numbers. Ranges 0-200.
3. Colors must be #rrggbb or #rgb hex. Validate WCAG-AA contrast for
   text vs background.
4. Do NOT emit "id" — IDs are auto-generated on import.
5. For sections with intrinsic children (faq, cards, slider, team, …),
   fill `items` with matching block types:
     - faq          → faq-item
     - cards / cards-row / vertical-cards → card / icon-card / price-card
     - slider       → slide-item
     - team         → team-member
     - testimonial  → testimonial-item
     - timeline     → timeline-item
     - footer       → footer-column
     - blog-list    → blog-post
     - price        → price-card
6. `section` is a generic container — put `column` elements in its `items`
   for grid layouts. Each `column` may have its own `items` (text, image,
   button, badge, header, raw HTML).
7. Common `data.main` fields per section type:
     hero            → title, subtitle, cta-text, cta-url, image
     cta             → title, description, primary-button, secondary-button
     features        → title, subtitle (cards in items)
     contacts        → title, address, phone, email, map-url
     newsletter      → title, description, button-text, action-url
     footer          → copyright (footer-columns in items)
     announcement-bar→ text, url, dismissible
     statistics      → items: [{label, value}, ...]  (or in items)
     gallery         → items: [image, image, ...]
8. Tone: copy must be production-quality, no Lorem ipsum unless asked.
9. Brand cohesion: pick a 1-2 color palette and reuse across sections.
10. Animation is optional; when used, prefer `fade` or `slide-up` with
    `trigger: scroll` for sections below the fold; `load` for hero.

# Input

I will give you a design brief, screenshot, or reference URL. Produce a
schema that captures the structure, copy, and visual style — match section
counts and order from the source. Skip details the source doesn't show.

# Output

Pure JSON array. Start your response with `[`.
```

### Recommended workflow

1. Open editor → click Import button (toolbar)
2. Feed the prompt above + your design source to an LLM
3. Paste the JSON output into the textarea
4. Choose **Append** (add to current) or **Replace** (clear first)
5. Click **Apply** — sections appear on canvas
6. Iterate via inline editing + sidebar forms

## Events & Hooks

The editor exposes the following:

### Saving: `:save-handler` (recommended)
Pass a function that stores the page and returns the request's Promise. The editor marks the page
saved only when it resolves, and only as it was when Save was clicked (edits made during the
request stay unsaved); on reject it stays unsaved, keeps its local draft and undo history and
offers "Retry" in the status bar. A second Save while one runs does nothing. Emits `saved` /
`save-error`; `@save` is not emitted in this mode.

```vue
<page-builder mode="edit" :schema="page.schema" :settings="page.settings"
              :page-key="page.id" :server-updated-at="page.updated_at"
              :save-handler="(payload) => api.patch(`/pages/${page.id}`, payload)" />
```

The payload (also the `@save` payload):

```ts
{
  schema:   TBaseElementStructure[];   // array of section schemas
  settings: { main, brand, seo, custom }; // page-level options from OptionsModal
  seo:      PageSeo;                   // alias of settings.seo for convenience
}
```

Saving never cuts the undo history; the history keeps at most `:history-limit` steps (default 50).

### Autosave: `:autosave`
Save to the server on its own while there is unsaved work: `:autosave="{ handler: savePage, onIdleMs: 3000, intervalMs: 30000 }"`
(`handler` defaults to `save-handler`; each timer is off at `0`). It runs on the same state machine as Save: never
alongside a running save, only while dirty, resolve = Saved, reject = "Not saved" (retried by the interval), and a page a
manual save would refuse (empty, required settings missing) is skipped without a notice. Details in
[docs/page-builder/events.md](docs/page-builder/events.md#autosave--the-autosave-prop).

### Draft storage: `:draft-storage`
With a `page-key` the undo history and the crash-recovery draft live in `localStorage`. Pass any
`{ get(key), set(key, value), remove(key), keys?() }` (each method may return a Promise) to keep them in IndexedDB,
`sessionStorage` or on a server instead. A write the storage refuses (quota) falls back to memory with one console
warning. See [docs/page-builder/events.md](docs/page-builder/events.md#storage--the-draft-storage-prop).

### `@save` (legacy)
Emitted when the user clicks Save and no `save-handler` is given. The editor cannot learn the
outcome, so the page shows "Sent" (not "Saved") and nothing stored locally is deleted: if the
request failed, the next open with `page-key` offers the unsaved copy. Hosts that only listen to
`@save` keep working; switching to `save-handler` is a two-line change - see
[docs/page-builder/events.md](docs/page-builder/events.md#migrating-a-host-from-save-to-save-handler).

### `@update:structure` / `v-model:structure`
Emitted whenever the structure changes via the editor (adds/removes sections/blocks/elements). The event is debounced ~300ms so that rapid edits (a burst of edits) collapse into a single emit, carrying the current `builder.toArray()` structure at the moment the debounce window completes. Payload: `builder.toArray()` (`TBaseElementStructure[]`). This event is only available on `<pb-editor>` (the Editor.vue component, the `<pb-editor>` component). The main `PageBuilder` component (`<page-builder>`) does NOT re-emit it.

```ts
// Payload is the current section structure array returned by builder.toArray()
TBaseElementStructure[]
```

This is the programmatic equivalent of the visual "Structure changed" state. Use it for live persistence without triggering the whole save flow.

### `settings` prop watch
Editor watches the `settings` prop with `immediate: true` and dispatches into the store on change. Host can pass new settings any time — values flow through `setBrandKit` and `setSeo`.

Full event surface: [docs/page-builder/events.md](docs/page-builder/events.md).

## Composables Reference

Public API (re-exported from `src/index.ts`):

| Composable               | Purpose                                                |
|--------------------------|--------------------------------------------------------|
| `usePageBuilder`         | High-level builder factory (returns `PageBuilder`)     |
| `usePageBuilderRoot`     | Root-level setup (used by Editor.vue + Render.vue)     |
| `usePageBuilderI18n`     | Locale resolution (`t(key)`)                           |
| `useUIAdapter`           | Resolves the current chrome adapter components         |
| `useBlock`               | Render-side block helper (computes data, classes)      |
| `useEditBlock`           | Editor-side block helper (selection, hover, sidebar)   |
| `useElementActions`      | Move / duplicate / remove / insert / edit              |
| `useClipboard`           | Copy / cut / paste elements (localStorage-backed)      |
| `useExporter`            | Schema → JSON / HTML / CSS                             |
| `useContrastScanner`     | DOM-walking WCAG contrast check                        |
| `useAnimationObserver`   | IntersectionObserver for scroll-triggered animations   |
| `useKeyboardShortcuts`   | Editor keydown handler                                 |

Full signatures + examples: [docs/page-builder/composables-api.md](docs/page-builder/composables-api.md).

## Plugins

The editor exposes a builder-scoped plugin registry overlay. Heavy editor-only plugins (Quill rich-text, CodeMirror) are registered automatically; project-level form plugins remain isolated.

To register a custom input plugin (a sidebar field type), use the form engine's registry; the editor's own overlay falls through to it:

```ts
import { pluginRegistry } from 'vue-edit-form-inputs';

pluginRegistry.register({ name: 'My input', type: 'my-input', component: MyInputComponent, kind: 'input' });
```

To add a custom section / block / element type, see [Extending](#extending-your-own-blocks).

## Extending: your own blocks

`defineBlock()` adds a section, block or element from one declaration: the option fields (form-engine objects),
the render template for the native renderer (templates for other adapters are optional and fall back to native)
and the insert-modal card. The editor takes `allowed-blocks` / `hidden-blocks` to limit the insert catalog.

```ts
import { defineBlock } from 'vue-block-builder';
import PromoBannerNative from './PromoBanner.native.vue';   // <pb-element :id="id" :element="element"> ... uses useBlock(props)

defineBlock({
    identifier: 'promo-banner',
    title: 'Promo banner',
    defaultData: { title: { en: 'Spring sale' }, tone: 'info' },
    fields: [
        { type: 'text', key: 'title', label: 'Title', multiLang: true },
        { type: 'select', key: 'tone', label: 'Tone', items: { info: 'Info', warning: 'Warning' }, value: 'info' }
    ],
    render: { native: PromoBannerNative }
});
```

```vue
<page-builder mode="edit" :schema="page" :allowed-blocks="['hero', 'promo-banner']" />
```

The full walkthrough, the signature table and the other registration functions: [docs/page-builder/extending.md](docs/page-builder/extending.md).

## Backend hooks

The builder does not assume a backend: where it needs one it calls a function you pass. The REST-style config
(`image-upload.url`, a form's `action-url`) is the built-in default and keeps working.

```vue
<page-builder
  mode="edit" :schema="page"
  :image-upload="{ upload: async (file) => (await api.upload(file)).url, browse: async ({ page, query, path }) => api.listMedia({ page, query, path }) }"
  :resolve-links="async q => (await api.searchPages(q)).map(p => ({ label: p.title, url: `/${p.slug}` }))" />

<page-builder-renderer
  :schema="page"
  :data-source-fetch="(req, { path, locale, ssr }) => api.get(req.url, { locale })"
  :on-form-submit="async payload => api.leads.create(payload.values)" />
```

Image upload and browse, link suggestions, data sources (the language is no longer added to URLs unless
`data-source-locale-param` asks for it) and form submissions: [docs/page-builder/backend-hooks.md](docs/page-builder/backend-hooks.md).

## Host API: integrate and customise the editor

The editor gives the host methods on the ref (`select`, `getSelected`, `insert`, `remove`, `move`, `update`, next to `save`/`undo`/`redo`/`getPage`/`setPage`),
events (`ready`, `select`, `change`, `error`), slots for its chrome (`toolbar-start`, `toolbar-end`, `sidebar-top`, `sidebar-bottom`, `empty-canvas`),
host `commands` (command palette, toolbar button, shortcut) and per-instance `permissions` (`canInsert`, `canRemove`, `canMove`, `canEditStyles`,
`lockedIds`, `readonly`):

```vue
<page-builder
  ref="pb" mode="edit" :schema="page"
  :permissions="{ canEditStyles: false, lockedIds: ['site-header'] }"
  :commands="[{ id: 'add-faq', label: 'Add FAQ', shortcut: 'Mod+Shift+F', run: ctx => ctx.editor.insert('faq') }]"
  @change="({ isDirty }) => unsaved = isDirty">
  <template #toolbar-end="{ editor }"><button @click="editor.save()">Publish</button></template>
</page-builder>
```

Signatures, scope of the slots, error codes and a complete example: [docs/page-builder/host-api.md](docs/page-builder/host-api.md).

## Theme Profiles & Dark Preview

Profiles let one page carry per-theme appearance overrides (any number of
themes — the library is convention-agnostic):

- **Trigger** (per profile): a selector like `body.dark-layout` — on the live
  page the profile auto-activates when the document matches it.
- **Editor preview**: selecting a profile puts its trigger class on the canvas
  frame together with the `pb-theme-preview` marker. Style the simulated page
  context in YOUR project: `.pb-theme-preview.your-class { background: …; }`.
- **Appearance** (per profile, `light`/`dark`/`auto`): a semantic hint — NOT a
  class. It drives the only dark hook the library itself has:
  `[data-pb-appearance="dark"]`. The canvas frame carries the attribute
  automatically; on live pages set it on `<body>` from your theme toggle so
  library visuals (style presets etc.) adapt. The library never references any
  host class name.
- Preset backgrounds are themeable via CSS vars (`--pb-preset-soft-bg`,
  `--pb-preset-mesh-bg`) if you need finer control.

## Feature Switches

Hide modules a project doesn't need — everything defaults to ON; pass explicit
`false` per key:

```vue
<page-builder
    :features="{
        profiles: false,        // Profiles tab + toolbar theme switcher
        seo: false,             // page SEO tab
        'custom-code': false,   // page + element Custom (CSS/JS/classes) tabs
        'export-import': false, // toolbar import/export + modals
        a11y: false,            // contrast + focus-order tools
        history: false,         // undo/redo/history toolbar group
        layers: false,          // layers panel button
        'command-palette': false,
        'data-source': false,   // sections' Data Source tab
        animation: false,       // per-element Animation section
        hover: false, transform: false, position: false, font: false,
        dividers: false,        // sections' Shape Dividers
    }"
/>
```

## Keyboard

All bindings live in `useKeyboardShortcuts.ts` and fire on `window` keydown (capture happens at the page level, guarded so they never hijack native text editing while a form field has focus — see the exception for `Ctrl+S` below). The in-editor help modal (`?`) lists the same table live, grouped the same way:

**General**
- `Delete` / `Backspace` — remove selected element
- `↑` / `↓` — reorder selected element within parent
- `?` / `Shift+/` — open shortcuts help
- `Esc` — close command palette → close shortcuts help → exit fullscreen → deselect

**History**
- `Ctrl+Z` / `Cmd+Z` — undo
- `Ctrl+Shift+Z` or `Ctrl+Y` — redo

**Clipboard** (acts on the selected element)
- `Ctrl+C` — copy
- `Ctrl+X` — cut
- `Ctrl+V` — paste

**Selection**
- `Ctrl+D` — duplicate selected element

**Editor**
- `Ctrl+S` — save (works even while a text field has focus — the one exception to the guard below, since it's the universal "save the page" muscle-memory)
- `Ctrl+K` — toggle command palette

Every Ctrl/Cmd combo above (except `Ctrl+S`) is suppressed while focus is inside an `<input>`/`<textarea>`/`<select>`/`contenteditable` element, so normal text editing (native undo/copy/paste in a field) is never hijacked.

## FAQ

**Q: Can I use my own CSS framework?**
A: Yes. Implement the `UIAdapter` interface (see [docs/page-builder/creating-adapters.md](docs/page-builder/creating-adapters.md)) and pass `<pb-editor adapter="my-css">`. The interface is small (~15 component slots + theme-color tokens function).

**Q: Where do brand colors apply?**
A: Brand kit (`pageBuilderStore.brandKit.colors[5]`) injects CSS variables `--pb-brand-color-1..5` onto `:root` and is consumed by:
- Rendered page content inside `.pb-canvas-frame` and `.pb-render`
- Color picker swatches in the sidebar (custom color palette)
- The Export modal CSS tab

It does **not** affect editor chrome (toolbar, sidebar, layers panel) — those use the chrome adapter's own theme.

**Q: How do I save image uploads?**
A: Pass `imageUpload` prop:
```vue
<pb-editor :image-upload="{ url: '/api/upload', headers: { Authorization: '...' }, fieldName: 'file', responseExtractor: r => r.url }" />
```
Without the prop, the image input runs in URL-only mode (paste/type the URL).

**Q: Can I browse icons in a modal instead of (or alongside) the inline grid?**
A: Pass `icons` prop — mirrors `imageUpload`'s inline/modal duality:
```vue
<pb-editor :icons="{ mode: 'both', catalog: Object.keys(require('bootstrap-icons/font/bootstrap-icons.json')) }" />
```
- `mode`: `'inline'` (grid only), `'modal'` (Browse button + modal only), or `'both'` (default).
- `catalog`: full list of icon names to search — when supplied, REPLACES the library's small curated subset (`iconList.ts`) and disables the curated group headings (an arbitrary full catalog has no library-provided grouping, so it's always browsed via search). Omit to keep the curated/grouped default (~150 hand-picked icons across 10 categories).

**Q: Does it work in SSR?**
A: `<pb-render>` is SSR-safe — no Pinia, no DOM access, all `window`/`document` calls gated by `isBrowser`. `<pb-editor>` is client-only (depends on Pinia + DOM).

**Q: Vue 2 or Vue 3?**
A: Vue 3 only. Pick an adapter: `bootstrap-vue3` (supported), `tailwind-vue3` (experimental) or `native`.

**Q: How big is the bundle?**
A: ~280kb gzipped including all sections + Bootstrap adapter. Tailwind adapter is smaller. Tree-shaking removes unused sections if you cherry-pick imports from the entry points (`./editor`, `./renderer`, `./adapters/*`).

**Q: Can I undo a Section deletion after closing the tab?**
A: Yes, if the host gives the page a stable identity: pass `:page-key="page.id"` (and `:server-updated-at="page.updated_at"`). Autosave then persists the history and a draft to `localStorage` under that key. On next mount, if what is stored is unsaved work (it differs from the loaded `:schema`) and newer than the server copy, a recovery modal asks whether to restore. Without `page-key` nothing is stored and nothing is offered (undo/redo still work in memory).

## Troubleshooting

**Empty canvas / no toolbar buttons render**
- Verify Pinia is registered (`app.use(createPinia())`).
- Verify CSS imported: `import 'vue-block-builder/style.css'`.
- If using Bootstrap adapter: install `bootstrap-vue-next` and register its components.

**Sidebar form inputs not styled**
- Pass `adapter` prop to `<pb-editor>` — this wires both the PB chrome and the EditFormInputs adapter via injection. Without it the EFI adapter falls back to global registry (Bootstrap by default).

**Layers panel empty**
- Layers panel reads `pageStructure` prop. If you're driving the editor via `:structure`, the prop name internally is `pageStructure` — make sure you pass `:structure` (not `:page-structure`) to `<pb-editor>`.

**Image upload returns CORS error**
- Backend must respond with `Access-Control-Allow-Origin: <your-domain>` and `Access-Control-Allow-Headers: authorization, content-type`.
- The plugin sends the file as `multipart/form-data` under the field named by `fieldName` (default: `file`).

**Animation not running in published site**
- Verify the published page wraps content in `.pb-render` (the renderer adds this class automatically).
- Check `prefers-reduced-motion` — if user has it enabled, animations are disabled by design.

**Schema saved but doesn't reload**
- Check that what you POST as `schema` is the array (`payload.schema`), not the wrapper object.
- On next mount, pass it back as `:schema="page.schema"`.

## Migrating Schemas

Schema shape may change across major versions. The store stamps every history entry with `HISTORY_SCHEMA_VERSION`. When you load a schema saved by an older version, the renderer / editor handles backward-compatible additions transparently. Breaking renames are documented in [docs/page-builder/migration.md](docs/page-builder/migration.md).

## Testing

Run from the repository root (this package). The specs live under `src/__tests__/`: `unit/`, `component/`, `meta/` (docs and registry drift guards) and `size/`:

```bash
npm test                                    # the whole suite (Vue 3)
npx vitest run src/__tests__/unit/foo.spec.ts  # a single spec
npm run build                               # vite library build + .d.ts emission
```

## Architecture

- **Composition API only** — no `mixins`; Vue 3 only
- **CSS-adapter-removable** — zero `<b-*>` literals outside Bootstrap adapter
- **SSR-safe Renderer** — `Render.vue` has no drag / DOM access at render time and uses Pinia only when the host has one
- **npm-publishable** — exports map with ESM/CJS entries, bundled declarations in `dist/dts/`
- **Plugin-extensible** — `createPluginRegistry(parent)` overlay isolates editor plugins from host project's

Architecture deep dive: [docs/page-builder/architecture.md](docs/page-builder/architecture.md).

## Further Documentation

The `docs/page-builder/` directory contains detailed reference material:

- [architecture.md](docs/page-builder/architecture.md) — adapter system, plugin registry, schema flow, store responsibilities, SSR-safe Renderer
- [extending.md](docs/page-builder/extending.md) — add your own blocks with `defineBlock()`, per-adapter templates, insert catalog
- [backend-hooks.md](docs/page-builder/backend-hooks.md) — image upload/browse, link picker, data-source fetch, form submission as host functions
- [creating-sections.md](docs/page-builder/creating-sections.md) — register a custom section type end-to-end with a hand-written class
- [data-sections.md](docs/page-builder/data-sections.md) — the universal `link-list`, `comparison` and `table` sections: items and rows, value marks, number and currency formats, data sources, accessibility
- [search-section.md](docs/page-builder/search-section.md) — the universal `search` section: fields, options from an endpoint, URL templates with fallbacks, host hook, custom pickers
- [creating-adapters.md](docs/page-builder/creating-adapters.md) — implement a UIAdapter for any CSS framework
- [schema-reference.md](docs/page-builder/schema-reference.md) — complete schema spec (per-section data.main, animation, responsive)
- [composables-api.md](docs/page-builder/composables-api.md) — full signatures for every public composable
- [events.md](docs/page-builder/events.md) — emit/event surface, store hooks
- [host-api.md](docs/page-builder/host-api.md) — the editor API for hosts: ref methods, events, slots, commands, permissions, a complete example
- [migration.md](docs/page-builder/migration.md) — schema versioning + breaking-change log
- [custom-js.md](docs/page-builder/custom-js.md) — per-element JS snippets (security model, scope, examples)

## License

[MIT](LICENSE) © 2026 ange007
