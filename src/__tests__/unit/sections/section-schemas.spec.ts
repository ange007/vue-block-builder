import { describe, test, expect, beforeEach } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import Testimonial from '../../../sections/Testimonial';
import Team from '../../../sections/Team';
import Newsletter from '../../../sections/Newsletter';
import Contacts from '../../../sections/Contacts';
import LogoCloud from '../../../sections/LogoCloud';
import Footer from '../../../sections/Footer';

beforeEach(() => {
  clearRegistry();
  registerPlugin({
    name: 'test:section-schemas',
    sections: [Testimonial, Team, Newsletter, Contacts, LogoCloud, Footer] as any[]
  });
});

describe('Testimonial', () => {
  test('identifier is testimonial', () => expect(Testimonial.getIdentifier()).toBe('testimonial'));

  test('Main tab includes columns + gap', () => {
    const s = new Testimonial(undefined, {});
    const keys = s.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toContain('columns');
    expect(keys).toContain('gap');
  });

  test('getDefaultSchema has 3 testimonial-item children', () => {
    const s = new Testimonial(undefined, {});
    const schema = s.getDefaultSchema() as any;

    expect(schema.items).toHaveLength(3);
    expect(schema.items[0].identifier).toBe('testimonial-item');
  });

  test('getStructuralChildrenConfig childIdentifier is testimonial-item', () => {
    const s = new Testimonial(undefined, {});

    expect(s.getStructuralChildrenConfig()?.childIdentifier).toBe('testimonial-item');
  });
});

describe('Team', () => {
  test('identifier is team', () => expect(Team.getIdentifier()).toBe('team'));

  test('Main tab includes columns + gap', () => {
    const s = new Team(undefined, {});
    const keys = s.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toContain('columns');
    expect(keys).toContain('gap');
  });

  test('getDefaultSchema has 3 team-member children', () => {
    const s = new Team(undefined, {});
    const schema = s.getDefaultSchema() as any;

    expect(schema.items).toHaveLength(3);
    expect(schema.items[0].identifier).toBe('team-member');
  });
});

describe('Newsletter', () => {
  test('identifier is newsletter', () => expect(Newsletter.getIdentifier()).toBe('newsletter'));

  test('Main tab includes placeholder + action (composed children for title/button)', () => {
    const s = new Newsletter(undefined, {});
    const keys = s.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toContain('placeholder');
    expect(keys).toContain('action');
  });

  test('getChildSlots declares title, subtitle, submit-button', () => {
    const s = new Newsletter(undefined, {}) as any;
    const roles = s.getChildSlots().map((slot: any) => slot.role);

    expect(roles).toContain('title');
    expect(roles).toContain('subtitle');
    expect(roles).toContain('button-submit');
  });

  test('getDefaultSchema has placeholder', () => {
    const s = new Newsletter(undefined, {});
    const schema = s.getDefaultSchema() as any;

    expect(schema.data.main.placeholder.en).toBeTruthy();
  });
});

describe('Contacts', () => {
  test('identifier is contacts', () => expect(Contacts.getIdentifier()).toBe('contacts'));

  test('Main tab includes address, phone, email, map-url', () => {
    const s = new Contacts(undefined, {});
    const keys = s.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toContain('address');
    expect(keys).toContain('phone');
    expect(keys).toContain('email');
    expect(keys).toContain('map-url');
  });

  test('Main tab includes social compact-list', () => {
    const s = new Contacts(undefined, {});
    const opts = s.getEditOptionsMainTab() as any[];
    const social = opts.find(o => o.key === 'social');

    expect(social?.type).toBe('compact-list');
  });
});

describe('LogoCloud', () => {
  test('identifier is logo-cloud', () => expect(LogoCloud.getIdentifier()).toBe('logo-cloud'));

  test('Main tab includes logos compact-list', () => {
    const s = new LogoCloud(undefined, {});
    const opts = s.getEditOptionsMainTab() as any[];
    const logos = opts.find(o => o.key === 'logos');

    expect(logos?.type).toBe('compact-list');
  });

  test('getDefaultSchema has 4 logo entries', () => {
    const s = new LogoCloud(undefined, {});
    const schema = s.getDefaultSchema() as any;

    expect(schema.data.main.logos).toHaveLength(4);
  });
});

describe('Footer', () => {
  test('identifier is footer', () => expect(Footer.getIdentifier()).toBe('footer'));

  test('Main tab includes brand + copyright + social', () => {
    const s = new Footer(undefined, {});
    const keys = s.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toContain('brand');
    expect(keys).toContain('copyright');
    expect(keys).toContain('social');
  });

  test('getDefaultSchema has 3 footer-column children', () => {
    const s = new Footer(undefined, {});
    const schema = s.getDefaultSchema() as any;

    expect(schema.items).toHaveLength(3);
    expect(schema.items[0].identifier).toBe('footer-column');
  });

  test('getStructuralChildrenConfig childIdentifier is footer-column', () => {
    const s = new Footer(undefined, {});

    expect(s.getStructuralChildrenConfig()?.childIdentifier).toBe('footer-column');
  });
});
