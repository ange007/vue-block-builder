import { describe, expect, it } from 'vitest';

import {
  BRAND_ROLE_NAMES,
  brandRoleCssVars,
  cleanRoles,
  inkForRoleBackground,
  resolveBrandRoles,
  roleOfReference
} from '../../../utils/brandRoles';
import { brandKitCssVars } from '../../../store/profiles';
import { getContrastRatio } from '../../../utils/colorContrast';

// A palette as a consuming app may ship it: five positional colours, fonts, a radius, no roles.
const legacyKit = {
  colors: ['#7c3917', '#5b8a72', '#3d7652', '#d69a2d', '#c1433d'],
  fonts: { heading: 'Literata', body: 'Source Sans 3' },
  radius: 'lg' as const
};

describe('brand roles, derived from a legacy palette', () => {
  it.each([
    ['primary', '#7c3917'],
    ['secondary', '#5b8a72'],
    ['accent', '#3d7652']
  ])('colour positions 1 to 3 become %s', (role, colour) => {
    expect(resolveBrandRoles(legacyKit)[role as keyof ReturnType<typeof resolveBrandRoles>]).toBe(colour);
  });

  it.each([
    ['success', '#198754'],
    ['warning', '#ffc107'],
    ['danger', '#dc3545'],
    ['surface', '#ffffff'],
    ['surface-alt', '#f8f9fa'],
    ['text', '#212529'],
    ['text-muted', '#6c757d'],
    ['border', '#dee2e6']
  ])('%s keeps the library default when the palette has no role for it', (role, value) => {
    expect(resolveBrandRoles(legacyKit)[role as keyof ReturnType<typeof resolveBrandRoles>]).toBe(value);
  });

  it('on-primary is the readable ink on the primary colour', () => {
    const roles = resolveBrandRoles({ colors: ['#ffffff'] });

    expect(getContrastRatio(roles['on-primary'], roles.primary)).toBeGreaterThanOrEqual(4.5);
    expect(roles['on-primary']).not.toBe(resolveBrandRoles({ colors: ['#000000'] })['on-primary']);
  });

  it('an explicit role wins over the legacy position and on-primary can be given', () => {
    const roles = resolveBrandRoles({ ...legacyKit, roles: { primary: '#112233', 'on-primary': '#fefefe' } });

    expect(roles.primary).toBe('#112233');
    expect(roles['on-primary']).toBe('#fefefe');
    expect(roles.secondary).toBe('#5b8a72');
  });

  it('a dark appearance starts from the dark surfaces and ink', () => {
    const roles = resolveBrandRoles(legacyKit, 'dark');

    expect(roles.surface).toBe('#283046');
    expect(roles.text).toBe('#b4b7bd');
    expect(roles.primary).toBe('#7c3917');
  });
});

describe('brand role custom properties', () => {
  it('writes the public --pb-color-* tokens only for roles the author set', () => {
    const vars = brandRoleCssVars({ ...legacyKit, roles: { surface: '#fafafa', 'text-muted': '#777777' } });

    expect(
      Object.keys(vars)
        .filter(name => name.startsWith('--pb-color-'))
        .sort()
    ).toEqual(['--pb-color-muted', '--pb-color-surface', '--pb-color-text-muted']);
    expect(vars['--pb-color-muted']).toBe('#777777');
  });

  it('computes on-primary next to an explicit primary', () => {
    const vars = brandRoleCssVars({ roles: { primary: '#ffffff' } });

    expect(vars['--pb-color-primary']).toBe('#ffffff');
    expect(getContrastRatio(vars['--pb-color-on-primary'], '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('always resolves every role under --pb-role-*', () => {
    const vars = brandRoleCssVars(legacyKit);

    expect(BRAND_ROLE_NAMES.every(role => typeof vars[`--pb-role-${role}`] === 'string')).toBe(true);
    expect(vars['--pb-role-primary']).toBe('#7c3917');
  });

  it('leaves the legacy --pb-brand-* variables of a palette exactly as they were', () => {
    const vars = brandKitCssVars(legacyKit);
    const brand = Object.fromEntries(Object.entries(vars).filter(([name]) => name.startsWith('--pb-brand-')));

    expect(brand).toEqual({
      '--pb-brand-color-1': '#7c3917',
      '--pb-brand-color-2': '#5b8a72',
      '--pb-brand-color-3': '#3d7652',
      '--pb-brand-color-4': '#d69a2d',
      '--pb-brand-color-5': '#c1433d',
      '--pb-brand-font-heading': 'Literata',
      '--pb-brand-font-body': 'Source Sans 3',
      '--pb-brand-radius': '1rem'
    });
  });

  it('writes no public --pb-color-* token for a legacy palette, so the host keeps its own', () => {
    const vars = brandKitCssVars(legacyKit);

    expect(Object.keys(vars).filter(name => name.startsWith('--pb-color-'))).toEqual([]);
  });

  it('mirrors the fonts under --pb-font-heading and --pb-font-body, and leaves --pb-radius to the host', () => {
    const vars = brandKitCssVars(legacyKit);

    expect(vars['--pb-font-heading']).toBe('Literata');
    expect(vars['--pb-font-body']).toBe('Source Sans 3');
    expect(vars).not.toHaveProperty('--pb-radius');
  });
});

describe('brand role values from a saved palette', () => {
  it.each([
    ['a script', { primary: 'red;} body{display:none', surface: '#ffffff' }],
    ['a url()', { primary: 'url(https://x.test/a.png)', surface: '#ffffff' }],
    ['an unknown role', { sparkle: '#ff0000', surface: '#ffffff' }]
  ])('drops %s and keeps the valid role', (_name, roles) => {
    expect(cleanRoles(roles)).toEqual({ surface: '#ffffff' });
  });
});

describe('role references in a colour field', () => {
  it.each([
    ['var(--pb-role-surface-alt)', 'surface-alt'],
    ['var(--pb-color-primary, #0d6efd)', 'primary'],
    ['var(--pb-color-muted)', 'text-muted'],
    ['var(--pb-brand-color-1)', null],
    ['#ffffff', null]
  ])('%s points at %s', (value, role) => {
    expect(roleOfReference(value)).toBe(role);
  });

  it.each([
    ['var(--pb-role-primary)', 'var(--pb-role-on-primary)'],
    ['var(--pb-role-surface-alt)', 'var(--pb-role-text)'],
    ['var(--pb-role-danger)', null],
    ['#ffffff', null]
  ])('the text on %s is %s', (background, ink) => {
    expect(inkForRoleBackground(background)).toBe(ink);
  });
});
