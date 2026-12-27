import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Drift guard between the README's identifier lists (sections, blocks, elements) and the registry.
// Each README list is delimited by `<!-- registry:start -->` / `<!-- registry:end -->` under its
// `### <Kind> (N)` heading; the source of truth is the identifier each class registers under, i.e. its
// `static _identifier` — see `src/core/PluginRegistry.ts`:
// `const id = block._identifier ?? block.getIdentifier?.();`.
// The lists drifted more than once (`feature-row` and `step-item`, then `steps`, `feature-rows`,
// `pricing-table` and `video` were shipped in source but undocumented); this spec fails as soon as a list
// or the count in its heading diverges again.

const ROOT = path.resolve(__dirname, '../../../');
// Registered as the fallback for an identifier nobody knows; never authored, so not documented as one.
const NOT_AUTHORED = ['__unknown'];

function readmeList(title: string): { ids: string[]; count: number } {
  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const match = readme.match(
    new RegExp(
      `###\\s*${title} \\((\\d+)\\)[^\\n]*\\n<!--\\s*registry:start\\s*-->([\\s\\S]*?)<!--\\s*registry:end\\s*-->`
    )
  );

  if (!match) {
    throw new Error(
      `README.md is missing the \`<!-- registry:start -->\` / \`<!-- registry:end -->\` pair under "### ${title} (N)"`
    );
  }

  const ids: string[] = [];

  for (const rawLine of match[2].split('\n')) {
    const line = rawLine.trim();

    // Skip empty lines, HTML comments and the `<!-- -->` fence itself.
    if (line === '' || line.startsWith('<!--')) {
      continue;
    }

    // A line may be a bullet, a backticked identifier, or a comma-separated run of them.
    for (const part of line.split(',')) {
      const id = part
        .replace(/^[-*]\s*/, '')
        .replace(/[`*]/g, '')
        .trim();

      if (id !== '') {
        ids.push(id);
      }
    }
  }

  if (ids.length === 0) {
    throw new Error(`README.md registry list "${title}" is empty — the marker pair must surround the identifier list`);
  }

  return { ids, count: Number(match[1]) };
}

function sourceIds(folder: string): string[] {
  const dir = path.join(ROOT, 'src', folder);

  // Top-level .ts files only: subdirectories (e.g. render/) hold framework templates, not registrable classes.
  return readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.ts') && entry.name !== 'index.ts')
    .map(entry => entry.name.replace(/\.ts$/, ''))
    .sort()
    .map(name => {
      const source = readFileSync(path.join(dir, `${name}.ts`), 'utf8');
      const match = source.match(/static\s+_identifier\s*=\s*['"]([^'"]+)['"]/);

      if (!match) {
        throw new Error(
          `src/${folder}/${name}.ts has no \`static _identifier = '...'\` — the registry would hold it anonymously`
        );
      }

      return match[1];
    })
    .filter(id => !NOT_AUTHORED.includes(id))
    .sort();
}

describe('registry docs', () => {
  it.each([
    ['Sections', 'sections'],
    ['Blocks', 'blocks'],
    ['Elements', 'elements']
  ])('README %s list and its count match src/%s', (title, folder) => {
    const { ids: readmeIds, count } = readmeList(title);
    const registered = sourceIds(folder);

    const missing = registered.filter(id => !readmeIds.includes(id));
    const extra = readmeIds.filter(id => !registered.includes(id));
    const duplicated = readmeIds.filter((id, index) => readmeIds.indexOf(id) !== index);

    expect(
      missing,
      `README ${title} list is missing identifiers src/${folder} registers: ${missing.join(', ')}`
    ).toEqual([]);
    expect(
      extra,
      `README ${title} list documents identifiers src/${folder} does not register: ${extra.join(', ')}`
    ).toEqual([]);
    expect(duplicated, `README ${title} list repeats identifiers: ${duplicated.join(', ')}`).toEqual([]);
    expect(count, `the "### ${title} (N)" heading does not count its own list`).toBe(registered.length);
  });
});
