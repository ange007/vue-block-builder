import { describe, it, expect } from 'vitest';
import {
  fillTemplate,
  normalizeSearchFields,
  parseStaticOptions,
  readOptionRows,
  resolveSearchUrl,
  submitTemplates
} from '../../../utils/searchForm';

describe('search URL templates', () => {
  it.each([
    [
      'both values given: the main template',
      ['/uk/{service}/{settlement}', '/uk/{service}'],
      { service: 'plumber', settlement: 'kyiv' },
      '/uk/plumber/kyiv'
    ],
    [
      'a value missing: the next template that can be filled',
      ['/uk/{service}/{settlement}', '/uk/{service}'],
      { service: 'plumber', settlement: '' },
      '/uk/plumber'
    ],
    [
      'a value of only spaces counts as missing',
      ['/uk/{service}/{settlement}', '/uk/{service}'],
      { service: 'plumber', settlement: '  ' },
      '/uk/plumber'
    ],
    ['the fallbacks are tried in order', ['/a/{x}/{y}', '/b/{x}/{z}', '/c/{x}'], { x: '1', y: '', z: '3' }, '/b/1/3'],
    ['nothing fits: no URL', ['/uk/{service}'], { service: '' }, null],
    ['a template without placeholders always fits', ['/uk/all'], {}, '/uk/all'],
    ['values are URL-encoded', ['/search?q={q}'], { q: 'a b&c/ж' }, '/search?q=a%20b%26c%2F%D0%B6']
  ])('%s', (_name, templates, values, expected) => {
    expect(resolveSearchUrl(templates as string[], values as Record<string, string>)).toBe(expected);
  });

  it.each([
    [
      '{locale} is the page language, in the main template',
      { service: 'guard', settlement: 'kyiv' },
      'uk',
      '/uk/guard/kyiv'
    ],
    ['{locale} is filled in a fallback template too', { service: 'guard', settlement: '' }, 'uk', '/uk/guard'],
    [
      'a field named locale does not replace the page language',
      { service: 'guard', settlement: 'kyiv', locale: 'xx' },
      'uk',
      '/uk/guard/kyiv'
    ],
    [
      'an unknown page language is not filled from a field named locale',
      { service: 'guard', settlement: 'kyiv', locale: 'xx' },
      '',
      null
    ]
  ])('%s', (_name, values, locale, expected) => {
    const templates = ['/{locale}/{service}/{settlement}', '/{locale}/{service}'];

    expect(resolveSearchUrl(templates, values as Record<string, string>, { locale })).toBe(expected);
  });

  it('a placeholder is replaced everywhere it appears', () => {
    expect(fillTemplate('/{a}/{a}', { a: 'x' })).toBe('/x/x');
  });

  it('the main template comes first, then the fallbacks line by line, blanks dropped', () => {
    expect(submitTemplates('/a/{x}', '/b/{y}\n\n  /c  \n')).toEqual(['/a/{x}', '/b/{y}', '/c']);
  });
});

describe('search options', () => {
  it('static options are lines of value|label, or just the value', () => {
    expect(parseStaticOptions('plumber|Plumber\nelectrician\n\n')).toEqual([
      { value: 'plumber', label: 'Plumber' },
      { value: 'electrician', label: 'electrician' }
    ]);
  });

  it('rows of an endpoint are read through the configured value and label fields', () => {
    expect(readOptionRows([{ slug: 'kyiv', name: 'Київ' }, 'Lviv', { slug: '' }], 'slug', 'name')).toEqual([
      { value: 'kyiv', label: 'Київ' },
      { value: 'Lviv', label: 'Lviv' }
    ]);
  });

  it('an answer that is not a list gives no options', () => {
    expect(readOptionRows({ data: [] }, 'value', 'label')).toEqual([]);
  });
});

describe('search fields as the schema holds them', () => {
  it('texts follow the page language, a row without a key is dropped, defaults fill the rest', () => {
    const fields = normalizeSearchFields(
      [
        {
          key: 'service',
          label: { en: 'Service', uk: 'Послуга' },
          type: 'select',
          'required-message': { en: 'Pick one' }
        },
        { label: 'no key' }
      ],
      'uk',
      'en'
    );

    expect(fields).toHaveLength(1);
    expect(fields[0]).toMatchObject({
      key: 'service',
      label: 'Послуга',
      type: 'select',
      requiredMessage: 'Pick one',
      queryParam: 'q',
      minChars: 2,
      required: false
    });
  });
});
