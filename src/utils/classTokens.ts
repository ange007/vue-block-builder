/**
 * What an author typed in a "custom class" box, reduced to class tokens that are safe to put in a `class`
 * attribute: letters, digits, `_`, `-`, and `:` `/` `.` `%` for utility-class syntax (`md:w-1/2`, `p-0.5`). A token
 * that does not start with a letter, `_` or `-` followed by one, or that holds any other character, is dropped, so
 * quotes, angle brackets, `=` and `;` cannot get through whatever renders the value.
 */
const TOKEN = /^-?[A-Za-z_][A-Za-z0-9_\-:/.%]*$/;

export function sanitizeClassTokens(value: unknown): string[] {
  if (typeof value !== 'string') {
    return [];
  }

  const tokens = value.split(/\s+/).filter(token => TOKEN.test(token));

  return [...new Set(tokens)];
}
