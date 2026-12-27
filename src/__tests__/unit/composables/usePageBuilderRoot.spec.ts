import { describe, it, expect, vi, afterEach } from 'vitest';

// A brand-new page arrives as `[]` (a host app's Edit.vue `pageData?.schema ?? []` with id=0):
// that is a REAL empty page, not a placeholder. The root composable used to treat it as "not provided
// yet" and only flipped schemaProvided on a LATER change, so Editor.vue never ran initHistory() —
// history entry 0 was the first inserted section and the user could not undo back to the empty page.
import { usePageBuilderRoot } from '../../../composables/usePageBuilderRoot';
import { SchemaParser } from '../../../core/SchemaParser';

describe('usePageBuilderRoot with an empty schema array', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('marks schemaProvided true immediately for schema: []', () => {
    const root = usePageBuilderRoot({ schema: [] });

    // The watcher is immediate, so no second change is needed to signal "provided".
    expect(root.schemaProvided.value).toBe(true);
  });

  it('keeps schemaProvided false for schema: undefined', () => {
    // An undefined prop still means "the host has not asked for anything yet" — the only case
    // that must stay on the async-placeholder path.
    const root = usePageBuilderRoot({ schema: undefined });

    expect(root.schemaProvided.value).toBe(false);
  });

  it('keeps schemaProvided false for schema: null', () => {
    const root = usePageBuilderRoot({ schema: null as any });

    expect(root.schemaProvided.value).toBe(false);
  });

  it('still marks a non-empty schema provided and parses it', () => {
    const root = usePageBuilderRoot({ schema: [{ identifier: 'hero' } as any] });

    expect(root.schemaProvided.value).toBe(true);
    expect(root.builder.count()).toBeGreaterThan(0);
  });

  it('parse([]) clears the list silently', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const parser = new SchemaParser();

    parser.parse([]);

    // An empty page is legitimate (new page, undo to the initial state, replace-import).
    expect(errorSpy).not.toHaveBeenCalled();
    expect(parser.count()).toBe(0);
  });

  it('parse(undefined) still reports the missing schema', () => {
    // The log is what tells a host its prop was never wired; only the empty ARRAY is silent.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const parser = new SchemaParser();

    parser.parse(undefined as any);

    expect(errorSpy).toHaveBeenCalled();
    expect(parser.count()).toBe(0);
  });
});
