import { describe, test, expect } from 'vitest';
import Hero from '../../../sections/Hero';

function buildHero(animation: any): Hero {
  const el = new (Hero as any)({}, null);

  el.setData({
    additional: { animation }
  });

  return el;
}

describe('Section animation classes & styles', () => {
  test('no animation → no pb-anim-* classes, no anim CSS vars', () => {
    const el = buildHero({});
    const classes = el.readClasses();
    const styles = el.readStyles();

    expect(classes.some((c: string) => c.startsWith('pb-anim-'))).toBe(false);
    expect(styles).not.toHaveProperty('--pb-anim-duration');
    expect(styles).not.toHaveProperty('--pb-anim-delay');
  });

  test('fade animation emits pb-anim-fade + pb-anim-trigger-load classes', () => {
    const el = buildHero({ type: 'fade', trigger: 'load', duration: 800, delay: 100 });
    const classes = el.readClasses();

    expect(classes).toContain('pb-anim-fade');
    expect(classes).toContain('pb-anim-trigger-load');
  });

  test('default trigger is "load" when omitted', () => {
    const el = buildHero({ type: 'slide-up', duration: 600 });
    const classes = el.readClasses();

    expect(classes).toContain('pb-anim-slide-up');
    expect(classes).toContain('pb-anim-trigger-load');
  });

  test('scroll trigger emits pb-anim-trigger-scroll class', () => {
    const el = buildHero({ type: 'zoom', trigger: 'scroll', duration: 400, delay: 0 });
    const classes = el.readClasses();

    expect(classes).toContain('pb-anim-zoom');
    expect(classes).toContain('pb-anim-trigger-scroll');
  });

  test('emits CSS vars for duration + delay', () => {
    const el = buildHero({ type: 'fade', trigger: 'load', duration: 1200, delay: 300 });
    const styles = el.readStyles();

    expect(styles['--pb-anim-duration']).toBe('1200ms');
    expect(styles['--pb-anim-delay']).toBe('300ms');
  });

  test('emits delay=0ms when delay explicitly 0', () => {
    const el = buildHero({ type: 'fade', trigger: 'load', duration: 600, delay: 0 });
    const styles = el.readStyles();

    expect(styles['--pb-anim-delay']).toBe('0ms');
  });

  test('animation type empty string → no classes / vars (none state)', () => {
    const el = buildHero({ type: '', trigger: 'load', duration: 600, delay: 0 });
    const classes = el.readClasses();
    const styles = el.readStyles();

    expect(classes.some((c: string) => c.startsWith('pb-anim-'))).toBe(false);
    expect(styles).not.toHaveProperty('--pb-anim-duration');
  });

  test('all 6 animation types emit matching class', () => {
    const types = ['fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'zoom'];

    for (const type of types) {
      const el = buildHero({ type, trigger: 'load', duration: 600 });

      expect(el.readClasses()).toContain(`pb-anim-${type}`);
    }
  });
});

describe('Section additional sections list', () => {
  test('animation appears in usedEditOptionsAdditionalSections', () => {
    const el = new (Hero as any)({}, null);
    const sections = el.usedEditOptionsAdditionalSections();

    expect(sections).toContain('animation');
    expect(sections).toContain('paddings');
    expect(sections).toContain('border');
  });

  test('animation tab present in additional options', () => {
    const el = new (Hero as any)({}, null);
    const tabs = el.getEditOptionsAdditionalTab();
    const animTab = tabs.find((t: any) => t.key === 'animation');

    expect(animTab).toBeDefined();
    expect(animTab.type).toBe('section');
    expect(animTab.inputs.length).toBeGreaterThan(0);

    const inputKeys = animTab.inputs.map((i: any) => i.key);

    expect(inputKeys).toContain('type');
    expect(inputKeys).toContain('trigger');
    expect(inputKeys).toContain('duration');
    expect(inputKeys).toContain('delay');
  });
});
