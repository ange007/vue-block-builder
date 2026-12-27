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
  const observed = new WeakSet<Element>();

  function revealAll(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const roots = document.querySelectorAll(rootSelector);

    for (const root of Array.from(roots)) {
      root.querySelectorAll(SELECTOR).forEach(el => el.classList.add(VISIBLE_CLASS));
    }
  }

  function attach(el: Element): void {
    if (!observer || observed.has(el)) {
      return;
    }

    observed.add(el);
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
            entry.target.classList.add(VISIBLE_CLASS);
            observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    // Before the first scan, so sections below the fold are hidden until observed; sections in view are
    // revealed by the observer's first callback.
    document.documentElement.classList.add(READY_CLASS);
    scan();

    mutationObs = new MutationObserver(() => scan());
    mutationObs.observe(document.body, { childList: true, subtree: true });
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    document.documentElement.classList.remove(READY_CLASS);
    mutationObs?.disconnect();
    observer = null;
    mutationObs = null;
  });
}
