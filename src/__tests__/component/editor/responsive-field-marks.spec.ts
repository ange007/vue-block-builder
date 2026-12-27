// @vitest-environment jsdom
/**
 * The page builder draws its own responsive marks on option fields through the form library's
 * host slots (#label-append, #after-field). The form library stopped drawing them itself, so
 * without these slots the "overridden below" dot and the "Inherit" button would vanish.
 */
import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import { EditFormInputs } from 'vue-edit-form-inputs';
import PbResponsiveFieldMarks from '../../../editor/ResponsiveFieldMarks.vue';

const $t = (key: string) => key;

describe('responsive field marks', () => {
  it('draws the dot for a field overridden on smaller breakpoints and nothing for a plain one', () => {
    const marked = mount(PbResponsiveFieldMarks, {
      props: { input: { hasOverridesBelow: ['tablet', 'mobile'] }, part: 'label' },
      global: { mocks: { $t } }
    });
    const plain = mount(PbResponsiveFieldMarks, {
      props: { input: { hasOverridesBelow: [] }, part: 'label' },
      global: { mocks: { $t } }
    });

    expect(marked.find('.pb-override-badge').exists()).toBe(true);
    expect(marked.find('.pb-override-badge').attributes('title')).toContain('tablet, mobile');
    expect(plain.find('.pb-override-badge').exists()).toBe(false);
  });

  it('the Inherit button calls the input onInherit', async () => {
    const onInherit = vi.fn();
    const w = mount(PbResponsiveFieldMarks, {
      props: { input: { responsiveOverride: true, onInherit }, part: 'after' },
      global: { mocks: { $t } }
    });

    await w.find('.pb-inherit-btn').trigger('click');
    expect(onInherit).toHaveBeenCalledTimes(1);
  });

  it('fills the form library host slots: the marks appear inside a real <edit-form-inputs>', async () => {
    const onInherit = vi.fn();
    const Host = defineComponent({
      render: () =>
        h(
          EditFormInputs as any,
          {
            modelValue: { title: 'x' },
            schema: [
              {
                type: 'text',
                key: 'title',
                label: 'Title',
                hasOverridesBelow: ['mobile'],
                responsiveOverride: true,
                onInherit
              }
            ],
            uiAdapter: 'native'
          },
          {
            'label-append': ({ field }: any) => h(PbResponsiveFieldMarks, { input: field, part: 'label' }),
            'after-field': ({ field }: any) => h(PbResponsiveFieldMarks, { input: field, part: 'after' })
          }
        )
    });
    const w = mount(Host, { global: { mocks: { $t } }, attachTo: document.body });

    await flushPromises();
    await vi.waitFor(() => expect(w.find('.pb-inherit-btn').exists()).toBe(true), { timeout: 3000 });
    expect(w.find('.pb-override-badge').exists()).toBe(true);
    w.unmount();
  });
});
