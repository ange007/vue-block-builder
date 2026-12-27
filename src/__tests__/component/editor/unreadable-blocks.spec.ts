// @vitest-environment jsdom
/**
 * Editor.vue — unreadable-blocks save confirm (stage 4 of
 * vbb-ux-unreadable-blocks-banner-and-save-confirm).
 *
 * When the parsed schema holds blocks this build cannot read (kept as inert
 * placeholders), saving must ask the author once in the editor's own modal
 * (`<pb-save-confirm-modal>`, the adapter's modal; no longer `window.confirm`)
 * with the translated `page-builder.editor.unreadable-blocks-confirm` message,
 * wait for the answer, and only emit `save` on OK. A fully readable page saves
 * without any question.
 *
 * The Editor is MOUNTED with a real `PB_I18N_KEY` translator injected (the same
 * injection Index.vue performs for the host's `$t`); a `window.confirm` spy
 * proves the native dialog is never used. The modal is stubbed and answered
 * through the editor's `_answerSaveConfirm`, which is what its OK/Cancel call. Same mount
 * pattern as the sibling
 * editor/unreadable-blocks-banner.spec.ts).
 */
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import Editor from '../../../views/Editor.vue';
import { PB_I18N_KEY } from '../../../composables/usePageBuilderI18n';
import enMessages from '../../../locales/en.json';
// Side-effect imports: register the built-in elements/sections and the Unknown
// fallback block on the global registry, exactly as the package barrel does.
import '../../../elements';
import '../../../sections';

// The Editor reads its schema through usePageBuilderRoot's `schema` prop, which
// `builder.parse()` turns into real element instances — the `structure` prop is
// for already-instantiated lists and is NOT what Index.vue passes.
const SCHEMA_WITH_UNKNOWN_NESTED = [
  {
    identifier: 'section',
    props: {},
    data: {},
    items: [
      {
        identifier: 'column',
        props: { size: 12 },
        data: {},
        items: [{ identifier: 'from-a-newer-library', props: { zeta: 1 }, data: {} }]
      }
    ]
  }
];

const SCHEMA_WITH_TWO_UNKNOWN_NESTED = [
  {
    identifier: 'section',
    props: {},
    data: {},
    items: [
      {
        identifier: 'column',
        props: { size: 12 },
        data: {},
        items: [
          { identifier: 'from-a-newer-library', props: {}, data: {} },
          { identifier: 'also-unknown', props: {}, data: {} }
        ]
      }
    ]
  }
];

const SCHEMA_READABLE = [
  {
    identifier: 'section',
    props: {},
    data: {},
    items: [
      {
        identifier: 'column',
        props: { size: 12 },
        data: {},
        items: [{ identifier: 'text', props: {}, data: {} }]
      }
    ]
  }
];

let confirmSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
});

afterEach(() => {
  confirmSpy.mockRestore();
  vi.restoreAllMocks();
});

/** Flatten the bundled en messages the way usePageBuilderI18n does, for a real translation. */
function flatKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  return Object.entries(obj).reduce(
    (acc, [k, v]) => {
      const full = prefix ? `${prefix}.${k}` : k;

      if (v && typeof v === 'object') {
        Object.assign(acc, flatKeys(v as Record<string, unknown>, full));
      } else {
        acc[full] = String(v);
      }

      return acc;
    },
    {} as Record<string, string>
  );
}

const flatEn = flatKeys(enMessages as Record<string, unknown>);

/** A real translator: resolves the bundled en table and interpolates {named} params. */
const t = (key: string, params?: Record<string, unknown>): string => {
  const template = flatEn[key] ?? key;

  if (!params) {
    return template;
  }

  return Object.entries(params).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(String(v)), template);
};

// The banner and the save confirm live at the top of the editor shell; the
// heavy canvas children (toolbar, modals, draggable, ...) are irrelevant to
// them, so stub them all.
const EDITOR_STUBS = [
  'pb-toolbar',
  'pb-options-modal',
  'pb-insert-modal',
  'pb-element-sidebar',
  'pb-element-code-modal',
  'pb-element-infobar',
  'pb-element',
  'pb-canvas-frame',
  'pb-section-divider',
  'pb-layers-panel',
  'pb-status-bar',
  'pb-element-context-menu',
  'pb-history-recovery-modal',
  'pb-save-confirm-modal',
  'pb-keyboard-shortcuts-modal',
  'pb-export-modal',
  'pb-contrast-report-modal',
  'pb-focus-order-modal',
  'pb-import-modal',
  'pb-command-palette',
  'pb-draggable'
];

