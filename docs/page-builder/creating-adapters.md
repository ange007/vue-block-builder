# Creating a Custom Adapter

How to add a new CSS-framework adapter to the page builder. The adapter system is dual-layer:

1. **PB chrome adapter** — picks Vue components for editor UI (modal, button, icon, sidebar, etc.)
2. **Render-template map** — picks Vue templates for each section/block/element type, rendered with framework-specific markup

A single `UIAdapter` object combines both.

## Reference: `UIAdapter` interface

Defined in `src/adapters/base/UIAdapter.ts`:

```ts
export interface UIAdapter {
    name: string;
    vueVersion: 2 | 3;
    components: UIAdapterComponents;     // 22 slot names → Vue component or tag string
    templates?: UIAdapterTemplates;      // optional render templates per type
    themeUrl?: string;                   // optional CSS to lazy-load
    directives?: Record<string, string>; // host-app directive name remapping
    install?: (Vue: any) => void;        // optional Vue plugin install hook
    getThemeColorTokens?: () => ThemeColorToken[];
    iconClass?: (name: string) => string;
}
```

`UIAdapterComponents` slot names:

```
button, buttonGroup, card, cardBody, cardText,
dropdown, dropdownItem, dropdownDivider,
icon, modal, sidebar, tabs, tab,
link, tooltip, row, col, container,
avatar, badge, listGroup, listGroupItem,
formCheckbox?, formInput?, collapse?
```

22 required + 3 optional. Each can be a Vue component or an HTML tag string (e.g. `'div'` for native).

## Walkthrough: minimal adapter for "DaisyUI"

DaisyUI is a Tailwind-based component library. Tailwind utility classes are already supported by the existing tailwind adapters; we'll wrap DaisyUI's named components for slots that benefit (modal, dropdown, tabs).

### 1. Create the adapter factory

```ts
// src/adapters/vue3/daisy-vue3.ts
import type { AdapterFactory, UIAdapter, ThemeColorToken } from '../base/UIAdapter';
import { createEmptyTemplates } from '../base/UIAdapter';

// DaisyUI works fine with native HTML for most slots — Tailwind classes do the styling.
// Override only where DaisyUI has a richer JS-bound component (modal, dropdown).

const themeColorTokens: ThemeColorToken[] = [
    { name: 'primary',   cssVar: '--p',  label: 'Primary' },
    { name: 'secondary', cssVar: '--s',  label: 'Secondary' },
    { name: 'accent',    cssVar: '--a',  label: 'Accent' },
    { name: 'neutral',   cssVar: '--n',  label: 'Neutral' },
    { name: 'success',   cssVar: '--su', label: 'Success' },
    { name: 'warning',   cssVar: '--wa', label: 'Warning' },
    { name: 'error',     cssVar: '--er', label: 'Error' }
];

export const createDaisyVue3Adapter: AdapterFactory = (): UIAdapter => ({
    name: 'daisy-vue3',
    vueVersion: 3,
    components: {
        button:          'button',
        buttonGroup:     'div',           // wraps with .join in render template
        card:            'div',
        cardBody:        'div',
        cardText:        'p',
        dropdown:        'details',       // DaisyUI dropdown uses <details>/<summary>
        dropdownItem:    'a',
        dropdownDivider: 'div',
        icon:            'span',          // host project provides icon font
        modal:           'dialog',        // <dialog> + DaisyUI .modal styling
        sidebar:         'aside',
        tabs:            'div',
        tab:             'a',
        link:            'a',
        tooltip:         'div',
        row:             'div',
        col:             'div',
        container:       'div',
        avatar:          'div',
        badge:           'span',
        listGroup:       'ul',
        listGroupItem:   'li'
    },
    templates: createEmptyTemplates(),    // fill in next step
    getThemeColorTokens: () => themeColorTokens,
    iconClass: (name: string) => `daisy-icon-${name}`
});
```

### 2. Wire render templates

