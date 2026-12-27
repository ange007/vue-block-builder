import type { BrandKit } from './state';
import type { BrandRoles } from '../utils/brandRoles';
import type { ProfileOption } from './profileTrigger';
import { evaluate as evaluateProfileTriggersModule, previewClass as previewClassModule } from './profileTrigger';
import { RADIUS_MAP } from './selection';
import { brandRoleCssVars, cleanRoles, BRAND_ROLE_NAMES, roleColorVar } from '../utils/brandRoles';

/**
 * The custom properties of a brand kit. Pure: the server renders them as a style attribute, the browser also writes
 * them to <html>. `--pb-brand-*` are the legacy positional colours, fonts and radius (unchanged); `--pb-font-heading`
 * and `--pb-font-body` mirror the fonts; the role tokens (`--pb-role-*`, and `--pb-color-*` for explicit roles) are in
 * utils/brandRoles.ts. `--pb-radius` is not mirrored: `_data-list.scss` already reads it with its own meaning.
 */
export function brandKitCssVars(kit: BrandKit, appearance: 'light' | 'dark' = 'light'): Record<string, string> {
  const vars: Record<string, string> = {};

  kit.colors.forEach((c, i) => {
    if (c) {
      vars[`--pb-brand-color-${i + 1}`] = c;
    }
  });

  if (kit.fonts.heading) {
    vars['--pb-brand-font-heading'] = kit.fonts.heading;
    vars['--pb-font-heading'] = kit.fonts.heading;
  }

  if (kit.fonts.body) {
    vars['--pb-brand-font-body'] = kit.fonts.body;
    vars['--pb-font-body'] = kit.fonts.body;
  }

  vars['--pb-brand-radius'] = RADIUS_MAP[kit.radius] ?? '0.5rem';

  return { ...vars, ...brandRoleCssVars(kit, appearance) };
}

/** The public role tokens this module wrote to <html>: when the kit stops publishing one, it is taken off again (and only then). */
const _publishedRoleVars = new Set<string>();
const PUBLIC_ROLE_VARS = new Set([...BRAND_ROLE_NAMES.map(roleColorVar), '--pb-color-muted']);

function _applyBrandKitVars(kit: BrandKit, appearance: 'light' | 'dark' = 'light'): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  const vars = brandKitCssVars(kit, appearance);

  Object.entries(vars).forEach(([name, value]) => {
    root.style.setProperty(name, value);

    if (PUBLIC_ROLE_VARS.has(name)) {
      _publishedRoleVars.add(name);
    }
  });

  _publishedRoleVars.forEach(name => {
    if (!(name in vars)) {
      root.style.removeProperty?.(name);
      _publishedRoleVars.delete(name);
    }
  });
}

/**
 * The roles a profile gets: those of its own palette, or - for a never-edited profile - of the base (first) profile.
 * An edited palette without roles has none (a dark profile must not inherit the light profile's `surface`).
 */
function _rolesOfProfile(
  override: BrandKit | undefined,
  baseId: string | undefined,
  profileId: string,
  palettes: Record<string, BrandKit> | undefined
): BrandRoles {
  if (override) {
    return cleanRoles(override.roles);
  }

  return baseId && baseId !== profileId ? cleanRoles(palettes?.[baseId]?.roles) : {};
}

/** A kit's palette copy for `profilePalettes`: `roles` only when some are set, so legacy palettes keep their shape. */
function _paletteOf(kit: BrandKit): BrandKit {
  const roles = cleanRoles(kit.roles);

  return {
    colors: [...kit.colors],
    ...(Object.keys(roles).length ? { roles } : {}),
    fonts: { ...kit.fonts },
    radius: kit.radius
  };
}

