import { describe, test, expect } from 'vitest';
import Form from '../../../sections/Form';

const sectionOptions = () => new (Form as any)({}, null).getSectionSpecificOptions() as any[];
const fieldInputs = () => sectionOptions().find(o => o.key === 'fields').inputs as any[];

describe('Form section completeness', () => {
  test('field type select offers exactly the supported field types', () => {
    const typeInput = fieldInputs().find(i => i.key === 'type');

    expect(Object.keys(typeInput.items).sort()).toEqual([
      'checkbox',
      'date',
      'email',
      'file',
      'hidden',
      'iframe',
      'image',
      'number',
      'select',
      'tel',
      'text',
      'textarea',
      'url'
    ]);
  });

  test.each([
    ['accept', 'text', 'file/image upload filter'],
    ['src', 'text', 'iframe source'],
    ['step', 'spin-number', 'multi-step wizard'],
    ['show-if-key', 'text', 'conditional fields'],
    ['show-if-equals', 'text', 'conditional fields']
  ])('field schema has a %s input of type %s (%s)', (key, type) => {
    expect(fieldInputs().find(i => i.key === key)?.type).toBe(type);
  });

  test('section options include the multi-step switch', () => {
    expect(sectionOptions().find(o => o.key === 'multi-step')?.type).toBe('switch');
  });

  test('default schema preserves the original text, email, textarea fields (backward compat)', () => {
    const def = new (Form as any)({}, null).getDefaultSchema();

    expect(def.data.main.fields.map((f: any) => f.type)).toEqual(['text', 'email', 'textarea']);
  });
});
