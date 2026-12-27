// @vitest-environment jsdom
/**
 * Editor.vue save-validation flow.
 *
 * The save flow does not depend on a host-global `$showToast`: an invalid save surfaces an inline
 * `saveNotice` banner (`.pb-save-notice`, `role="alert"`) and emits `save-validation-error` so the
 * host can raise its own toast. The required options are data-driven from the `requiredSettings`
 * prop.
 *
 * The Editor is MOUNTED (not a hand-built ctx), so props, data and emits go through the real
 * pipeline. Unless a case says otherwise NO `$showToast` is provided: the flow must work for hosts
 * that never provide one.
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { mount, shallowMount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import Editor from '../../../views/Editor.vue';

beforeEach(() => {
  setActivePinia(createPinia());
});

const mocksFor = (showToast?: any) => ({
  $t: (key: string) => key,
  ...(showToast !== undefined ? { $showToast: showToast } : {})
});

// `as any` on the component: the `*.vue` shim types the SFC as a `DefineComponent`, which does not
// satisfy the @vue/test-utils overloads.
const mountEditor = (props?: Record<string, unknown>, showToast?: any) =>
  shallowMount(Editor as any, { props, global: { mocks: mocksFor(showToast) } });

// Full mount: the real ToolBar renders inside the Editor, so pressing its save button drives the
// real DOM control -> real `save` event -> real `onSave`.
const mountEditorWithToolbar = (props?: Record<string, unknown>) =>
  mount(Editor as any, { props, global: { mocks: mocksFor() } });

// The `v-if="saveNotice"` banner only appears after Vue's re-render.
const flush = async (w: any) => {
  await (w.vm as any).$nextTick();
  await (w.vm as any).$nextTick();
};

/** A toast spy that fails the test when the save flow reaches for it. */
const forbiddenToast = () =>
  vi.fn(() => {
    throw new Error('host $showToast must not be called on save validation errors');
  });

const FILLED_OPTIONS = { pageOptions: { main: { title: 'Home', slug: 'home' } } };

/** Gives the page content so it passes the empty-schema guard; `pageOptions` stays at its `{}` default. */
const parseHero = (w: any) => (w.vm as any).builder.parse([{ identifier: 'hero' } as any]);

describe('Editor.vue - requiredSettings prop', () => {
  test('is declared in the props block as an array', () => {
    const options = (Editor as any).options ?? Editor;

    expect(options.props).toHaveProperty('requiredSettings');
    expect(options.props.requiredSettings.type).toBe(Array);
  });

  test('defaults to an empty array when the host passes nothing', () => {
    const w = mountEditor();

    expect((w.vm as any).requiredSettings).toEqual([]);
    expect(w.props('requiredSettings')).toEqual([]);
  });

  test('carries the host-provided keys through props', () => {
    const w = mountEditor({ requiredSettings: ['title', 'slug'] });

    expect((w.vm as any).requiredSettings).toEqual(['title', 'slug']);
  });
});

describe('Editor.vue - saveNotice data', () => {
  test.each([
    ['nothing is passed', undefined],
    ['requiredSettings is passed', { requiredSettings: ['title'] }]
  ])('starts as an empty string (no notice before any save attempt) when %s', (_label, props) => {
    const w = mountEditor(props);

    expect((w.vm as any).saveNotice).toBe('');
  });

  test('save-validation-error is declared in emits', () => {
    const options = (Editor as any).options ?? Editor;

    expect(Array.isArray(options.emits)).toBe(true);
    expect(options.emits).toContain('save-validation-error');
  });
});