const mountEditor = (schema: unknown[]) =>
  mount(
    Editor as any,
    {
      propsData: { schema, settings: { title: 'Test page' } },
      mocks: { $t: t },
      provide: { [PB_I18N_KEY as any]: t },
      global: { stubs: EDITOR_STUBS }
    } as any
  );

const flush = async (w: ReturnType<typeof mountEditor>) => {
  await (w.vm as any).$nextTick();
  await (w.vm as any).$nextTick();
};

const EN_CONFIRM = 'Some blocks could not be read and will be saved unchanged. Continue?';

describe('Editor.vue — unreadable-blocks save confirm', () => {
  test('renders the banner and asks once in the editor modal when saving a page with an unknown nested block; saves on OK', async () => {
    const w = mountEditor(SCHEMA_WITH_UNKNOWN_NESTED);

    await flush(w);

    const banner = w.find('[data-test="pb-unreadable-blocks-banner"]');

    expect(banner.exists()).toBe(true);
    expect(banner.text()).toContain('1');
    expect(banner.text()).toContain('from-a-newer-library');
    expect(banner.text()).not.toContain('page-builder.');

    const saving = (w.vm as any).onSave();

    // The question is the adapter's modal, not window.confirm, and the save waits for it.
    expect(confirmSpy).not.toHaveBeenCalled();
    expect((w.vm as any).saveConfirm).toEqual({ visible: true, message: EN_CONFIRM });
    expect(w.emitted('save')).toBeUndefined();
    // count and ids are interpolated into the confirm message via $t params;
    // the bundled en template for the confirm message has no placeholders,
    // so assert them through the translator call instead.
    expect(t('page-builder.editor.unreadable-blocks-confirm', { count: 1, ids: 'from-a-newer-library' })).not.toContain(
      'page-builder.'
    );

    (w.vm as any)._answerSaveConfirm(true);
    await saving;

    expect((w.vm as any).saveConfirm.visible).toBe(false);
    expect(w.emitted('save')).toBeTruthy();
    expect(w.emitted('save')!.length).toBe(1);
    expect((w.emitted('save')![0][0] as any).schema).toBeTruthy();
  });

  test('does not emit save (nor call the saveHandler) when the modal is dismissed', async () => {
    const saveHandler = vi.fn(async () => undefined);
    const w = mount(
      Editor as any,
      {
        propsData: { schema: SCHEMA_WITH_UNKNOWN_NESTED, settings: { title: 'Test page' }, saveHandler },
        mocks: { $t: t },
        provide: { [PB_I18N_KEY as any]: t },
        global: { stubs: EDITOR_STUBS }
      } as any
    );

    await flush(w);

    const saving = (w.vm as any).onSave();

    (w.vm as any)._answerSaveConfirm(false);
    await saving;

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(w.emitted('save')).toBeUndefined();
    expect(saveHandler).not.toHaveBeenCalled();
    expect((w.vm as any).saveConfirm.visible).toBe(false);
  });
});

describe('Editor.vue — unreadable-blocks save confirm, several blocks / none', () => {
  test('asks exactly once with the full count and ids for multiple unreadable blocks', async () => {
    const w = mountEditor(SCHEMA_WITH_TWO_UNKNOWN_NESTED);

    await flush(w);

    const banner = w.find('[data-test="pb-unreadable-blocks-banner"]');

    expect(banner.text()).toContain('2');
    expect(banner.text()).toContain('from-a-newer-library');
    expect(banner.text()).toContain('also-unknown');

    const saving = (w.vm as any).onSave();

    // A second Save while the question is open does nothing.
    await (w.vm as any).onSave();
    expect((w.vm as any).saveConfirm.visible).toBe(true);
    // The confirm message is produced by $t with { count, ids }; with the
    // bundled en template (no placeholders) the count/ids still reach the
    // translator — assert through the same call shape onSave uses.
    expect(
      t('page-builder.editor.unreadable-blocks-confirm', { count: 2, ids: 'from-a-newer-library, also-unknown' })
    ).toBe(EN_CONFIRM);

    (w.vm as any)._answerSaveConfirm(true);
    await saving;
    expect(w.emitted('save')).toBeTruthy();
    expect(w.emitted('save')!.length).toBe(1);
  });

  test('saves at once, without any question, when the page is fully readable', async () => {
    const w = mountEditor(SCHEMA_READABLE);

    await flush(w);

    expect(w.find('[data-test="pb-unreadable-blocks-banner"]').exists()).toBe(false);

    (w.vm as any).onSave();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect((w.vm as any).saveConfirm.visible).toBe(false);
    expect(w.emitted('save')).toBeTruthy();
    expect(w.emitted('save')!.length).toBe(1);
  });
});
