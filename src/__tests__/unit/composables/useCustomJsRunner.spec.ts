// @vitest-environment jsdom
import { describe, test, expect, beforeEach, vi } from 'vitest';

const _injectMap = new Map<string | symbol, any>();
const _mountedHooks: Array<() => void> = [];

vi.mock('vue', async importOriginal => ({
  // The source imports from 'vue', NOT 'vue-demi' (206 imports, 0 from vue-demi). Mocking
  // 'vue-demi' mocked a module nothing imports, so the real lifecycle hooks ran outside a
  // component instance and never fired — the assertions below were never actually exercised.
  ...(await importOriginal<any>()),
  onMounted: (fn: () => void) => {
    _mountedHooks.push(fn);
  },
  onBeforeUnmount: (_fn: () => void) => {
    /* noop in tests */
  },
  inject: (key: string | symbol, defaultValue?: any) => {
    return _injectMap.has(key) ? _injectMap.get(key) : defaultValue;
  }
}));

import { useCustomJsRunner } from '../../../composables/useCustomJsRunner';

beforeEach(() => {
  document.body.innerHTML = '';
  _injectMap.clear();
  _mountedHooks.length = 0;
});

function flushMounted(): void {
  for (const fn of _mountedHooks) {
    fn();
  }
}

function makeElement(id: string, customJs?: string, children: any[] = []): any {
  const data = { custom: { js: customJs ?? '' } };

  return {
    getId: () => id,
    getAllData: () => data,
    getItems: () => ({ list: () => children })
  };
}

describe('useCustomJsRunner', () => {
  test('does NOT execute when allowCustomJs is false (default)', () => {
    document.body.innerHTML = '<div id="el-1"></div>';
    const spy = vi.fn();

    (window as any).__pbCustomJsSpy = spy;

    const elements = [makeElement('el-1', 'window.__pbCustomJsSpy()')];

    useCustomJsRunner(() => elements);
    flushMounted();

    expect(spy).not.toHaveBeenCalled();

    delete (window as any).__pbCustomJsSpy;
  });

  test('executes user JS when host opts in via allowCustomJs', () => {
    _injectMap.set('pb-allow-custom-js', true);
    document.body.innerHTML = '<div id="el-1"></div>';
    const spy = vi.fn();

    (window as any).__pbCustomJsSpy = spy;

    const elements = [makeElement('el-1', 'window.__pbCustomJsSpy()')];

    useCustomJsRunner(() => elements);
    flushMounted();

    expect(spy).toHaveBeenCalledOnce();

    delete (window as any).__pbCustomJsSpy;
  });

  test('passes el (DOM node), data, pb (helpers) into user JS scope', () => {
    _injectMap.set('pb-allow-custom-js', true);
    _injectMap.set('pb-custom-js-helpers', { custom: 'helper' });
    document.body.innerHTML = '<div id="el-2"><span class="probe">x</span></div>';
    const captured: any = {};

    (window as any).__pbCapture = (a: any, b: any, c: any) => {
      captured.el = a;
      captured.data = b;
      captured.pb = c;
    };

    const elements = [makeElement('el-2', 'window.__pbCapture(el, data, pb)')];

    useCustomJsRunner(() => elements);
    flushMounted();

    expect(captured.el).toBeInstanceOf(HTMLElement);
    expect(captured.el.id).toBe('el-2');
    expect(captured.data?.custom?.js).toBeDefined();
    expect(captured.pb?.custom).toBe('helper');

    delete (window as any).__pbCapture;
  });

  test('catches and logs errors without crashing', () => {
    _injectMap.set('pb-allow-custom-js', true);
    document.body.innerHTML = '<div id="el-3"></div>';
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const elements = [makeElement('el-3', 'throw new Error("boom")')];

    useCustomJsRunner(() => elements);
    expect(() => flushMounted()).not.toThrow();
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  test('walks nested children and executes JS at any depth', () => {
    _injectMap.set('pb-allow-custom-js', true);
    document.body.innerHTML = `
            <div id="parent"></div>
            <div id="child"></div>
        `;
    const spy = vi.fn();

    (window as any).__pbNestedSpy = spy;

    const elements = [makeElement('parent', '', [makeElement('child', 'window.__pbNestedSpy()')])];

    useCustomJsRunner(() => elements);
    flushMounted();

    expect(spy).toHaveBeenCalledOnce();
    delete (window as any).__pbNestedSpy;
  });

  test('skips elements with no JS string', () => {
    _injectMap.set('pb-allow-custom-js', true);
    document.body.innerHTML = '<div id="el-skip"></div>';

    const elements = [makeElement('el-skip', '')];

    useCustomJsRunner(() => elements);
    expect(() => flushMounted()).not.toThrow();
  });

  test('skips elements whose DOM node is not in document', () => {
    _injectMap.set('pb-allow-custom-js', true);
    // No matching element — querySelector returns null
    const spy = vi.fn();

    (window as any).__pbMissingSpy = spy;

    const elements = [makeElement('not-in-dom', 'window.__pbMissingSpy()')];

    useCustomJsRunner(() => elements);
    flushMounted();

    expect(spy).not.toHaveBeenCalled();
    delete (window as any).__pbMissingSpy;
  });
});