describe('Editor.vue - empty schema save', () => {
  test('does not throw without $showToast, sets saveNotice and emits save-validation-error, no save', () => {
    const w = mountEditor();

    expect(() => (w.vm as any).onSave()).not.toThrow();

    expect((w.vm as any).saveNotice).toBe('Empty page schema!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty page schema!']);
    expect(w.emitted()['save']).toBeUndefined();
  });

  test('a later successful save clears the stale notice and saves the schema and options', () => {
    const w = mountEditor();

    (w.vm as any).onSave();
    expect((w.vm as any).saveNotice).toBe('Empty page schema!');

    // Drive the page into a saveable state through the component's own update paths: a real
    // parse() on the builder (the same call the host schema prop makes) and setData for pageOptions.
    parseHero(w);
    (w as any).setData(FILLED_OPTIONS);
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('');

    const payload = w.emitted()['save'][0][0] as any;

    expect(Array.isArray(payload.schema)).toBe(true);
    expect(payload.settings.main.title).toBe('Home');
    expect(payload.settings.main.slug).toBe('home');
    // The successful save did not re-emit the validation error.
    expect(w.emitted()['save-validation-error']).toHaveLength(1);
  });

  test('still blocks the save when requiredSettings is empty', () => {
    const w = mountEditor({ requiredSettings: [] });

    // No schema parsed: the empty-schema branch, independent of the prop.
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('Empty page schema!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty page schema!']);
    expect(w.emitted()['save']).toBeUndefined();
  });
});

describe('Editor.vue - empty options save', () => {
  test('a non-empty page with empty options sets saveNotice, emits save-validation-error and raises the options modal', () => {
    const w = mountEditor();

    parseHero(w);

    expect(() => (w.vm as any).onSave()).not.toThrow();

    expect((w.vm as any).saveNotice).toBe('Empty options!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty options!']);
    expect(w.emitted()['save']).toBeUndefined();
    expect(usePageBuilderStore().optionsModal.isShow).toBe(true);
  });

  test('a later successful save clears the stale empty-options notice', () => {
    const w = mountEditor();

    parseHero(w);
    (w.vm as any).onSave();
    expect((w.vm as any).saveNotice).toBe('Empty options!');

    (w as any).setData(FILLED_OPTIONS);
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('');
    expect(w.emitted()['save']).toHaveLength(1);
    expect(w.emitted()['save-validation-error']).toHaveLength(1);
  });

  test('still blocks the save when requiredSettings is empty (the options-presence check is the only guard left)', () => {
    const w = mountEditor({ requiredSettings: [] });

    parseHero(w);
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('Empty options!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty options!']);
    expect(w.emitted()['save']).toBeUndefined();
  });

  test('with no requiredSettings at all an empty-options save is blocked and a filled one proceeds', () => {
    // Existing consumers that pass no `requiredSettings` must keep working.
    const w = mountEditor();

    parseHero(w);
    (w.vm as any).onSave();
    expect((w.vm as any).saveNotice).toBe('Empty options!');

    (w as any).setData({ pageOptions: { anything: 'x' } });
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('');
    expect(w.emitted()['save']).toHaveLength(1);
    expect(w.emitted()['save-validation-error']).toHaveLength(1);
  });
});

describe('Editor.vue - save validates the requiredSettings prop', () => {
  test('a filled requiredSettings path lets the save through even when another path is empty', () => {
    // Only `main.title` is declared required and it holds a value: a hard-coded list would also
    // have demanded the empty `main.slug`.
    const w = mountEditor({ requiredSettings: ['main.title'] });

    parseHero(w);
    (w as any).setData({ pageOptions: { main: { title: 'Home', slug: '' } } });
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('');
    expect(w.emitted()['save-validation-error']).toBeUndefined();

    const payload = w.emitted()['save'][0][0] as any;

    expect(payload.settings.main.title).toBe('Home');
    expect(payload.settings.main.slug).toBe('');
  });

  test('a missing requiredSettings path blocks the save with the notice and the emit', () => {
    const w = mountEditor({ requiredSettings: ['main.title'] });

    parseHero(w);
    (w as any).setData({ pageOptions: { main: { title: '', slug: 'home' } } });
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('Empty options!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty options!']);
    expect(w.emitted()['save']).toBeUndefined();
  });

  test('filling the missing requiredSettings path lets the next save through', () => {
    const w = mountEditor({ requiredSettings: ['main.title'] });

    parseHero(w);
    (w as any).setData({ pageOptions: { main: { title: '', slug: 'home' } } });
    (w.vm as any).onSave();
    expect(w.emitted()['save']).toBeUndefined();

    (w as any).setData({ pageOptions: { main: { title: 'Home', slug: 'home' } } });
    (w.vm as any).onSave();

    expect((w.vm as any).saveNotice).toBe('');
    expect(w.emitted()['save']).toHaveLength(1);
  });

  test('a path the host did not declare is not validated at all', () => {
    const w = mountEditor({ requiredSettings: ['main.title'] });

    parseHero(w);
    (w as any).setData({ pageOptions: { main: { title: 'Home' } } });
    (w.vm as any).onSave();

    expect(w.emitted()['save']).toHaveLength(1);
    expect(w.emitted()['save-validation-error']).toBeUndefined();
    expect((w.vm as any).saveNotice).toBe('');
  });
});

