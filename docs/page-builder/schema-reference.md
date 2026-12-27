# Schema Reference

Authoritative spec for the page-builder JSON schema. Use this when:
- Persisting / loading pages
- Writing the AI prompt for schema generation
- Building a backend importer/exporter
- Migrating between schema versions

## Top-level shape

```json
[
  {
    "id": "uuid-or-string",
    "identifier": "hero",
    "data": {
      "main": { /* section-specific main fields */ },
      "additional": {
        "style":     { /* bg, text color, image, gradient, overlay */ },
        "paddings":  { /* top/right/bottom/left in px */ },
        "margins":   { /* top/right/bottom/left in px */ },
        "border":    { /* style, color, width, radius-tl/-tr/-bl/-br */ },
        "animation": { /* type, trigger, duration, delay */ },
        "responsive": { "tablet": {}, "mobile": {} }
      },
      "custom": {
        "style": "/* free-form CSS string */",
        "class": "extra-class-1 extra-class-2"
      },
      "responsive": { "tablet": {}, "mobile": {} }
    },
    "meta": { "name": "Custom layer name" },
    "items": [ /* nested children */ ]
  }
]
```

### Field definitions

| Field          | Type      | Required | Notes                                                |
|----------------|-----------|----------|------------------------------------------------------|
| `id`           | string    | no       | Auto-generated on import; preserved on save          |
| `identifier`   | string    | yes      | Registered type name. See [identifier list](#identifier-list) |
| `data.main`    | object    | no       | Section-specific main fields                         |
| `data.additional` | object | no       | Universal style/spacing/animation                    |
| `data.custom`  | object    | no       | Free-form CSS + class injection                      |
| `data.responsive` | object | no       | Per-device overrides at section level                |
| `meta.name`    | string    | no       | Custom layer-tree label (max 64 chars)               |
| `items`        | array     | no       | Children (sections/blocks/elements)                  |

`data.responsive.{device}` and `data.{main,additional}.responsive.{device}` both exist — the renderer reads both, with the inner (per-bucket) overrides taking precedence.

## Text direction (`dir`)

The direction is not part of the saved page; it is a renderer prop, `dir` on `<page-builder-renderer>`
(`vue-block-builder/renderer`): `'ltr'`, `'rtl'` or `'auto'`, set as the `dir` attribute on the renderer's root.

- Omitted, it follows the page language: the host i18n's locale, else `<html lang>`. `ar`, `he`, `fa` and `ur`
  (also `ar-EG`, `he_IL`, ...) give `rtl`. Any other language sets no attribute, so the page keeps the direction
  of the host page around it, as before.
- A host with its own rule (a per-page setting, a user choice) passes `dir`, which wins over the language.
- Layout that depends on the reading direction uses logical properties in every render set (`inset-inline-*`,
  `margin-inline-*`, `text-align: start/end`; `tw-start-*`, `tw-ms-*`, `tw-text-start` in the Tailwind set), and
  the glyphs that point somewhere (the slider's previous and next arrows, the arrow after a feature link) are
  mirrored under `[dir=rtl]`. The margin and padding fields of a block stay physical: they say "left" and
  "right" and mean it.
- The editor's own `rtl` prop and page setting still switch the canvas; the same CSS applies there.

## `data.additional.style`

```jsonc
{
  "bg-color":           "#hex",          // background-color; or "var(--pb-role-surface-alt)", a colour role
  "text-color":         "#hex",          // color; same, no text colour set: a role background brings its paired ink
  "bg-gradient": {                       // background gradient (optional)
    "type":   "linear",                  // linear | radial
    "angle":  135,                       // degrees (linear)
    "stops": [
      { "color": "#hex", "position": 0 },
      { "color": "#hex", "position": 100 }
    ]
  },
  "bg-image":           "https://…",     // background-image URL
  "bg-size":            "cover",         // cover | contain | auto
  "bg-position":        "center",        // center | top | bottom | left | right
  "bg-overlay-color":   "#hex",          // overlay tint
  "bg-overlay-opacity": 50,              // 0-100 (percent)
  "bg-overlay-blur":    0                // px
}
```

## `data.additional.paddings` / `margins`

```jsonc
{
  "top":    "n",   // string, px (range 0-200)
  "right":  "n",
  "bottom": "n",
  "left":   "n"
}
```

Numeric values stored as strings to support empty-string ("inherit") states. Renderer parses to `${n}px`.

## `data.additional.border`

```jsonc
{
  "style":      "none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset",
  "color":      "#hex",
  "size":       "n",        // border-width in px
  "radius-tl":  "n",        // border-top-left-radius in px
  "radius-tr":  "n",
  "radius-bl":  "n",
  "radius-br":  "n"
}
```

## `data.additional.animation`

```jsonc
{
  "type":     "fade|slide-up|slide-down|slide-left|slide-right|zoom|",
  "trigger":  "load|scroll",
  "duration": 600,    // ms (0-5000)
  "delay":    0       // ms (0-5000)
}
```

Empty `type` means no animation. `trigger: load` runs on first paint; `trigger: scroll` waits for IntersectionObserver to detect viewport entry. CSS `prefers-reduced-motion: reduce` disables all animations regardless of schema.

## `data.custom`

```jsonc
{
  "style": "/* raw CSS string, parsed and merged into inline style */",
  "class": "my-class another-class"
}
```

`custom.style` accepts any CSS declaration list. Parsed via regex `(\w[-\w]+)\s*:\s*([^;]+);` and merged into the element's inline `style` object.

`custom.class` is added to the root element of a **section** in every render set (native, Bootstrap, Tailwind, and the server-rendered HTML), and to the editor's wrapper around it. It is reduced to safe class tokens first: whitespace-separated names made of letters, digits, `_`, `-` and `:` `/` `.` `%` that start with a letter, `_` or `-`; anything else (quotes, `<`, `=`, `(`, a leading digit) is dropped, so it cannot add an attribute. On a heading element `custom.class` is that heading's own class, a separate value from its section's.

## `data.responsive` cascade

Stored at two levels. Same semantics, different scope:

- `data.main.responsive.{device}` — overrides for fields inside `main`
- `data.additional.{bucket}.responsive.{device}` — overrides for fields inside that bucket
- `data.responsive.{device}` — section-level override

Cascade order (read right to left, last wins):
```
desktop value → tablet override → mobile override
```

So a field with `desktop: '40'`, `tablet: '20'`, `mobile: undefined` resolves to:
- desktop: `40`
- tablet:  `20`
- mobile:  `20` (inherited from tablet)

`resolveAllData()` in `core/resolveAllData.ts` handles the cascade for renderer reads.

## `meta`

```jsonc
{
  "name":   "Hero — Black Friday",   // overrides class title in layer tree
  "locked": false,                    // reserved (UI not yet wired)
  "hidden": false                     // reserved (UI not yet wired)
}
```

`meta.name` does not affect rendering — it only changes the label shown in `<pb-layers-panel>`.

## `items`

Nested children. Each child is itself a schema object with the same shape. The valid `identifier` of a child depends on the parent's type:

| Parent type     | Allowed children identifiers                                       |
|-----------------|--------------------------------------------------------------------|
| Section: `hero` | (children inserted via `getChildSlots()` only; not user-managed)   |
| Section: `cta`  | (children inserted via `getChildSlots()` only)                     |
| Section: `faq`  | `faq-item`                                                         |
| Section: `cards`/`cards-row`/`vertical-cards` | `card`, `icon-card`, `price-card`     |
| Section: `slider` | `slide-item`                                                     |
| Section: `team` | `team-member`                                                      |
| Section: `testimonial` | `testimonial-item`                                          |
| Section: `timeline` | `timeline-item`                                                |
| Section: `footer` | `footer-column`                                                  |
| Section: `blog-list` | `blog-post`                                                   |
| Section: `price` | `price-card`                                                      |
| Section: `gallery` | (children inserted via items array of image schemas)            |
| Section: `section` | `column` (any element/block inside columns)                     |
| Element: `column` | any element / block                                              |

## Identifier list

### Sections (24)

| Identifier        | Title             | Category    | Has child blocks? |
|-------------------|-------------------|-------------|-------------------|
| `about`           | About             | content     | no                |
| `announcement-bar`| Announcement Bar  | header      | no                |
| `blog-list`       | Blog List         | content     | yes (blog-post)   |
| `cards`           | Cards Grid        | layout      | yes (card, icon-card) |
| `cards-row`       | Cards Row         | layout      | yes (card, icon-card) |
| `comparison`      | Comparison        | content     | no (columns and rows in data) |
| `contacts`        | Contacts          | contact     | no                |
| `cta`             | CTA               | conversion  | no                |
| `faq`             | FAQ               | content     | yes (faq-item)    |
| `features`        | Features          | content     | yes (icon-card)   |
| `footer`          | Footer            | footer      | yes (footer-column) |
| `form`            | Form              | conversion  | no (fields in data) |
| `gallery`         | Gallery           | media       | no (images in data) |
| `global-section`  | Global section    | content     | no (a reference, see below) |
| `hero`            | Hero              | header      | (slot-managed)    |
| `link-list`       | Link list         | content     | no (links in data) |
| `logo-cloud`      | Logo Cloud        | content     | no (logos in data)|
| `newsletter`      | Newsletter        | conversion  | no                |
| `search`          | Search            | marketing   | no (fields in data) |
| `price`           | Pricing           | conversion  | yes (price-card)  |
| `section`         | Generic Section   | layout      | yes (column)      |
| `section-card`    | Section Card      | layout      | yes               |
| `slider`          | Slider            | media       | yes (slide-item)  |
| `statistics`      | Statistics        | content     | no                |
| `table`           | Table             | content     | no (columns and rows in data) |
| `team`            | Team              | content     | yes (team-member) |
| `testimonial`     | Testimonial       | content     | yes (testimonial-item) |
| `timeline`        | Timeline          | content     | yes (timeline-item) |
| `vertical-cards`  | Vertical Cards    | layout      | yes (card)        |

### Blocks (10) — go inside section `items`

| Identifier         | Goes inside                      |
|--------------------|----------------------------------|
| `blog-post`        | `blog-list`                      |
| `card`             | `cards`, `cards-row`, `vertical-cards` |
| `faq-item`         | `faq`                            |
| `footer-column`    | `footer`                         |
| `icon-card`        | `cards`, `cards-row`, `features` |
| `price-card`       | `price`, `cards`                 |
| `slide-item`       | `slider`                         |
| `team-member`      | `team`                           |
| `testimonial-item` | `testimonial`                    |
| `timeline-item`    | `timeline`                       |

### Elements (7) — primitive children

| Identifier | Description                              | Container? |
|------------|------------------------------------------|------------|
| `badge`    | Small label                              | no         |
| `button`   | CTA button (text + url + variant)        | no         |
| `column`   | Layout column (size, content alignment)  | yes        |
| `header`   | h1-h6 heading                            | no         |
| `image`    | Single image (URL + alt + sizes)         | no         |

Image `data.main`: `src` and `alt` are a string or `{ "en": "...", "uk": "..." }` (page language, then the fallback
language; an empty entry counts as missing); `decorative: true` renders `alt=""`, and so does an image with no alt
(the editor outlines one that is not decorative); `width` / `height` are the author's size,
`natural-width` / `natural-height` (numbers or per-language objects) are the picture's own size, written by the editor;
`loading` (`lazy` default, `eager`), `fetchpriority` (`high` / `low`; automatic: the first image of the first section
or hero is eager and high). Header `data.main.tag` (`h1`-`h6`, `p`) is the HTML tag; empty follows `size`.
| `raw`      | Free-form HTML                           | no         |
| `text`     | Paragraph text                           | no         |

Video `data.main`: `url` (YouTube, Vimeo or a direct file), `ratio` (`16x9` default, `4x3`, `1x1`), `title` (names the
play button and the player for screen readers; empty falls back to "Video"), `poster` (an image address shown until
the video is played; without it YouTube shows its own thumbnail and Vimeo a plain dark box). YouTube and Vimeo are drawn
as a button, and the iframe is created on click (see "Consent for embeds" in backend-hooks.md).

## `settings.brand` (profiles, palette, colour roles)

```jsonc
{
  "activeProfileId": "default",
  "profiles": [{
    "id": "default", "name": "Default", "trigger": null, "appearance": "light",
    "palette": {
      "colors": ["#hex", "#hex", "#hex", "#hex", "#hex"],   // positional; write --pb-brand-color-N; 1..3 also seed primary, secondary, accent
      "roles":  { "primary": "#hex", "surface": "#hex" },    // optional: primary, secondary, accent, success, warning, danger,
                                                              // surface, surface-alt, text, text-muted, border, on-primary;
                                                              // only roles the author set; hex, rgb(a) or hsl(a) values only
      "fonts":  { "heading": "Literata", "body": "Source Sans 3" },
      "radius": "lg"                                          // none | sm | md | lg
    }
  }]
}
```

A page without `roles` is valid and renders unchanged. The variables written and how a profile overrides the roles
are in [theming.md](theming.md).

## Global section references

A page can hold a **reference** to a section stored once and shared by many pages (a footer, a banner):

```json
{ "identifier": "global-section", "data": { "main": { "ref": "footer" } } }
```

- `ref` is the key (slug) the host stores the global under. The node has no content of its own, no children and no
  style: the look is the global's.
- It sits at the top level of the page, like any section. The renderer draws the nodes the host supplies for that key
  in its place (the `global-sections` prop, see backend-hooks.md, "Global sections"), with no wrapper of its own.
- A key the host does not supply draws nothing on a public page (the editor shows a placeholder).
- A reference **inside** a global is not expanded: a global is one level deep, so a cycle cannot happen.
- Pages that hold no reference are untouched. The node is additive: an older library build keeps it as an unknown
  placeholder and saves it back unchanged.

## Per-section `data.main` quick reference

Each section class declares its main fields via `getEditOptionsMainTab()`. Common fields:

| Identifier        | Notable `data.main` fields                                              |
|-------------------|-------------------------------------------------------------------------|
| `hero`            | (slot-managed: title, subtitle, image, primary-button, secondary-button); `image-position`, `content-align`, `content-max-width`, `overlay-opacity`, `vertical-padding` |
| `cta`             | `title`, `description`, `primary-button`, `secondary-button`            |
| `features`        | `title`, `subtitle` (cards in `items`)                                  |
| `contacts`        | `title`, `address`, `phone`, `email`, `map-url`, `json-ld`, `json-ld-type`, `json-ld-name`, `json-ld-url` |
| `newsletter`      | `title`, `description`, `button-text`, `action-url`                     |
| `footer`          | `copyright` (footer-columns in `items`)                                 |
| `announcement-bar`| `text`, `url`, `dismissible`                                            |
| `statistics`      | `items: [{label, value}, ...]`                                          |
| `gallery`         | `items: [{url, alt}, ...]`                                              |
| `form`            | `fields: [...]`, `submitLabel`, `action`, `successMessage`              |
| `global-section`  | `ref`: the key of the global section it stands for                      |

For exhaustive per-section main fields, inspect each section class's `getEditOptionsMainTab()` method (e.g. `src/sections/Hero.ts`) — the input schemas there are the source of truth.

## Versioning

Every history entry is stamped with `HISTORY_SCHEMA_VERSION` (constant in `usePageBuilderStore.ts`). The current version is the one in the live codebase. Schemas saved by older versions remain readable via these guarantees:

- **Adding a field is non-breaking** — older schemas just omit it; renderer applies defaults.
- **Renaming or removing a field IS breaking** — bumps `HISTORY_SCHEMA_VERSION` and is documented in [migration.md](./migration.md).

When a host app loads a schema saved by an older version, history-recovery and the renderer apply defaults automatically. No manual migration needed.

## The contract as types, a validator and a JSON Schema

The format above is also machine-readable, from one source (`src/core/pageSchema.ts`):

- **Types**: `PageDocument` (the saved page: an array of nodes), `PageNode`, `PageNodeData`, `PageSettings`,
  `PageSavePayload`, exported from `vue-block-builder`.
- **`validatePage(doc, { registry? })`**: pure (no DOM, no Vue state), returns
  `{ valid, errors: [{ path, message }], warnings: [{ path, message }] }`. `path` is a JSON Pointer into the
  document (`/1/items/0/identifier`). Errors are structure problems: a node that is not an object, a missing or
  empty `identifier`, `items` that is not an array, a `v` that is not an integer of 1 or more. **Warnings** are an
  `identifier` that the given `registry` (an array, a `Set` or a predicate) does not know, and a repeated `id`. The
  builder keeps an unknown node as an inert placeholder and saves it back unchanged, so a page with one is still
  valid. Without a `registry`, identifiers are not checked.

  ```ts
  import { validatePage, getRegisteredBlocks } from 'vue-block-builder';

  const known = new Set(getRegisteredBlocks().map(b => b._identifier));
  const { valid, errors, warnings } = validatePage(page, { registry: known });
  ```
- **`vue-block-builder/page.schema.json`**: the same contract as JSON Schema (draft 2020-12), for a backend in
  PHP, Python, Go or anything else: `import schema from 'vue-block-builder/page.schema.json'`, or read
  `node_modules/vue-block-builder/page.schema.json`. The root is the page (an array of nodes);
  `#/$defs/settings` and `#/$defs/savePayload` describe the page settings and what the editor hands the host on
  save. Unknown keys are allowed everywhere (a newer library may add fields), identifiers are not enumerated (a
  page may carry blocks of a library the reader does not have), and `v` (the per-node schema version: an integer
  of 1 or more, absent = 1) is accepted. `npm run schema:emit` regenerates it; a spec fails when it is stale.

The schema checks the frame of a node, not the fields inside `data.main`: those belong to the block and are
described by the block's own fields (see [creating-sections](./creating-sections.md)).
