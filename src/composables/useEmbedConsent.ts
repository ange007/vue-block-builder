/**
 * Consent gate for third-party embeds (video players, maps, embedded forms). The host passes two optional renderer
 * props (see docs/page-builder/backend-hooks.md, "Consent for embeds"); without `consent` nothing is gated.
 */
import { inject, ref } from 'vue';

/** What an embed shares data with: video players are `media`, maps `maps`, embedded forms `embeds`. */
export type TEmbedCategory = 'media' | 'maps' | 'embeds';

/** `(category) => boolean`: may third-party content of this category load right now? */
export type TConsentFn = (category: TEmbedCategory) => boolean;

/** `(category) => void`: the visitor asked for third-party content that is not allowed; the host may open its banner. */
export type TConsentRequestHook = (category: TEmbedCategory) => void;

export const PB_CONSENT_KEY = 'pb-consent';
export const PB_CONSENT_REQUEST_KEY = 'pb-consent-request';

/**
 * State of one embed. `isAllowed()` is read during render (so a reactive `consent` function re-renders the embed
 * when the host's banner grants it); `grant()` is the visitor pressing "Load" on the notice, valid for this embed only.
 */
export interface IEmbedConsent {
  isAllowed: () => boolean;
  isBlocked: () => boolean;
  grant: () => void;
  request: () => void;
}

export function useEmbedConsent(category: TEmbedCategory): IEmbedConsent {
  const consent = inject<TConsentFn | null>(PB_CONSENT_KEY, null);
  const onRequest = inject<TConsentRequestHook | null>(PB_CONSENT_REQUEST_KEY, null);
  const granted = ref(false);

  function isAllowed(): boolean {
    return granted.value || !consent || consent(category) !== false;
  }

  /** True while a `consent` function is given and says no (and the visitor has not pressed "Load"). */
  function isBlocked(): boolean {
    return !isAllowed();
  }

  function grant(): void {
    granted.value = true;
  }

  function request(): void {
    onRequest?.(category);
  }

  return { isAllowed, isBlocked, grant, request };
}
