// Semantic colour roles of the brand kit (docs/page-builder/theming.md): `primary`, `surface`, `text`, ... instead
// of "colour 3". Pure: the editor store, the server render and `checkPage` all read the same resolution.
//
// Two families of custom properties come out of it, on purpose:
//  - `--pb-color-<role>`: the PUBLIC tokens (the Tailwind/native adapters and the host's CSS read them). Written
//    ONLY for roles the author set explicitly (`palette.roles`), so a page saved before roles existed keeps
//    exactly the look its host CSS gives it - the host's own `--pb-color-primary` is never overwritten by a
//    value the library derived.
//  - `--pb-role-<role>`: the RESOLVED value of every role (explicit, else derived). Nothing in the library or in
//    a host reads these by default; a colour field that picks a role stores `var(--pb-role-<role>)`, which
//    therefore always resolves.

import { readableOn } from './readableOn';

export const BRAND_ROLES = [
  'primary',
  'secondary',
  'accent',
  'success',
  'warning',
  'danger',
  'surface',
  'surface-alt',
  'text',
  'text-muted',
  'border'
] as const;

/** `on-primary` is a role too, but it is derived for contrast when it is not given. */
export const BRAND_ROLE_NAMES = [...BRAND_ROLES, 'on-primary'] as const;

export type BrandRole = (typeof BRAND_ROLE_NAMES)[number];
export type BrandRoles = Partial<Record<BrandRole, string>>;
export type ResolvedBrandRoles = Record<BrandRole, string>;

/** The legacy positional `colors` array: position -> role. Colours 4 and 5 have no role (they stay `--pb-brand-color-N`). */
export const LEGACY_COLOR_ROLES: readonly BrandRole[] = ['primary', 'secondary', 'accent'];

/** The library's own light defaults (editor/style/tokens.scss, Bootstrap 5 values). */
const LIGHT_DEFAULTS: Omit<ResolvedBrandRoles, 'on-primary'> = {
  primary: '#0d6efd',
  secondary: '#6c757d',
  accent: '#0dcaf0',
  success: '#198754',
  warning: '#ffc107',
  danger: '#dc3545',
  surface: '#ffffff',
  'surface-alt': '#f8f9fa',
  text: '#212529',
  'text-muted': '#6c757d',
  border: '#dee2e6'
};

/** The neutral dark values of `[data-pb-appearance="dark"]` (tokens.scss). */
const DARK_DEFAULTS: Omit<ResolvedBrandRoles, 'on-primary'> = {
  ...LIGHT_DEFAULTS,
  surface: '#283046',
  'surface-alt': '#1e2740',
  text: '#b4b7bd',
  'text-muted': '#888ea8',
  border: '#3b4253'
};

