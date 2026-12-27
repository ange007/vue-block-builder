/** Primary language subtags written right to left. */
const RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur'];

export type TextDirection = 'ltr' | 'rtl';

/** The reading direction of a locale (`ar`, `he-IL`, `fa_IR`, ...); `ltr` for every other one and for none. */
export function directionOfLocale(locale: unknown): TextDirection {
  const language = String(locale ?? '')
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];

  return RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
}

/** A host's `dir` value when it is one the browser knows (`ltr`, `rtl`, `auto`), else null. */
export function validDirection(value: unknown): 'ltr' | 'rtl' | 'auto' | null {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';

  return v === 'ltr' || v === 'rtl' || v === 'auto' ? v : null;
}
