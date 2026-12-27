/**
 * The consumer smoke: the package as a stranger's Vue 3 project gets it.
 *
 * `npm run smoke:consumer` packs the package (building it first when dist/ is missing), then in a
 * scratch directory outside the repository:
 *
 *  1. RENDERER ONLY - a fresh Vite + Vue 3 project that installs the tarball and nothing else (no
 *     vue-edit-form-inputs, vue-i18n, bootstrap-vue-next, vuedraggable, vue-codemirror). It loads
 *     `vue-block-builder/renderer` in plain Node as ES module and as CommonJS, builds a client bundle
 *     (renderer + `vue-block-builder/style.css`; its size is printed), builds an SSR bundle and
 *     renders a page with `renderToString`. Any missing dependency fails here, the way it fails
 *     for the first host that installs the package.
 *  2. EDITOR - the same, with vue-edit-form-inputs from npm (the editor's peer, at this repository's
 *     devDependency range), plus the other editor peers, and a client build that imports the editor.
 *     Skipped with `--no-editor`.
 *
 * Flags: `--no-editor`, `--editor-only`, `--tarball <file>` (test a tarball you already have instead of
 * packing), `--with <spec>` (an extra install argument, repeatable; for measuring an older tarball
 * that still needs the form library), `--allow-extra-deps` (do not fail when a dependency the renderer
 * must not need was installed), `--keep` (keep the scratch directory), `--no-build`.
 * Env: `SMOKE_TMPDIR` (parent of the scratch directory, default the OS temp dir), `SMOKE_OFFLINE=1`
 * (npm `--offline`: install only from the npm cache).
 *
 * Needs the npm registry (vue, vite, @vitejs/plugin-vue, and for the editor case vuedraggable,
 * vue-codemirror, bootstrap-vue-next), or a warm npm cache with `SMOKE_OFFLINE=1`. When the registry
 * cannot be reached the smoke prints SKIPPED and exits 0 - unless `CI` is set, where it fails: a
 * release gate must not pass by not running.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

const argv = process.argv.slice(2);
const flag = name => argv.includes(name);
const values = name => argv.flatMap((a, i) => (a === name ? [argv[i + 1]] : []));

const options = {
  editor: !flag('--no-editor'),
  renderer: !flag('--editor-only'),
  keep: flag('--keep'),
  build: !flag('--no-build'),
  allowExtraDeps: flag('--allow-extra-deps'),
  tarball: values('--tarball')[0],
  extra: values('--with'),
  offline: process.env.SMOKE_OFFLINE === '1'
};

const log = msg => console.log(`[smoke] ${msg}`);
// Run through `npm run`, npm exports this repository's own config (.npmrc `legacy-peer-deps=true`) as
// npm_config_* variables to the child; a stranger's install has no such setting, so the smoke undoes it
// (with it on, a dependency's required peer - pinia's @vue/devtools-api - is not installed).
const CHILD_ENV = { ...process.env, npm_config_legacy_peer_deps: 'false' };
const sh = (cmd, args, cwd, extra = {}) =>
  execFileSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: CHILD_ENV,
    ...extra
  });

class NetworkError extends Error {}

const installArgs = [
  'install',
  '--no-audit',
  '--no-fund',
  '--loglevel=error',
  options.offline ? '--offline' : '--prefer-offline'
];

function install(cwd, specs) {
  try {
    sh(npm, [...installArgs, ...specs], cwd);
  } catch (e) {
    const text = `${e.stderr ?? ''}${e.stdout ?? ''}`;

    if (/ENOTFOUND|EAI_AGAIN|ETIMEDOUT|ECONNREFUSED|ECONNRESET|ENETUNREACH|ENOTCACHED|offline/i.test(text)) {
      throw new NetworkError(text.trim().split('\n').slice(0, 3).join(' | '));
    }

    throw new Error(`npm install failed in ${cwd}:\n${text}`);
  }
}

function pack(dir, dest) {
  // `npm pack` runs `prepare`/`prepack` whatever --ignore-scripts says only for lifecycle scripts we do
  // not define here; the JSON report is what starts at the first "[" on a line of its own.
  const out = sh(npm, ['pack', '--ignore-scripts', '--json', '--pack-destination', dest], dir);
  const [report] = JSON.parse(out.slice(out.search(/^\[$/m)));

  return path.join(dest, report.filename);
}

const gzipSize = file => zlib.gzipSync(fs.readFileSync(file)).length;
const kb = n => `${(n / 1024).toFixed(1)} KB`;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name);

    return e.isDirectory() ? walk(full) : [full];
  });
}

function write(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
}

const VITE_CONFIG = `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    logLevel: 'warn',
    build: { target: 'esnext', outDir: process.env.OUT_DIR || 'dist', emptyOutDir: true, rollupOptions: { input: process.env.ENTRY || 'src/client.js' } },
    ssr: { noExternal: process.env.BUNDLE_LIB ? ['vue-block-builder'] : [] },
});
`;

// The page a host would render: two built-in sections with their neutral default content.
const PAGE = `export const page = [{ identifier: 'hero' }, { identifier: 'faq' }];\n`;

function consumerPackage(name, dependencies) {
  return JSON.stringify(
    {
      name,
      private: true,
      version: '0.0.0',
      type: 'module',
      dependencies,
      devDependencies: { vite: '^6.0.0', '@vitejs/plugin-vue': '^5.2.0' }
    },
    null,
    2
  );
}

function vite(dir, env) {
  return sh(npx, ['--no-install', 'vite', 'build', ...(env.SSR ? ['--ssr', env.ENTRY] : [])], dir, {
    env: { ...CHILD_ENV, ...env }
  });
}

function assertHtml(html, where) {
  const problems = [];

  if (!/<div class="pb-render[^"]*"/.test(html)) problems.push('no .pb-render root');
  if ((html.match(/<section\b/g) ?? []).length < 2)
    problems.push('fewer than 2 <section> elements: the sections did not draw');
  if (/<B[A-Z]/.test(html)) problems.push('a literal <B...> component tag reached the HTML');
  if (html.includes('[object Promise]')) problems.push('[object Promise] in the HTML');

  if (problems.length) {
    throw new Error(`${where}: ${problems.join('; ')}\n${html.slice(0, 400)}`);
  }

  log(`${where}: ${html.length} bytes of HTML, ${(html.match(/<section\b/g) ?? []).length} sections drawn`);
}

function clientSizes(dir, outDir) {
  const files = walk(path.join(dir, outDir));
  const sum = ext =>
    files
      .filter(f => f.endsWith(ext))
      .reduce((a, f) => ({ raw: a.raw + fs.statSync(f).size, gz: a.gz + gzipSize(f) }), { raw: 0, gz: 0 });
  const js = sum('.js');
  const css = sum('.css');

  log(
    `client bundle (${outDir}): JS ${js.raw} B raw / ${js.gz} B gzip (${kb(js.raw)} / ${kb(js.gz)}), CSS ${css.raw} B raw / ${css.gz} B gzip`
  );

  return { js, css };
}

const FORBIDDEN_FOR_RENDERER = [
  'vue-edit-form-inputs',
  'vue-i18n',
  'bootstrap-vue-next',
  'bootstrap',
  'vuedraggable',
  'vue-codemirror',
  'sortablejs'
];

async function rendererCase(base, tarball) {
  const dir = path.join(base, 'renderer-only');

  log('--- renderer only: a fresh Vite + Vue 3 app with the tarball and nothing else');
  write(dir, {
    'package.json': consumerPackage('smoke-renderer', { vue: '^3.5.0', 'vue-block-builder': `file:${tarball}` }),
    'vite.config.js': VITE_CONFIG,
    'src/page.js': PAGE,
    'src/client.js': `import { createApp } from 'vue';
import Renderer from 'vue-block-builder/renderer';
import 'vue-block-builder/style.css';
import { page } from './page.js';

createApp(Renderer, { schema: page }).mount('#app');
`,
    'src/ssr.js': `import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import Renderer from 'vue-block-builder/renderer';
import { page } from './page.js';

console.log(await renderToString(createSSRApp(Renderer, { schema: page })));
`,
    'esm.mjs': `import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import Renderer from 'vue-block-builder/renderer';
import { page } from './src/page.js';

console.log(await renderToString(createSSRApp(Renderer, { schema: page })));
`,
    'cjs.cjs': `const { createSSRApp } = require('vue');
const { renderToString } = require('vue/server-renderer');
const Renderer = require('vue-block-builder/renderer');

renderToString(createSSRApp(Renderer.default || Renderer, { schema: [{ identifier: 'hero' }, { identifier: 'faq' }] })).then(html => console.log(html));
`
  });

  const specs = options.extra;

  install(dir, specs);

  const installed = FORBIDDEN_FOR_RENDERER.filter(p => fs.existsSync(path.join(dir, 'node_modules', p)));

  if (installed.length) {
    const msg = `the renderer-only app got ${installed.join(', ')} installed: the package pulls it in for a page that only renders`;

    if (!options.allowExtraDeps) throw new Error(msg);
    log(`WARNING (allowed): ${msg}`);
  } else {
    log(`none of ${FORBIDDEN_FOR_RENDERER.join(', ')} was installed`);
  }

  log(
    `installed top-level packages: ${fs.readdirSync(path.join(dir, 'node_modules')).filter(n => !n.startsWith('.') && !n.startsWith('@')).length}, pinia ${fs.existsSync(path.join(dir, 'node_modules', 'pinia')) ? 'present (a dependency of the package)' : 'absent'}`
  );

  assertHtml(sh('node', ['esm.mjs'], dir), 'Node ESM import of vue-block-builder/renderer + renderToString');
  if (!flag('--no-cjs'))
    assertHtml(sh('node', ['cjs.cjs'], dir), 'Node CJS require of vue-block-builder/renderer + renderToString');

  vite(dir, { ENTRY: 'src/client.js', OUT_DIR: 'dist' });
  const sizes = clientSizes(dir, 'dist');

  vite(dir, { SSR: '1', ENTRY: 'src/ssr.js', OUT_DIR: 'dist-ssr', BUNDLE_LIB: '1' });
  assertHtml(sh('node', ['dist-ssr/ssr.js'], dir), 'Vite SSR build (library bundled) + renderToString');

  return sizes;
}

async function editorCase(base, tarball) {
  const dir = path.join(base, 'editor');

  const efiRange = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).devDependencies[
    'vue-edit-form-inputs'
  ];

  log(`--- editor: the tarball + vue-edit-form-inputs@${efiRange} + the editor peers`);
  write(dir, {
    'package.json': consumerPackage('smoke-editor', {
      vue: '^3.5.0',
      pinia: '^3.0.0',
      'vue-block-builder': `file:${tarball}`,
      'vue-edit-form-inputs': efiRange,
      'bootstrap-vue-next': '^1.2.0',
      bootstrap: '^5.3.0',
      'bootstrap-icons': '^1.11.0',
      vuedraggable: '^4.1.0',
      'vue-codemirror': '^6.0.0',
      codemirror: '^6.0.0'
    }),
    'vite.config.js': VITE_CONFIG,
    // The setup the README's "Install the editor" section shows.
    'src/client.js': `import { createApp } from 'vue';
import { createPinia } from 'pinia';
import * as bootstrapVueNext from 'bootstrap-vue-next';
import { PageBuilderEditor } from 'vue-block-builder';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css';
import 'vue-edit-form-inputs/adapters/bootstrap-vue3';
import 'vue-edit-form-inputs/style.css';
import 'vue-block-builder/style.css';

const app = createApp(PageBuilderEditor, { schema: [], settings: {}, adapter: 'bootstrap-vue3' });

app.use(createPinia());
app.use(bootstrapVueNext.createBootstrap());
for (const [name, component] of Object.entries(bootstrapVueNext)) {
    if (/^B[A-Z]/.test(name) && component && typeof component === 'object') app.component(name, component);
}
app.mount('#app');
`,
    'esm.mjs': `const root = await import('vue-block-builder');
for (const name of ['PageBuilder', 'PageBuilderEditor', 'PageBuilderRenderer']) {
    if (!(name in root)) throw new Error('vue-block-builder has no export ' + name);
}
const editor = await import('vue-block-builder/editor');
if (!editor.default) throw new Error('vue-block-builder/editor has no default export');
for (const sub of ['native', 'bootstrap-vue3']) {
    const adapter = await import('vue-block-builder/adapters/' + sub);
    if (!Object.keys(adapter).some(k => /^create.*Adapter$/.test(k))) throw new Error('adapters/' + sub + ' has no adapter factory');
}
console.log('vue-block-builder: ' + Object.keys(root).length + ' exports');
`
  });

  install(dir, []);

  const out = sh('node', ['esm.mjs'], dir);

  log(`Node ESM, root + /editor: ${out.trim()}`);
  vite(dir, { ENTRY: 'src/client.js', OUT_DIR: 'dist' });
  clientSizes(dir, 'dist');
}

async function main() {
  if (!options.tarball && options.build && !fs.existsSync(path.join(root, 'dist', 'dts', 'page-builder.d.ts'))) {
    log('dist/ is missing: npm run build');
    sh(npm, ['run', 'build'], root);
  }

  const parent = process.env.SMOKE_TMPDIR || os.tmpdir();
  const base = fs.mkdtempSync(path.join(parent, 'tmp-vbb-consumer-smoke-'));
  let failed = false;

  try {
    const tarball = options.tarball ? path.resolve(options.tarball) : pack(root, base);

    log(
      `${options.tarball ? 'using' : 'packed'} ${path.basename(tarball)} (${kb(fs.statSync(tarball).size)}); scratch ${base}`
    );

    if (options.renderer) await rendererCase(base, tarball);

    if (options.editor) await editorCase(base, tarball);

    log('OK');
  } catch (e) {
    if (e instanceof NetworkError) {
      const line = `SKIPPED: the npm registry cannot be reached (${e.message}). Set SMOKE_OFFLINE=1 with a warm npm cache, or run with network.`;

      if (process.env.CI) {
        console.error(`[smoke] FAILED (CI): ${line}`);
        failed = true;
      } else {
        log(line);
      }
    } else {
      console.error(`[smoke] FAILED: ${e.message}`);
      failed = true;
    }
  } finally {
    if (options.keep) {
      log(`kept ${base}`);
    } else {
      fs.rmSync(base, { recursive: true, force: true });
    }
  }

  process.exit(failed ? 1 : 0);
}

await main();
