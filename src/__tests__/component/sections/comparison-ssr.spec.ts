import { describe, it, expect } from 'vitest';
import { compile } from 'sass';

import { renderPage } from '../ssrRenderPage';

const comparison = (main: Record<string, unknown>) => [{ identifier: 'comparison', data: { main } }];

describe('comparison, server render', () => {
  const page = comparison({
    title: 'Ads vs rating',
    columns: [
      { title: 'Paid placement', note: 'Whoever pays more' },
      { title: 'Our rating', highlight: true }
    ],
    rows: [
      { criterion: 'Based on reviews', values: 'cross\ncheck' },
      { criterion: 'Response time', values: 'dash\nunder 2 hours' }
    ]
  });

  it('is a real table whose columns and criteria are headers with a scope', async () => {
    const html = await renderPage(page);

    expect(html).toContain('<table');
    expect(html).toMatch(/<th scope="col"[^>]*>[\s\S]*Paid placement/);
    expect(html).toMatch(/<th scope="col"[^>]*>[\s\S]*Our rating/);
    expect(html).toMatch(/<th scope="row"[^>]*>Based on reviews<\/th>/);
    expect(html).toMatch(/<th scope="row"[^>]*>Response time<\/th>/);
  });

  it('gives a check and a cross a text alternative and hides the symbol from assistive technology', async () => {
    const html = await renderPage(page);

    expect(html).toMatch(/<span aria-hidden="true">✗<\/span><span class="pb-ds-sr">No<\/span>/);
    expect(html).toMatch(/<span aria-hidden="true">✓<\/span><span class="pb-ds-sr">Yes<\/span>/);
    expect(html).toMatch(/<span aria-hidden="true">–<\/span><span class="pb-ds-sr">Not specified<\/span>/);
  });

  it('draws short text as it was typed', async () => {
    expect(await renderPage(page)).toContain('under 2 hours');
  });

  it('marks the recommended column with a visible badge', async () => {
    const html = await renderPage(page);

    expect(html).toMatch(/pb-comparison__col--highlight[^>]*>[\s\S]*?pb-comparison__badge">Recommended</);
    expect(html.match(/pb-comparison__badge/g)).toHaveLength(1);
  });

  it('scrolls sideways in a focusable, named region on a narrow screen', async () => {
    const html = await renderPage(page);

    expect(html).toMatch(
      /<div class="pb-comparison pb-scroll-cue" role="region" tabindex="0" aria-label="Ads vs rating"/
    );
  });

  it('draws nothing when there are no rows', async () => {
    const html = await renderPage(comparison({ columns: [{ title: 'A' }, { title: 'B' }] }));

    expect(html).not.toContain('<table');
  });
});

describe('comparison and table scroll box', () => {
  const css = compile('src/style/render.scss', {
    loadPaths: ['src'],
    quietDeps: true,
    logger: { warn() {}, debug() {} }
  }).css;
  const rule = (selector: string): string =>
    css
      .split('}')
      .map(b => b.replace(/\s+/g, ' '))
      .filter(b => b.trim().startsWith(selector + ' {') || b.includes(`}${selector} {`))
      .join(' | ');

  // The table's screen-reader caption (`.pb-ds-sr`) is positioned absolutely; without a positioned scroll box it was
  // placed against the page and widened it by a few pixels on a 390px phone.
  it('is the containing block of the absolutely positioned screen-reader text', () => {
    expect(rule('.pb-scroll-cue')).toContain('position: relative');
  });
});