export const profileActions = {
  /**
   * Writes only the role tokens of the current kit to <html> (the editor's colour pickers read `--pb-role-*` from
   * there). Used at editor mount for a page that has no brand yet: `--pb-brand-*` stays unwritten, as before.
   */
  applyBrandRoleVars(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const style = document.documentElement.style;

    Object.entries(brandRoleCssVars(this.brandKit, this.getActiveProfileAppearance())).forEach(([name, value]) => {
      style.setProperty(name, value);

      if (PUBLIC_ROLE_VARS.has(name)) {
        _publishedRoleVars.add(name);
      }
    });
  },

  /**
   * Update the brand kit (colors / fonts / radius) and write the matching
   * `--pb-brand-*` CSS variables. When an active theme is set, the kit is
   * mirrored into `themePalettes[activeThemeId]` so per-theme overrides
   * survive theme switches.
   */
  setBrandKit(kit: Partial<BrandKit>): void {
    this.brandKit = { ...this.brandKit, ...kit };

    // `roles` holds only what the author set: an emptied set is no set (legacy kits have no key at all).
    if (this.brandKit.roles !== undefined) {
      const roles = cleanRoles(this.brandKit.roles);

      if (Object.keys(roles).length) {
        this.brandKit.roles = roles;
      } else {
        delete this.brandKit.roles;
      }
    }

    if (this.activeProfileId) {
      this.profilePalettes = {
        ...this.profilePalettes,
        [this.activeProfileId]: _paletteOf(this.brandKit)
      };
    }

    _applyBrandKitVars(this.brandKit, this.getActiveProfileAppearance());
  },

  /**
   * Replace the host-provided profiles list (once per editor mount, via the `profiles` prop or the
   * legacy `themes` prop). The first profile becomes active unless an id is given.
   */
  setProfiles(profiles: ProfileOption[], activeId?: string): void {
    this.profiles = Array.isArray(profiles) ? profiles.slice() : [];

    if (this.profiles.length === 0) {
      this.activeProfileId = '';

      return;
    }

    const requested =
      activeId && this.profiles.some((p: ProfileOption) => p.id === activeId) ? activeId : this.profiles[0].id;

    this.setActiveProfile(requested);
  },

  /**
   * Switch the active profile. Resolves the palette in this order:
   *   1. `profilePalettes[id]` (user-edited overrides)
   *   2. `profiles[id].defaultColors` (host-supplied defaults)
   *   3. current `brandKit.colors` (fallback)
   * Then writes `--pb-brand-*` CSS variables and updates the in-memory
   * brand kit so consumers reading `store.brandKit` stay in sync.
   */
  setActiveProfile(profileId: string): void {
    const profile = this.profiles?.find((p: ProfileOption) => p.id === profileId);

    if (!profile) {
      return;
    }

    this.activeProfileId = profileId;

    const override = this.profilePalettes?.[profileId];
    // Fallback for a never-edited profile: the BASE profile's palette (first in the list), NOT
    // `this.brandKit.colors`, which belongs to the profile being left and would leak its colors into
    // the arriving one. An edited profile gets its own `profilePalettes` entry via setBrandKit.
    const baseColors = this._baseProfileColors();
    const colors =
      override?.colors ??
      (profile.defaultColors ? [...profile.defaultColors] : [...(baseColors ?? this.brandKit.colors)]);

    const roles = _rolesOfProfile(override, this.profiles?.[0]?.id, profileId, this.profilePalettes);

    this.brandKit = {
      colors,
      ...(Object.keys(roles).length ? { roles } : {}),
      fonts: { ...(override?.fonts ?? this.brandKit.fonts) },
      radius: override?.radius ?? this.brandKit.radius
    };

    _applyBrandKitVars(this.brandKit, this.getActiveProfileAppearance());
  },

  /**
   * Colors of the BASE profile (profiles[0]) from its stored palette, or null when it has none yet
   * (fresh page: the current kit is identical across profiles). Stable fallback so an un-diverged
   * profile never inherits the colors of the one being left.
   */
  _baseProfileColors(): string[] | null {
    const firstId = this.profiles?.[0]?.id;

    if (firstId && firstId !== this.activeProfileId && this.profilePalettes?.[firstId]?.colors) {
      return [...this.profilePalettes[firstId].colors];
    }

    return null;
  },

  /** Edit a specific profile's palette without switching to it (Profiles tab in OptionsModal). */
  setProfilePalette(profileId: string, palette: Partial<BrandKit>): void {
    const existing = this.profilePalettes?.[profileId] ?? this.brandKit;
    const roles = cleanRoles(palette.roles ?? existing.roles);
    const merged: BrandKit = {
      colors: palette.colors ? [...palette.colors] : [...existing.colors],
      ...(Object.keys(roles).length ? { roles } : {}),
      fonts: { ...existing.fonts, ...(palette.fonts ?? {}) },
      radius: palette.radius ?? existing.radius
    };

    this.profilePalettes = { ...this.profilePalettes, [profileId]: merged };

    // If editing the active profile, refresh CSS vars + brandKit immediately
    if (profileId === this.activeProfileId) {
      this.brandKit = {
        colors: [...merged.colors],
        ...(merged.roles ? { roles: { ...merged.roles } } : {}),
        fonts: { ...merged.fonts },
        radius: merged.radius
      };
      _applyBrandKitVars(this.brandKit, this.getActiveProfileAppearance());
    }
  },

  /**
   * Replace the per-profile palette map wholesale (loading `schema.brand.profiles`); refreshes the CSS
   * vars when the active profile is among the new entries.
   */
  setProfilePalettes(palettes: Record<string, BrandKit>): void {
    this.profilePalettes = { ...(palettes ?? {}) };

    if (this.activeProfileId && this.profilePalettes[this.activeProfileId]) {
      this.setActiveProfile(this.activeProfileId);
    }
  },

  getActivePalette(): BrandKit {
    return this.brandKit;
  },

  getActiveProfileClass(): string {
    const profile = this.profiles?.find((p: ProfileOption) => p.id === this.activeProfileId);

    return profile?.class ?? '';
  },

  /**
   * CSS class the canvas frame carries to SIMULATE the active profile's real-page context. On the public
   * page the host's toggle puts it on <body>; the editor toggles nothing, so CanvasFrame puts it (plus the
   * `pb-theme-preview` marker) on the frame and the host styles `.pb-theme-preview.<class>`. Priority:
   * `profile.class`, class-type trigger value, trailing `.class` of a selector trigger
   * (`body.dark-layout` -> `dark-layout`; non-class selectors yield none).
   */
  getActiveProfilePreviewClass(): string {
    const profile = this.profiles?.find((p: ProfileOption) => p.id === this.activeProfileId);

    if (!profile) {
      return '';
    }

    return previewClassModule(profile);
  },

  /**
   * Semantic light/dark hint for the library's own internals (see ProfileOption.appearance). An explicit
   * value wins; otherwise a "dark" in class/trigger/name heuristic keeps existing pages working.
   */
  getActiveProfileAppearance(): 'light' | 'dark' {
    const profile = this.profiles?.find((p: ProfileOption) => p.id === this.activeProfileId);

    if (!profile) {
      return 'light';
    }

    if (profile.appearance === 'dark' || profile.appearance === 'light') {
      return profile.appearance;
    }

    const trigger = profile.trigger as any;
    const haystack = [profile.class, profile.name, trigger?.value, trigger?.selector, trigger?.equals]
      .filter(Boolean)
      .join(' ');

    return /dark/i.test(haystack) ? 'dark' : 'light';
  },

  /**
   * Evaluate `profiles[*].trigger` and activate the first match, else the first profile without a
   * trigger (or the first overall). Called by useProfileTrigger.ts on mount and on watched changes;
   * a no-op with 0 or 1 profiles.
   */
  evaluateProfileTriggers(): void {
    if (!Array.isArray(this.profiles) || this.profiles.length <= 1) {
      return;
    }

    const nextId = evaluateProfileTriggersModule({
      profiles: this.profiles,
      activeProfileId: this.activeProfileId
    });

    if (nextId) {
      this.setActiveProfile(nextId);
    }
  },

  // Deprecated theme-era aliases
  /** @deprecated use setProfiles */
  setAvailableThemes(themes: ProfileOption[], activeId?: string): void {
    this.setProfiles(themes, activeId);
  },
  /** @deprecated use setActiveProfile */
  setActiveTheme(themeId: string): void {
    this.setActiveProfile(themeId);
  },
  /** @deprecated use setProfilePalette */
  setThemePalette(themeId: string, palette: Partial<BrandKit>): void {
    this.setProfilePalette(themeId, palette);
  },
  /** @deprecated use setProfilePalettes */
  setThemePalettes(palettes: Record<string, BrandKit>): void {
    this.setProfilePalettes(palettes);
  },
  /** @deprecated use getActiveProfileClass */
  getActiveThemeClass(): string {
    return this.getActiveProfileClass();
  }
};
