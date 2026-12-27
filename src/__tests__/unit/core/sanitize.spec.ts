import { describe, test, expect } from 'vitest';
import { sanitizeHtml, safeUrl, safeCssUrl, sanitizeStyle } from '../../../core/sanitize';

const ALLOWED_TAGS = new Set([
  'a',
  'abbr',
  'b',
  'blockquote',
  'br',
  'caption',
  'cite',
  'code',
  'del',
  'details',
  'div',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'ins',
  'kbd',
  'li',
  'mark',
  'ol',
  'p',
  'pre',
  'q',
  's',
  'small',
  'span',
  'strike',
  'strong',
  'sub',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'u',
  'ul'
]);

/** What a browser could act on in the OUTPUT: any tag off the list, any on* attribute, any script URL. */
function assertInert(out: string): void {
  const tags = [...out.matchAll(/<\/?\s*([a-z][a-z0-9-]*)/gi)].map(m => m[1].toLowerCase());

  for (const tag of tags) {
    expect(ALLOWED_TAGS.has(tag), `tag <${tag}> in: ${out}`).toBe(true);
  }

  // quoted attribute values are inert text: look for handlers outside them
  expect(out.replace(/"[^"]*"/g, '""'), out).not.toMatch(/<[^>]*\son[a-z]+\s*=/i);
  expect(out, out).not.toMatch(/(?:href|src)\s*=\s*["']?\s*(?:javascript|vbscript|data:text)/i);
  expect(out.toLowerCase(), out).not.toContain('<script');
}

// The usual XSS cheat-sheet shapes (OWASP, PortSwigger), including the encoded and broken ones.
const PAYLOADS = [
  '<script>alert(1)</script>',
  '<SCRIPT SRC=//evil.example/x.js></SCRIPT>',
  '<img src=x onerror=alert(1)>',
  '<img src="x" onerror="alert(1)">',
  '<IMG """><SCRIPT>alert("XSS")</SCRIPT>">',
  '<img src=`x`onerror=alert(1)>',
  '<svg onload=alert(1)>',
  '<svg><script>alert(1)</script></svg>',
  '<math><mi xlink:href="javascript:alert(1)">x</mi></math>',
  '<body onload=alert(1)>',
  '<a href="javascript:alert(1)">x</a>',
  '<a href="  JaVaScRiPt:alert(1)">x</a>',
  '<a href="java\tscript:alert(1)">x</a>',
  '<a href="java&#x09;script:alert(1)">x</a>',
  '<a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;alert(1)">x</a>',
  '<a href="&#0000106&#0000097&#0000118&#0000097&#0000115&#0000099&#0000114&#0000105&#0000112&#0000116&#0000058alert(1)">x</a>',
  '<a href="javascript&colon;alert(1)">x</a>',
  '<a href="vbscript:msgbox(1)">x</a>',
  '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>',
  '<a href=javascript:alert(1)>x</a>',
  '<iframe src="javascript:alert(1)"></iframe>',
  '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
  '<object data="javascript:alert(1)"></object>',
  '<embed src="javascript:alert(1)">',
  '<form action="javascript:alert(1)"><input type=submit></form>',
  '<style>@import "javascript:alert(1)";</style>',
  '<p style="background:url(javascript:alert(1))">x</p>',
  '<p style="width:expression(alert(1))">x</p>',
  '<p style="position:fixed;top:0;left:0;width:100vw;height:100vh">x</p>',
  '<div onmouseover="alert(1)">x</div>',
  '<div ONCLICK = "alert(1)">x</div>',
  '<<script>script>alert(1)<</script>/script>',
  '<scr<script>ipt>alert(1)</scr</script>ipt>',
  '<img src="x" alt="><script>alert(1)</script>">',
  '<a href="x" title=\'" onmouseover="alert(1)\'>x</a>',
  '<details open ontoggle=alert(1)>',
  '<input autofocus onfocus=alert(1)>',
  '<video><source onerror=alert(1)></video>',
  '<base href="javascript:alert(1)//">',
  '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
  '<link rel=stylesheet href="javascript:alert(1)">',
  '<!--><script>alert(1)</script>-->',
  '<![CDATA[<script>alert(1)</script>]]>',
  '<?php echo 1 ?>',
  '<img src=x onerror=alert(1)//',
  '<a href="x" onclick=alert(1)',
  '<div id="x" name="y" data-x="1" srcdoc="z">x</div>',
  '<b><i><u>unclosed'
];

describe('sanitizeHtml: payloads', () => {
  test.each(PAYLOADS)('is inert: %s', payload => {
    assertInert(sanitizeHtml(payload));
  });

  test.each(PAYLOADS)('is idempotent: %s', payload => {
    const once = sanitizeHtml(payload);

    expect(sanitizeHtml(once)).toBe(once);
  });

  test('the cases the task names', () => {
    expect(sanitizeHtml('<img src=x onerror=alert(1)>')).toBe('<img src="x">');
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<script>alert(1)</script>after')).toBe('after');
    expect(sanitizeHtml('<p>a</p><script>alert(1)')).toBe('<p>a</p>');
    expect(sanitizeHtml('<svg onload=alert(1)><circle/></svg>ok')).toBe('ok');
  });

  test('an event handler hidden in a quoted attribute does not escape its quotes', () => {
    const out = sanitizeHtml('<a href="x" title=\'" onmouseover="alert(1)\'>x</a>');

    expect(out).toBe('<a href="x" title="&quot; onmouseover=&quot;alert(1)">x</a>');
  });

  test('an unterminated tag is text, not markup', () => {
    expect(sanitizeHtml('a <b c="d')).toBe('a &lt;b c="d');
    assertInert(sanitizeHtml('<img src=x onerror=alert(1)//'));
  });

  test('non-strings', () => {
    expect(sanitizeHtml(undefined)).toBe('');
    expect(sanitizeHtml(null)).toBe('');
    expect(sanitizeHtml({ en: '<b>x</b>' })).toBe('');
    expect(sanitizeHtml(42)).toBe('42');
    expect(sanitizeHtml('')).toBe('');
  });
});

describe('sanitizeHtml: normal rich text survives', () => {
  test('plain text, with its entities', () => {
    expect(sanitizeHtml('Tom &amp; Jerry &copy; 2026')).toBe('Tom &amp; Jerry &copy; 2026');
    expect(sanitizeHtml('a < b & c > d')).toBe('a &lt; b &amp; c &gt; d');
  });

  test('inline and block markup', () => {
    const html =
      '<h2>Title</h2><p>Some <strong>bold</strong>, <em>italic</em> and <u>underlined</u> text<br>next line</p>' +
      '<ul><li>one</li><li>two</li></ul><blockquote>quote</blockquote>';

    expect(sanitizeHtml(html)).toBe(html);
  });

  test('links keep their address; a new-tab link gets rel', () => {
    expect(sanitizeHtml('<a href="https://example.com/?a=1&amp;b=2">x</a>')).toBe(
      '<a href="https://example.com/?a=1&amp;b=2">x</a>'
    );
    expect(sanitizeHtml('<a href="/pricing#plans" target="_blank">x</a>')).toBe(
      '<a href="/pricing#plans" target="_blank" rel="noopener noreferrer">x</a>'
    );
    expect(sanitizeHtml('<a href="mailto:a@b.co">m</a><a href="tel:+380441234567">t</a>')).toBe(
      '<a href="mailto:a@b.co">m</a><a href="tel:+380441234567">t</a>'
    );
  });

  test('images keep src/alt/size; a raster data URI is fine, an HTML one is not', () => {
    expect(sanitizeHtml('<img src="/a.png" alt="A" width="120" height="80" loading="lazy">')).toBe(
      '<img src="/a.png" alt="A" width="120" height="80" loading="lazy">'
    );
    expect(sanitizeHtml('<img src="data:image/png;base64,AAAA">')).toBe('<img src="data:image/png;base64,AAAA">');
    expect(sanitizeHtml('<img src="data:text/html,<b>x</b>">')).toBe('<img>');
  });

  test('presentation styles (as the seeded pages use them) survive; dangerous ones do not', () => {
    const seeded =
      '<p style="margin:0;color:#e7e5e4">x</p>' +
      '<div style="font-family:var(--brand-font-mono);font-size:14px;letter-spacing:.4px;opacity:.75;margin-top:10px">y</div>';

    expect(sanitizeHtml(seeded)).toBe(seeded);
    expect(sanitizeHtml('<p style="color:red;background:url(x.png);position:fixed">x</p>')).toBe(
      '<p style="color:red">x</p>'
    );
  });

  test('a fragment cannot swallow the rest of the page: open tags are closed', () => {
    expect(sanitizeHtml('<div><b>x')).toBe('<div><b>x</b></div>');
    expect(sanitizeHtml('x</div></p>y')).toBe('xy');
  });

  test('tables and classes', () => {
    const html =
      '<table class="t"><thead><tr><th colspan="2">h</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr></tbody></table>';

    expect(sanitizeHtml(html)).toBe(html);
  });
});

describe('safeUrl', () => {
  test.each([
    ['https://example.com/a?b=1#c', 'href', true],
    ['http://example.com', 'href', true],
    ['mailto:a@b.co', 'href', true],
    ['tel:+380441234567', 'href', true],
    ['/relative/path', 'href', true],
    ['relative.html', 'href', true],
    ['#anchor', 'href', true],
    ['?q=1', 'href', true],
    ['//cdn.example.com/x.js', 'href', true],
    ['javascript:alert(1)', 'href', false],
    ['JaVaScRiPt:alert(1)', 'href', false],
    ['  javascript:alert(1)', 'href', false],
    ['java\tscript:alert(1)', 'href', false],
    ['java\nscript:alert(1)', 'href', false],
    ['\u0001javascript:alert(1)', 'href', false],
    ['java\u200bscript:alert(1)', 'href', false],
    ['vbscript:msgbox(1)', 'href', false],
    ['file:///etc/passwd', 'href', false],
    ['data:text/html,<script>alert(1)</script>', 'href', false],
    ['data:image/png;base64,AAAA', 'href', false],
    ['data:image/png;base64,AAAA', 'src', true],
    ['data:image/svg+xml;base64,AAAA', 'src', true],
    ['data:text/html;base64,AAAA', 'src', false],
    ['data:application/javascript,alert(1)', 'src', false],
    ['blob:https://example.com/uuid', 'src', true],
    ['blob:https://example.com/uuid', 'href', false],
    ['', 'href', false],
    ['   ', 'src', false]
  ] as const)('%j as %s -> allowed: %s', (value, kind, allowed) => {
    expect(safeUrl(value, kind) !== undefined).toBe(allowed);
  });

  test('non-strings and the value itself', () => {
    expect(safeUrl(undefined)).toBeUndefined();
    expect(safeUrl(null)).toBeUndefined();
    expect(safeUrl(12)).toBeUndefined();
    expect(safeUrl('  /a/b  ')).toBe('/a/b');
  });
});

describe('safeCssUrl / sanitizeStyle', () => {
  test('a background address cannot close url( or point at a script', () => {
    expect(safeCssUrl('/img/bg.jpg')).toBe('/img/bg.jpg');
    expect(safeCssUrl('https://cdn.example.com/bg.jpg')).toBe('https://cdn.example.com/bg.jpg');
    expect(safeCssUrl('x); background:url(javascript:alert(1)')).toBeUndefined();
    expect(safeCssUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeCssUrl('a b.jpg')).toBeUndefined();
    expect(safeCssUrl("a'b.jpg")).toBeUndefined();
    expect(safeCssUrl(undefined)).toBeUndefined();
  });

  test('style declarations: allow-listed property and a plain value only', () => {
    expect(sanitizeStyle('color: red; text-align:center')).toBe('color:red;text-align:center');
    expect(sanitizeStyle('background:url(x)')).toBe('');
    expect(sanitizeStyle('color:red;position:absolute;z-index:99')).toBe('color:red');
    expect(sanitizeStyle('color:expression(alert(1))')).toBe('');
    expect(sanitizeStyle('font-family:\\000075rl(x)')).toBe('');
    expect(sanitizeStyle('')).toBe('');
  });
});

describe('SSR safety', () => {
  test('works with no window/document (this suite runs in a bare node environment)', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(sanitizeHtml('<b>x</b>')).toBe('<b>x</b>');
    expect(safeUrl('/a')).toBe('/a');
  });
});
