# Contributing

## Setup

Development needs Node 22:

```bash
npm ci
```

## Before a pull request

```bash
npm run format    # Prettier, writes the files
npm run verify    # format:check + lint + typecheck + tests + docs check + build + package check
```

`npm run verify` is what CI runs. While working, run only the specs of what you changed
(`npx vitest run --config vitest.config.ts <path>`), and `verify` at the end.

## Code conventions

- **Components use the Options API**: `<script lang="ts">` with `defineComponent({ props, emits, inject, provide, data,
  computed, watch, methods, ... })`. No `<script setup>` (ESLint `vue/component-api-style` enforces it).
- **`setup()` is only a bridge to composables**: it calls `use*` functions and returns what they expose. No logic, event
  handlers or derived values in it; those are `computed` / `methods` / `watch`.
- **A composable (`use*`) only when** it is used by two or more components, **or** it is a self-contained piece with its
  own state and watchers that would bloat a component (roughly 100+ lines). Anything else stays in the component.
- **Pure functions** (no reactivity) go to `src/utils/` as plain functions, not composables.
- **Comments** only explain _why_ something non-obvious is done (a framework quirk, an SSR constraint, a saved-schema
  contract). Do not restate the code, do not write history ("used to", task ids).
- Formatting is Prettier's (`npm run format`); ESLint checks code quality only.

## Constraints

- **Saved page schemas are a compatibility contract.** Pages authored with an older version live in host databases: a
  section or block whose props you rename or restructure must keep reading the old shape. Migrate, don't redefine.
- **The render-only entry stays SSR-safe and editor-free.** Public pages import `vue-block-builder/renderer`; it must
  not reach `src/editor/`, `src/views/editor/` or the editor-only packages (`vue-codemirror`, `vuedraggable`,
  `vue-edit-form-inputs`). `src/__tests__/meta/renderer-import-graph.spec.ts` checks this; load editor-only pieces
  lazily behind an editor-mode check.
- **Stay brand-neutral.** The look belongs to the page schema and the host's tokens, not to the library's CSS.
- **ESM only** in browser code: never `require()`.

## Adding things

- **A section, block or element**: see [docs/page-builder/creating-sections.md](docs/page-builder/creating-sections.md)
  and [docs/page-builder/extending.md](docs/page-builder/extending.md).
- **A UI adapter**: see [docs/page-builder/creating-adapters.md](docs/page-builder/creating-adapters.md).

Add a line to `CHANGELOG.md` for any change a user would notice.
