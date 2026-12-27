import { ref, onMounted, onBeforeUnmount } from 'vue';
import { isBrowser } from '../core/ssr';

/**
 * Reactive viewport breakpoint detector.
 * `isWide` reflects `window.innerWidth >= threshold` and updates on resize.
 * Threshold default = 1024px.
 */
export function useViewport(threshold = 1024) {
  const isWide = ref(false);

  if (!isBrowser) {
    return { isWide };
  }

  let mq: MediaQueryList | null = null;
  const handler = () => {
    if (mq) {
      isWide.value = mq.matches;
    } else {
      isWide.value = window.innerWidth >= threshold;
    }
  };

  onMounted(() => {
    if (typeof window.matchMedia === 'function') {
      mq = window.matchMedia(`(min-width: ${threshold}px)`);
      isWide.value = mq.matches;
      // Modern API
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handler);
      } else if (typeof (mq as any).addListener === 'function') {
        // Safari legacy
        (mq as any).addListener(handler);
      }
    } else {
      isWide.value = window.innerWidth >= threshold;
      window.addEventListener('resize', handler);
    }
  });

  onBeforeUnmount(() => {
    if (mq) {
      if (typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', handler);
      } else if (typeof (mq as any).removeListener === 'function') {
        (mq as any).removeListener(handler);
      }
    } else {
      window.removeEventListener('resize', handler);
    }
  });

  return { isWide };
}
