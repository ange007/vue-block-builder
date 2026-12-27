import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore, matchesTrigger } from '../../../store/usePageBuilderStore';
import { getActiveProfileId } from '../../../composables/useProfileData';

const _props = new Map<string, string>();
const documentStub = {
  documentElement: {
    style: {
      setProperty(name: string, value: string) {
        _props.set(name, value);
      },
      getPropertyValue(name: string) {
        return _props.get(name) ?? '';
      }
    }
  },
  querySelector(selector: string) {
    return _domTargets.get(selector) ?? null;
  }
};

// Fake elements for `class` trigger matching — a minimal classList stub.
const _domTargets = new Map<string, { classList: { contains: (c: string) => boolean } }>();

function stubElementWithClasses(selector: string, classes: string[]) {
  _domTargets.set(selector, { classList: { contains: (c: string) => classes.includes(c) } });
}

beforeEach(() => {
  setActivePinia(createPinia());
  _props.clear();
  _domTargets.clear();
  vi.stubGlobal('document', documentStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('usePageBuilderStore — profiles (canonical API)', () => {
  test('defaults to an empty profiles list', () => {
    const store = usePageBuilderStore();

    expect(store.profiles).toEqual([]);
    expect(store.activeProfileId).toBe('');
  });

  test('setProfiles activates the first profile by default', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } }
    ]);

    expect(store.profiles).toHaveLength(2);
    expect(store.activeProfileId).toBe('default');
  });

  test('setActiveProfile switches and applies the matching palette', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', defaultColors: ['#ffffff'] },
      { id: 'dark', name: 'Dark', defaultColors: ['#0f172a'] }
    ]);

    store.setActiveProfile('dark');

    expect(store.activeProfileId).toBe('dark');
    expect(_props.get('--pb-brand-color-1')).toBe('#0f172a');
  });

  test('getActiveProfileClass returns the host-supplied class', () => {
    const store = usePageBuilderStore();

    store.setProfiles(
      [
        { id: 'default', name: 'Default', class: '' },
        { id: 'dark', name: 'Dark', class: 'theme-dark' }
      ],
      'dark'
    );

    expect(store.getActiveProfileClass()).toBe('theme-dark');
  });
});

describe('usePageBuilderStore — deprecated theme-era aliases still work', () => {
  test('old getters/actions mirror the new profile state', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([{ id: 'light', name: 'Light' }]);

    expect(store.availableThemes).toEqual(store.profiles);
    expect(store.activeThemeId).toBe(store.activeProfileId);

    store.setActiveTheme('light');
    expect(store.activeProfileId).toBe('light');
  });
});

describe('matchesTrigger', () => {
  test('null/absent trigger never matches', () => {
    expect(matchesTrigger(null)).toBe(false);
    expect(matchesTrigger(undefined)).toBe(false);
  });

  test('class trigger matches when the target element has the class', () => {
    stubElementWithClasses('body', ['dark-layout']);

    expect(matchesTrigger({ type: 'class', target: 'body', value: 'dark-layout' })).toBe(true);
    expect(matchesTrigger({ type: 'class', target: 'body', value: 'other-class' })).toBe(false);
  });

  test('class trigger defaults target to body-equivalent selector and misses when element absent', () => {
    expect(matchesTrigger({ type: 'class', target: '.missing', value: 'x' })).toBe(false);
  });

  test('selector trigger matches when the document has a matching element', () => {
    stubElementWithClasses('body.dark-layout', []);

    expect(matchesTrigger({ type: 'selector', selector: 'body.dark-layout' })).toBe(true);
    expect(matchesTrigger({ type: 'selector', selector: 'body.other' })).toBe(false);
  });

  test('selector trigger never matches on empty selector', () => {
    expect(matchesTrigger({ type: 'selector', selector: '' })).toBe(false);
  });

  test('selector trigger swallows invalid-selector errors (user mid-typing)', () => {
    const prev = (globalThis as any).document;

    (globalThis as any).document = {
      querySelector() {
        throw new Error('invalid selector');
      }
    };

    expect(matchesTrigger({ type: 'selector', selector: ':::garbage' })).toBe(false);

    (globalThis as any).document = prev;
  });

  test('js trigger matches when the global equals the expected value', () => {
    vi.stubGlobal('window', { __appProfile: 'dark' });

    expect(matchesTrigger({ type: 'js', path: '__appProfile', equals: 'dark' })).toBe(true);
    expect(matchesTrigger({ type: 'js', path: '__appProfile', equals: 'light' })).toBe(false);
  });
});

describe('usePageBuilderStore.evaluateProfileTriggers', () => {
  test('no-op with 0 or 1 profiles (appearance always resolves to base)', () => {
    const store = usePageBuilderStore();

    store.setProfiles([{ id: 'default', name: 'Default' }]);
    store.evaluateProfileTriggers();

    expect(store.activeProfileId).toBe('default');
  });

  test('activates the first profile whose trigger matches', () => {
    stubElementWithClasses('body', ['dark-layout']);

    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } }
    ]);
    store.setActiveProfile('default'); // simulate editor/renderer starting on default

    store.evaluateProfileTriggers();

    expect(store.activeProfileId).toBe('dark');
  });

  test('falls back to the no-trigger profile when nothing matches', () => {
    // body has no classes stubbed → the class trigger below never matches
    stubElementWithClasses('body', []);

    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } }
    ]);
    store.setActiveProfile('dark');

    store.evaluateProfileTriggers();

    expect(store.activeProfileId).toBe('default');
  });
});

