import { describe, test, expect } from 'vitest';
import TestimonialItem from '../../../blocks/TestimonialItem';
import TeamMember from '../../../blocks/TeamMember';
import FooterColumn from '../../../blocks/FooterColumn';

describe('TestimonialItem', () => {
  test('identifier is testimonial-item', () => expect(TestimonialItem.getIdentifier()).toBe('testimonial-item'));

  test('canBeInsertedInto accepts testimonial parent', () => {
    const b = new TestimonialItem(undefined, {});

    expect(b.canBeInsertedInto({ getIdentifier: () => 'testimonial' } as any)).toBe(true);
    expect(b.canBeInsertedInto({ getIdentifier: () => 'cards' } as any)).toBe(false);
  });

  test('Main tab includes quote, author, role, avatar, rating', () => {
    const b = new TestimonialItem(undefined, {});
    const keys = b.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toEqual(['quote', 'author', 'role', 'avatar', 'rating']);
  });

  test('rating field is spin-number 0–5', () => {
    const b = new TestimonialItem(undefined, {});
    const rating = (b.getEditOptionsMainTab() as any[]).find(i => i.key === 'rating');

    expect(rating.type).toBe('spin-number');
    expect(rating.options.min).toBe(0);
    expect(rating.options.max).toBe(5);
  });

  test('getDefaultSchema has rating 5', () => {
    const b = new TestimonialItem(undefined, {});

    expect((b.getDefaultSchema() as any).data.main.rating).toBe(5);
  });
});

describe('TeamMember', () => {
  test('identifier is team-member', () => expect(TeamMember.getIdentifier()).toBe('team-member'));

  test('canBeInsertedInto accepts team parent only', () => {
    const b = new TeamMember(undefined, {});

    expect(b.canBeInsertedInto({ getIdentifier: () => 'team' } as any)).toBe(true);
    expect(b.canBeInsertedInto({ getIdentifier: () => 'cards' } as any)).toBe(false);
  });

  test('Main tab includes photo, name, role, bio, linkedin, twitter, github', () => {
    const b = new TeamMember(undefined, {});
    const keys = b.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toEqual(['photo', 'name', 'role', 'bio', 'linkedin', 'twitter', 'github']);
  });
});

describe('FooterColumn', () => {
  test('identifier is footer-column', () => expect(FooterColumn.getIdentifier()).toBe('footer-column'));

  test('canBeInsertedInto accepts footer parent only', () => {
    const b = new FooterColumn(undefined, {});

    expect(b.canBeInsertedInto({ getIdentifier: () => 'footer' } as any)).toBe(true);
    expect(b.canBeInsertedInto({ getIdentifier: () => 'section' } as any)).toBe(false);
  });

  test('Main tab includes title and links compact-list', () => {
    const b = new FooterColumn(undefined, {});
    const opts = b.getEditOptionsMainTab() as any[];

    expect(opts.find(o => o.key === 'title')).toBeDefined();
    const links = opts.find(o => o.key === 'links');

    expect(links?.type).toBe('compact-list');
  });

  test('getDefaultSchema has 2 default links', () => {
    const b = new FooterColumn(undefined, {});
    const schema = b.getDefaultSchema() as any;

    expect(schema.data.main.links).toHaveLength(2);
  });
});
