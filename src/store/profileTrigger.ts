// Profile trigger core, Pinia-free: helpers operate on plain profile objects and an injected slice of the
// store (`ProfileTriggerStore`), so there is no circular import with usePageBuilderStore.ts.
//
// Keep under 500 lines and every function under 80 - profileTrigger.spec.ts enforces both.

import * as _ from 'lodash-es';

/**
 * When a profile becomes active at RENDER time (in the editor the toolbar picks the profile directly).
 *  - `class`: legacy; `document.querySelector(target)` has `value` in its classList. Still evaluated for
 *    old pages; the editor authors `selector` only.
 *  - `selector`: `document.querySelector(selector)` matches (e.g. `body.dark-layout`, `[data-theme="dark"]`).
 *  - `js`: `_.get(window, path) === equals`. Not reactive; re-checked on an interval (useProfileTrigger.ts).
 * `null`/absent = never auto-activates.
 */
export type ProfileTrigger =
  | { type: 'selector'; selector: string }
  | { type: 'class'; target: string; value: string }
  | { type: 'js'; path: string; equals: unknown };

/**
 * Profile supplied by the host or authored in the page's global settings: the host/editor owns the list
 * the user can switch between (editor) or that auto-activates from a trigger (public render). `class` is
 * applied to `.pb-editor` so the host's theme styles activate inside the canvas; `defaultColors` is the
 * fallback palette when the page schema has no per-profile overrides.
 */
export interface ProfileOption {
  id: string;
  name: string;
  class?: string;
  defaultColors?: string[];
  trigger?: ProfileTrigger | null;
  /**
   * Semantic hint for the library's own internals (canvas defaults, preset dark variants), deliberately
   * NOT a class name so the library never couples to a host's theme convention. Absent -> heuristic
   * ("dark" in name/class/trigger) -> 'light'.
   */
  appearance?: 'light' | 'dark';
}

/** @deprecated renamed to ProfileOption */
export type ThemeOption = ProfileOption;

/**
 * Store surface the trigger evaluator reads, injected to avoid a circular import. The evaluator is pure:
 * it returns the id to activate and the store performs the switch.
 */
export interface ProfileTriggerStore {
  /** The list of profiles, each with an optional `trigger`. */
  profiles: ProfileOption[];
  /** The currently active profile id. */
  activeProfileId: string;
}

/**
 * Evaluate a single trigger against the live DOM/globals; `null`/absent never matches. SSR-safe: without
 * `document` it is false, so a server render resolves to the fallback profile.
 */
export function matchesTrigger(trigger: ProfileTrigger | null | undefined): boolean {
  if (!trigger) {
    return false;
  }

  if (trigger.type === 'selector') {
    if (typeof document === 'undefined' || !trigger.selector) {
      return false;
    }

    try {
      return !!document.querySelector(trigger.selector);
    } catch {
      // User-authored selector may be invalid mid-typing — never throw.
      return false;
    }
  }

  // Legacy shape (pages saved before the `selector` type existed).
  if (trigger.type === 'class') {
    if (typeof document === 'undefined') {
      return false;
    }

    const target = document.querySelector(trigger.target || 'body');

    return !!target?.classList.contains(trigger.value);
  }

  if (trigger.type === 'js') {
    if (typeof window === 'undefined') {
      return false;
    }

    return _.get(window, trigger.path) === trigger.equals;
  }

  return false;
}

/**
 * Preview class for one profile: explicit `profile.class`, class-type trigger value, trailing `.class` of
 * a selector trigger (`body.dark-layout` -> `dark-layout`; non-class selectors yield none), else `''`.
 */
export function previewClass(profile: ProfileOption): string {
  if (profile.class) {
    return profile.class;
  }

  const trigger = profile.trigger as any;

  if (trigger?.type === 'class' && trigger?.value) {
    return String(trigger.value);
  }

  if (trigger?.type === 'selector' && typeof trigger.selector === 'string') {
    const match = trigger.selector.match(/\.([A-Za-z0-9_-]+)\s*$/);

    return match ? match[1] : '';
  }

  return '';
}

/**
 * Evaluate `profiles[*].trigger` and return the id to activate: the first match, else the first profile
 * without a trigger, else the first overall; `null` = keep the current profile. The store action keeps
 * the `length <= 1` short-circuit and the `next.id !== activeProfileId` guard.
 */
export function evaluate(store: ProfileTriggerStore): string | null {
  if (!Array.isArray(store.profiles)) {
    return null;
  }

  const matched = store.profiles.find((p: ProfileOption) => matchesTrigger(p.trigger));
  const fallback = store.profiles.find((p: ProfileOption) => !p.trigger) ?? store.profiles[0];
  const next = matched ?? fallback;

  if (!next || next.id === store.activeProfileId) {
    return null;
  }

  return next.id;
}