describe('setActiveProfile — un-diverged profile uses the base profile palette, not the one being left', () => {
  test('switching to a never-edited profile shows the base (first) profile colors, not the leaving profile', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null },
      { id: 'light', name: 'Light', trigger: null }
    ]);

    // Base (default) gets an explicit palette.
    store.setActiveProfile('default');
    store.setBrandKit({
      colors: ['#111111', '#222222', '#333333', '#444444', '#555555'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });

    // Diverge Dark to its own palette.
    store.setActiveProfile('dark');
    store.setBrandKit({
      colors: ['#aa0000', '#bb0000', '#cc0000', '#dd0000', '#ee0000'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });

    // Switch to the never-edited Light profile. It must resolve to the
    // BASE (default) palette — NOT Dark's (the profile we're leaving),
    // which was the leaky-fallback bug.
    store.setActiveProfile('light');

    expect(store.brandKit.colors[0]).toBe('#111111');
    expect(_props.get('--pb-brand-color-1')).toBe('#111111');
  });

  test('a profile with its own stored palette still wins over the base', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null }
    ]);

    store.setActiveProfile('default');
    store.setBrandKit({
      colors: ['#111111', '#222222', '#333333', '#444444', '#555555'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });

    store.setActiveProfile('dark');
    store.setBrandKit({
      colors: ['#aa0000', '#bb0000', '#cc0000', '#dd0000', '#ee0000'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });

    // Re-selecting Dark must show Dark's own diverged palette, not base.
    store.setActiveProfile('default');
    store.setActiveProfile('dark');

    expect(store.brandKit.colors[0]).toBe('#aa0000');
  });
});

describe('getActiveProfileId — SSR/no-Pinia default', () => {
  test('returns "default" when there is no active Pinia instance', async () => {
    // setActivePinia(undefined) clears the active instance for this check
    const { setActivePinia: setPinia } = await import('pinia');

    setPinia(undefined as any);

    expect(getActiveProfileId()).toBe('default');
  });
});

describe('getActiveProfilePreviewClass — canvas dark-preview class', () => {
  test('falls back from explicit class to a class-trigger value', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } },
      { id: 'brandx', name: 'BrandX', class: 'theme-brand-x', trigger: null }
    ]);

    store.setActiveProfile('default');
    expect(store.getActiveProfilePreviewClass()).toBe('');

    store.setActiveProfile('dark');
    expect(store.getActiveProfilePreviewClass()).toBe('dark-layout');

    store.setActiveProfile('brandx');
    expect(store.getActiveProfilePreviewClass()).toBe('theme-brand-x');
  });

  test('selector triggers yield their trailing class; non-class selectors none', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'sel', name: 'Sel', trigger: { type: 'selector', selector: 'body.dark-layout' } },
      { id: 'attr', name: 'Attr', trigger: { type: 'selector', selector: '[data-theme=dark]' } },
      { id: 'js', name: 'Js', trigger: { type: 'js', path: 'window.__x', equals: 'dark' } }
    ]);

    store.setActiveProfile('sel');
    expect(store.getActiveProfilePreviewClass()).toBe('dark-layout');

    store.setActiveProfile('attr');
    expect(store.getActiveProfilePreviewClass()).toBe('');

    store.setActiveProfile('js');
    expect(store.getActiveProfilePreviewClass()).toBe('');
  });
});

describe('getActiveProfileAppearance — semantic light/dark for library internals', () => {
  test('explicit appearance wins; heuristic falls back to "dark" mentions; default light', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'night', name: 'Night', appearance: 'dark', trigger: null },
      { id: 'dark-heur', name: 'Whatever', trigger: { type: 'selector', selector: 'body.dark-layout' } },
      {
        id: 'contrast',
        name: 'High Contrast',
        appearance: 'light',
        trigger: { type: 'class', target: 'body', value: 'dark-contrast' }
      }
    ]);

    expect(store.getActiveProfileAppearance()).toBe('light'); // default profile

    store.setActiveProfile('night');
    expect(store.getActiveProfileAppearance()).toBe('dark');

    store.setActiveProfile('dark-heur');
    expect(store.getActiveProfileAppearance()).toBe('dark');

    // explicit 'light' beats the heuristic's "dark" substring match
    store.setActiveProfile('contrast');
    expect(store.getActiveProfileAppearance()).toBe('light');
  });
});

describe('feature switches', () => {
  test('isFeatureEnabled defaults ON; explicit false disables; setFeatures(null) resets', () => {
    const store = usePageBuilderStore();

    expect(store.isFeatureEnabled('profiles')).toBe(true);
    expect(store.isFeatureEnabled('anything-unknown')).toBe(true);

    store.setFeatures({ profiles: false, a11y: true });
    expect(store.isFeatureEnabled('profiles')).toBe(false);
    expect(store.isFeatureEnabled('a11y')).toBe(true);
    expect(store.isFeatureEnabled('history')).toBe(true);

    store.setFeatures(null);
    expect(store.isFeatureEnabled('profiles')).toBe(true);
  });
});
