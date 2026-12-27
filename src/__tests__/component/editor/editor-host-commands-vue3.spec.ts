// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { matchesShortcut, parseShortcut } from '../../../store/hostCommands';
import { loadVue3Stack } from '../vue3Stack';

/**
 * Host commands (docs/page-builder/host-api.md): `commands: [{ id, label, icon?, shortcut?, run(ctx),
 * when?(ctx), toolbar? }]` are listed in the command palette, can sit in the toolbar, and run from
 * their shortcut under the data-pb-scope rules of the built-in keys.
 */
const PAGE = () => [
  {
    identifier: 'section',
    id: 's1',
    props: {},
    data: {},
    items: [
      {
        identifier: 'column',
        id: 'c1',
        props: { size: 12 },
        data: {},
        items: [{ identifier: 'text', id: 't1', props: {}, data: {} }]
      }
    ]
  }
];

let wrapper: ReturnType<typeof mount> | undefined;
const errors: any[] = [];

const mountEditor = async (commands: any[]) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const pb = ref<any>(null);
  const Host = defineComponent({
    render: () =>
      h(PageBuilder as any, {
        ref: pb,
        mode: 'edit',
        schema: PAGE(),
        pageKey: 'host-commands-spec',
        commands,
        onError: (e: any) => errors.push(e)
      })
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();
  await flushPromises();

  return { pb, store: usePageBuilderStore() };
};

const press = (target: Element | Document, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

  target.dispatchEvent(event);

  return event;
};

const reset = () => {
  window.localStorage.clear();
  errors.length = 0;
};

const teardown = () => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
};

describe('host commands: shortcut syntax', () => {
  it('parses Mod, Alt, Shift and one key', () => {
    expect(parseShortcut('Mod+Shift+L')).toEqual({ mod: true, alt: false, shift: true, key: 'l' });
    expect(parseShortcut('alt+1')).toEqual({ mod: false, alt: true, shift: false, key: '1' });
    expect(parseShortcut('Mod')).toBeNull();
  });

  it('matches exactly: Mod is Ctrl or Cmd, extra modifiers do not match', () => {
    const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

    expect(matchesShortcut(key({ key: 'L', ctrlKey: true, shiftKey: true }), 'Mod+Shift+L')).toBe(true);
    expect(matchesShortcut(key({ key: 'l', metaKey: true, shiftKey: true }), 'Mod+Shift+L')).toBe(true);
    expect(matchesShortcut(key({ key: 'l', ctrlKey: true }), 'Mod+Shift+L')).toBe(false);
    expect(matchesShortcut(key({ key: 'l', ctrlKey: true, shiftKey: true, altKey: true }), 'Mod+Shift+L')).toBe(false);
    expect(matchesShortcut(key({ key: 'l' }), 'Mod+Shift+L')).toBe(false);
  });
});

describe('host commands: palette and toolbar', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('are listed in the command palette (when() applied) and run from it with the editor context', async () => {
    const run = vi.fn();
    const { pb, store } = await mountEditor([
      { id: 'publish', label: 'Publish to site', icon: 'save', shortcut: 'Mod+Shift+P', run },
      { id: 'only-selected', label: 'Needs a selection', run: vi.fn(), when: (ctx: any) => !!ctx.selectedId }
    ]);

    store.showCommandPalette();
    await flushPromises();

    const labels = () => [...document.querySelectorAll('.pb-cmdk-item__label')].map(el => el.textContent);

    expect(labels()).toContain('Publish to site');
    expect(labels()).not.toContain('Needs a selection');
    expect(document.querySelector('.pb-cmdk-item__hint')!.textContent).toBe('Mod+Shift+P');

    pb.value.select('t1');
    await flushPromises();
    expect(labels()).toContain('Needs a selection');

    const row = [...document.querySelectorAll('.pb-cmdk-item')].find(el =>
      el.textContent!.includes('Publish to site')
    )!;

    (row as HTMLElement).click();
    await flushPromises();

    expect(run).toHaveBeenCalledOnce();

    const ctx = run.mock.calls[0][0];

    expect(ctx.selectedId).toBe('t1');
    expect(ctx.selected).toMatchObject({ id: 't1', identifier: 'text', parentId: 'c1' });
    expect(ctx.editor.getPage()).toHaveLength(1);
    expect(ctx.editor.insert('section')).toMatchObject({ ok: true });
    expect(store.commandPalette.isShow).toBe(false);
  }, 30000);

  it('toolbar: true puts a button in the toolbar that runs the command; when() hides it', async () => {
    const run = vi.fn();
    const { pb } = await mountEditor([
      { id: 'preview-site', label: 'Preview on site', toolbar: true, run },
      { id: 'delete-all', label: 'Delete all', toolbar: true, run: vi.fn(), when: (ctx: any) => ctx.isDirty },
      { id: 'palette-only', label: 'Palette only', run: vi.fn() }
    ]);

    const buttons = () =>
      [...document.querySelectorAll('[data-pb-command]')].map(el => el.getAttribute('data-pb-command'));

    expect(buttons()).toEqual(['preview-site']);

    pb.value.insert('section');
    await flushPromises();
    expect(buttons()).toEqual(['preview-site', 'delete-all']);

    (document.querySelector('[data-pb-command="preview-site"]') as HTMLElement).click();
    expect(run).toHaveBeenCalledOnce();
  }, 30000);
});

