# Extending the builder: your own blocks

Any project can add sections, blocks and elements to `vue-block-builder` without touching the library.
One declaration, `defineBlock()`, builds and registers the class the builder needs, and takes the
render template for the native renderer (plus optional ones for other adapters). Everything on this page
is imported from the package entry, `vue-block-builder`:

```ts
import { defineBlock, blockProps, useBlock } from 'vue-block-builder';
```

A render-only host (a public site that never loads the editor) imports the same three names from
`vue-block-builder/renderer`.

The example on this page is exercised by the test suite:
`src/__tests__/unit/public-api/example/` (the block), `unit/public-api/define-block.spec.ts`
(registers, appears in the insert catalog, edits through its option fields) and
`component/custom-block-ssr.spec.ts` (renders on the server with the native renderer).

## A complete example: a promo banner

### 1. The render template

A render template is a Vue component with two props, `id` and `element` (`blockProps`). `useBlock()`
returns the helpers it reads the page data with. Wrap the output in `<pb-element>`: it is what makes the
block selectable in the editor and is a plain pass-through on a public page. It is registered for you.

```vue
<!-- PromoBanner.native.vue -->
<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-promo-banner', `pb-promo-banner--${getData('main.tone', 'info')}`, ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <p class="pb-promo-banner__title">{{ getMultiLangData('main.title', '') }}</p>
      <a v-if="getData('main.button-url', '')" :href="safeUrl(getData('main.button-url', ''))">
        {{ getMultiLangData('main.button-text', 'Learn more') }}
      </a>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from 'vue-block-builder';

export default defineComponent({
    name: 'PromoBannerNative',
    props: blockProps,
    setup(props) {
        return { ...useBlock(props) };
    }
});
</script>
```