const ROLE_COLOR = /^(#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|(?:rgb|hsl)a?\(\s*[\d.%\s,/-]+\))$/i;

/** A role value that is safe to write into a custom property: a hex, rgb(a) or hsl(a) colour. */
export function isRoleColor(value: unknown): value is string {
  return typeof value === 'string' && ROLE_COLOR.test(value.trim());
}

/** The explicit roles of a palette, with anything that is not a known role name or a safe colour dropped. */
export function cleanRoles(roles: unknown): BrandRoles {
  const out: BrandRoles = {};

  if (!roles || typeof roles !== 'object' || Array.isArray(roles)) {
    return out;
  }

  for (const name of BRAND_ROLE_NAMES) {
    const value = (roles as Record<string, unknown>)[name];

    if (isRoleColor(value)) {
      out[name] = value.trim();
    }
  }

  return out;
}

export interface RolePalette {
  colors?: readonly string[];
  roles?: BrandRoles;
}

/**
 * Every role resolved: defaults, then the legacy positional colours (colour 1 = primary, 2 = secondary, 3 = accent),
 * then the explicit roles. `on-primary` is the readable ink on the resolved primary unless given.
 */
export function resolveBrandRoles(
  palette: RolePalette | null | undefined,
  appearance: 'light' | 'dark' = 'light'
): ResolvedBrandRoles {
  const base = appearance === 'dark' ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  const resolved: Partial<ResolvedBrandRoles> = { ...base };

  LEGACY_COLOR_ROLES.forEach((role, i) => {
    const colour = palette?.colors?.[i];

    if (isRoleColor(colour)) {
      resolved[role] = colour.trim();
    }
  });

  const explicit = cleanRoles(palette?.roles);

  Object.assign(resolved, explicit);

  if (!explicit['on-primary']) {
    resolved['on-primary'] = readableOn(resolved.primary as string);
  }

  return resolved as ResolvedBrandRoles;
}

/** Custom-property name of the public token of a role (`text-muted` also answers to the adapters' `muted`). */
export const roleColorVar = (role: BrandRole): string => `--pb-color-${role}`;
export const roleValueVar = (role: BrandRole): string => `--pb-role-${role}`;

/**
 * The custom properties of a palette's roles: `--pb-role-*` for all of them, `--pb-color-*` for the explicit ones
 * (plus `--pb-color-muted`, the adapters' name for `text-muted`, and a computed `--pb-color-on-primary` next to an
 * explicit `primary`).
 */
export function brandRoleCssVars(
  palette: RolePalette | null | undefined,
  appearance: 'light' | 'dark' = 'light'
): Record<string, string> {
  const resolved = resolveBrandRoles(palette, appearance);
  const explicit = cleanRoles(palette?.roles);
  const vars: Record<string, string> = {};

  for (const role of BRAND_ROLE_NAMES) {
    vars[roleValueVar(role)] = resolved[role];
  }

  const publish: BrandRole[] = BRAND_ROLE_NAMES.filter(role => explicit[role]);

  if (explicit.primary && !explicit['on-primary']) {
    publish.push('on-primary');
  }

  for (const role of publish) {
    vars[roleColorVar(role)] = resolved[role];
  }

  if (explicit['text-muted']) {
    vars['--pb-color-muted'] = explicit['text-muted'];
  }

  return vars;
}

const ROLE_REF =
  /^var\(\s*--pb-(?:role|color)-(primary|secondary|accent|success|warning|danger|surface-alt|surface|text-muted|text|border|on-primary|muted)\s*(?:,\s*([^)]*?)\s*)?\)$/i;

/** The role a colour value points at (`var(--pb-role-surface)` or `var(--pb-color-surface, #fff)`), else null. */
export function roleOfReference(value: unknown): BrandRole | null {
  if (typeof value !== 'string') {
    return null;
  }

  const match = value.trim().match(ROLE_REF);

  if (!match) {
    return null;
  }

  const name = match[1].toLowerCase();

  return (name === 'muted' ? 'text-muted' : name) as BrandRole;
}

/** The value a role reference stands for in a palette, or null when `value` is not one. */
export function resolveRoleReference(
  value: unknown,
  palette: RolePalette | null | undefined,
  appearance: 'light' | 'dark' = 'light'
): string | null {
  const role = roleOfReference(value);

  return role ? resolveBrandRoles(palette, appearance)[role] : null;
}

/** The reference a colour field stores for a role. */
export const roleReference = (role: BrandRole): string => `var(${roleValueVar(role)})`;

/** The role whose value is the readable ink on a background of the given role (a pair that follows the palette). */
const INK_ROLE: Partial<Record<BrandRole, BrandRole>> = {
  primary: 'on-primary',
  surface: 'text',
  'surface-alt': 'text',
  border: 'text',
  text: 'surface',
  'text-muted': 'surface'
};

/**
 * The text colour for a background that is a role reference, so a section on `primary` gets `on-primary` and one on
 * `surface-alt` gets `text` - whatever the palette makes of them. Null when `background` is not a role reference,
 * or the role has no pair (secondary, accent, success, warning, danger): a guess would look authored while arbitrary.
 */
export function inkForRoleBackground(background: unknown): string | null {
  const role = roleOfReference(background);

  if (!role) {
    return null;
  }

  const paired = INK_ROLE[role];

  return paired ? `var(${roleValueVar(paired)})` : null;
}
