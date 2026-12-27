import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

// Stub `document` so _applyBrandKitVars can run in node env.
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
  }
};

beforeEach(() => {
  setActivePinia(createPinia());
  _props.clear();
  vi.stubGlobal('document', documentStub);
});

describe('usePageBuilderStore — setBrandKit', () => {
  test('writes --pb-brand-color-N for each color', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: ['#ff0000', '#00ff00', '#0000ff'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });
    expect(_props.get('--pb-brand-color-1')).toBe('#ff0000');
    expect(_props.get('--pb-brand-color-2')).toBe('#00ff00');
    expect(_props.get('--pb-brand-color-3')).toBe('#0000ff');
  });

  test('skips empty color slots', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: ['#aaaaaa', '', '#cccccc'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });
    expect(_props.get('--pb-brand-color-1')).toBe('#aaaaaa');
    expect(_props.has('--pb-brand-color-2')).toBe(false);
    expect(_props.get('--pb-brand-color-3')).toBe('#cccccc');
  });

  test('does NOT write adapter theme vars (no auto-override)', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: ['#111111', '#222222', '#333333', '#444444', '#555555'],
      fonts: { heading: '', body: '' },
      radius: 'md'
    });
    // Brand kit only writes its own vars; adapter slots are reserved for the host.
    expect(_props.has('--bs-primary')).toBe(false);
    expect(_props.has('--bs-secondary')).toBe(false);
    expect(_props.has('--bs-danger')).toBe(false);
    expect(_props.has('--v-theme-primary')).toBe(false);
    expect(_props.has('--bs-border-radius')).toBe(false);
  });

  test('writes brand fonts when provided', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: [],
      fonts: { heading: 'Roboto', body: 'Inter' },
      radius: 'md'
    });
    expect(_props.get('--pb-brand-font-heading')).toBe('Roboto');
    expect(_props.get('--pb-brand-font-body')).toBe('Inter');
  });

  test('writes brand radius', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: [],
      fonts: { heading: '', body: '' },
      radius: 'lg'
    });
    expect(_props.get('--pb-brand-radius')).toBe('1rem');
  });

  test('radius=none → 0', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: [],
      fonts: { heading: '', body: '' },
      radius: 'none'
    });
    expect(_props.get('--pb-brand-radius')).toBe('0');
  });

  test('store.brandKit state updates after setBrandKit', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({
      colors: ['#111', '#222'],
      fonts: { heading: 'A', body: 'B' },
      radius: 'sm'
    });
    expect(store.brandKit.colors).toEqual(['#111', '#222']);
    expect(store.brandKit.fonts.heading).toBe('A');
    expect(store.brandKit.fonts.body).toBe('B');
    expect(store.brandKit.radius).toBe('sm');
  });
});
