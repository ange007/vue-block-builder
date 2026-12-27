import { ref, onMounted, onBeforeUnmount, watch, type Ref } from 'vue';
import { safeWindow } from '../core/ssr';
import { usePageBuilderI18n } from './usePageBuilderI18n';

export interface UseCarouselOptions {
  /** Returns the current slide count (read live — not captured once). */
  getCount: () => number;
  loop: Ref<boolean>;
  autoplay: Ref<boolean>;
  intervalMs?: number;
}

const prefersReducedMotion = (): boolean => !!safeWindow?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Shared carousel behaviour: active index, prev/next/goTo, autoplay and scroll-into-view on the strip.
 * Call inside setup(); bind `strip` to the scrollable wrapper (`ref="strip"`), `activeIndex` drives `.is-active`,
 * `labels` names the arrow and dot buttons (they hold no text). A visitor who prefers reduced motion gets no
 * autoplay and no smooth scroll.
 */
export function useCarousel(opts: UseCarouselOptions) {
  const { t } = usePageBuilderI18n();
  const labels = {
    get prev(): string {
      return t('page-builder.sections.slider.prev');
    },
    get next(): string {
      return t('page-builder.sections.slider.next');
    },
    slide: (idx: number): string => `${t('page-builder.sections.slider.slide')} ${idx + 1}`
  };
  const activeIndex = ref(0);
  const strip = ref<HTMLElement | null>(null);
  let timer: ReturnType<typeof setInterval> | null = null;

  function goTo(idx: number): void {
    const total = opts.getCount();

    if (total === 0) {
      return;
    }

    if (idx < 0) {
      idx = opts.loop.value ? total - 1 : 0;
    }

    if (idx >= total) {
      idx = opts.loop.value ? 0 : total - 1;
    }

    activeIndex.value = idx;

    if (strip.value) {
      const slide = strip.value.children[idx] as HTMLElement | undefined;

      if (slide) {
        slide.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          inline: 'start',
          block: 'nearest'
        });
      }
    }
  }

  function prev(): void {
    goTo(activeIndex.value - 1);
  }

  function next(): void {
    goTo(activeIndex.value + 1);
  }

  function startAutoplay(): void {
    stopAutoplay();
    if (opts.autoplay.value && !prefersReducedMotion()) {
      timer = setInterval(next, opts.intervalMs ?? 4000);
    }
  }

  function stopAutoplay(): void {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  watch(opts.autoplay, () => {
    startAutoplay();
  });
  onMounted(() => {
    startAutoplay();
  });
  onBeforeUnmount(() => {
    stopAutoplay();
  });

  return { activeIndex, strip, goTo, prev, next, labels };
}
