// Page options (OptionsModal schema) wiring for the editor. `ctx` is the Editor
// component instance (it holds `pageOptions` and the store).
import { applyProfilesFromBrand } from '../../composables/useProfileData';
import { BRAND_ROLE_NAMES, cleanRoles, type BrandRoles } from '../../utils/brandRoles';

const hasFlatRoles = (brand: Record<string, unknown>): boolean =>
  BRAND_ROLE_NAMES.some(name => brand?.[`role-${name}`] !== undefined);

/** The Brand tab's flat `role-<name>` fields as a roles object (only the filled, valid ones). */
export function rolesFromFlat(brand: Record<string, unknown>): BrandRoles {
  return cleanRoles(Object.fromEntries(BRAND_ROLE_NAMES.map(name => [name, brand?.[`role-${name}`]])));
}

/** Loads the brand tab (profiles, palettes, flat colour fields) into the store. */
function applyBrandOptions(ctx: any, b: any): void {
  // Schema-authored profiles load first so the setBrandKit() override below lands on the right active profile.
  // Pages saved by the old themes-only Brand tab have `b.themes`/`b.activeThemeId` instead of `b.profiles`: load
  // those through the same aliased actions.
  applyProfilesFromBrand(ctx.pageBuilderStore, b);

  if (!Array.isArray(b.profiles) || b.profiles.length === 0) {
    if (b.themes && typeof b.themes === 'object') {
      ctx.pageBuilderStore.setProfilePalettes(b.themes);
    }

    if (b.activeThemeId && typeof b.activeThemeId === 'string') {
      ctx.pageBuilderStore.setActiveProfile(b.activeThemeId);
    }
  }

  // Flat color1..5 fields (legacy + current modal output): the Brand tab's palette of the active profile.
  ctx.pageBuilderStore.setBrandKit({
    colors: [b.color1, b.color2, b.color3, b.color4, b.color5].filter(Boolean) as string[],
    ...(hasFlatRoles(b) ? { roles: rolesFromFlat(b) } : {}),
    fonts: { heading: b['font-heading'] || '', body: b['font-body'] || '' },
    radius: b.radius || 'md'
  });
}

export function applyPageOptions(ctx: any, data: any): void {
  ctx.pageOptions = Object.assign({}, data);
  const b = data?.brand;

  if (b) {
    applyBrandOptions(ctx, b);
  }

  const s = data?.seo;

  if (s) {
    ctx.pageBuilderStore.setSeo({
      title: s.title || '',
      description: s.description || '',
      ogImage: s['og-image'] || '',
      canonical: s.canonical || '',
      robots: s.robots || 'index,follow'
    });
  }
}

/** Mirror the newly active profile's palette into `pageOptions.brand.color1..5` so the OptionsModal shows it. */
export function mirrorActiveProfileIntoOptions(ctx: any): void {
  if (!ctx.pageOptions || typeof ctx.pageOptions !== 'object') {
    return;
  }

  const colors = ctx.pageBuilderStore.brandKit?.colors ?? [];
  const brand = ctx.pageOptions.brand ? { ...ctx.pageOptions.brand } : {};

  for (let i = 0; i < 5; i++) {
    brand[`color${i + 1}`] = colors[i] ?? '';
  }

  const roles = ctx.pageBuilderStore.brandKit?.roles ?? {};

  // Only the roles that are set: a page without roles gains no `role-*` keys.
  for (const name of BRAND_ROLE_NAMES) {
    if (roles[name]) {
      brand[`role-${name}`] = roles[name];
    } else {
      delete brand[`role-${name}`];
    }
  }

  brand.activeProfileId = ctx.pageBuilderStore.activeProfileId;
  ctx.pageOptions = { ...ctx.pageOptions, brand };
}
