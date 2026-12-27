// @vitest-environment jsdom
import { describe, test, expect, beforeEach } from 'vitest';
import { useExporter } from '../../../composables/useExporter';

describe('useExporter', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('exportPage returns schema as pretty JSON', () => {
    const { exportPage } = useExporter();
    const result = exportPage(() => [{ identifier: 'section', id: 'a' }], null);

    expect(result.schema).toContain('"identifier": "section"');
    expect(result.schema).toContain('"id": "a"');
  });

  test('exportPage returns empty html when canvas not in DOM', () => {
    const { exportPage } = useExporter();
    const result = exportPage(() => [], null);

    expect(result.html).toBe('');
  });

  test('exportPage scrapes canvas DOM and strips editor-only nodes', () => {
    document.body.innerHTML = `
            <div class="pb-editor pb-base-element">
                <div class="pb-section-divider">+</div>
                <section class="hero">
                    <h1>Hello</h1>
                </section>
                <div class="pb-element-tools">toolbar</div>
            </div>
        `;

    const { exportPage } = useExporter();
    const result = exportPage(() => [], null);

    expect(result.html).not.toContain('pb-section-divider');
    expect(result.html).not.toContain('pb-element-tools');
    expect(result.html).toContain('Hello');
    expect(result.html).toContain('hero');
  });

  test('exportPage strips Vue scoped-style data-v-* attrs', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <p data-v-abc123 class="text">x</p>
            </div>
        `;

    const { exportPage } = useExporter();
    const result = exportPage(() => [], null);

    expect(result.html).not.toContain('data-v-abc123');
    expect(result.html).toContain('class="text"');
  });

  test('exportPage strips draggable attribute (editor-only)', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <div draggable="true" class="card">item</div>
            </div>
        `;

    const { exportPage } = useExporter();
    const result = exportPage(() => [], null);

    expect(result.html).not.toContain('draggable=');
  });

  test('exportPage emits brand CSS variables when brand kit provided', () => {
    const { exportPage } = useExporter();
    const result = exportPage(() => [], {
      colors: ['#aaa', '#bbb', '', '', ''],
      fonts: { heading: 'Inter', body: 'Roboto' },
      radius: 'lg'
    } as any);

    expect(result.css).toContain(':root {');
    expect(result.css).toContain('--pb-brand-color-1: #aaa');
    expect(result.css).toContain('--pb-brand-color-2: #bbb');
    expect(result.css).not.toContain('--pb-brand-color-3');
    expect(result.css).toContain('--pb-brand-font-heading: Inter');
    expect(result.css).toContain('--pb-brand-font-body: Roboto');
    expect(result.css).toContain('--pb-brand-radius: 16px');
  });

  test('exportPage css empty when no brand provided', () => {
    const { exportPage } = useExporter();
    const result = exportPage(() => [], null);

    expect(result.css).toBe('');
  });

  test('exportPage strips editor classes but keeps render classes', () => {
    document.body.innerHTML = `
            <div class="pb-editor">
                <section class="hero pb-base-element pb-selected">x</section>
            </div>
        `;

    const { exportPage } = useExporter();
    const result = exportPage(() => [], null);

    expect(result.html).toContain('class="hero"');
    expect(result.html).not.toContain('pb-base-element');
    expect(result.html).not.toContain('pb-selected');
  });

  test('respects custom canvasSelector', () => {
    document.body.innerHTML = '<main class="my-canvas"><h1>Title</h1></main>';

    const { exportPage } = useExporter({ canvasSelector: '.my-canvas' });
    const result = exportPage(() => [], null);

    expect(result.html).toContain('Title');
  });
});
