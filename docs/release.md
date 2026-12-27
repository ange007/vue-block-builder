# Releasing vue-block-builder to the public npm registry

`vue-block-builder` is published, unscoped, to the **public npm registry** (npmjs.org) under the MIT
licence (`LICENSE`, `"license": "MIT"`). The owner runs `npm publish` (or pushes the release tag, see
below); nothing in this repository publishes by itself on a push to a branch. `publishConfig` in
package.json is `{ "access": "public" }`, so a first publish of the unscoped name is public without a
flag, and there is no private-registry setting left.

## What the package is

| Subpath | What it is |
|---|---|
| `vue-block-builder` | the full barrel: `PageBuilder`, editor, renderer, adapters, registry, composables |
| `vue-block-builder/renderer` | the render-only component for public pages - registers the built-in blocks itself, draws with the native adapter by default, no editor code, SSR-safe |
| `vue-block-builder/editor` | the editor component alone |
| `vue-block-builder/register-all` | side effect only: registers every built-in element, section and block (for a schema walk without any component) |
| `vue-block-builder/adapters/{bootstrap-vue3,native}` | one adapter factory each |
| `vue-block-builder/style.css` | the library's CSS (import once) |
| `vue-block-builder/themes/{default,bootstrap,tailwind}.css` | the optional token themes |

Vue 3 only (the Vue 2.7 line was removed in 0.3.0).
One build, in two module formats: ES modules `.mjs` and CommonJS `.cjs` (the chunks too - the package
is `"type": "module"`, so a plain `.js` would be ESM), and the declarations bundled per entry in
`dist/dts/` (`.d.ts` for `import`, `.d.cts` for `require`; `scripts/bundle-types.mjs`).

### Dependencies

