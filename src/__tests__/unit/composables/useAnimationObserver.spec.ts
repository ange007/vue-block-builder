// @vitest-environment jsdom
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { compile } from 'sass';
import path from 'node:path';
import { useAnimationObserver } from '../../../composables/useAnimationObserver';

/**
 * jsdom has no IntersectionObserver — stub it so the observer path is exercised
 * without ever firing (mirrors the editor's real problem: below-fold sections
 * never intersect). The reveal-immediately path must NOT depend on it firing.
 */
class IOStub {
  constructor(public cb: any) {}
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  (globalThis as any).IntersectionObserver = IOStub as any;
  document.body.innerHTML = '';
  document.documentElement.classList.remove('pb-anim-ready');
  // ensure not reduced-motion
  (window as any).matchMedia = vi.fn().mockReturnValue({ matches: false });
});

function mountWith(opts?: { revealImmediately?: boolean }) {
  const Comp = defineComponent({
    setup() {
      useAnimationObserver('.pb-render', opts);

      return () => h('div');
    }
  });

  return mount(Comp, { attachTo: document.body });
}

describe('useAnimationObserver — editor reveal-immediately', () => {
  test('revealImmediately marks all scroll targets visible without the observer firing', async () => {
    document.body.innerHTML =
      '<div class="pb-render">' +
      '<section class="pb-anim-trigger-scroll" id="a"></section>' +
      '<section class="pb-anim-trigger-scroll" id="b"></section>' +
      '</div>';

    const wrapper = mountWith({ revealImmediately: true });

    await Promise.resolve();

    expect(document.getElementById('a')!.classList.contains('is-visible')).toBe(true);
    expect(document.getElementById('b')!.classList.contains('is-visible')).toBe(true);

    wrapper.unmount();
  });

  test('without revealImmediately, targets stay hidden until the observer fires', async () => {
    document.body.innerHTML = '<div class="pb-render"><section class="pb-anim-trigger-scroll" id="c"></section></div>';

    const wrapper = mountWith();

    await Promise.resolve();

    // Observer stub never fires → not revealed (the exact editor symptom
    // reveal-immediately fixes).
    expect(document.getElementById('c')!.classList.contains('is-visible')).toBe(false);

    wrapper.unmount();
  });

  test('reduced-motion reveals immediately even without the flag', async () => {
    (window as any).matchMedia = vi.fn().mockReturnValue({ matches: true });
    document.body.innerHTML = '<div class="pb-render"><section class="pb-anim-trigger-scroll" id="d"></section></div>';

    const wrapper = mountWith();

    await Promise.resolve();

    expect(document.getElementById('d')!.classList.contains('is-visible')).toBe(true);

    wrapper.unmount();
  });
});

// The observer stub never fires: only the composable's own checks can reveal these.
describe('useAnimationObserver — sections the observer may never report', () => {
  const visible = (id: string) => document.getElementById(id)!.classList.contains('is-visible');

  function section(id: string, top: number, height: number): void {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div class="pb-render"><section class="pb-anim-trigger-scroll" id="${id}"></section></div>`
    );
    document.getElementById(id)!.getBoundingClientRect = () => ({ top, height }) as DOMRect;
  }

  test('a section taller than the viewport is revealed at once', async () => {
    section('tall', window.innerHeight + 100, window.innerHeight + 1);

    const wrapper = mountWith();

    await Promise.resolve();
    expect(visible('tall')).toBe(true);

    wrapper.unmount();
  });

  test('the fallback timer reveals a section already in view and leaves one below the fold', async () => {
    vi.useFakeTimers();
    section('in-view', 10, 100);
    section('below', window.innerHeight + 100, 100);

    const wrapper = mountWith();

    await vi.advanceTimersByTimeAsync(1000);
    expect(visible('in-view')).toBe(true);
    expect(visible('below')).toBe(false);

    wrapper.unmount();
    vi.useRealTimers();
  });

  test('scrolling reveals sections only while the component is mounted', async () => {
    section('later', window.innerHeight + 100, 100);

    const wrapper = mountWith();

    await Promise.resolve();
    wrapper.unmount();
    document.getElementById('later')!.getBoundingClientRect = () => ({ top: 0, height: 100 }) as DOMRect;
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('hashchange'));

    expect(visible('later')).toBe(false);
  });
});

// Content must be visible without JavaScript: the hidden start state exists only under html.pb-anim-ready.
describe('useAnimationObserver — progressive reveal', () => {
  const ready = () => document.documentElement.classList.contains('pb-anim-ready');

  test('the page is marked ready only while the observer is running', async () => {
    expect(ready()).toBe(false);

    const wrapper = mountWith();

    await Promise.resolve();
    expect(ready()).toBe(true);

    wrapper.unmount();
    expect(ready()).toBe(false);
  });

  test('reduced motion never marks the page ready, so nothing is hidden', async () => {
    (window as any).matchMedia = vi.fn().mockReturnValue({ matches: true });
    const wrapper = mountWith();

    await Promise.resolve();
    expect(ready()).toBe(false);

    wrapper.unmount();
  });

  test('the editor reveal-immediately mode never marks the page ready', async () => {
    const wrapper = mountWith({ revealImmediately: true });

    await Promise.resolve();
    expect(ready()).toBe(false);

    wrapper.unmount();
  });

  test('the stylesheet hides a scroll-animated section only under pb-anim-ready', () => {
    const css = compile(path.resolve(__dirname, '../../../style/render/_shared.scss')).css;
    const hiding = [...css.matchAll(/([^{}]+)\{[^{}]*\bopacity:\s*0\s*;/g)]
      .map(m => m[1].trim())
      .filter(selector => selector.includes('pb-anim-trigger-scroll'));

    expect(hiding.length).toBeGreaterThan(0);
    expect(hiding.every(selector => selector.startsWith('.pb-anim-ready '))).toBe(true);
  });
});
