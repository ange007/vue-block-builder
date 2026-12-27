import { describe, test, expect } from 'vitest';
import { resolveProfileData } from '../../../composables/useProfileData';
import { resolveResponsiveData } from '../../../composables/useResponsiveData';

describe('resolveProfileData', () => {
  const additional = {
    style: { 'bg-color': '#ffffff', 'text-color': '#111111' },
    profiles: {
      dark: { style: { 'bg-color': '#0f172a' } }
    }
  };

  test('returns the base bucket unchanged for the default profile', () => {
    const result = resolveProfileData(additional, 'default');

    expect(result.style['bg-color']).toBe('#ffffff');
    expect(result.style['text-color']).toBe('#111111');
  });

  test('merges a matching profile override on top of the base', () => {
    const result = resolveProfileData(additional, 'dark');

    expect(result.style['bg-color']).toBe('#0f172a'); // overridden
    expect(result.style['text-color']).toBe('#111111'); // inherited from base
  });

  test('falls back to the base when the profile id has no override', () => {
    const result = resolveProfileData(additional, 'unknown-profile');

    expect(result.style['bg-color']).toBe('#ffffff');
  });

  test('strips the `profiles` key from the resolved result (never leaks into rendered styles)', () => {
    const result = resolveProfileData(additional, 'dark');

    expect(result.profiles).toBeUndefined();
  });

  test('handles a nullish/non-object additional bucket gracefully', () => {
    expect(resolveProfileData(null, 'dark')).toEqual({});
    expect(resolveProfileData(undefined, 'dark')).toEqual({});
  });

  test('does not mutate the input object', () => {
    const before = JSON.stringify(additional);

    resolveProfileData(additional, 'dark');

    expect(JSON.stringify(additional)).toBe(before);
  });
});

describe('profile × responsive composition (base → profile → device)', () => {
  // Mirrors how BaseElement wires the two resolvers: getAdditionalData()
  // applies the profile merge first, then callers (e.g. the editor's device
  // decoration) layer the responsive cascade on top of that already-resolved
  // object — so a device override must win over a profile override, which
  // must win over the plain base value.
  test('device override wins over profile override, which wins over base', () => {
    const additional = {
      style: { 'bg-color': '#ffffff' },
      profiles: { dark: { style: { 'bg-color': '#0f172a' } } },
      responsive: { mobile: { 'bg-color': '#ff00ff' } }
    };

    const profileResolved = resolveProfileData(additional, 'dark');

    expect(profileResolved.style['bg-color']).toBe('#0f172a');

    // responsive.mobile is a top-level key (mirrors how the editor's
    // decorateForDevice reads `data.responsive.<device>.<key>` against the
    // 'additional' bucket directly) — resolveResponsiveData reads flat keys,
    // not the nested `style.*` path, so this checks the resolver still finds
    // the profile-untouched `responsive` sibling after the profile merge.
    expect(resolveResponsiveData(profileResolved, 'bg-color', 'mobile')).toBe('#ff00ff');
    expect(resolveResponsiveData(profileResolved, 'bg-color', 'desktop')).toBeUndefined();
  });

  test('profile resolution preserves the responsive bucket for later device resolution', () => {
    const additional = {
      profiles: { dark: {} },
      responsive: { tablet: { 'font-size': 14 } }
    };

    const profileResolved = resolveProfileData(additional, 'dark');

    expect(profileResolved.responsive).toEqual({ tablet: { 'font-size': 14 } });
  });
});
