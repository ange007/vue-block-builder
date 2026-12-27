import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Regression guard for the "docs drift" task: the README used to make factual claims
// that no longer match this package. These assertions pin the corrections so the
// stale text cannot silently come back.

const readme = readFileSync(path.resolve(__dirname, '../../../README.md'), 'utf8');

describe('README factual accuracy', () => {
  test('does not claim the old "470+ tests" figure', () => {
    // The stale claim was always an approximate figure ("470+ ..."); a bare "470"
    // (a version, a date, a plain count) is innocent and must not fail this guard.
    expect(readme).not.toMatch(/470\+/);
  });

  test('does not point at a host app test path', () => {
    expect(readme).not.toContain('cd resources/js/src/@base/components/page-builder');
  });

  test("documents this repository's own test commands", () => {
    expect(readme).toContain('npm test');
    expect(readme).toContain('npx vitest run');
  });
});
