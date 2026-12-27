import { describe, it, expect, vi } from 'vitest';

import { renderPage } from '../ssrRenderPage';
import { serializeJsonLd } from '../../../entries/renderer';

const contacts = (main: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
  identifier: 'contacts',
  data: {
    main: {
      'json-ld': true,
      'json-ld-name': 'Acme Ltd',
      phone: '+1 555 0100',
      email: 'hi@acme.test',
      address: '1 Main St',
      ...main
    },
    ...extra
  }
});

const faq = {
  identifier: 'faq',
  data: { main: { 'json-ld': true } },
  items: [{ identifier: 'faq-item', data: { main: { question: 'Why?', answer: '<p>Because.</p>' } } }]
};

/** Every ld+json script body in the markup. */
const scripts = (html: string): string[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);

describe('Contacts section, Organization / LocalBusiness JSON-LD on the server', () => {
  it.each([
    ['organization', 'Organization'],
    ['localbusiness', 'LocalBusiness'],
    [undefined, 'Organization']
  ])('the type setting %s writes a %s with the contact details into the server HTML', async (setting, type) => {
    const html = await renderPage([
      contacts({
        ...(setting ? { 'json-ld-type': setting } : {}),
        'json-ld-url': 'https://acme.test',
        social: [
          { platform: 'facebook', url: 'https://facebook.com/acme' },
          { platform: 'other', url: 'javascript:alert(1)' }
        ]
      })
    ]);
    const found = scripts(html);

    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0])).toEqual({
      '@context': 'https://schema.org',
      '@type': type,
      name: 'Acme Ltd',
      url: 'https://acme.test',
      telephone: '+1 555 0100',
      email: 'hi@acme.test',
      address: { '@type': 'PostalAddress', streetAddress: '1 Main St' },
      sameAs: ['https://facebook.com/acme']
    });
  });

  it('a contacts section that did not opt in draws no structured data', async () => {
    expect(scripts(await renderPage([contacts({ 'json-ld': false })]))).toHaveLength(0);
  });

  it('an opted-in contacts section without an organisation name draws no script', async () => {
    expect(scripts(await renderPage([contacts({ 'json-ld-name': '' })]))).toHaveLength(0);
  });

  it('several contacts sections give one organisation, the first one that has a name', async () => {
    const html = await renderPage([
      contacts({ 'json-ld-name': '' }),
      contacts({ 'json-ld-name': 'Second Ltd' }),
      contacts({ 'json-ld-name': 'Third Ltd' })
    ]);
    const found = scripts(html);

    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0]).name).toBe('Second Ltd');
  });

  it('a FAQ and a contacts section share the one script, one block of each type', async () => {
    const html = await renderPage([faq, contacts(), faq]);
    const found = scripts(html);

    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0]).map((block: any) => block['@type'])).toEqual(['FAQPage', 'Organization']);
  });

  it('a name that looks like a closing script tag cannot end the script early', async () => {
    const html = await renderPage([contacts({ 'json-ld-name': 'A </script><script>alert(1)</script> <!-- B' })]);
    const body = scripts(html)[0];

    expect(body).not.toContain('</script');
    expect(body).not.toContain('<!--');
    expect(JSON.parse(body).name).toBe('A </script><script>alert(1)</script> <!-- B');
    expect(html.match(/<script/g)).toHaveLength(1);
  });

  it('a host hook receives the organisation block, and returning false leaves the drawing to the host', async () => {
    const onStructuredData = vi.fn(() => false as const);
    const html = await renderPage([contacts()], { onStructuredData });
    const blocks = (onStructuredData.mock.calls[0] as unknown as any[][])[0];

    expect(blocks.map((block: any) => block['@type'])).toEqual(['Organization']);
    expect(scripts(html)).toHaveLength(0);
  });

  it('a single-object data source fills the organisation on the server, its fields mapped to the section settings', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue({ data: { tel: '+44 20 7946 0000', mail: 'uk@acme.test' } });
    const html = await renderPage(
      [
        contacts(
          { phone: '', email: '' },
          {
            'data-source': {
              url: '/api/contacts',
              path: 'data',
              mapping: [
                { from: 'tel', to: 'phone' },
                { from: 'mail', to: 'email' }
              ]
            }
          }
        )
      ],
      { dataSourceFetch }
    );
    const block = JSON.parse(scripts(html)[0]);

    expect(dataSourceFetch).toHaveBeenCalledOnce();
    expect(block.telephone).toBe('+44 20 7946 0000');
    expect(block.email).toBe('uk@acme.test');
    expect(html).toContain('+44 20 7946 0000');
  });
});

describe('serializeJsonLd from the renderer entry', () => {
  it('escapes every less-than sign, so a host can use it for its own blocks', () => {
    const body = serializeJsonLd([{ '@type': 'Thing', name: '</script><!--' }]);

    expect(body).not.toContain('<');
    expect(JSON.parse(body).name).toBe('</script><!--');
  });
});
