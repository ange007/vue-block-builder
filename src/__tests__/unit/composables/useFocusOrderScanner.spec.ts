// @vitest-environment jsdom
import { describe, test, expect, beforeEach } from 'vitest';
import { useFocusOrderScanner } from '../../../composables/useFocusOrderScanner';

describe('useFocusOrderScanner', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('returns empty array when canvas root not in DOM', () => {
    const { scan } = useFocusOrderScanner();

    expect(scan()).toEqual([]);
  });

  test('returns empty array when no focusable elements', () => {
    document.body.innerHTML = '<div class="pb-editor"><p>Just text</p></div>';

    const { scan } = useFocusOrderScanner();

    expect(scan()).toEqual([]);
  });

  test('flags positive tabindex (anti-pattern)', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button tabindex="2">Bad</button>
                <button>Good</button>
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const issues = scan();

    const positive = issues.filter(i => i.issue === 'positive-tabindex');

    expect(positive.length).toBe(1);
    expect(positive[0].tabindex).toBe('2');
  });

  test('does NOT flag tabindex=0 or tabindex=-1', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button tabindex="0">A</button>
                <button tabindex="-1">B</button>
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const issues = scan().filter(i => i.issue === 'positive-tabindex');

    expect(issues).toHaveLength(0);
  });

  test('captures button + a + input as focusable candidates', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button tabindex="3">Btn</button>
                <a href="/x" tabindex="2">Link</a>
                <input type="text" tabindex="1" />
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const positive = scan().filter(i => i.issue === 'positive-tabindex');

    expect(positive.length).toBe(3);
    expect(positive.map(i => i.descriptor).sort()).toEqual(['a', 'button', 'input[type=text]']);
  });

  test('extracts accessible name from aria-label', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button tabindex="1" aria-label="Close dialog"></button>
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const issues = scan();

    expect(issues[0].text).toBe('Close dialog');
  });

  test('extracts accessible name from text content fallback', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button tabindex="1">Save changes</button>
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const issues = scan();

    expect(issues[0].text).toBe('Save changes');
  });

  test('emits CSS selector for click-to-scroll UX', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <section id="hero">
                    <button tabindex="2" class="cta">Go</button>
                </section>
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const issues = scan();

    expect(issues[0].selector).toContain('button');
  });

  test('does NOT scan disabled inputs/buttons', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button tabindex="3" disabled>Disabled</button>
                <input type="text" tabindex="2" disabled />
            </div>
        `;

    const { scan } = useFocusOrderScanner();
    const issues = scan().filter(i => i.issue === 'positive-tabindex');

    expect(issues).toHaveLength(0);
  });

  test('respects custom rootSelector', () => {
    document.body.innerHTML = `
            <main class="my-canvas">
                <button tabindex="5">in scope</button>
            </main>
            <button tabindex="9">out of scope</button>
        `;

    const { scan } = useFocusOrderScanner({ rootSelector: '.my-canvas' });
    const issues = scan().filter(i => i.issue === 'positive-tabindex');

    expect(issues).toHaveLength(1);
    expect(issues[0].text).toBe('in scope');
  });

  test('clean canvas with semantic order returns no issues', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <button>First</button>
                <button>Second</button>
                <button>Third</button>
            </div>
        `;

    const { scan } = useFocusOrderScanner();

    expect(scan()).toEqual([]);
  });
});
