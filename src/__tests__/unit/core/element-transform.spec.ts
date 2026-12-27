import { describe, test, expect } from 'vitest';
import Hero from '../../../sections/Hero';

function build(transform: any): Hero {
  const el = new (Hero as any)({}, null);

  el.setData({ additional: { transform } });

  return el;
}

describe('BaseElement transform readStyles', () => {
  test('no transform bucket → no transform CSS emitted', () => {
    const el = new (Hero as any)({}, null);
    const styles = el.readStyles();

    expect(styles).not.toHaveProperty('transform');
  });

  test('all defaults → no transform CSS emitted', () => {
    const el = build({
      rotate: 0,
      'scale-x': 1,
      'scale-y': 1,
      'skew-x': 0,
      'skew-y': 0,
      'translate-x': 0,
      'translate-y': 0
    });
    const styles = el.readStyles();

    expect(styles).not.toHaveProperty('transform');
  });

  test('rotate only → emits rotate(deg)', () => {
    const el = build({ rotate: 15 });
    const styles = el.readStyles();

    expect(styles.transform).toBe('rotate(15deg)');
  });

  test('scale x+y → emits scale(sx, sy)', () => {
    const el = build({ 'scale-x': 1.2, 'scale-y': 0.8 });
    const styles = el.readStyles();

    expect(styles.transform).toBe('scale(1.2, 0.8)');
  });

  test('scale only one axis → still emits scale (other defaults to 1)', () => {
    const el = build({ 'scale-x': 1.5 });
    const styles = el.readStyles();

    expect(styles.transform).toBe('scale(1.5, 1)');
  });

  test('skew x+y → emits skew(kx, ky)', () => {
    const el = build({ 'skew-x': 10, 'skew-y': -5 });
    const styles = el.readStyles();

    expect(styles.transform).toBe('skew(10deg, -5deg)');
  });

  test('translate x+y → emits translate(tx, ty)', () => {
    const el = build({ 'translate-x': 30, 'translate-y': -20 });
    const styles = el.readStyles();

    expect(styles.transform).toBe('translate(30px, -20px)');
  });

  test('combined rotate + scale + translate → emits in order', () => {
    const el = build({
      rotate: 45,
      'scale-x': 1.1,
      'scale-y': 1.1,
      'translate-x': 10,
      'translate-y': 0
    });
    const styles = el.readStyles();

    expect(styles.transform).toBe('rotate(45deg) scale(1.1, 1.1) translate(10px, 0px)');
  });

  test('order is rotate → scale → skew → translate', () => {
    const el = build({
      rotate: 30,
      'scale-x': 0.9,
      'scale-y': 0.9,
      'skew-x': 5,
      'skew-y': 0,
      'translate-x': 5,
      'translate-y': 5
    });
    const styles = el.readStyles();

    expect(styles.transform).toBe('rotate(30deg) scale(0.9, 0.9) skew(5deg, 0deg) translate(5px, 5px)');
  });
});

describe('Transform tab in additional options', () => {
  test('transform appears in usedEditOptionsAdditionalSections', () => {
    const el = new (Hero as any)({}, null);
    const sections = el.usedEditOptionsAdditionalSections();

    expect(sections).toContain('transform');
  });

  test('transform tab present with all 7 inputs', () => {
    const el = new (Hero as any)({}, null);
    const tabs = el.getEditOptionsAdditionalTab();
    const transformTab = tabs.find((t: any) => t.key === 'transform');

    expect(transformTab).toBeDefined();
    expect(transformTab.type).toBe('section');

    const keys = transformTab.inputs.map((i: any) => i.key);

    expect(keys).toEqual(
      expect.arrayContaining(['rotate', 'scale-x', 'scale-y', 'skew-x', 'skew-y', 'translate-x', 'translate-y'])
    );
  });
});