The page-builder ships ~24 sections + 10 blocks + 7 elements per adapter. You need a `.vue` template per type. Easiest path: copy from the existing tailwind adapter and adjust class names.

```ts
// continuing daisy-vue3.ts
const adapter = createDaisyVue3Adapter();

// Lazy imports so unused sections tree-shake cleanly
adapter.templates!.sections.render = {
    hero:        () => import('../../sections/render/daisy/Hero.vue'),
    cta:         () => import('../../sections/render/daisy/Cta.vue'),
    // … repeat for all 24 sections
};
adapter.templates!.blocks.render = {
    card:        () => import('../../blocks/render/daisy/Card.vue'),
    'faq-item':  () => import('../../blocks/render/daisy/FaqItem.vue'),
    // …
};
adapter.templates!.elements.render = {
    text:        () => import('../../elements/render/daisy/Text.vue'),
    button:      () => import('../../elements/render/daisy/Button.vue'),
    // …
};
```

For each render template, follow the pattern from `sections/render/tailwind/Hero.vue` — same Vue API, swap utility classes for DaisyUI component classes (`btn btn-primary`, `card`, `hero-content`, etc.).

### 3. Register

```ts
// host project bootstrap
import { registerAdapter } from 'vue-block-builder';
import { createDaisyVue3Adapter } from './adapters/vue3/daisy-vue3';

registerAdapter('daisy-vue3', createDaisyVue3Adapter());
```

### 4. Activate

```vue
<pb-editor adapter="daisy-vue3" :structure="schema" @save="onSave" />
```

You'll also want to wire the matching EFI adapter (form inputs in the sidebar). For Tailwind-based adapters, reuse `tailwind3` from `vue-edit-form-inputs`. Add to `EFI_ADAPTER_MAP` if needed:

```ts
// In your fork of Editor.vue, or via a wrapper that calls setAdapter() before mount
const EFI_ADAPTER_MAP = {
    'daisy-vue3': 'tailwind3'    // DaisyUI is Tailwind-based, reuse Tailwind EFI adapter
};
```

### Which adapter is used where

There are two defaults, on purpose. The editor (and `getAdapter()` with no argument) uses the global registry: `bootstrap-vue3` unless the host calls `setAdapter()`. The renderer uses the adapter provided to its subtree through its `adapter` prop, and `native` when none is given, so a public page needs no UI framework and no registration. A template the chosen adapter lacks falls back to the `native` one (a development build warns once per block).

## Slot reference — what each component slot does

| Slot              | Where used                                  | Example bootstrap-vue3 binding |
|-------------------|---------------------------------------------|--------------------------------|
| `button`          | All toolbar / footer / inline action buttons| `BButton`                      |
| `buttonGroup`     | Toolbar groupings                           | `BButtonGroup`                 |
| `card`            | Insert modal, history dropdown, etc.        | `BCard`                        |
| `cardBody`        | Inside cards                                | `BCardBody`                    |
| `cardText`        | Inside cards                                | `BCardText`                    |
| `dropdown`        | Toolbar dropdowns (history, etc.)           | `BDropdown`                    |
| `dropdownItem`    | Dropdown rows                               | `BDropdownItem`                |
| `dropdownDivider` | Dropdown separators                         | `BDropdownDivider`             |
| `icon`            | All icons across editor — pass `:icon="name"` | `BIcon`                       |
| `modal`           | All modals (Options, Insert, Code, …)       | `BModal`                       |
| `sidebar`         | Sidebar drawer mode                         | `BSidebar`                     |
| `tabs`            | OptionsModal / ElementCodeModal tabs        | `BTabs`                        |
| `tab`             | Individual tab                              | `BTab`                         |
| `link`            | Inline link in modals                       | `BLink`                        |
| `tooltip`         | Toolbar button hover hints                  | `BTooltip` (or directive)      |
| `row` / `col`     | Layout grid                                 | `BRow` / `BCol`                |
| `container`       | Outer layout wrapper                        | `BContainer`                   |
| `avatar`          | User chips in collaboration UI (future)     | `BAvatar`                      |
| `badge`           | Status badges (StatusBar, etc.)             | `BBadge`                       |
| `listGroup`       | History dropdown rows, etc.                 | `BListGroup`                   |
| `listGroupItem`   | Individual list row                         | `BListGroupItem`               |

