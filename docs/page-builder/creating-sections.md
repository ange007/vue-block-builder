# Creating a Custom Section

End-to-end walkthrough for adding a new section type to the page builder with a hand-written class.

> Most custom blocks need none of this: [extending.md](./extending.md) shows `defineBlock()`, one declaration
> with the fields and the render template, imported from the package entry. Use this page when the block needs a
> class of its own (a data source, structural children, custom `readClasses()`).

A section needs four pieces:

1. **TypeScript class** — extends `BaseSection`, defines identifier, schema, edit options, child slots
2. **Render templates** — one Vue SFC per supported adapter (bootstrap, tailwind, …)
3. **Preview SVG** — thumbnail shown in the InsertModal
4. **Registration** — `registerPlugin({ name, sections: [MyClass] })` so the builder knows about it

## Example: a "Banner" section

A simple banner with title + dismiss-button + optional CTA.

### 1. TypeScript class

```ts
// src/sections/Banner.ts
import { BaseSection } from 'vue-block-builder';
import type { IChildSlot } from 'vue-block-builder';
// @ts-ignore — Vite asset import
import previewSvg from '../assets/previews/sections/banner.svg';

export default class Banner extends BaseSection {
    static _identifier = 'banner';
    static _canBeInserted = true;

    static getEditTemplate(): Promise<any> | undefined { return undefined; }
    static getRenderTemplate(): Promise<any> | undefined { return undefined; }

    static getIcon():     string  { return 'megaphone'; }
    static getTitle():    string  { return 'Banner'; }
    static getDescription(): string {
        return 'Full-width banner with headline and dismiss button';
    }
    static getCategory(): string  { return 'marketing'; }
    static getKeywords(): string[] {
        return ['banner', 'announcement', 'top-bar', 'promo'];
    }
    static getPreview():  string  { return previewSvg; }

    public canBeInserted(): boolean { return true; }
    public allowsManualChildInsertion(): boolean { return false; }

    /** Children inserted on creation, fixed positions (role-keyed). */
    public getChildSlots(): IChildSlot[] {
        return [
            { role: 'title', identifier: 'header', required: true,
              defaultData: { text: { en: 'Limited offer', uk: 'Limited offer' }, size: 3 } },
            { role: 'cta', identifier: 'button',
              defaultData: { text: { en: 'Claim', uk: 'Activate' }, url: '#', variant: 'primary' } }
        ];
    }

    /** Banner-specific edit options shown in the Settings tab. */
    protected getSectionSpecificOptions(): Record<string, unknown>[] {
        return [
            { type: 'switch', key: 'dismissible', label: 'Allow dismiss', value: true },
            { type: 'select', key: 'position',     label: 'Position',
              items: { top: 'Top', bottom: 'Bottom' }, value: 'top' }
        ];
    }

    /** Defaults applied when Banner is dragged onto the canvas. */
    public getDefaultSchema(): any {
        return {
            data: {
                main: { 'vertical-padding': 'sm', dismissible: true, position: 'top' },
                additional: {
                    style: { 'bg-color': '#f59e0b', 'text-color': '#ffffff' }
                }
            }
        };
    }
}
```

Notes:
- `_identifier` is the schema-level type name. Used by `addByName()`, in JSON schemas, and by the AI prompt.
- `getChildSlots()` populates `items` array on creation. Roles let render templates lookup children by purpose (`element.findChildByRole('title')`) regardless of order.
- `getSectionSpecificOptions()` returns input schemas for fields that show up in the Settings tab. Universal fields (paddings, margins, border, animation, custom CSS) are inherited from `BaseSection.getEditOptionsAdditionalTab()`.
- `getDefaultSchema()` is merged with the host-provided schema on instantiation.

### 2. Render templates (per adapter)

Bootstrap variant:

```vue
<!-- src/sections/render/bootstrap/Banner.vue -->
<template>
  <section
    v-if="visible"
    :class="['pb-banner', `pb-banner--${main.position}`, ...readClasses()]"
    v-bind="readAttrs()"
    :style="readStyles()"
  >
    <div class="container d-flex align-items-center gap-3">
      <component :is="titleEl?.getRenderTemplate()" :element="titleEl" />
      <component :is="ctaEl?.getRenderTemplate()" :element="ctaEl" />
      <button
        v-if="main.dismissible && !dismissed"
        type="button"
        class="btn-close ms-auto"
        @click="dismissed = true"
      />
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue';
import { useBlock, blockProps } from 'vue-block-builder';

export default defineComponent({
    name: 'PbBannerSection',
    props: blockProps,
    setup(props) {
        const block = useBlock(props);
        const dismissed = ref(false);
        const titleEl = computed(() => block.element.value?.findChildByRole?.('title'));
        const ctaEl   = computed(() => block.element.value?.findChildByRole?.('cta'));
        const visible = computed(() => !dismissed.value);
        const main    = computed(() => (block.element.value?.getMainData() ?? {}) as any);

        return {
            ...block,
            dismissed, titleEl, ctaEl, visible, main
        };
    }
});
</script>
```

