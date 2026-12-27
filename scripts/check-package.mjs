/**
 * The tarball check: every path the `exports` map (and `main`/`module`/`types`/`style`) promises is
 * in the package `npm pack` would publish, and the package lints clean with `publint --strict` and
 * `@arethetypeswrong/cli` (types resolve for ESM and CJS consumers under node16 and bundler
 * resolution; the legacy node10 resolution is ignored - the package has subpath exports, which node10
 * cannot see, and its `types` field serves the root).
 *
 * A subpath whose file is missing is found by the first host that imports it, as "Missing
 * specifier" or a module-not-found at build time - after the release. Run after `npm run build`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

// `npm pack` runs the `prepare` script whatever `--ignore-scripts` says, and that script prints to
// the same stdout - the JSON report is what starts at the first "[" on a line of its own.
const stdout = execFileSync(npm, ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8' });
const [report] = JSON.parse(stdout.slice(stdout.search(/^\[$/m)));
const packed = new Set(report.files.map(f => f.path));

const targets = new Map();
const collect = (subpath, value) => {
  if (typeof value === 'string') {
    targets.set(`${subpath} -> ${value}`, value);
  } else if (value && typeof value === 'object') {
    for (const [condition, inner] of Object.entries(value)) {
      collect(`${subpath} [${condition}]`, inner);
    }
  }
};

for (const [subpath, value] of Object.entries(pkg.exports ?? {})) {
  collect(subpath, value);
}

for (const field of ['main', 'module', 'types', 'style']) {
  if (pkg[field]) {
    targets.set(`"${field}" -> ${pkg[field]}`, pkg[field]);
  }
}

const missing = [];

for (const [label, target] of targets) {
  const rel = target.replace(/^\.\//, '');

  if (rel.includes('*')) {
    // A pattern subpath: at least one packed file has to match it.
    const re = new RegExp(
      `^${rel
        .split('*')
        .map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('.+')}$`
    );

    if (![...packed].some(p => re.test(p))) {
      missing.push(label);
    }
  } else if (!packed.has(rel)) {
    missing.push(label);
  }
}

// Nothing of the source tree, the tests or local working files may ship.
const stray = [...packed].filter(
  p => !/^(dist\/|README\.md$|LICENSE$|CHANGELOG\.md$|package\.json$|page\.schema\.json$)/.test(p)
);

console.log(
  `[check-package] ${report.name}@${report.version}: ${report.entryCount} files, ${targets.size} export targets`
);

if (missing.length || stray.length) {
  missing.forEach(m => console.error(`  missing from the tarball: ${m}`));
  stray.forEach(s => console.error(`  not meant to ship: ${s}`));
  process.exit(1);
}

console.log('[check-package] every export target is in the tarball, nothing else ships');

// The linters read the same tarball. `--no-install`: they are devDependencies, never fetched here.
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const lint = (label, args) => {
  try {
    execFileSync(npx, ['--no-install', ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    console.log(`[check-package] ${label}: clean`);
  } catch (e) {
    console.error(`[check-package] ${label} failed:
${e.stdout ?? ''}${e.stderr ?? ''}`);
    process.exit(1);
  }
};

lint('publint --strict', ['publint', '--strict']);
lint('attw (node16 + bundler)', ['attw', '--pack', '.', '--profile', 'node16', '--exclude-entrypoints', 'style.css']);