## Theme color tokens

`getThemeColorTokens()` powers the **color-palette** input in the sidebar. Each token tells the input where to read the live color value, so theme overrides cascade correctly.

```ts
{ name: 'primary', cssVar: '--bs-primary', label: 'Primary' }
```

Resolution at runtime:
1. If `cssVar` is set, read `getComputedStyle(:root).getPropertyValue(cssVar)`.
2. Else if `probeClass` is set, create a temp `<div class="${probeClass}">`, read `getComputedStyle(probe)[probeProp]` (default `color`), remove probe.
3. Both unset → token skipped (warning logged).

When the user picks a theme swatch, the input stores either `var(--bs-primary)` (if `cssVar` known — keeps theme link live) or the resolved hex (snapshot).

## `iconClass()` resolver

Maps logical icon names used by render templates (e.g. `'rocket-takeoff'`, `'people-fill'`, `'arrow-clockwise'`) to the actual CSS class string for your icon set:

```ts
iconClass: (name) => `bi bi-${name}`              // Bootstrap Icons
iconClass: (name) => `i-heroicons-${name}`         // UnoCSS Heroicons preset
iconClass: (name) => `iconify ic--mdi-${name}`     // Iconify Material
```

Render templates use it like:

```vue
<i :class="adapter.iconClass?.('rocket-takeoff') ?? 'rocket-takeoff'"></i>
```

If your adapter doesn't ship icon classes, leave `iconClass` undefined — render templates fall back to the raw name (a no-op without an icon library; users will see no icons).

## `install(Vue)` hook

If your adapter needs to register a Vue plugin (e.g. `app.use(BootstrapVueNext)`), expose it via `install`:

```ts
install(Vue: any) {
    Vue.use(MyVuePlugin);
}
```

The page-builder calls `adapter.install?.(host.Vue)` once during setup. Most adapters can leave this unset — host apps already register their UI library globally.

## Testing your adapter

Adapter tests are component-level. Pattern from `__tests__/component/sections/render.spec.ts`:

```ts
import { mount } from '@vue/test-utils';
import { createDaisyVue3Adapter } from '../../../adapters/vue3/daisy-vue3';
import { setAdapter, getAdapter } from '../../../adapters/registry';

describe('daisy-vue3 adapter', () => {
    beforeEach(() => setAdapter('daisy-vue3'));
    test('exposes name + vueVersion', () => {
        const a = getAdapter();
        expect(a.name).toBe('daisy-vue3');
        expect(a.vueVersion).toBe(3);
    });
    test('renders a hero section', async () => {
        const Hero = (await getAdapter().templates!.sections.render.hero!()) as any;
        const wrapper = mount(Hero.default ?? Hero, { /* props */ });
        expect(wrapper.find('.hero-content').exists()).toBe(true);
    });
});
```

## Common mistakes

- **Mixing components from multiple frameworks** — adapter must be self-consistent. Don't import `BButton` from bootstrap-vue while using Tailwind for everything else.
- **Forgetting render templates** — chrome works but sections render blank. The InsertModal `.preview-svg` is just a thumbnail; the real render template is what users see on the canvas.
- **Hardcoding strings instead of `iconClass`** — render templates lose adapter portability.
- **Skipping `getThemeColorTokens`** — the color-palette input falls back to hardcoded primary/secondary/etc. (Bootstrap defaults), which may not match your theme.
- **Not setting `vueVersion`** — defaults to undefined; some templates branch on this and may render nothing.
