import { describe, test, expect } from 'vitest';
import { changedOptions, remapOptionsPayload } from '../../../editor/optionsRemap';

describe('optionsRemap', () => {
  test('tablet device scopes main and additional, leaves custom and dataSource unchanged', () => {
    const data = {
      main: { title: 'A' },
      additional: { padding: 4 },
      custom: { style: 'color:red' },
      dataSource: { url: '/x' }
    };

    const remapped = remapOptionsPayload(data, {
      device: 'tablet',
      profileId: null,
      isNonDefaultProfile: false,
      profileScopedMainKeys: new Set()
    });

    expect(remapped).toEqual({
      main: { responsive: { tablet: { title: 'A' } } },
      additional: { responsive: { tablet: { padding: 4 } } },
      custom: { style: 'color:red' },
      dataSource: { url: '/x' }
    });
  });

  test('desktop device leaves every bucket unchanged', () => {
    const data = {
      main: { title: 'A' },
      additional: { padding: 4 },
      custom: { style: 'color:red' },
      dataSource: { url: '/x' }
    };

    const remapped = remapOptionsPayload(data, {
      device: 'desktop',
      profileId: null,
      isNonDefaultProfile: false,
      profileScopedMainKeys: new Set()
    });

    expect(remapped).toEqual(data);
  });

  test('mobile device with non-default profile routes profile-scoped main and additional to profiles, leaves custom unchanged', () => {
    const data = {
      main: { title: 'A', width: '100%' },
      additional: { padding: 4 },
      custom: { style: 'color:red' },
      dataSource: { url: '/x' }
    };

    const remapped = remapOptionsPayload(data, {
      device: 'mobile',
      profileId: 'dark',
      isNonDefaultProfile: true,
      profileScopedMainKeys: new Set(['title'])
    });

    expect(remapped).toEqual({
      main: {
        width: '100%',
        profiles: { dark: { title: 'A' } }
      },
      additional: { profiles: { dark: { padding: 4 } } },
      custom: { style: 'color:red' },
      dataSource: { url: '/x' }
    });
  });

  test('passes through non-object bucket values', () => {
    const data = {
      main: null,
      additional: 'string-val' as any
    };

    const remapped = remapOptionsPayload(data, {
      device: 'tablet',
      profileId: null,
      isNonDefaultProfile: false,
      profileScopedMainKeys: new Set()
    });

    expect(remapped).toEqual({
      main: null,
      additional: 'string-val'
    });
  });
});

// The options form fills every field's schema default into its model and announces it once (EFI 0.4). Saving that
// announcement wrote e.g. font.size 14 into a 21px heading just by opening its options; only edits may be saved.
describe('changedOptions', () => {
  const shown = { main: { size: 3, text: { en: 'Hi' } }, additional: { margins: { bottom: 5 } } };

  test('the defaults a pristine form fills in are not a change', () => {
    const announced = {
      main: { size: 3, text: { en: 'Hi' }, 'text-variant': 'none' },
      additional: { margins: { bottom: 5, top: 0 }, font: { size: 14 } }
    };

    expect(changedOptions(shown, announced, true)).toBeNull();
  });

  test('an edit is the changed leaf only, not the defaults around it', () => {
    const afterDefaults = {
      main: { size: 3, text: { en: 'Hi' } },
      additional: { margins: { bottom: 5 }, font: { size: 14 } }
    };
    const edited = {
      main: { size: 3, text: { en: 'Hi' } },
      additional: { margins: { bottom: 5 }, font: { size: 18 } }
    };

    expect(changedOptions(afterDefaults, edited, false)).toEqual({ additional: { font: { size: 18 } } });
  });

  test('a value put back while the form is pristine again is still saved', () => {
    const edited = { additional: { margins: { bottom: 9 } } };
    const putBack = { additional: { margins: { bottom: 5 } } };

    expect(changedOptions(edited, putBack, true)).toEqual({ additional: { margins: { bottom: 5 } } });
  });

  test('an edited field the form had no value for is saved', () => {
    expect(changedOptions(shown, { ...shown, custom: { style: 'color:red' } }, false)).toEqual({
      custom: { style: 'color:red' }
    });
  });

  test('an array is compared and saved whole', () => {
    const before = { main: { items: [{ t: 'a' }, { t: 'b' }] } };

    expect(changedOptions(before, { main: { items: [{ t: 'a' }] } }, false)).toEqual({ main: { items: [{ t: 'a' }] } });
    expect(changedOptions(before, { main: { items: [{ t: 'a' }, { t: 'b' }] } }, false)).toBeNull();
  });
});
