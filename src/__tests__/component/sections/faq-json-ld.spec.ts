import { describe, it, expect, vi } from 'vitest';

import { renderPage } from '../ssrRenderPage';

const item = (question: string, answer: string) => ({
  identifier: 'faq-item',
  data: { main: { question, answer } }
});

const faq = (
  items: unknown[],
  main: Record<string, unknown> = { 'json-ld': true },
  extra: Record<string, unknown> = {}
) => ({
  identifier: 'faq',
  data: { main, ...extra },
  items
});

/** Every ld+json script body in the markup. */
const scripts = (html: string): string[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);

describe('FAQ section, JSON-LD on the server', () => {
  it('an opted-in FAQ puts a FAQPage with its questions and answers into the server HTML', async () => {
    const html = await renderPage([faq([item('Why?', '<p>Because.</p>'), item('When?', '<p>Now.</p>')])]);
    const found = scripts(html);

    expect(found).toHaveLength(1);
    const data = JSON.parse(found[0]);

    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('FAQPage');
    expect(data.mainEntity).toEqual([
      { '@type': 'Question', name: 'Why?', acceptedAnswer: { '@type': 'Answer', text: 'Because.' } },
      { '@type': 'Question', name: 'When?', acceptedAnswer: { '@type': 'Answer', text: 'Now.' } }
    ]);
  });

  it('a FAQ that did not opt in draws no structured data', async () => {
    const html = await renderPage([faq([item('Why?', '<p>Because.</p>')], {})]);

    expect(scripts(html)).toHaveLength(0);
  });

  it('several opted-in FAQ sections give one FAQPage with all their questions in page order', async () => {
    const html = await renderPage([
      faq([item('First?', '<p>One.</p>')]),
      faq([item('Second?', '<p>Two.</p>')]),
      faq([item('Third?', '<p>Three.</p>')], {})
    ]);
    const found = scripts(html);

    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0]).mainEntity.map((q: any) => q.name)).toEqual(['First?', 'Second?']);
  });

  it('the answer is sanitised rich text with its tags stripped and the words kept apart', async () => {
    const html = await renderPage([
      faq([
        item(
          'Safe?',
          '<p>Use <b>this</b> &amp; that.</p><ul><li>one</li><li>two</li></ul><script>alert(1)</script><img src=x onerror=alert(1)>'
        )
      ])
    ]);
    const text = JSON.parse(scripts(html)[0]).mainEntity[0].acceptedAnswer.text;

    expect(text).toBe('Use this & that. one two');
  });

  it('text that looks like a closing script tag or a comment cannot end the script early', async () => {
    const answer = '<p>a &lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt; b &lt;!-- c</p>';
    const html = await renderPage([faq([item('Evil?', answer)])]);
    const body = scripts(html)[0];

    expect(body).not.toContain('</script');
    expect(body).not.toContain('<!--');
    // Whatever the text holds, it is still exactly what the author wrote once parsed back.
    expect(JSON.parse(body).mainEntity[0].acceptedAnswer.text).toBe('a </script><script>alert(1)</script> b <!-- c');
    expect(html.match(/<script/g)).toHaveLength(1);
  });

  it('rows a data source fetched on the server are in the script, mapped to question and answer', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue({ data: [{ q: 'Remote?', a: '<p>Yes.</p>' }] });
    const section = faq(
      [],
      { 'json-ld': true },
      {
        'data-source': {
          url: '/api/faq',
          path: 'data',
          mapping: [
            { from: 'q', to: 'question' },
            { from: 'a', to: 'answer' }
          ]
        }
      }
    );
    const html = await renderPage([section, faq([item('Local?', '<p>Yes.</p>')])], { dataSourceFetch });

    expect(dataSourceFetch).toHaveBeenCalledOnce();
    const found = scripts(html);

    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0]).mainEntity.map((q: any) => q.name)).toEqual(['Remote?', 'Local?']);
  });

  it('a host hook receives the blocks, and returning false leaves the drawing to the host', async () => {
    const onStructuredData = vi.fn(() => false as const);
    const html = await renderPage([faq([item('Why?', '<p>Because.</p>')])], { onStructuredData });

    expect(onStructuredData).toHaveBeenCalledOnce();
    const blocks = (onStructuredData.mock.calls[0] as unknown as any[][])[0];

    expect(blocks).toHaveLength(1);
    expect(blocks[0]['@type']).toBe('FAQPage');
    expect(blocks[0].mainEntity[0].name).toBe('Why?');
    expect(scripts(html)).toHaveLength(0);
  });

  it('a host hook that returns nothing still gets the script drawn', async () => {
    const onStructuredData = vi.fn();
    const html = await renderPage([faq([item('Why?', '<p>Because.</p>')])], { onStructuredData });

    expect(onStructuredData).toHaveBeenCalledOnce();
    expect(scripts(html)).toHaveLength(1);
  });
});