Tailwind variant: same structure, swap classes for utility-first equivalents (`flex items-center gap-3`, `bg-amber-500 text-white`, etc.).

### 3. Preview SVG

Drop a 320x180 SVG at `src/assets/previews/sections/banner.svg`. Used by InsertModal in the section picker.

### 4. Register

In your host project's bootstrap (or in `src/sections/index.ts` if contributing upstream):

```ts
import { registerPlugin } from 'vue-block-builder';
import Banner from './sections/Banner';

registerPlugin({ name: 'my-pack', sections: [Banner] });
```

`registerPlugin(plugin: PBPlugin)` registers the block classes of `plugin.elements`, `plugin.sections` and `plugin.blocks`.
A section with `static _canBeInserted = true` is offered in the InsertModal's "Sections" tab. (`registerSection(identifier, adapterName, mode, template)`
is a different function: it puts a render TEMPLATE into an adapter's map, see [extending.md](./extending.md).)

If you ship a custom adapter, also wire your render template:

```ts
import { registerSection } from 'vue-block-builder';
import bannerTemplate from './sections/render/my-css/Banner.vue';

registerSection('banner', 'my-css', 'render', () => bannerTemplate);   // adapter registered under the name "my-css"
```

### 5. Use it

After registration, the section appears in the InsertModal. Its schema can also be inserted via the Import modal:

```json
[
  {
    "identifier": "banner",
    "data": {
      "main": { "dismissible": true, "position": "top" },
      "additional": { "style": { "bg-color": "#f59e0b", "text-color": "#fff" } }
    }
  }
]
```

## Block vs Element vs Section

| Type       | Base class       | Insertable at root? | Has `items`?       | Use case                              |
|------------|------------------|---------------------|--------------------|---------------------------------------|
| Section    | `BaseSection`    | Yes                 | Yes (blocks/elements) | Top-level page chunks (Hero, CTA)     |
| Block      | `BaseElement`    | No                  | Optional           | Repeatable children (FaqItem, Card)   |
| Element    | `BaseElement`    | No                  | Yes (column only)  | Primitive (Text, Button, Image)       |

Blocks go in `plugin.blocks` and elements in `plugin.elements` of `registerPlugin()`. Same shape as sections — just different insert-target.

## Per-section edit-form contract

The Settings sidebar reads:
- `getEditOptionsMainTab()` → main data fields
- `getEditOptionsAdditionalTab()` → style / paddings / margins / border / animation
- `getEditOptionsCustomTab()` → custom CSS / class
- `getEditOptionsDataSourceTab()` → returns `[]` unless `getDataSourceConfig()` is overridden

Override `usedEditOptionsAdditionalSections()` to limit which additional tabs appear:

```ts
public usedEditOptionsAdditionalSections(): string[] {
    return ['paddings', 'margins', 'animation']; // skip style + border
}
```

## Sections with dynamic data

For sections that fetch data at render time (e.g. blog list pulling posts from an API), implement `getDataSourceConfig()`:

```ts
import type { IDataSourceConfig } from 'vue-block-builder';

public getDataSourceConfig(): IDataSourceConfig | null {
    return {
        description: 'Expected: { items: [{ title, slug, summary, cover }] }',
        sample: { items: [{ title: 'First post', slug: 'first', summary: '…' }] }
    };
}
```

This adds a "Data Source" tab in the sidebar with URL + path inputs, and, for `mode: 'items'` (or a config that lists `itemFields`), a field mapping (source field -> item field, see backend-hooks.md). At render time, fetch via `useDataSource` composable (or your own hook) and render fetched items.

## Testing your section

Add a spec under `src/__tests__/unit/sections/` or `__tests__/component/sections/`. Patterns to copy from existing:
- `__tests__/unit/sections/hero-options.spec.ts` — schema-shape assertions
- `__tests__/component/sections/render.spec.ts` — render-template smoke tests across adapters

Minimum: assert your `_identifier` is unique, `getDefaultSchema()` returns valid shape, `getChildSlots()` roles are non-empty.

## Common mistakes

- **Forgetting `static _identifier`** — section won't register.
- **Using `mixins`** — package is composition-API only. All shared logic goes through composables / class inheritance.
- **Hardcoding `<b-button>` / `<button class="btn">` in render templates** — breaks adapter portability. Use `useBlock`'s exposed UI helpers or `:is="ui.button"` pattern.
- **Importing the Composition API from `'vue-demi'`** — import it from `'vue'`; `vue-demi` is not a dependency of this package.
- **Mutating `getAllData()` return value directly** — bypasses reactivity. Use `setData()` / `setMetaField()`.
