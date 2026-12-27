/**
 * Bundle the declarations into one file per entry point, in the two module flavours.
 *
 * `tsc` writes one `.d.ts` per source file, with extensionless relative imports (`from './adapters'`).
 * That works for a bundler, but a host that type-checks with `moduleResolution: node16`/`nodenext`
 * cannot resolve such imports in an ES module, so every type it needs becomes `any` (publint and
 * @arethetypeswrong/cli report "Internal resolution error"). And a `"type": "module"` package's `.d.ts`
 * is ESM, so a CommonJS host gets "Masquerading as ESM".
 *
 * So: `rollup-plugin-dts` folds the tree into `dist/dts/<entry>.d.ts` (ESM, imports spelled `.js`) and
 * this script writes the `.d.cts` twin of every file (imports spelled `.cjs`) for the `require`
 * condition. The per-file tree (`dist/tsc-out`, input of this script) is deleted: it is not shipped.
 *
 * Run after `tsc -p tsconfig.build.json` and `emit-vue-dts.mjs` (`npm run build:types` does all three).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';
import dts from 'rollup-plugin-dts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tscOut = path.join(root, 'dist', 'tsc-out');
const outDir = path.join(root, 'dist', 'dts');

// Entry name (as in vite.config.lib.ts) -> its declaration in the tsc output.
const ENTRIES = {
  'page-builder': 'index.d.ts',
  editor: 'entries/editor.d.ts',
  renderer: 'entries/renderer.d.ts',
  'register-all': 'entries/register-all.d.ts',
  'adapters/bootstrap-vue3': 'adapters/vue3/bootstrap-vue3.d.ts',
  'adapters/native': 'adapters/base/native.d.ts'
};

if (!fs.existsSync(tscOut)) {
  console.error(`[bundle-types] ${path.relative(root, tscOut)} does not exist - run tsc first`);
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });

const bundle = await rollup({
  input: Object.fromEntries(Object.entries(ENTRIES).map(([name, file]) => [name, path.join(tscOut, file)])),
  // Everything bare (vue, pinia, vue-edit-form-inputs, lodash types...) is the host's: not inlined.
  external: id => !id.startsWith('.') && !path.isAbsolute(id),
  plugins: [dts({ respectExternal: false })],
  onwarn: w => {
    if (w.code !== 'UNRESOLVED_IMPORT' && w.code !== 'EMPTY_BUNDLE') console.warn(`[bundle-types] ${w.message}`);
  }
});

await bundle.write({
  dir: outDir,
  format: 'es',
  entryFileNames: '[name].d.ts',
  chunkFileNames: 'chunks/[name]-[hash].d.ts'
});
await bundle.close();

const walk = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name);

    return e.isDirectory() ? walk(full) : [full];
  });

let count = 0;

for (const file of walk(outDir).filter(f => f.endsWith('.d.ts'))) {
  const text = fs.readFileSync(file, 'utf8');
  // A relative specifier ending in .js names a sibling declaration; for the CJS twin it is .cjs.
  const cjs = text.replace(/(from\s+|import\()\s*(['"])(\.{1,2}\/[^'"]+?)\.js\2/g, '$1$2$3.cjs$2');

  fs.writeFileSync(file.replace(/\.d\.ts$/, '.d.cts'), cjs);
  count++;
}

fs.rmSync(tscOut, { recursive: true, force: true });
console.log(`[bundle-types] ${count} declaration file(s) in dist/dts (+ .d.cts twins)`);
