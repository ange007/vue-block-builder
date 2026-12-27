import { describe, test, expect } from 'vitest';

import { readableOn, parseColor, relativeLuminance } from '../../../core/readableOn';
import Hero from '../../../sections/Hero';
import { sanitizeStyle } from '../../../core/sanitize';

/**
 * An authored background must produce readable text.
 *
 * The case that prompted this: a host app's `/uk/page/about` in the dark theme rendered a CTA heading in
 * `#e2e8f0` on an authored mint `#ecfdf5` — contrast 1.17 against a 4.5 minimum. The author had set a
 * background and no text colour, which is the normal thing to do, and the section then inherited the
 * page's ink. So the ink is derived from the background instead.
 */

// WCAG 2.1 contrast ratio, so the assertions state the thing that actually matters rather than
// comparing hex strings.
function contrast(a: string, b: string): number {
  const x = relativeLuminance(parseColor(a)!);
  const y = relativeLuminance(parseColor(b)!);

  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('readableOn', () => {
  test.each([
    ['#ecfdf5', 'the mint that measured 1.17 on the about page'],
    ['#ffffff', 'plain white'],
    ['#0f172a', 'the dark paper'],
    ['#111827', 'near-black'],
    ['rgb(236, 253, 245)', 'the same mint as rgb()'],
    ['#fff', 'short hex'],
    ['#036', 'short hex, dark'],
    ['#14b8a6', 'a mid-tone teal'],
    ['#f59e0b', 'a mid-tone amber'],
    ['#3b82f6', 'a mid-tone blue']
  ])('%s (%s) gets ink above the 4.5 minimum', background => {
    const ink = readableOn(background);

    expect(ink).not.toBeNull();
    expect(contrast(ink as string, background)).toBeGreaterThanOrEqual(4.5);
  });

  test('picks the higher-contrast ink across the whole grey scale', () => {
    for (let v = 0; v <= 255; v += 5) {
      const background = `rgb(${v}, ${v}, ${v})`;
      const best = Math.max(contrast('#111827', background), contrast('#f8fafc', background));

      expect(contrast(readableOn(background) as string, background), background).toBe(best);
    }
  });

  test('a see-through background is left alone', () => {
    // The ink would have to work against whatever is behind it, and this function cannot know
    // what that is. Inheriting is the honest answer.
    expect(readableOn('rgba(255, 255, 255, 0.05)')).toBeNull();
  });

  test.each([
    ['linear-gradient(90deg, #fff, #000)'],
    ['currentColor'],
    ['var(--pb-brand-primary)'],
    [''],
    [undefined],
    [null],
    [42]
  ])('%s is not a colour and returns null', input => {
    expect(readableOn(input)).toBeNull();
  });
});

describe('a section with an authored background', () => {
  function section(style: Record<string, unknown>): any {
    const el = new (Hero as any)({}, null);

    el.setData({ additional: { style } });

    return el;
  }

  test('gets ink derived from the background when none was authored', () => {
    const styles = section({ 'bg-color': '#ecfdf5' }).readStyles();

    expect(styles['background-color']).toBe('#ecfdf5');
    expect(contrast(styles.color as string, '#ecfdf5')).toBeGreaterThanOrEqual(4.5);
    // Nested surfaces follow the same decision instead of each guessing again.
    expect(styles['--pb-page-fg']).toBe(styles.color);
  });

  test('keeps the authored text colour when there is one', () => {
    const styles = section({ 'bg-color': '#ecfdf5', 'text-color': '#ff0000' }).readStyles();

    expect(styles.color).toBe('#ff0000');
    expect(styles['--pb-page-fg']).toBeUndefined();
  });

  test('a background-less section still inherits', () => {
    const styles = section({}).readStyles();

    expect(styles.color).toBeUndefined();
    expect(styles['--pb-page-fg']).toBeUndefined();
  });

  test('a gradient is left to the author', () => {
    // Deriving from the flat colour under a gradient would pick an ink for a surface nobody sees.
    // The guard is on the gradient that actually paints, not on the field being present: a
    // gradient with no stops produces no CSS, and then the flat colour is what shows.
    const styles = section({
      'bg-color': '#ecfdf5',
      'bg-gradient': {
        type: 'linear',
        angle: 90,
        stops: [
          { color: '#000000', position: 0 },
          { color: '#ffffff', position: 100 }
        ]
      }
    }).readStyles();

    expect(styles['background-image']).toContain('gradient');
    expect(styles['--pb-page-fg']).toBeUndefined();
  });
});

describe('a section whose background is a colour role', () => {
  function section(style: Record<string, unknown>): any {
    const el = new (Hero as any)({}, null);

    el.setData({ additional: { style } });

    return el;
  }

  test.each([
    ['var(--pb-role-primary)', 'var(--pb-role-on-primary)'],
    ['var(--pb-role-surface-alt)', 'var(--pb-role-text)']
  ])('%s takes its paired ink, which follows the palette', (background, ink) => {
    const styles = section({ 'bg-color': background }).readStyles();

    expect(styles['background-color']).toBe(background);
    expect(styles.color).toBe(ink);
    expect(styles['--pb-page-fg']).toBe(ink);
  });

  test('keeps the authored text colour over the paired ink', () => {
    const styles = section({ 'bg-color': 'var(--pb-role-primary)', 'text-color': '#ff0000' }).readStyles();

    expect(styles.color).toBe('#ff0000');
  });

  test('a role reference is written to a style attribute unchanged', () => {
    const style = 'background-color:var(--pb-role-surface-alt);color:var(--pb-role-text)';

    expect(sanitizeStyle(style)).toBe(style);
  });
});
