import * as _ from 'lodash-es';
import { getActivePinia } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

/**
 * Merge a profile's override onto a base data bucket: `additional` (all appearance fields) and `main` (only fields
 * flagged `options.profileScoped`). Storage shape `{bucket}.profiles.{profileId}` mirrors the bucket itself, the
 * same whole-subtree nesting `{bucket}.responsive.{device}` uses. Composition order is base -> profile; the
 * `profiles` key is stripped from the result so it never leaks into rendered styles or raw-value inputs.
 */
export function resolveProfileData(additional: unknown, profileId: string): Record<string, unknown> {
  if (!additional || typeof additional !== 'object') {
    return (additional ?? {}) as Record<string, unknown>;
  }

  const base = _.omit(additional as Record<string, unknown>, ['profiles']);
  const override = profileId && profileId !== 'default' ? (additional as any)?.profiles?.[profileId] : null;

  return override ? _.merge({}, base, override) : base;
}

/** Current active profile id; 'default' with no Pinia (SSR/static render) or no configured profiles. */
export function getActiveProfileId(): string {
  if (!getActivePinia()) {
    return 'default';
  }

  const store = usePageBuilderStore();

  return store.activeProfileId || 'default';
}

/**
 * Load profiles authored in the page's global settings (`schema.brand.profiles`, each `{ id, name, class?, trigger?,
 * palette? }`) into the store, shared by Editor.vue and Render.vue. No-op without an active Pinia or profiles.
 */
export function applyProfilesFromBrand(store: any, brand: unknown): void {
  if (!store) {
    return;
  }

  const rawProfiles = Array.isArray((brand as any)?.profiles) ? (brand as any).profiles : [];

  if (rawProfiles.length === 0) {
    return;
  }

  const profiles = rawProfiles.map((p: any) => ({
    id: p.id,
    name: p.name,
    class: p.class,
    trigger: p.trigger ?? null,
    appearance: p.appearance
  }));

  const palettes: Record<string, unknown> = {};

  rawProfiles.forEach((p: any) => {
    if (p.palette) {
      palettes[p.id] = p.palette;
    }
  });

  store.setProfiles(profiles, (brand as any)?.activeProfileId);
  store.setProfilePalettes(palettes);
}
