// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { EditFormInputs } from 'vue-edit-form-inputs';
import Text from '../../../elements/Text';

describe('Text element options', () => {
  // The choices were given as `buttons`, which the form library's toggle group does not read: the field showed
  // its label over an empty row.
  it('the style field offers bold, italic, underline and strikethrough, any of them at once', async () => {
    const style = new Text(undefined, {}).getEditOptionsMainTab().find((field: any) => field.key === 'style');
    const Host = defineComponent({
      render: () => h(EditFormInputs as any, { modelValue: {}, schema: [style], uiAdapter: 'native' })
    });
    const w = mount(Host, { attachTo: document.body });

    await vi.waitFor(() => expect(w.findAll('[data-field-key="style"] button')).toHaveLength(4), { timeout: 3000 });

    const buttons = w.findAll('[data-field-key="style"] button');

    await buttons[0].trigger('click');
    await buttons[1].trigger('click');

    const form = w.findComponent(EditFormInputs as any);

    expect(form.emitted('update:modelValue')!.at(-1)![0]).toEqual({ style: ['bold', 'italic'] });
    w.unmount();
  });
});