| Kind | Package | Why |
|---|---|---|
| peer (required) | `vue` `^3.3.0` | everything |
| dependency | `uuid`, `pinia` | `pinia` is a dependency, not a peer, because the renderer imports it (to use the host's Pinia when there is one) and a page that only renders must install nothing but `vue`. An app with its own Pinia in the range `^2 \|\| ^3 \|\| ^4` shares one copy |
| optional peer | `vue-edit-form-inputs` `^0.4.0` | the editor's sidebar forms; the renderer does not import it |
| optional peer | `vuedraggable` `^4.1.0`, `vue-codemirror` `^5 \|\| ^6` | the editor only |
| optional peer | `bootstrap-vue-next` `^1.2.0` | the editor's chrome and the `bootstrap-vue3` adapter (the host registers its components) |
| optional peer | `vue-i18n` `^9 \|\| ^10 \|\| ^11` | the host's `$t` / `$i18n`; without it the built-in English texts are used |
| bundled | `lodash-es` (devDependency) | bundled into `dist/` by the library build (only the functions used), so the package has no lodash dependency |

### vue-edit-form-inputs (EFI)

EFI is a separate package, released FIRST, and an **optional peer** of the builder (needed by the editor
only). The builder and the application must share one copy of it: EFI keeps a plugin registry the
editor writes into. The peer range names the unscoped package: `"vue-edit-form-inputs": "^0.4.0"`.

In this repository:

- `devDependencies` installs it from npm (`^0.4.0`), so the tests and the editor case of
  `npm run smoke:consumer` run against the published package.
- the renderer never needs it: the two things the render path used from EFI (`InputBuilder` in the
  built-in elements, `gradientToCss`) are local (`src/schema/FieldBuilder.ts`, `src/schema/gradient.ts`).

## Before the first publish (once)

- The npm account that publishes owns the name `vue-block-builder` (check it is free, `npm view
  vue-block-builder`; `npm login` happens on the owner's machine, never in this repository).
- 2FA on the account; `npm publish` asks for the one-time code. For the tag workflow, the repository
  secret `NPM_TOKEN` (an automation or granular token with publish rights to this package).

## Release procedure

1. The branch is green: `npm run verify` (lint, types, the Vue 3 suite, the docs check, the build and
   the declarations, the tarball check with `publint --strict` and `@arethetypeswrong/cli`) and
   `npm run smoke:consumer` (the packed tarball in a scratch Vite + Vue 3 app: renderer only, SSR
   `renderToString`, then the editor with EFI from npm). The `ci` workflow runs both.
2. Pick the version (SemVer; 0.x: a minor bump may break). Move the `[Unreleased]` section of
   CHANGELOG.md under `## [x.y.z] - YYYY-MM-DD`, set `"version"` in package.json, run
   `npm install --package-lock-only`, commit `release: x.y.z`.
3. Look at what would ship: `npm pack --dry-run` (the `files` list is `dist`, README, LICENSE, CHANGELOG;
   `npm run check:package` fails on anything else).
4. Publish, from a clean checkout of the release commit, on the owner's machine:

   ```bash
   npm publish --access public
   ```

   `prepublishOnly` runs `npm run verify` first. For a pre-release use a dist-tag so `latest` does not
   move: `npm publish --access public --tag next`.
   **Provenance** (optional): `--provenance` needs a supported CI provider with an OIDC token, so it
   works from the `release` workflow, not from a laptop. The workflow does exactly this on a tag:
   `git tag vx.y.z && git push origin main vx.y.z` -> it checks that the tag matches package.json, runs
   `npm run verify` (through `prepublishOnly`) and the consumer smoke, and runs
   `npm publish --access public --provenance` with `NPM_TOKEN`.
5. After it is on the registry, install it the way a stranger does, in an empty directory, and check
   the quick start in the README: `npm create vite@latest t -- --template vue && cd t && npm i
   vue-block-builder`, then the renderer snippet.
6. Tag the release (`git tag vx.y.z && git push origin vx.y.z` if the workflow did not) and, in each
   application, bump the dependency range, `npm install`, build, run its page-builder e2e specs.

A published version cannot be replaced. A broken one is deprecated (`npm deprecate vue-block-builder@x.y.z
"reason"`) and fixed in the next patch; `npm unpublish` is only possible within 72 hours and only when no
other package depends on it.

## The consumer smoke (`npm run smoke:consumer`)

`scripts/consumer-smoke.mjs` packs the package (building it when `dist/` is missing) and, in a scratch
directory outside the repository (`SMOKE_TMPDIR` to choose its parent), builds two Vite + Vue 3 apps:

1. **Renderer only**: installs the tarball and nothing else, asserts that none of `vue-edit-form-inputs`,
   `vue-i18n`, `bootstrap-vue-next`, `bootstrap`, `vuedraggable`, `vue-codemirror` got installed, loads
   `vue-block-builder/renderer` in plain Node as ES module and as CommonJS and renders a page with
   `renderToString`, builds a client bundle (renderer + `style.css`) and prints its size, builds an SSR
   bundle and renders again.
2. **Editor**: the same plus `vue-edit-form-inputs` from npm (the version this repository's
   devDependency pins), the editor's other peers and the Bootstrap packages, set up as the README shows; loads the root and `/editor` in
   Node and builds a client bundle that imports the editor.

It needs the npm registry (vue, vite, and the editor peers). `SMOKE_OFFLINE=1` installs from a warm npm
cache only. When the registry cannot be reached it prints `SKIPPED` and exits 0, except when `CI` is set,
where it fails (a release gate must not pass by not running). Flags: `--no-editor`, `--editor-only`,
`--tarball <file>`, `--keep`; see the header of the script.

## Switching an app that aliases the source

An app that aliases the builder's **source** (`vite.config.ts`: `vue-block-builder`,
`/renderer`, `/register-*` -> `../components/vue-block-builder/src/...`, plus a `file:` dependency
and a TypeScript shim) switches like this: install `vue-block-builder` and
`vue-edit-form-inputs` from npm, delete the source aliases and the three `register-*` imports (the
renderer registers itself), delete the `any` shim for `vue-block-builder/*` (the package carries types),
import `vue-block-builder/style.css` once, build, and run its e2e specs. Its public pages
draw with the native adapter by default now; to keep the Bootstrap look pass
`adapter="bootstrap-vue3"` (see CHANGELOG).
