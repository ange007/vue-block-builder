import { describe, test, expect } from 'vitest';
import Faq from '../../../sections/Faq';
import Gallery from '../../../sections/Gallery';

const dataSourceKeys = (section: { getEditOptionsDataSourceTab: () => any[] }): string[] =>
  section.getEditOptionsDataSourceTab().map(input => input.key);

describe('FAQ section, editor options', () => {
  test('the main tab offers an opt-in switch for FAQPage structured data, off by default', () => {
    const field = (new Faq(undefined, {}).getEditOptionsMainTab() as any[]).find(input => input.key === 'json-ld');

    expect(field).toBeDefined();
    expect(field.type).toBe('switch');
    expect(field.value).toBe(false);
  });

  test('a FAQ announces structured data only when the author switched it on', () => {
    expect(new Faq(undefined, {}).hasStructuredData()).toBe(false);
    expect(new Faq(undefined, { data: { main: { 'json-ld': true } } }).hasStructuredData()).toBe(true);
  });

  test('the data-source tab of an items section has a field mapping, listing the item fields', () => {
    const mapping = new Faq(undefined, {})
      .getEditOptionsDataSourceTab()
      .find((input: any) => input.key === 'mapping') as any;

    expect(mapping.type).toBe('compact-list');
    expect(mapping.inputs.map((input: any) => input.key)).toEqual(['from', 'to']);
  });

  test('a section that is not made of items has no mapping in its data-source tab', () => {
    expect(dataSourceKeys(new Gallery(undefined, {}))).not.toContain('mapping');
  });
});
