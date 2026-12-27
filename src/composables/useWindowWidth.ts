import { ref, onMounted, onBeforeUnmount } from 'vue';
import { isBrowser } from '../core/ssr';

export function useWindowWidth() {
  const width = ref(isBrowser ? window.innerWidth : 1280);

  if (!isBrowser) {
    return { width };
  }

  const onResize = () => {
    width.value = window.innerWidth;
  };

  onMounted(() => window.addEventListener('resize', onResize));
  onBeforeUnmount(() => window.removeEventListener('resize', onResize));

  return { width };
}