describe('Editor.vue - inline save-notice banner (.pb-save-notice)', () => {
  test('renders no banner before any save attempt', async () => {
    const showToast = vi.fn();
    const w = mountEditor(undefined, showToast);

    await flush(w);

    expect(w.find('.pb-save-notice').exists()).toBe(false);
    expect(showToast).not.toHaveBeenCalled();
  });

  test('an empty-schema save renders the banner with the notice text and skips the host toast', async () => {
    const showToast = forbiddenToast();
    const w = mountEditor(undefined, showToast);

    (w.vm as any).onSave();
    await flush(w);

    const banner = w.find('.pb-save-notice');

    expect(banner.exists()).toBe(true);
    expect(banner.attributes('role')).toBe('alert');
    expect(banner.text()).toBe('Empty page schema!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty page schema!']);
    expect(w.emitted()['save']).toBeUndefined();
    expect(showToast).not.toHaveBeenCalled();
  });

  test('an empty-options save renders the banner with the notice text and skips the host toast', async () => {
    const showToast = forbiddenToast();
    const w = mountEditor(undefined, showToast);

    parseHero(w);
    (w.vm as any).onSave();
    await flush(w);

    const banner = w.find('.pb-save-notice');

    expect(banner.exists()).toBe(true);
    expect(banner.attributes('role')).toBe('alert');
    expect(banner.text()).toBe('Empty options!');
    expect(w.emitted()['save-validation-error'][0]).toEqual(['Empty options!']);
    expect(w.emitted()['save']).toBeUndefined();
    expect(showToast).not.toHaveBeenCalled();
  });

  test('a later successful save removes the banner again', async () => {
    const showToast = forbiddenToast();
    const w = mountEditor(undefined, showToast);

    parseHero(w);
    (w.vm as any).onSave();
    await flush(w);
    expect(w.find('.pb-save-notice').exists()).toBe(true);

    (w as any).setData(FILLED_OPTIONS);
    (w.vm as any).onSave();
    await flush(w);

    expect(w.find('.pb-save-notice').exists()).toBe(false);
    expect(w.emitted()['save']).toHaveLength(1);
    expect(showToast).not.toHaveBeenCalled();
  });

  test('toolbar Save on an empty page renders the banner with no host $showToast', async () => {
    const w = mountEditorWithToolbar();

    expect((w.vm as any).$showToast).toBeUndefined();

    const saveButtons = w.findAll('[aria-label="page-builder.toolbar.save"]');
    const saveButton = saveButtons[saveButtons.length - 1];

    expect(saveButton.exists()).toBe(true);
    await saveButton.trigger('click');
    await flush(w);

    const banner = w.find('.pb-save-notice');

    expect(banner.exists()).toBe(true);
    expect(banner.attributes('role')).toBe('alert');
    expect(banner.text()).toBe('Empty page schema!');
    expect(w.emitted()['save']).toBeUndefined();
  });
});
