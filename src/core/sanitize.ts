/**
 * The one place where stored page content becomes markup or a URL on the public site.
 *
 * Every rich-text field of every render template ends up in `v-html`, and every link/image
 * address from the schema in `:href` / `:src`. Whoever can edit a page (a tenant admin, an
 * LLM-generated import pasted into the Import modal) must not be able to put a script, an
 * `onerror` handler or a `javascript:` link into the site every visitor sees - and the server
 * renders the same strings, so the same rules must hold in SSR.
 *
 * Why an allow-list tokenizer and not DOMPurify: no consumer of this package depends on
 * DOMPurify today, DOMPurify needs a DOM (SSR would need jsdom), and a second implementation for
 * the server would make server and client output differ (hydration mismatches). This module is
 * pure string code - no `window`/`document` at import time or at call time.
 *
 * How it stays safe: it never passes input through. The input is tokenised, and the output is
 * REGENERATED from the tokens that are on the allow-list: unknown tags are dropped (their text
 * stays), `script`/`style`/`iframe`/... are dropped with their content, every attribute not on the
 * list is dropped (all `on*`, `srcdoc`, `id`, `name`, `data-*`), attribute values are decoded once
 * and re-escaped, URLs go through `safeUrl`, `style` goes through a property allow-list, and open
 * tags are closed at the end so a fragment can never swallow the rest of the page.
 */

export type TUrlKind = 'href' | 'src';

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

const VOID_TAGS = new Set(['br', 'hr', 'img']);

// Dropped together with everything up to their closing tag.
const DROP_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'noscript',
  'template',
  'svg',
  'math',
  'textarea',
  'title',
  'xmp',
  'noembed',
  'noframes',
  'frameset',
  'applet'
]);

const GLOBAL_ATTRS = new Set(['class', 'title', 'lang', 'dir', 'style', 'aria-label', 'aria-hidden']);

const TAG_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'target', 'hreflang']),
  img: new Set(['src', 'alt', 'width', 'height', 'loading']),
  td: new Set(['colspan', 'rowspan']),
  th: new Set(['colspan', 'rowspan', 'scope']),
  ol: new Set(['start', 'type']),
  li: new Set(['value']),
  details: new Set(['open'])
};

const URL_ATTRS = new Set(['href', 'src']);

// Presentation only. No position/z-index/top/left (an overlay over the whole page), no
// background-image/content/behavior/filter.
const STYLE_PROPS = new Set([
  'color',
  'background',
  'background-color',
  'opacity',
  'font',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration',
  'text-transform',
  'text-indent',
  'white-space',
  'vertical-align',
  'word-break',
  'overflow-wrap',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-color',
  'border-style',
  'border-width',
  'border-radius',
  'display',
  'width',
  'max-width',
  'min-width',
  'height',
  'max-height',
  'min-height',
  'gap',
  'row-gap',
  'column-gap',
  'flex',
  'flex-direction',
  'flex-wrap',
  'align-items',
  'justify-content',
  'list-style',
  'list-style-type'
]);

