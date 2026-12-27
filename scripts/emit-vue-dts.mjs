/**
 * Give every `.vue` file the published declarations import a declaration of its own.
 *
 * `tsc` does not read single-file components, so `dist/tsc-out/index.d.ts` says
 * `export { default as PageBuilderRenderer } from './views/Render.vue'` and there is nothing at
 * that path: a host's type check resolved it only if the host happened to declare `*.vue` itself.
 * TypeScript looks for `Render.vue.d.ts` next to the import, so that is what this writes - the
 * same component type `src/shims-vue.d.ts` gives the source.
 *
 * Run after `tsc -p tsconfig.build.json` (`npm run build:types` does both).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const typesDir = path.join(root, 'dist', 'tsc-out');

const SHIM = [
  "import type { DefineComponent } from 'vue';",
  '',
  'declare const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;',
  '',
  'export default component;',
  ''
].join('\n');

const walk = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);

    return entry.isDirectory() ? walk(full) : [full];
  });

if (!fs.existsSync(typesDir)) {
  console.error(`[emit-vue-dts] ${path.relative(root, typesDir)} does not exist - run tsc first`);
  process.exit(1);
}

let written = 0;

for (const file of walk(typesDir).filter(f => f.endsWith('.d.ts'))) {
  const text = fs.readFileSync(file, 'utf8');

  for (const match of text.matchAll(/(?:from\s+|import\()\s*['"](\.{1,2}\/[^'"]+\.vue)['"]/g)) {
    const target = path.resolve(path.dirname(file), `${match[1]}.d.ts`);

    if (!fs.existsSync(target)) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, SHIM);
      written++;
    }
  }
}

console.log(`[emit-vue-dts] ${written} component declaration(s) written`);
