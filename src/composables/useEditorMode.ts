import { computed, ComputedRef } from 'vue';
import { getActivePinia } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

/** Editor-mode flag, safe without an active Pinia (render context, SSR): false there. */
export function useEditorMode(): ComputedRef<boolean> {
  return computed(() => {
    if (!getActivePinia()) {
      return false;
    }

    return usePageBuilderStore().isEditorMode;
  });
}