const STYLE_VALUE_OK = /^[\w\s#%.,()+\-/:'"!*]*$/;
const STYLE_VALUE_BAD = /url\s*\(|expression|javascript|@import|behavior|binding|\\/i;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  colon: ':',
  tab: '\t',
  newline: '\n',
  lpar: '(',
  rpar: ')',
  sol: '/',
  period: '.',
  comma: ',',
  excl: '!',
  num: '#'
};

function decodeEntities(value: string): string {
  return value.replace(
    /&(?:#(x[0-9a-f]+|\d+);?|([a-z]+)(?:;|(?![a-z0-9=])))/gi,
    (whole, num: string | undefined, name: string | undefined) => {
      if (num) {
        const code = num[0] === 'x' || num[0] === 'X' ? parseInt(num.slice(1), 16) : parseInt(num, 10);

        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
      }

      const named = NAMED_ENTITIES[(name as string).toLowerCase()];

      return named === undefined ? whole : named;
    }
  );
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeText(value: string): string {
  // A well-formed entity is left alone (it can only ever decode to text); a bare `&` is escaped.
  return value
    .replace(/&(?!(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * A link/image address from page content, or `undefined` when it must not be used (the caller
 * binds it as `:href="safeUrl(x)"`, and an `undefined` binding omits the attribute).
 *
 * Allowed: http:, https:, mailto:, tel:, and anything without a scheme (`/path`, `page.html`,
 * `#anchor`, `?q=1`, `//cdn.example/x`). For `src` also `blob:` and raster/SVG `data:image/...`
 * (an <img> never runs a script). Everything else - `javascript:`, `vbscript:`, `data:text/html`,
 * `file:`, unknown schemes - is refused. The scheme is read the way a browser reads it: control
 * characters, whitespace and zero-width characters inside it are ignored (`java\tscript:`).
 */
export function safeUrl(value: unknown, kind: TUrlKind = 'href'): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const url = value.replace(/[\u0000-\u001f\u007f]/g, '').trim();

  if (!url) {
    return undefined;
  }

  const probe = url.replace(/[\s\u0000-\u0020\u007f-\u009f\u00ad\u200b-\u200f\u2028\u2029\u2060\ufeff]/g, '');
  const scheme = /^([a-z][a-z0-9+.\-]*):/i.exec(probe);

  if (!scheme) {
    return url;
  }

  const name = scheme[1].toLowerCase();

  if (name === 'http' || name === 'https' || name === 'mailto' || name === 'tel') {
    return url;
  }

  if (kind === 'src') {
    if (name === 'blob') {
      return url;
    }

    if (name === 'data' && /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon|svg\+xml)[;,]/i.test(probe)) {
      return url;
    }
  }

  return undefined;
}

/**
 * A value for CSS `url(...)` (a background image from a text input), or `undefined`. Same scheme
 * rules as an image `src`, and a value that could close the `url(` early is refused.
 */
export function safeCssUrl(value: unknown): string | undefined {
  const url = safeUrl(value, 'src');

  if (!url || /["'()\\\s]/.test(url)) {
    return undefined;
  }

  return url;
}

/** The declarations of a `style` attribute that are on the allow-list, or '' */
export function sanitizeStyle(value: string): string {
  const out: string[] = [];

  for (const declaration of value.split(';')) {
    const at = declaration.indexOf(':');

    if (at < 1) {
      continue;
    }

    const prop = declaration.slice(0, at).trim().toLowerCase();
    const val = declaration.slice(at + 1).trim();

    if (STYLE_PROPS.has(prop) && val && STYLE_VALUE_OK.test(val) && !STYLE_VALUE_BAD.test(val)) {
      out.push(`${prop}:${val}`);
    }
  }

  return out.join(';');
}

interface IAttr {
  name: string;
  value: string;
}

/** Reads the attributes of a start tag from `from`; null when the tag is not closed. */
function readTag(html: string, from: number): { attrs: IAttr[]; end: number; selfClosing: boolean } | null {
  const attrs: IAttr[] = [];
  const length = html.length;
  let i = from;

  while (i < length) {
    const ch = html[i];

    if (ch === '>') {
      return { attrs, end: i + 1, selfClosing: html[i - 1] === '/' };
    }

    if (/\s|\//.test(ch)) {
      i++;

      continue;
    }

    const nameStart = i;

    while (i < length && !/[\s=/>]/.test(html[i])) {
      i++;
    }

    const name = html.slice(nameStart, i).toLowerCase();

    while (i < length && /\s/.test(html[i])) {
      i++;
    }

    let value = '';

    if (html[i] === '=') {
      i++;

      while (i < length && /\s/.test(html[i])) {
        i++;
      }

      const quote = html[i];

      if (quote === '"' || quote === "'") {
        const close = html.indexOf(quote, i + 1);

        if (close === -1) {
          return null;
        }

        value = html.slice(i + 1, close);
        i = close + 1;
      } else {
        const valueStart = i;

        while (i < length && !/[\s>]/.test(html[i])) {
          i++;
        }

        value = html.slice(valueStart, i);
      }
    }

    if (name) {
      attrs.push({ name, value });
    }
  }

  return null;
}

function renderAttrs(tag: string, attrs: IAttr[]): string {
  const allowed = TAG_ATTRS[tag];
  const seen = new Set<string>();
  let out = '';
  let target = '';

  for (const { name, value: rawValue } of attrs) {
    if (seen.has(name) || name.startsWith('on')) {
      continue;
    }

    if (!GLOBAL_ATTRS.has(name) && !(allowed && allowed.has(name))) {
      continue;
    }

    seen.add(name);

    const value = decodeEntities(rawValue);

    if (URL_ATTRS.has(name)) {
      const url = safeUrl(value, name === 'src' ? 'src' : 'href');

      if (url) {
        out += ` ${name}="${escapeAttr(url)}"`;
      }
    } else if (name === 'style') {
      const style = sanitizeStyle(value);

      if (style) {
        out += ` style="${escapeAttr(style)}"`;
      }
    } else if (name === 'target') {
      if (/^_(blank|self|parent|top)$/.test(value)) {
        target = value;
        out += ` target="${value}"`;
      }
    } else if (name === 'loading') {
      if (value === 'lazy' || value === 'eager') {
        out += ` loading="${value}"`;
      }
    } else if (
      name === 'width' ||
      name === 'height' ||
      name === 'colspan' ||
      name === 'rowspan' ||
      name === 'start' ||
      name === 'value'
    ) {
      if (/^\d{1,4}%?$/.test(value.trim())) {
        out += ` ${name}="${value.trim()}"`;
      }
    } else if (name === 'dir') {
      if (/^(ltr|rtl|auto)$/i.test(value)) {
        out += ` dir="${value.toLowerCase()}"`;
      }
    } else if (name === 'open' || name === 'aria-hidden') {
      out += name === 'open' ? ' open' : ` aria-hidden="${value === 'true' ? 'true' : 'false'}"`;
    } else {
      out += ` ${name}="${escapeAttr(value)}"`;
    }
  }

  // A link that opens a new tab must not hand `window.opener` to the page it opens.
  if (tag === 'a' && target === '_blank') {
    out += ' rel="noopener noreferrer"';
  }

  return out;
}

/**
 * Rich text from page content, safe to bind with `v-html`. Plain text and the common inline and
 * block markup of a rich-text editor survive; scripts, handlers, `javascript:` links and anything
 * not on the allow-list do not. Never throws; returns '' for a non-string (numbers are stringified).
 */
export function sanitizeHtml(input: unknown): string {
  if (typeof input === 'number' || typeof input === 'boolean') {
    input = String(input);
  }

  if (typeof input !== 'string' || input === '') {
    return '';
  }

  const html = input;
  const length = html.length;
  const open: string[] = [];
  let out = '';
  let i = 0;

  while (i < length) {
    const lt = html.indexOf('<', i);

    if (lt === -1) {
      out += escapeText(html.slice(i));

      break;
    }

    if (lt > i) {
      out += escapeText(html.slice(i, lt));
    }

    i = lt;

    if (html.startsWith('<!--', i)) {
      const close = html.indexOf('-->', i + 4);

      i = close === -1 ? length : close + 3;

      continue;
    }

    const next = html[i + 1];

    if (next === '!' || next === '?') {
      const close = html.indexOf('>', i + 2);

      i = close === -1 ? length : close + 1;

      continue;
    }

    if (next === '/') {
      const end = /^<\/([a-zA-Z][a-zA-Z0-9-]*)[^>]*>/.exec(html.slice(i, i + 200));

      if (!end) {
        out += '&lt;';
        i += 1;

        continue;
      }

      const name = end[1].toLowerCase();
      const at = open.lastIndexOf(name);

      if (at !== -1) {
        while (open.length > at) {
          out += `</${open.pop()}>`;
        }
      }

      i += end[0].length;

      continue;
    }

    const start = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(i, i + 64));

    if (!start) {
      out += '&lt;';
      i += 1;

      continue;
    }

    const name = start[1].toLowerCase();
    const tag = readTag(html, i + start[0].length);

    if (!tag) {
      // An unterminated tag is text, not markup.
      out += '&lt;';
      i += 1;

      continue;
    }

    i = tag.end;

    if (DROP_WITH_CONTENT.has(name)) {
      const closing = new RegExp(`</${name}[\\s/>]`, 'i');
      const rest = html.slice(i);
      const found = closing.exec(rest);

      if (!found || tag.selfClosing) {
        if (!tag.selfClosing) {
          i = length;
        }

        continue;
      }

      const close = rest.indexOf('>', found.index);

      i += close === -1 ? rest.length : close + 1;

      continue;
    }

    if (!ALLOWED_TAGS.has(name)) {
      continue;
    }

    out += `<${name}${renderAttrs(name, tag.attrs)}>`;

    if (!VOID_TAGS.has(name)) {
      open.push(name);
    }
  }

  while (open.length) {
    out += `</${open.pop()}>`;
  }

  return out;
}
