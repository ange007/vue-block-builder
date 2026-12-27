import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ESLint } from 'eslint';

const ROOT = path.resolve(__dirname, '../../../');
const PACKAGE_PATH = path.join(ROOT, 'package.json');

const SIZE_BUDGETS: Record<string, [string, number]> = {
  'max-lines': ['error', 500],
  'max-lines-per-function': ['error', 80],
  'max-depth': ['error', 3],
  'max-params': ['error', 4],
  complexity: ['error', 15]
};

const SEVERITY = ['off', 'warn', 'error'];

async function rulesFor(file: string): Promise<Record<string, unknown>> {
  const config = await new ESLint({ cwd: ROOT }).calculateConfigForFile(path.join(ROOT, file));

  return config.rules ?? {};
}

function normalise(value: unknown): unknown {
  const [severity, ...options] = Array.isArray(value) ? value : [value];

  return [typeof severity === 'number' ? SEVERITY[severity] : severity, ...options];
}

// Loading the config pulls in the whole parser/plugin chain, which can exceed the 5000ms default under
// the full parallel suite.
const IMPORT_TIMEOUT_MS = 30000;

describe('eslint flat config', () => {
  it('declares the ESLint 9 line in package.json', () => {
    const pkg = JSON.parse(readFileSync(PACKAGE_PATH, 'utf8'));
    const version = pkg.devDependencies?.eslint ?? '';

    expect(version, `package.json devDependencies.eslint is "${version}"`).toMatch(/(^|\^|~|>=\s*)9\./);
  });

  it(
    'applies the five size/complexity budgets as errors to source files',
    async () => {
      const rules = await rulesFor('src/core/BaseSection.ts');

      for (const [name, expected] of Object.entries(SIZE_BUDGETS)) {
        expect(normalise(rules[name]), `rule "${name}"`).toEqual(expected);
      }
    },
    IMPORT_TIMEOUT_MS
  );

  it(
    'exempts spec files from the size budgets',
    async () => {
      const rules = await rulesFor('src/__tests__/meta/eslint9-config.spec.ts');

      for (const name of Object.keys(SIZE_BUDGETS)) {
        expect(normalise(rules[name])[0], `rule "${name}"`).toBe('off');
      }
    },
    IMPORT_TIMEOUT_MS
  );
});
