import { pickLocale } from './multiLang';

/** What an image element stores under `data.main` (any of `src`, `alt` and the natural size may be `{ en, uk }`). */
export interface ImageData {
  src?: unknown;
  alt?: unknown;
  decorative?: unknown;
  width?: unknown;
  height?: unknown;
  /** The picture's own size, measured or reported by the upload when it was chosen. */
  'natural-width'?: unknown;
  'natural-height'?: unknown;
  loading?: unknown;
  fetchpriority?: unknown;
  'aspect-ratio'?: unknown;
}

export interface ImageAttrsContext {
  locale?: string;
  fallbackLocale?: string;
  /** The image is the first one of the first section (or of a hero): the likely LCP element. */
  isPriority?: boolean;
}

export interface ImageAttrs {
  src: string;
  /** Empty when the image has no alt text or is decorative (the editor warns about the former). */
  alt: string;
  loading: 'lazy' | 'eager';
  decoding: 'async';
  fetchpriority?: 'high' | 'low';
  width?: number;
  height?: number;
  /** Only what the size attributes need to stay responsive; the element's own styles are the caller's. */
  style: Record<string, string>;
}

const isFilled = (v: unknown): boolean => v != null && v !== '';

/**
 * One value of a per-locale object, the way a text is picked, except that an empty entry counts as missing: a
 * translator who has not set the picture of a language gets the fallback language's one, not a broken image.
 */
export function pickMedia(value: unknown, locale?: string, fallback?: string): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }

  const filled = Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([, v]) => isFilled(v)));

  return pickLocale(filled, locale, fallback);
}

function positive(value: unknown): number | undefined {
  const n = typeof value === 'string' ? parseFloat(value) : typeof value === 'number' ? value : NaN;

  return Number.isFinite(n) && n > 0 ? n : undefined;
}

interface Size {
  width?: number;
  height?: number;
  style: Record<string, string>;
}

function resolveSize(data: ImageData, locale?: string, fallback?: string): Size {
  const naturalW = positive(pickMedia(data['natural-width'], locale, fallback));
  const naturalH = positive(pickMedia(data['natural-height'], locale, fallback));
  const ratio = naturalW && naturalH ? naturalW / naturalH : undefined;
  const width = positive(data.width);
  const height = positive(data.height);

  if (width && !height && ratio) {
    return { width, height: Math.round(width / ratio), style: {} };
  }

  if (height && !width && ratio) {
    return { width: Math.round(height * ratio), height, style: {} };
  }

  if (!width && !height && naturalW && naturalH) {
    return { width: naturalW, height: naturalH, style: { 'max-width': '100%', height: 'auto' } };
  }

  return { width, height, style: {} };
}

function resolveLoading(data: ImageData, isPriority: boolean): Pick<ImageAttrs, 'loading' | 'fetchpriority'> {
  const choice = data.loading === 'lazy' || data.loading === 'eager' ? data.loading : undefined;
  const author = data.fetchpriority === 'high' || data.fetchpriority === 'low' ? data.fetchpriority : undefined;
  const wantsHigh = author ? author === 'high' : isPriority;
  const loading = choice ?? (wantsHigh ? 'eager' : 'lazy');

  if (author === 'low') {
    return { loading, fetchpriority: 'low' };
  }

  return wantsHigh && loading === 'eager' ? { loading, fetchpriority: 'high' } : { loading };
}

/**
 * The attributes of an image element's `<img>`, from its saved data. Pure, so the three renderers share it.
 *
 * - Size: the author's width/height as saved; a missing side follows the picture's natural ratio; with neither,
 *   the natural size (kept in bounds by `max-width: 100%`). With nothing known, no size attributes at all - the
 *   old placeholder 50 x 50 made the browser reserve a wrong box for every such image.
 * - `loading` defaults to lazy, an explicit saved choice stands. The priority image is eager with
 *   `fetchpriority="high"`; an author's `fetchpriority` (high / low) overrides the automatic choice.
 * - `alt` is the per-locale text; without one (or when decorative) it is `alt=""`.
 */
export function resolveImageAttrs(data: ImageData, ctx: ImageAttrsContext = {}): ImageAttrs {
  const { locale, fallbackLocale } = ctx;
  const src = pickMedia(data.src, locale, fallbackLocale);
  const altText = pickMedia(data.alt, locale, fallbackLocale);
  const size = resolveSize(data, locale, fallbackLocale);
  const attrs: ImageAttrs = {
    src: typeof src === 'string' ? src : '',
    // An empty alt, not a missing one: a screen reader reads the file name of an image that has no alt attribute.
    alt: data.decorative !== true && typeof altText === 'string' ? altText : '',
    ...resolveLoading(data, !!ctx.isPriority),
    decoding: 'async',
    style: size.style
  };

  if (size.width) {
    attrs.width = size.width;
  }

  if (size.height) {
    attrs.height = size.height;
  }

  return attrs;
}

/** Does this saved image lack an alt text without being marked decorative? (The editor warns about it.) */
export function lacksAlt(data: ImageData): boolean {
  const alt = pickMedia(data.alt, undefined, undefined);

  return data.decorative !== true && !(typeof alt === 'string' && alt.trim() !== '');
}
