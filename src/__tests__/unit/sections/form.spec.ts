import { describe, test, expect } from 'vitest';
import Form from '../../../sections/Form';

describe('Form section', () => {
  test('identifier is form', () => {
    expect(Form._identifier).toBe('form');
  });

  test('getDefaultSchema has 3 default fields', () => {
    const f = new Form(undefined, {});
    const schema = f.getDefaultSchema() as any;

    expect(schema.data.main.fields).toHaveLength(3);
    expect(schema.data.main.fields[0].type).toBe('text');
    expect(schema.data.main.fields[1].type).toBe('email');
    expect(schema.data.main.fields[2].type).toBe('textarea');
  });

  test('getDefaultSchema has submit-label', () => {
    const f = new Form(undefined, {});
    const schema = f.getDefaultSchema() as any;

    expect(schema.data.main['submit-label']).toBe('Send');
  });

  test('getDefaultSchema has success-message', () => {
    const f = new Form(undefined, {});
    const schema = f.getDefaultSchema() as any;

    expect(schema.data.main['success-message']).toBe("Thank you! We'll be in touch.");
  });

  test('getSectionSpecificOptions includes compact-list for fields', () => {
    const f = new Form(undefined, {});
    const opts = (f as any).getSectionSpecificOptions();
    const fieldsList = opts.find((o: any) => o.key === 'fields');

    expect(fieldsList.type).toBe('compact-list');
    expect(fieldsList.inputs.map((i: any) => i.key)).toEqual(expect.arrayContaining(['type', 'label', 'required']));
  });

  test('getSectionSpecificOptions includes action-type select', () => {
    const f = new Form(undefined, {});
    const opts = (f as any).getSectionSpecificOptions();
    const actionType = opts.find((o: any) => o.key === 'action-type');

    expect(actionType.type).toBe('select');
    expect(Object.keys(actionType.items)).toEqual(['none', 'webhook', 'email']);
  });

  test('allowsManualChildInsertion is false', () => {
    const f = new Form(undefined, {});

    expect(f.allowsManualChildInsertion()).toBe(false);
  });

  test('canBeInserted is true', () => {
    const f = new Form(undefined, {});

    expect(f.canBeInserted()).toBe(true);
  });

  test('main tab contains common + specific options', () => {
    const f = new Form(undefined, {});
    const tabs = f.getEditOptionsMainTab();
    const keys = tabs.map((t: any) => t.key);

    expect(keys).toContain('size');
    expect(keys).toContain('fields');
    expect(keys).toContain('submit-label');
    expect(keys).toContain('success-message');
  });
});
