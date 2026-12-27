import { getCurrentInstance, inject } from 'vue';
import { safeDocument } from '../core/ssr';
import {
  isExternalUrl,
  isPlainClick,
  isRoutable,
  resolveLinkUrl,
  type IHostRouter,
  type ILinkContext,
  type TResolveUrlFn
} from '../utils/links';

/** The host's `resolveUrl` prop, as the renderer provides it. */
export const PB_RESOLVE_URL_KEY = 'pb-resolve-url';
/** The host's `router` prop, as the renderer provides it. */
export const PB_ROUTER_KEY = 'pb-router';

/** What a template binds to an `<a>` with `v-bind`. */
export interface ILinkAttrs {
  href?: string;
  target?: string;
  rel?: string;
  onClick?: (event: MouseEvent) => void;
}

/**
 * Links of a rendered page: one place where `{locale}` is filled, the host's `resolveUrl` runs, the address is
 * sanitised, and a plain click goes through the host router. Call inside setup().
 */
export function useLinks(getElement?: () => unknown) {
  const instance = getCurrentInstance()?.proxy as any;
  const resolveUrl = getCurrentInstance() ? inject<TResolveUrlFn | null>(PB_RESOLVE_URL_KEY, null) : null;
  const routerProp = getCurrentInstance() ? inject<IHostRouter | null>(PB_ROUTER_KEY, null) : null;

  /** The host i18n's language, else `<html lang>`: what `{locale}` stands for. */
  const pageLocale = (): string => String(instance?.$i18n?.locale || safeDocument?.documentElement.lang || '').trim();

  /** The `router` prop, else the app's `$router`. */
  const router = (): IHostRouter | null => routerProp ?? instance?.$router ?? null;

  function linkContext(): ILinkContext {
    return { locale: pageLocale(), element: getElement?.() };
  }

  /** The address to draw, or undefined when there is none or it is unsafe. */
  const linkUrl = (url: unknown): string | undefined => resolveLinkUrl(url, linkContext(), resolveUrl);

  /** `href`, `target`, `rel` and the click handler of a link; the real `href` stays for SSR, SEO and middle click. */
  function linkAttrs(url: unknown, target?: string): ILinkAttrs {
    const href = linkUrl(url);

    if (!href) {
      return {};
    }

    const attrs: ILinkAttrs = { href };

    if (target) {
      attrs.target = target;
    }

    if (target === '_blank') {
      attrs.rel = isExternalUrl(href) ? 'noopener noreferrer' : 'noopener';
    }

    if (isRoutable(href)) {
      attrs.onClick = (event: MouseEvent) => {
        const host = router();
        const anchor = event.currentTarget as HTMLElement | null;

        if (
          !host ||
          typeof host.push !== 'function' ||
          !isPlainClick(event) ||
          (target && target !== '_self') ||
          anchor?.hasAttribute?.('download')
        ) {
          return;
        }

        event.preventDefault();
        host.push(href);
      };
    }

    return attrs;
  }

  return { linkUrl, linkAttrs, pageLocale, router };
}
