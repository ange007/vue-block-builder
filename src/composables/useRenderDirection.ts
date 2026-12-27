import { computed, type ComputedRef } from 'vue';
import { useLinks } from './useLinks';
import { directionOfLocale, validDirection } from '../utils/textDirection';

/**
 * The `dir` of the renderer's root: the host's `dir` prop when it is a direction, else `rtl` for a right-to-left page
 * language. A left-to-right language gives undefined: the page then inherits the host's own direction, as it always
 * did. Call inside setup().
 */
export function useRenderDirection(props: { dir?: unknown }): ComputedRef<'ltr' | 'rtl' | 'auto' | undefined> {
  const { pageLocale } = useLinks();

  return computed(() => validDirection(props.dir) ?? (directionOfLocale(pageLocale()) === 'rtl' ? 'rtl' : undefined));
}
