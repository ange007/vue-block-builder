# Theming: the brand kit and its colour roles

A page's brand lives in `settings.brand`, as a list of **profiles** (a light one, a dark one, ...). Each profile has a
`palette`:

```jsonc
{
  "id": "default",
  "name": "Default",
  "palette": {
    "colors": ["#7c3917", "#5b8a72", "#3d7652", "#d69a2d", "#c1433d"],   // legacy, positional
    "roles": { "primary": "#7c3917", "surface": "#fffaf0" },             // optional, only what the author set
    "fonts": { "heading": "Literata", "body": "Source Sans 3" },
    "radius": "lg"
  }
}
```

`roles` is optional and additive: a page saved without it renders exactly as before.

## Roles

| Role | Meaning | Default (light) | Derived from a legacy `colors` array |
|---|---|---|---|
| `primary` | brand colour: buttons, links | `#0d6efd` | colour 1 |
| `secondary` | second brand colour | `#6c757d` | colour 2 |
| `accent` | highlights | `#0dcaf0` | colour 3 |
| `success`, `warning`, `danger` | state colours | `#198754`, `#ffc107`, `#dc3545` | none |
| `surface` | page and section background | `#ffffff` | none |
| `surface-alt` | alternate band, cards | `#f8f9fa` | none |
| `text`, `text-muted` | body and secondary text | `#212529`, `#6c757d` | none |
| `border` | rules and outlines | `#dee2e6` | none |
| `on-primary` | text on `primary` | readable ink for the resolved `primary` | none |

Colours 4 and 5 have no role; they stay `--pb-brand-color-4` and `--pb-brand-color-5`. A dark profile (its
`appearance` is `dark`) starts from the neutral dark values of `[data-pb-appearance="dark"]` for `surface`,
`surface-alt`, `text`, `text-muted` and `border`.
Resolution: defaults, then the legacy positions, then `roles`. `resolveBrandRoles(palette, appearance)` does it
(`src/utils/brandRoles.ts`).

## Custom properties

| Variable | Written | Read by |
|---|---|---|
| `--pb-brand-color-1..5`, `--pb-brand-font-heading`, `--pb-brand-font-body`, `--pb-brand-radius` | always, as before | the render CSS, the host |
| `--pb-color-<role>` (`primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `surface`, `surface-alt`, `text`, `text-muted`, `border`, `on-primary`) and `--pb-color-muted` (= `text-muted`) | **only for roles in `palette.roles`**; `on-primary` also next to an explicit `primary` | the Tailwind and native adapters (`primary`, `success`, `danger`, `warning`, `muted`), the host's CSS |
| `--pb-role-<role>` | always, every role resolved | a colour field that picked a role |
| `--pb-font-heading`, `--pb-font-body` | with the fonts | free for the host's CSS (mirrors the `--pb-brand-font-*`) |

Why two role families: a host themes the page through its own `--pb-color-primary`, `--pb-color-border`, ... (see C5
in the gap analysis). A value the library derived must never replace that, so a page without explicit roles writes
no `--pb-color-*` at all. A role the author set does, and is the new way to theme a page from the editor.
`--pb-role-*` is separate so that a colour that points at a role always resolves, set or not.

`--pb-radius` is **not** written: `_data-list.scss` already reads it with its own meaning. The radius stays
`--pb-brand-radius` and the host's `--pb-radius-sm|md|lg`.

## In the editor

The Brand tab lists the roles after the five colours. A role left empty stays derived and is not stored; filling
one writes it into the profile's `palette.roles` (and the flat `brand.role-<name>` mirror, like `color1..5`). Clearing
it removes it again. Colour fields of the Style tab (background, text) offer the roles next to the brand colours; a
pick is stored as `var(--pb-role-<name>)`. A section on `primary` takes `on-primary` as its text colour, on `surface` or
`surface-alt` it takes `text`, unless the author sets one.

## Checking a page

`checkPage(schema, { brandColors, brandRoles })` reads a role reference (`var(--pb-role-surface)`,
`var(--pb-color-primary, #0d6efd)`) as the value the role has: pass `resolveBrandRoles(profile.palette)`.
Without `brandRoles` the library defaults above apply.
