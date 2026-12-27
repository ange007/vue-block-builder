import { safeUrl } from '../core/sanitize';

/** The host's own mapping of a link, applied to every link the renderer draws, after `{locale}` is filled. */
export interface ILinkContext {
  /** The page language, as `{locale}` gets it; empty when the page has none. */
  locale: string;
  /** The element (section, block or element) that draws the link. */
  element?: unknown;
}

export type TResolveUrlFn = (url: string, context: ILinkContext) => string | null | undefined;

/** What the builder needs of the host router. */
export interface IHostRouter {
  push?: (to: string) => unknown;
}

/** An address the browser must leave the app for (a router cannot take it). */
export const isExternalUrl = (url: string): boolean => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

const LOCALE = /\{locale\}/g;

/**
 * `{locale}` is the page language, in every address a page draws. An empty
 * language drops the `/{locale}` segment instead of leaving `//path` behind, which a browser reads as another host.
 */
export function fillLocale(url: string, locale: string | undefined): string {
  const value = String(locale ?? '').trim();

  if (value) {
    return url.replace(LOCALE, encodeURIComponent(value));
  }

  const segmentless = url.replace(/\/\{locale\}(?=[/?#]|$)/g, '');

  const start = url.startsWith('/{locale}') && !segmentless.startsWith('/') ? '/' : '';

  return (start + segmentless).replace(LOCALE, '');
}

/**
 * The address a link draws: `{locale}` filled, then the host's `resolveUrl`, then the sanitiser. The sanitiser runs
 * last, so a host mapping cannot bring an unsafe scheme in, and `page:pricing` is only legal as input to the hook.
 */
export function resolveLinkUrl(
  url: unknown,
  context: ILinkContext,
  resolveUrl?: TResolveUrlFn | null
): string | undefined {
  if (typeof url !== 'string' || url.trim() === '') {
    return undefined;
  }

  const filled = fillLocale(url.trim(), context.locale);
  const resolved = typeof resolveUrl === 'function' ? resolveUrl(filled, context) : filled;

  return safeUrl(resolved);
}

/** A click the browser must handle itself: another button, a modifier key, an already handled event. */
export const isPlainClick = (event: MouseEvent): boolean =>
  !event.defaultPrevented && event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/** Whether a click on this address goes through the router (the browser keeps `#anchor` jumps, `mailto:` and other hosts). */
export const isRoutable = (href: string): boolean => !isExternalUrl(href) && !href.startsWith('#');
