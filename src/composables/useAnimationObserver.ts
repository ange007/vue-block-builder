import { onMounted, onBeforeUnmount } from 'vue';

const SELECTOR = '.pb-anim-trigger-scroll';
const VISIBLE_CLASS = 'is-visible';
/** Set on <html> once the observer runs; the stylesheet hides scroll-animated sections only under it. */
const READY_CLASS = 'pb-anim-ready';

/**
 * Adds `.is-visible` to `.pb-anim-trigger-scroll` elements inside `rootSelector` as they enter the viewport;
 * re-scans on DOM mutations so sections added later are observed too. No-op outside the browser and with
 * reduced motion.
 *
 * `revealImmediately` (editor): the canvas scrolls in its own `overflow:auto` container, so a viewport-rooted
 * observer never fires below the fold and scroll-animated sections would stay at `opacity:0`.
 */
export function useAnimationObserver(
  // `.pb-frame` is carried by both CanvasFrame.vue's inner paper and Render.vue's root.
  rootSelector = '.pb-frame, .pb-render',
  options: { revealImmediately?: boolean } = {}
) {
  let observer: IntersectionObserver | null = null;
  let mutationObs: MutationObserver | null = null;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  const observed = new WeakSet<Element>();

  function reveal(el: Element): void {
    el.classList.add(VISIBLE_CLASS);
    observer?.unobserve(el);
  }

  function revealAll(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const roots = document.querySelectorAll(rootSelector);

    for (const root of Array.from(roots)) {
      root.querySelectorAll(SELECTOR).forEach(el => reveal(el));
    }
  }

  function revealVisibleOrOversized(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const roots = document.querySelectorAll(rootSelector);

    for (const root of Array.from(roots)) {
      const targets = root.querySelectorAll(`${SELECTOR}:not(.${VISIBLE_CLASS})`);

      for (const el of Array.from(targets)) {
        const rect = el.getBoundingClientRect();

        // Guard rect.height > 0 so headless/jsdom environments with zero-sized layout boxes still
        // exercise the IntersectionObserver path. In real browsers, reveal sections that are taller
        // than the viewport or already within/above the viewport fold.
        if (rect.height > 0 && (rect.height > viewportH || rect.top < viewportH)) {
          reveal(el);
        }
      }
    }
  }

  function attach(el: Element): void {
    if (!observer || observed.has(el)) {
      return;
    }

    observed.add(el);

    if (typeof window !== 'undefined') {
      const viewportH = window.innerHeight || document.documentElement.clientHeight;
      const rect = el.getBoundingClientRect();

      if (rect.height > 0 && rect.height > viewportH) {
        reveal(el);

        return;
      }
    }

    observer.observe(el);
  }

  function scan(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const roots = document.querySelectorAll(rootSelector);

    for (const root of Array.from(roots)) {
      const targets = root.querySelectorAll(SELECTOR);

      for (const t of Array.from(targets)) {
        attach(t);
      }
    }
  }

  function onHashChange(): void {
    revealAll();
  }

  function onScroll(): void {
    revealVisibleOrOversized();
  }

  onMounted(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Editor mode OR reduced motion: no scroll gating — reveal everything
    // (and keep revealing sections added later via the mutation observer).
    if (options.revealImmediately || reduce) {
      revealAll();

      if (typeof document !== 'undefined') {
        mutationObs = new MutationObserver(() => revealAll());
        mutationObs.observe(document.body, { childList: true, subtree: true });
      }

      return;
    }

    observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal(entry.target);
          }
        }
      },
      { threshold: 0, rootMargin: '0px' }
    );

    // Before the first scan, so sections below the fold are hidden until observed; sections in view are
    // revealed by the observer's first callback.
    document.documentElement.classList.add(READY_CLASS);
    scan();

    if (window.location?.hash) {
      revealAll();
    }

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('scroll', onScroll, { passive: true });
    fallbackTimer = setTimeout(() => {
      revealVisibleOrOversized();
    }, 1000);

    mutationObs = new MutationObserver(() => scan());
    mutationObs.observe(document.body, { childList: true, subtree: true });
  });

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('scroll', onScroll);
    }

    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }

    observer?.disconnect();
    document.documentElement.classList.remove(READY_CLASS);
    mutationObs?.disconnect();
    observer = null;
    mutationObs = null;
  });
}