What `useBlock()` gives the template: `getData(path, default)`, `getMultiLangData(path, default)` (picks the
page's language for `{ en, uk }` values), `safeHtml()` for `v-html` (always sanitised), `safeUrl()` for
`href`/`src`, `readClasses()`, `readStyles()`, `readAttrs()` (the section's own settings: padding, background,
anchor, animation), `itemList` / `structuralChildren` for children, `getChild(role)` for fixed child slots.

### 2. The declaration

```ts
// promo-banner.ts - import it once, before the page is parsed (the module registers the block)
import { defineBlock } from 'vue-block-builder';
import PromoBannerNative from './PromoBanner.native.vue';

export const PromoBanner = defineBlock({
    identifier: 'promo-banner',
    category: 'section',
    title: 'Promo banner',
    description: 'A one-line promotion with a link',
    icon: 'megaphone',
    group: 'marketing',
    keywords: ['promo', 'offer', 'announcement'],
    defaultData: {
        'title': { en: 'Spring sale: 20% off' },
        'tone': 'info',
        'button-text': { en: 'Shop now' },
        'button-url': '/sale'
    },
    fields: [
        { type: 'text', key: 'title', label: 'Title', multiLang: true },
        { type: 'select', key: 'tone', label: 'Tone', items: { info: 'Info', warning: 'Warning' }, value: 'info' },
        { type: 'text', key: 'button-text', label: 'Button text', multiLang: true },
        { type: 'text', key: 'button-url', label: 'Link' }
    ],
    render: { native: PromoBannerNative }
});
```

### 3. Use it

The block is now in the insert modal (Sections tab, group "marketing"), it has its fields in the Settings
tab next to the section's common settings (size, padding, preset, anchor, hide-on), and a page can hold it:

```json
[{ "identifier": "promo-banner", "data": { "main": { "title": { "en": "Big news" }, "tone": "warning" } } }]
```

```vue
<page-builder-renderer :schema="page" />   <!-- draws it with the native template, SSR included -->
```

Import the module in every bundle that parses the page: the editor page and the public page. A block that
is not registered when the page is parsed is kept as an inert placeholder and saved back unchanged (the
editor shows the unreadable-blocks banner), so a missing import never loses content.

## `defineBlock(def)`

Returns the registrable class. Registers it unless `register: false` (then pass it yourself:
`registerPlugin({ name: 'my-pack', sections: [PromoBanner] })`).

| Field | Type | Meaning |
|-------|------|---------|
| `identifier` | `string` | Unique id, and the `identifier` of the node in the page JSON. Required. |
| `category` | `'section' \| 'block' \| 'element'` | Default `section`. A section is full width and offered in the Sections tab and gets the common section settings; a block is a child of a composed section; an element is a leaf. |
| `title` | `string \| (t) => string` | Insert card title. `t` is the builder's translator. Required. |
| `description`, `icon`, `preview`, `keywords`, `group` | | Insert modal card: text, Bootstrap-icons name, thumbnail URL, search keywords, sub-category (`marketing`, `content`, `social-proof`, `commerce`, `media`, `footer`, or your own). |
| `fields` | `BlockField[] \| ({ t, element }) => BlockField[]` | The Settings tab, see below. |
| `defaultData` | object | Initial `data.main`. Deep-merged under what a page says. |
| `childSlots` | `IChildSlot[]` | Fixed children created with the block (`{ role, identifier, defaultData }`). |
| `dataSource` | `IDataSourceConfig` | Sections only. Turns on the Data Source tab (URL, JSON path, sample, field mapping) and tells the builder how to apply the answer: `{ mode: 'items', childIdentifier, sample, description }` makes one child per row, `mode: 'single'` merges an object into `data.main`, `mode: 'custom'` calls your `apply(element, data)`. The render template calls `useDataSource(() => props.element)` after `useBlock(props)`. See "A block with a data source" below. |
| `acceptsChildren` | `boolean` | The user can insert children into it. Default `false`. |
| `insertable` | `boolean` | Offered in the catalog. Default `true` (ignored for `block`). |
| `canBeInsertedInto` | `(parent) => boolean` | Limit where it can be dropped. |
| `variants` | `Record<string, ISectionVariant>` | Design presets, extra cards in the insert modal. |
| `render` | `BlockTemplates` | Required, see below. |
| `edit` | `BlockTemplates` | Optional template for the editor canvas; defaults to `render`. |
| `register` | `boolean` | Default `true`. |

### Option fields are EFI schema objects

`fields` takes the objects of the form engine, [vue-edit-form-inputs](https://github.com/ange007/vue-edit-form-inputs):
`{ type, key, label, value?, items?, options?, rules?, multiLang? }`. `type` is any input the engine knows
(`text`, `editor` (rich text), `select`, `switch`, `spin-number`, `color-palette`, `image`, `icon-picker`,
`compact-list` with nested `inputs`, ...) or one you registered with the engine's plugin registry.
`key` is the name inside `data.main`: the sidebar writes the edited value there and your template reads it
with `getData('main.<key>')`. Add `multiLang: true` for text that has one value per language. You do not need
to know more about the engine than its field objects; this is the only coupling to it.

A function receives `{ t, element }` when the labels or items depend on the language or on the current data.

### Templates per adapter

```ts
render: PromoBanner               // one component for every adapter, or
render: { native: A, 'bootstrap-vue3': B, 'tailwind-vue3': C, 'my-ui-kit': D }
```

`native` is required in a map. The others are optional: an adapter without its own entry draws the native
template (in a development build a warning names the block and the adapter, once). That is the same fallback
every built-in block uses. The public renderer draws with `native` unless the host passes `adapter="bootstrap-vue3"`
(or `"tailwind-vue3"`, or an adapter object) to `<page-builder-renderer>`, so a block written for `native` alone
is complete for a public site. Any key of the map matches the `name` of an adapter object, so a custom adapter
can have templates too.

To replace a template of an existing block (yours or built-in) for one adapter:
`overrideTemplate('sections', 'render', 'promo-banner', 'native', template)`.

## Limiting the insert catalog per editor

`<PageBuilder mode="edit">` (and `<PageBuilderEditor>`) take two props. They affect only what is OFFERED in the
insert modal and the command palette; blocks already on the page keep rendering and editing.

```vue
<page-builder mode="edit" :schema="page"
              :allowed-blocks="['hero', 'cta', 'promo-banner']" />   <!-- only these -->
<page-builder mode="edit" :schema="page"
              :hidden-blocks="['blog-list', 'form']" />              <!-- everything but these -->
```

Without them the catalog is the full one (the built-ins plus everything you registered). The list is read
live, so changing the prop takes effect without a remount; `hiddenBlocks` is applied after `allowedBlocks`.

## A block with a data source

```ts
// Public page bundle: everything comes from the render-only entry, the editor is not imported.
import { defineBlock, blockProps, useBlock, useDataSource } from 'vue-block-builder/renderer';

const TariffNative = defineComponent({
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    useDataSource(() => props.element);   // fetches through the page's data-source-fetch, SSR included

    return { ...block };
  },
  template: `<pb-element :id="id" :element="element"><p>{{ getData('main.name') }}: {{ getData('main.price') }}</p></pb-element>`
});

defineBlock({
  identifier: 'tariff',
  title: 'Tariff',
  render: TariffNative,
  dataSource: { mode: 'single', description: 'One tariff: name and price.', sample: { name: 'Basic', price: '450' } }
});
```

The page author fills the URL (and the JSON path) in the block's Data Source tab; the request goes through the
host's `data-source-fetch` like every built-in section's (docs/page-builder/backend-hooks.md). For rows, use
`mode: 'items'` with the `childIdentifier` of a block you defined with `category: 'block'`, and draw
`structuralChildren` in the template. `vue-block-builder/renderer` exports `defineBlock`, `blockProps`, `useBlock`,
`useDataSource`, `registerPlugin` and `getRegisteredBlock`; the same names are on the main entry for the editor
bundle.

## The other registration functions (exact signatures)

```ts
registerPlugin(plugin: PBPlugin): void
// PBPlugin = { name, version?, elements?, sections?, blocks?, variants?, install? }
// elements/sections/blocks are arrays of block classes: what defineBlock returns, or a class of your own.

registerVariants(identifier: string, variants: Record<string, ISectionVariant>): void

registerAdapter(adapter: UIAdapter): void           // by adapter.name; takes the adapter OBJECT
setAdapter(name: string): void

// Template maps of an adapter that is registered with the global registry:
registerSection(identifier, adapterName, mode: 'render' | 'edit', template): void
registerBlock(identifier, adapterName, mode, template): void
registerElement(identifier, adapterName, mode, template): void
overrideTemplate(scope: 'sections' | 'blocks' | 'elements', mode, identifier, adapterName, template): void
```

`registerSection/registerBlock/registerElement` put a TEMPLATE into an adapter's map; they do not register a
block. Registering a block is `defineBlock()` or `registerPlugin()`. (Older versions of the docs said
`registerSection(MyClass)`; that was never the signature.) Registering an input plugin is not a builder call:
use the form engine's registry, `pluginRegistry.register({ name, type, component, kind: 'input' })` from
`vue-edit-form-inputs`; the editor's own overlay falls through to it.

## Hand-written classes

`defineBlock()` covers sections, blocks and elements with data fields. A block that needs more (a data source,
structural children managed in the sidebar, a custom `readClasses()`) extends a base class, which the package
now exports: `BaseSection`, `BaseElement`, `BaseSchemaElement`. See [creating-sections.md](./creating-sections.md);
register the class with `registerPlugin({ sections: [MyClass] })`.

## Migration notes

- `import BaseSection from '../core/BaseSection'` (the old docs) only worked inside this repository; use
  `import { BaseSection } from 'vue-block-builder'`.
- Nothing changes for existing hosts: the built-ins register as before and the new props default to "everything".
