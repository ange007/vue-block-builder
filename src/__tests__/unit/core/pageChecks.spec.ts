import { describe, it, expect } from 'vitest';

import { checkPage, type PageCheckCode } from '../../../core/pageChecks';

/** One top-level section holding the given elements. */
const page = (...elements: Record<string, unknown>[]) => [
  { identifier: 'section', id: 'sec-1', meta: { name: 'Intro' }, items: elements }
];
const header = (size: number, extra: Record<string, unknown> = {}, id = `h${size}`) => ({
  identifier: 'header',
  id,
  data: { main: { text: 'Title', size, ...extra } }
});
const codesOf = (schema: unknown, options = {}): PageCheckCode[] => checkPage(schema, options).map(i => i.code);

describe('checkPage', () => {
  it.each<[string, PageCheckCode, unknown, unknown]>([
    // [rule, code, a page that has the defect, a page that does not]
    [
      'a second h1',
      'heading-multiple-h1',
      page(header(1, {}, 'a'), header(1, {}, 'b')),
      page(header(1, {}, 'a'), header(2, {}, 'b'))
    ],
    ['a page with no h1', 'heading-missing-h1', page(header(2)), page(header(1))],
    [
      'a skipped heading level',
      'heading-skipped-level',
      page(header(1), header(3)),
      page(header(1), header(2), header(3), header(2))
    ],
    [
      'an image without alt',
      'image-missing-alt',
      page({ identifier: 'image', id: 'img', data: { main: { src: '/a.jpg' } } }),
      page({ identifier: 'image', id: 'img', data: { main: { src: '/a.jpg', alt: { en: 'A bridge' } } } })
    ],
    [
      'a button without text',
      'link-empty-text',
      page({ identifier: 'button', id: 'btn', data: { main: { text: ' ', url: '/go' } } }),
      page({ identifier: 'button', id: 'btn', data: { main: { text: 'Go', url: '/go' } } })
    ],
    [
      'a link in the text without text',
      'link-empty-text',
      page({ identifier: 'text', id: 'tx', data: { main: { text: '<p><a href="/x"> </a></p>' } } }),
      page({ identifier: 'text', id: 'tx', data: { main: { text: '<p><a href="/x">Read more</a></p>' } } })
    ],
    [
      'a button with no address',
      'link-empty-url',
      page({ identifier: 'button', id: 'btn', data: { main: { text: 'Go', url: '' } } }),
      page({ identifier: 'button', id: 'btn', data: { main: { text: 'Go', url: '/go' } } })
    ],
    [
      'a link with an unsafe address',
      'link-unsafe-url',
      page({ identifier: 'button', id: 'btn', data: { main: { text: 'Go', url: 'javascript:alert(1)' } } }),
      page({ identifier: 'button', id: 'btn', data: { main: { text: 'Go', url: 'page:pricing' } } })
    ],
    [
      'an empty required field',
      'required-empty',
      page({ identifier: 'image', id: 'img', data: { main: { src: '', decorative: true } } }),
      page({ identifier: 'image', id: 'img', data: { main: { src: '/a.jpg', decorative: true } } })
    ],
    [
      'text below the AA contrast on its section background',
      'contrast-low',
      [
        {
          identifier: 'section',
          id: 'sec-1',
          data: { additional: { style: { 'bg-color': '#ffffff', 'text-color': '#bbbbbb' } } }
        }
      ],
      [
        {
          identifier: 'section',
          id: 'sec-1',
          data: { additional: { style: { 'bg-color': '#ffffff', 'text-color': '#111111' } } }
        }
      ]
    ]
  ])('%s is reported, and its fixed page is not', (_rule, code, broken, fixed) => {
    const found = checkPage(broken, {}).filter(issue => issue.code === code);

    expect(found.length).toBeGreaterThan(0);
    expect(codesOf(fixed)).not.toContain(code);
  });

  it('a decorative image needs no alt text', () => {
    const schema = page({ identifier: 'image', id: 'img', data: { main: { src: '/a.jpg', decorative: true } } });

    expect(codesOf(schema)).not.toContain('image-missing-alt');
  });

  it('an image with no alt in one of the page languages is reported when the languages are given', () => {
    const schema = page({ identifier: 'image', id: 'img', data: { main: { src: '/a.jpg', alt: { en: 'A bridge' } } } });

    expect(codesOf(schema, { languages: ['en'] })).not.toContain('image-missing-alt');
    expect(codesOf(schema, { languages: ['en', 'uk'] })).toContain('image-missing-alt');
  });

  it('a heading with a chosen tag counts by the tag, not by its size', () => {
    const schema = page(header(1, { tag: 'p' }, 'big'), header(1, { tag: 'h1' }, 'real'));
    const codes = codesOf(schema);

    expect(codes).not.toContain('heading-multiple-h1');
    expect(codes).not.toContain('heading-missing-h1');
  });

  it('names the element, the section and the severity of a finding', () => {
    const [issue] = checkPage(
      page({ identifier: 'button', id: 'btn-7', data: { main: { text: 'Go', url: 'javascript:void(0)' } } })
    ).filter(i => i.code === 'link-unsafe-url');

    expect(issue).toMatchObject({ elementId: 'btn-7', sectionId: 'sec-1', sectionName: 'Intro', severity: 'error' });
    expect(issue.message).toContain('not safe');
  });

  describe('contrast', () => {
    const brandColors = ['#ffffff', '#cccccc', '#101010'];
    const sectionWith = (style: Record<string, unknown>) => [
      { identifier: 'section', id: 'sec-1', data: { additional: { style } } }
    ];

    it('reads both colours from the brand palette', () => {
      const style = { 'bg-color': 'var(--pb-brand-color-1)', 'text-color': 'var(--pb-brand-color-2)' };

      expect(codesOf(sectionWith(style), { brandColors })).toContain('contrast-low');
      expect(
        codesOf(sectionWith({ ...style, 'text-color': 'var(--pb-brand-color-3)' }), { brandColors })
      ).not.toContain('contrast-low');
    });

    describe('with colour roles', () => {
      const brandRoles = { surface: '#ffffff', text: '#101010', 'text-muted': '#dddddd' };

      it.each([
        ['var(--pb-role-text-muted)', true],
        ['var(--pb-color-muted, #dddddd)', true],
        ['var(--pb-role-text)', false]
      ])('reads a text colour of %s through the palette (low: %s)', (text, low) => {
        const style = { 'bg-color': 'var(--pb-role-surface)', 'text-color': text };

        expect(codesOf(sectionWith(style), { brandRoles }).includes('contrast-low')).toBe(low);
      });

      it.each([
        ['text-muted on surface', 'var(--pb-role-surface)', 'var(--pb-role-text-muted)', false],
        ['text-muted on primary', 'var(--pb-role-primary)', 'var(--pb-role-text-muted)', true]
      ])('reads a role the palette does not set as its library default (%s)', (_name, bg, text, low) => {
        const style = { 'bg-color': bg, 'text-color': text };

        expect(codesOf(sectionWith(style)).includes('contrast-low')).toBe(low);
      });
    });

    it.each([
      ['a brand colour without a palette', { 'bg-color': 'var(--pb-brand-color-1)', 'text-color': '#cccccc' }],
      ['a theme token', { 'bg-color': '#ffffff', 'text-color': 'primary' }],
      ['a gradient background', { 'bg-gradient': { angle: 90 }, 'text-color': '#cccccc', 'bg-color': '#ffffff' }],
      ['no text colour', { 'bg-color': '#ffffff' }]
    ])('skips a pair with %s', (_name, style) => {
      expect(codesOf(sectionWith(style))).not.toContain('contrast-low');
    });

    it('measures an element against the background of the nearest section that sets one', () => {
      const schema = [
        {
          identifier: 'section',
          id: 'sec-1',
          data: { additional: { style: { 'bg-color': '#000000' } } },
          items: [{ identifier: 'text', id: 'tx', data: { additional: { style: { 'text-color': '#222222' } } } }]
        }
      ];

      expect(checkPage(schema).find(i => i.code === 'contrast-low')?.elementId).toBe('tx');
    });

    it('asks only 3:1 of a large heading', () => {
      const style = { 'text-color': '#8a8a8a' };
      const onWhite = (size: number) => [
        {
          identifier: 'section',
          id: 'sec-1',
          data: { additional: { style: { 'bg-color': '#ffffff' } } },
          items: [{ ...header(size), data: { main: { text: 'T', size }, additional: { style } } }]
        }
      ];

      expect(codesOf(onWhite(1))).not.toContain('contrast-low');
      expect(codesOf(onWhite(5))).toContain('contrast-low');
    });
  });

  describe('a reference to a global section', () => {
    const reference = { identifier: 'global-section', id: 'ref-1', data: { main: { ref: 'footer' } } };

    it('is skipped with a note that names the global, whose content is not checked', () => {
      const issues = checkPage([reference]);

      expect(issues).toHaveLength(1);
      expect(issues[0]).toMatchObject({
        code: 'global-section-skipped',
        severity: 'info',
        elementId: 'ref-1',
        params: { ref: 'footer' }
      });
    });

    it('keeps the rest of the page checked', () => {
      expect(codesOf([reference, ...page(header(1), header(3))])).toEqual([
        'global-section-skipped',
        'heading-skipped-level'
      ]);
    });

    it('does not report a missing h1 while a global may hold it', () => {
      expect(codesOf([reference, ...page(header(2))])).not.toContain('heading-missing-h1');
      expect(codesOf(page(header(2)))).toContain('heading-missing-h1');
    });
  });

  it('lists nothing for an empty page or a value that is not a page', () => {
    expect(checkPage([])).toEqual([]);
    expect(checkPage(null)).toEqual([]);
  });
});
