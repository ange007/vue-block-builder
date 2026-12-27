import { describe, test, expect } from 'vitest';
import Contacts from '../../../sections/Contacts';
import AnnouncementBar from '../../../sections/AnnouncementBar';

const mainField = (key: string): any =>
  (new Contacts(undefined, {}).getEditOptionsMainTab() as any[]).find(input => input.key === key);

describe('Contacts section, editor options', () => {
  test('the main tab offers an opt-in switch for organisation structured data, off by default', () => {
    expect(mainField('json-ld')).toMatchObject({ type: 'switch', value: false });
  });

  test('the type setting chooses between Organization (default) and LocalBusiness', () => {
    const field = mainField('json-ld-type');

    expect(field.value).toBe('organization');
    expect(Object.keys(field.items)).toEqual(['organization', 'localbusiness']);
  });

  test('a contacts section announces structured data of the organisation kind only when switched on', () => {
    const on = new Contacts(undefined, { data: { main: { 'json-ld': true } } });

    expect(new Contacts(undefined, {}).hasStructuredData()).toBe(false);
    expect(on.hasStructuredData()).toBe(true);
    expect(on.structuredDataKind()).toBe('organization');
  });

  test.each([
    ['contacts', Contacts],
    ['announcement-bar', AnnouncementBar]
  ])(
    'the data-source tab of the single-object section %s has a field mapping listing the keys of its object',
    (_name, Section) => {
      const mapping = (new Section(undefined, {}) as any)
        .getEditOptionsDataSourceTab()
        .find((input: any) => input.key === 'mapping');

      expect(mapping.type).toBe('compact-list');
      expect(mapping.inputs.map((input: any) => input.key)).toEqual(['from', 'to']);
    }
  );
});
