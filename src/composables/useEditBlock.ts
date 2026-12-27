import { ref, watch, PropType } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useBlock } from './useBlock';
import type { IBaseElement } from '../core/interfaces';

/** Props shared by all block edit components */
export const editBlockProps = {
  id: {
    type: [String, Number] as PropType<string | number>,
    required: true as const,
    default: 0
  },
  element: {
    type: Object as PropType<IBaseElement>,
    required: true as const
  },
  params: {
    type: Object,
    default: () => ({})
  }
};

/** useBlock() helpers plus edit-specific reactive state. */
export function useEditBlock(props: {
  id: string | number;
  element: IBaseElement;
  params?: Record<string, unknown>;
}): Record<string, any> {
  const pageBuilderStore = usePageBuilderStore();
  const isPageBuilderElement = true;
  const currentData = ref<Record<string, any>>({});

  // Sync store → local: watch only this element's slot, no deep scan
  watch(
    () => (pageBuilderStore.componentsData as any)[props.id],
    newValue => {
      if (!newValue) {
        return;
      }

      currentData.value = newValue as Record<string, any>;
    }
  );

  // Sync local → element model whenever currentData changes
  watch(currentData, newValue => {
    props.element.setData(newValue);
  });

  return {
    ...useBlock(props),
    isPageBuilderElement,
    currentData,
    pageBuilderStore
  };
}
