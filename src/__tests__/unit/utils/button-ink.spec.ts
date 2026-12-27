import { describe, test, expect } from 'vitest';

import { readableOn } from '../../../utils/readableOn';

/**
 * The label of a solid button whose fill is a theme colour.
 *
 * A theme variant reaches the button as `var(--bs-light)` — its value belongs to the host and is not
 * known here, on the server least of all. The label used to fall back to white for every such
 * variant, so a `light` button in a host's announcement bar rendered white text on a near-white fill
 * (measured on a landing page: the "Start now" button was invisible).
 */
describe('a button on a theme colour', () => {
  test.each([
    ['var(--bs-light)'],
    ['var(--bs-white)'],
    ['var(--bs-warning)'],
    ['var(--bs-info)'],
    ['var(--pb-color-light)']
  ])('%s, a light fill in every Bootstrap-derived palette, gets dark ink', fill => {
    expect(readableOn(fill)).toBe('#1f1a17');
  });

  test.each([['var(--bs-primary)'], ['var(--bs-dark)'], ['var(--bs-danger)'], ['var(--bs-success)']])(
    '%s keeps the white label',
    fill => {
      expect(readableOn(fill)).toBe('#fff');
    }
  );
});
