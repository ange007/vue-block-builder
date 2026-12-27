// @vitest-environment jsdom
import { describe, test, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import CanvasFrame from '../../../editor/CanvasFrame.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

describe('CanvasFrame', () => {
  beforeEach(() => setActivePinia(createPinia()));

  test('renders pb-frame wrapper with default desktop attrs', () => {
    const w = mount(CanvasFrame, { slots: { default: '<div class="x">x</div>' } });
    const frame = w.find('.pb-frame');

    expect(frame.attributes('data-device')).toBe('desktop');
    expect(frame.attributes('style')).toMatch(/width:\s*100%/);
  });

  test('reflows to 768px when activeDevice=tablet', async () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('tablet');
    const w = mount(CanvasFrame);

    await w.vm.$nextTick();
    const frame = w.find('.pb-frame');

    expect(frame.attributes('data-device')).toBe('tablet');
    expect(frame.attributes('style')).toMatch(/width:\s*768px/);
  });

  test('reflows to 375px when activeDevice=mobile', async () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('mobile');
    const w = mount(CanvasFrame);

    await w.vm.$nextTick();
    const frame = w.find('.pb-frame');

    expect(frame.attributes('style')).toMatch(/width:\s*375px/);
  });

  test('renders ruler badge with active width', async () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('tablet');
    const w = mount(CanvasFrame);

    await w.vm.$nextTick();
    expect(w.find('.pb-frame-ruler').text()).toContain('768');
  });

  test('does not render ruler on desktop', () => {
    const w = mount(CanvasFrame);

    expect(w.find('.pb-frame-ruler').exists()).toBe(false);
  });

  // The frame is a Bootstrap color-mode island of its own: the host's dark admin must not decide how a
  // light profile looks on the canvas, and a dark profile must look dark in a light admin.
  test.each([
    ['light', 'default'],
    ['dark', 'dark']
  ])('marks the frame as a %s Bootstrap color mode for the %s profile', async (mode, profileId) => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', appearance: 'light' },
      { id: 'dark', name: 'Dark', appearance: 'dark' }
    ]);
    store.setActiveProfile(profileId);

    const w = mount(CanvasFrame);

    await w.vm.$nextTick();
    expect(w.find('.pb-frame').attributes('data-bs-theme')).toBe(mode);
  });

  test('does not re-mount slot content on toggle', async () => {
    const store = usePageBuilderStore();
    const w = mount(CanvasFrame, { slots: { default: '<div data-x="content">x</div>' } });
    const before = w.find('[data-x]').element;

    store.setActiveDevice('tablet');
    await w.vm.$nextTick();
    const after = w.find('[data-x]').element;

    expect(after).toBe(before);
  });
});
