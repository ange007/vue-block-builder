import { describe, it, expect } from 'vitest';

import '../../../sections';
import '../../../elements';
import '../../../blocks';
import PageBuilder from '../../../core/PageBuilder';
import { validatePage } from '../../../core/pageSchema';
import { getBuiltInTemplates } from '../../../utils/pageTemplates';
import { withFreshIds, withoutGlobalRefs } from '../../../utils/globalSections';

const texts = (value: unknown, found: Array<Record<string, string>> = []): Array<Record<string, string>> => {
  if (Array.isArray(value)) {
    value.forEach(item => texts(item, found));
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;

    if (typeof record.en === 'string' && typeof record.uk === 'string') {
      found.push(record as Record<string, string>);
    } else {
      Object.values(record).forEach(item => texts(item, found));
    }
  }

  return found;
};

describe('built-in page templates', () => {
  const templates = getBuiltInTemplates();

  it('offers a landing, pricing, about and contact page', () => {
    expect(templates.map(t => t.id)).toEqual([
      'builtin-landing',
      'builtin-pricing',
      'builtin-about',
      'builtin-contacts'
    ]);
  });

  it.each(templates.map(t => [t.id, t] as const))('%s is a valid page of registered blocks', (_id, template) => {
    const parsed = new PageBuilder(JSON.parse(JSON.stringify(template.schema)));

    expect(validatePage(template.schema).valid).toBe(true);
    expect(parsed.count()).toBe(template.schema.length);
    expect((parsed.items() as any).parseErrors).toEqual([]);
  });

  it.each(templates.map(t => [t.id, t] as const))('%s has its texts in English and in Ukrainian', (_id, template) => {
    const localized = texts(template.schema);

    expect(localized.length).toBeGreaterThan(3);
    expect(localized.filter(text => text.en.trim() === '' || text.uk.trim() === '')).toEqual([]);
  });

  it('hands out a fresh copy on every call', () => {
    const first = getBuiltInTemplates();

    (first[0].schema[0] as any).identifier = 'changed';

    expect((getBuiltInTemplates()[0].schema[0] as any).identifier).toBe('hero');
  });
});

describe('copies of nodes', () => {
  const nodes = [
    {
      identifier: 'section',
      id: 'a',
      items: [{ identifier: 'column', id: 'b', items: [{ identifier: 'text', id: 'c' }] }]
    }
  ];

  it('withFreshIds gives every node a new id and leaves the original alone', () => {
    const copy = withFreshIds(nodes) as any[];
    const ids = [copy[0].id, copy[0].items[0].id, copy[0].items[0].items[0].id];

    expect(ids).not.toContain('a');
    expect(ids).not.toContain('b');
    expect(ids).not.toContain('c');
    expect(new Set(ids).size).toBe(3);
    expect(nodes[0].id).toBe('a');
  });

  it('withoutGlobalRefs drops references at any depth', () => {
    const ref = { identifier: 'global-section', data: { main: { ref: 'x' } } };
    const copy = withoutGlobalRefs([ref, { identifier: 'section', items: [ref, { identifier: 'text' }] }]) as any[];

    expect(copy).toHaveLength(1);
    expect(copy[0].items.map((n: any) => n.identifier)).toEqual(['text']);
  });
});