describe('host commands: shortcuts', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('run in the canvas and in the chrome, not on the page body or in a host widget, and not while typing', async () => {
    const run = vi.fn();

    await mountEditor([{ id: 'go', label: 'Go', shortcut: 'Mod+Shift+L', run }]);

    const chord = { ctrlKey: true, shiftKey: true };
    const canvas = document.querySelector('[data-pb-scope="canvas"]')!;
    const chrome = document.querySelector('[data-pb-scope="chrome"]')!;

    expect(canvas).not.toBeNull();
    expect(press(canvas, 'L', chord).defaultPrevented).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);

    press(chrome, 'L', chord);
    expect(run).toHaveBeenCalledTimes(2);

    press(document.body, 'L', chord);
    expect(run).toHaveBeenCalledTimes(2);

    const hostWidget = document.createElement('div');

    document.body.appendChild(hostWidget);
    press(hostWidget, 'L', chord);
    expect(run).toHaveBeenCalledTimes(2);

    const input = document.createElement('input');

    canvas.appendChild(input);
    press(input, 'L', chord);
    expect(run).toHaveBeenCalledTimes(2);

    press(canvas, 'L', { ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(2);
  }, 30000);

  it('a command whose when() is false does not run from its shortcut', async () => {
    const run = vi.fn();
    const { pb } = await mountEditor([
      { id: 'go', label: 'Go', shortcut: 'Alt+G', run, when: (ctx: any) => !!ctx.selectedId }
    ]);
    const canvas = document.querySelector('[data-pb-scope="canvas"]')!;

    press(canvas, 'g', { altKey: true });
    expect(run).not.toHaveBeenCalled();

    pb.value.select('t1');
    await flushPromises();
    press(canvas, 'g', { altKey: true });
    expect(run).toHaveBeenCalledOnce();
  }, 30000);
});

describe('host commands: errors', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('an invalid or duplicate command is reported and skipped; a throwing run is reported, the editor lives on', async () => {
    const boom = vi.fn(() => {
      throw new Error('boom');
    });
    const later = vi.fn().mockRejectedValue(new Error('late'));
    const { store } = await mountEditor([
      { id: 'bad', label: 'No run' },
      { id: 'boom', label: 'Boom', run: boom },
      { id: 'boom', label: 'Boom again', run: vi.fn() },
      { id: 'later', label: 'Later', run: later }
    ]);

    expect(errors.map(e => e.code)).toEqual(['invalid-command', 'invalid-command']);
    expect(store.availableHostCommands().map((c: any) => c.id)).toEqual(['boom', 'later']);

    expect(store.runHostCommand('boom')).toBe(true);
    expect(store.runHostCommand('later')).toBe(true);
    await flushPromises();

    expect(errors.slice(2)).toEqual([
      expect.objectContaining({ code: 'command-error', commandId: 'boom', source: 'commands' }),
      expect.objectContaining({ code: 'command-error', commandId: 'later' })
    ]);
    expect(store.runHostCommand('missing')).toBe(false);
  }, 30000);
});
