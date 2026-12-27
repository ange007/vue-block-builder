import { onMounted, onBeforeUnmount, type Ref } from 'vue';

/**
 * Splits a stat display string like "500+", "99%", "24/7", "1,200 users"
 * into the leading numeric portion (to be tweened) and the surrounding
 * prefix/suffix text (kept static). Preserves decimal precision so "4.5"
 * counts up as "0.0" → "4.5", not integers.
 */
export function parseCountUpValue(raw: string): { prefix: string; value: number; suffix: string; decimals: number } {
  const str = String(raw ?? '').trim();
  const m = str.match(/^(\D*)([\d,]*\.?\d+)(.*)$/);

  if (!m) {
    return { prefix: '', value: 0, suffix: str, decimals: 0 };
  }

  const [, prefix, numPart, suffix] = m;
  const cleaned = numPart.replace(/,/g, '');
  const decimals = cleaned.includes('.') ? (cleaned.split('.')[1]?.length ?? 0) : 0;
  const value = parseFloat(cleaned) || 0;

  return { prefix, value, suffix, decimals };
}

function formatCountUpValue(n: number, decimals: number): string {
  return decimals > 0 ? n.toFixed(decimals) : String(Math.round(n));
}

/**
 * Tweens every `[data-countup]` descendant of `rootRef` from 0 to its parsed value, once, when `rootRef` first
 * scrolls into view. Has its own rAF tween: useAnimationObserver only toggles a CSS class and offers no callback
 * hook. Call once from a section's setup(), binding `rootRef` to the section root (a single named template ref).
 */
export function useCountUp(
  rootRef: Ref<HTMLElement | null | undefined>,
  enabled: Ref<boolean> | boolean,
  duration = 1500
): void {
  let observer: IntersectionObserver | null = null;

  function animate(el: HTMLElement): void {
    const { prefix, value, suffix, decimals } = parseCountUpValue(el.textContent || '');

    if (!value) {
      return;
    }

    const start = performance.now();

    function tick(now: number): void {
      const elapsed = now - start;
      const progress = Math.min(1, duration > 0 ? elapsed / duration : 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      el.textContent = `${prefix}${formatCountUpValue(value * eased, decimals)}${suffix}`;

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }

  onMounted(() => {
    const isEnabled = typeof enabled === 'boolean' ? enabled : enabled.value;

    if (!isEnabled || typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const root = rootRef.value;

    if (!root) {
      return;
    }

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-countup]'));

    if (targets.length === 0) {
      return;
    }

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      // No animation: the count-up text is already correct, nothing to reveal.
      return;
    }

    observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            animate(entry.target as HTMLElement);
            observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    for (const t of targets) {
      observer.observe(t);
    }
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
  });
}
