import { isEqual, isPlainObject } from 'lodash-es';

/**
 * What the user changed in the options form: the leaves of `next` that differ from `prev` (objects
 * are walked, arrays and scalars compared whole), or null for nothing.
 *
 * The form library fills every field's schema default into its model and announces it once; those
 * defaults describe the form, not the element (a heading's `font.size` default is 14 while the
 * heading renders at 21px), so saving them changed elements just by opening their options. While the
 * form is `pristine`, a leaf `prev` does not have yet is such a default and is left out; a leaf `prev`
 * has is a value the user put back, and is kept.
 */
export function changedOptions(prev: any, next: any, pristine: boolean): Record<string, any> | null {
  const changes: Record<string, any> = {};

  for (const key of Object.keys(next ?? {})) {
    const before = prev?.[key];
    const after = next[key];

    if (isPlainObject(before) && isPlainObject(after)) {
      const nested = changedOptions(before, after, pristine);

      if (nested) {
        changes[key] = nested;
      }
    } else if (!isEqual(before, after) && !(pristine && before === undefined)) {
      changes[key] = after;
    }
  }

  return Object.keys(changes).length > 0 ? changes : null;
}

export interface RemapContext {
  device: string;
  profileId?: string | null;
  isNonDefaultProfile: boolean;
  profileScopedMainKeys: Set<string>;
}

export function remapOptionsPayload(data: any, ctx: RemapContext): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const { device, profileId, isNonDefaultProfile, profileScopedMainKeys } = ctx;
  const remapped: any = {};

  for (const bucket of Object.keys(data)) {
    const fields = data[bucket];

    if (!fields || typeof fields !== 'object') {
      remapped[bucket] = fields;
      continue;
    }

    if (bucket === 'additional' && isNonDefaultProfile && profileId) {
      remapped[bucket] = { profiles: { [profileId]: { ...fields } } };
    } else if (bucket === 'main' && isNonDefaultProfile && profileId) {
      const scopedKeys = profileScopedMainKeys;
      const scoped: Record<string, unknown> = {};
      const rest: Record<string, unknown> = {};

      for (const key of Object.keys(fields)) {
        (scopedKeys.has(key) ? scoped : rest)[key] = fields[key];
      }

      remapped[bucket] = {
        ...rest,
        ...(Object.keys(scoped).length ? { profiles: { [profileId]: scoped } } : {})
      };
    } else if ((bucket === 'main' || bucket === 'additional') && device !== 'desktop') {
      remapped[bucket] = { responsive: { [device]: { ...fields } } };
    } else {
      remapped[bucket] = fields;
    }
  }

  return remapped;
}
