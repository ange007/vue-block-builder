import { getActivePinia } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { isBrowser } from '../core/ssr';

/**
 * Starts render-time profile-trigger evaluation: watches the conditions that activate a non-default profile (a CSS
 * class on some element, a JS global's value) and keeps `store.activeProfileId` in sync.
 *
 * Renderer only: the editor drives `activeProfileId` from the toolbar (ToolBar.vue) and this would fight the
 * user's manual selection. Call once from usePageBuilderRoot.ts, guarded by render mode.
 *
 * `class` triggers are live (a MutationObserver on the target's class attribute). `js` triggers cannot be
 * observed, so they are polled; call the returned `refresh()` after setting the variable for instant reaction.
 * SSR-safe: does nothing without a browser.
 */
/**
 * Deliberately inert, not unimplemented: without a browser or a Pinia instance there is no
 * polling to stop and nothing to re-evaluate, and the caller should not have to know that.
 */
const noop = (): void => undefined;

export function useProfileTrigger(pollIntervalMs = 500): { stop(): void; refresh(): void } {
  if (!isBrowser || !getActivePinia()) {
    return { stop: noop, refresh: noop };
  }

  const store = usePageBuilderStore();

  const refresh = (): void => store.evaluateProfileTriggers();

  refresh();

  const observers: MutationObserver[] = [];
  const observedTargets = new Set<string>();

  for (const profile of store.profiles ?? []) {
    const trigger = profile?.trigger;

    // Legacy `class` triggers: observe just that target's class attribute.
    if (!trigger || trigger.type !== 'class') {
      continue;
    }

    const selector = trigger.target || 'body';

    if (observedTargets.has(selector)) {
      continue;
    }

    observedTargets.add(selector);

    const target = document.querySelector(selector);

    if (!target) {
      continue;
    }

    const observer = new MutationObserver(refresh);

    observer.observe(target, { attributes: true, attributeFilter: ['class'] });
    observers.push(observer);
  }

  // `selector` triggers can match ANY element by class/id/attribute, and can
  // start matching when a node appears — one document-wide observer covers
  // them all (attribute + childList changes). Only attached when at least
  // one selector trigger exists, so plain pages pay nothing.
  const hasSelectorTrigger = (store.profiles ?? []).some((p: any) => p?.trigger?.type === 'selector');

  if (hasSelectorTrigger) {
    // Document-wide observation fires on every render/animation mutation —
    // coalesce bursts into one trailing re-evaluation (the store already
    // no-ops when the matched profile didn't change; this just avoids
    // running the selector queries hundreds of times per second).
    let pending: number | null = null;
    const debouncedRefresh = (): void => {
      if (pending !== null) {
        return;
      }

      pending = window.setTimeout(() => {
        pending = null;
        refresh();
      }, 100);
    };

    const observer = new MutationObserver(debouncedRefresh);

    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'id', 'data-theme']
    });
    observers.push(observer);
  }

  const hasJsTrigger = (store.profiles ?? []).some((p: any) => p?.trigger?.type === 'js');
  const intervalId = hasJsTrigger ? window.setInterval(refresh, pollIntervalMs) : null;

  return {
    refresh,
    stop(): void {
      observers.forEach(o => o.disconnect());

      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    }
  };
}
