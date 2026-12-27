import { describe, it, expect } from 'vitest';

import {
  KNOWN_VUE_WARNINGS,
  createWarnTracker,
  findKnownWarning,
  installWarnHandler,
  shouldFailOnWarning,
  staleEntries
} from '../warnPolicy';

/**
 * The warning policy of the Vue 3 suite, on warnPolicy.ts only (no Vue). The wiring - the hooks in
 * the test setup - is covered by the whole Vue 3 run: a spec that warns outside the list fails.
 */
describe('vue warn policy', () => {
  const known = KNOWN_VUE_WARNINGS[0];
  const knownFile = known.files[0];
  const knownMsg = 'injection "Symbol(pinia)" not found. ';

  it('fails on a warning that is not in the list', () => {
    expect(shouldFailOnWarning('Missing required prop: "itemKey"')).toBe(true);
    expect(
      shouldFailOnWarning('[Vue warn]: Property "foo" was accessed during render but is not defined on instance.')
    ).toBe(true);
  });

  it('tolerates a listed warning, with or without the [Vue warn] prefix', () => {
    expect(shouldFailOnWarning(knownMsg)).toBe(false);
    expect(shouldFailOnWarning(`[Vue warn]: ${knownMsg}`)).toBe(false);
  });

  it('scopes a listed warning to its spec files', () => {
    expect(shouldFailOnWarning(knownMsg, knownFile)).toBe(false);
    expect(shouldFailOnWarning(knownMsg, `/abs/path/to/${knownFile}`)).toBe(false);
    expect(shouldFailOnWarning(knownMsg, 'src/__tests__/component/some-new.spec.ts')).toBe(true);
  });

  it('every list entry has a reason, a pattern and at least one spec file', () => {
    expect(KNOWN_VUE_WARNINGS.length).toBeGreaterThan(0);

    for (const entry of KNOWN_VUE_WARNINGS) {
      expect(entry.reason.trim().length, String(entry.match)).toBeGreaterThan(20);
      expect(entry.files.length, String(entry.match)).toBeGreaterThan(0);
      expect(entry.match).toBeInstanceOf(RegExp);
    }
  });

  it('every listed spec file exists', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve(__dirname, '../../..');

    for (const entry of KNOWN_VUE_WARNINGS) {
      for (const file of entry.files) {
        expect(fs.existsSync(path.join(root, file)), file).toBe(true);
      }
    }
  });

  it('reports a listed warning that no longer occurs as stale', () => {
    const list = [
      { match: /^a$/, reason: 'a reason that is long enough', files: ['src/__tests__/x.spec.ts'] },
      { match: /^b$/, reason: 'a reason that is long enough', files: ['src/__tests__/x.spec.ts'] }
    ];
    const tracker = createWarnTracker(list);

    tracker.setFile('src/__tests__/x.spec.ts');
    expect(tracker.record('a')).toBeUndefined();
    expect(tracker.stale().map(entry => String(entry.match))).toEqual(['/^b$/']);
    expect(staleEntries('src/__tests__/other.spec.ts', new Set(), list)).toEqual([]);
  });

  it('tracker records a failure for an unknown warning and hands it out once', () => {
    const tracker = createWarnTracker();

    tracker.setFile('src/__tests__/component/some-new.spec.ts');
    expect(tracker.record('[Vue warn]: Missing required prop: "x"')).toContain('Unexpected Vue warning');
    expect(tracker.takeFailures()).toHaveLength(1);
    expect(tracker.takeFailures()).toHaveLength(0);
  });

  it('installWarnHandler sets a handler that throws for an unknown warning only', () => {
    const config: { global: { config?: Record<string, any> } } = { global: { config: { other: 1 } } };

    installWarnHandler(config);

    const handler = config.global.config!.warnHandler as (msg: string) => void;

    expect(config.global.config!.other).toBe(1);
    expect(() => handler('Missing required prop: "x"')).toThrow(/Missing required prop/);
    expect(() => handler(knownMsg)).not.toThrow();
    expect(findKnownWarning(knownMsg)).toBe(known);
  });
});
