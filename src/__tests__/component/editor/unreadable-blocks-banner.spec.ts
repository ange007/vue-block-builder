// @vitest-environment jsdom
/**
 * Editor.vue — unreadable-blocks banner (stage 3 of
 * vbb-ux-unreadable-blocks-banner-and-save-confirm).
 *
 * A page saved with a newer block library carries identifiers this build
 * cannot instantiate; the parser keeps them as inert placeholders and records
 * them on `parseErrors`. The Editor must surface exactly ONE banner when the
 * parsed structure holds such blocks, naming the count and the identifiers,
 * and never leak the raw i18n key `page-builder.` into the markup.
 *
 * The Editor is MOUNTED with a real `PB_I18N_KEY` translator injected (the same
 * injection Index.vue performs for the host's `$t`), so the banner renders a
 * real translated string. Same mount pattern as the sibling
 * editor/*.spec.ts files.
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';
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

beforeEach(() => {
  setActivePinia(createPinia());
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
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

// The banner lives at the top of the editor shell; the heavy canvas children
// (toolbar, modals, draggable, ...) are irrelevant to it, so stub them all.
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
      propsData: { schema },
      mocks: { $t: t },
      provide: { [PB_I18N_KEY as any]: t },
      global: { stubs: EDITOR_STUBS }
    } as any
  );

describe('Editor.vue — unreadable-blocks banner', () => {
  test('renders exactly one banner naming the count and the identifier for an unknown nested block', async () => {
    const w = mountEditor(SCHEMA_WITH_UNKNOWN_NESTED);

    await (w.vm as any).$nextTick();
    await (w.vm as any).$nextTick();

    const banners = w.findAll('[data-test="pb-unreadable-blocks-banner"]');

    expect(banners.length).toBe(1);
    expect(w.html()).toContain('pb-unreadable-blocks-banner');

    const text = banners.at(0)?.text() ?? w.find('[data-test="pb-unreadable-blocks-banner"]').text();

    expect(text).toContain('1');
    expect(text).toContain('from-a-newer-library');
    expect(text).not.toContain('page-builder.');
  });

  test('renders no banner for a fully readable page', async () => {
    const w = mountEditor([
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
    ] as unknown[]);

    await (w.vm as any).$nextTick();
    await (w.vm as any).$nextTick();

    expect(w.find('[data-test="pb-unreadable-blocks-banner"]').exists()).toBe(false);
  });

  test('renders no banner for an empty page', async () => {
    const w = mountEditor([]);

    await (w.vm as any).$nextTick();
    await (w.vm as any).$nextTick();

    expect(w.find('[data-test="pb-unreadable-blocks-banner"]').exists()).toBe(false);
  });
});
