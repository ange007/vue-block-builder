<!--
    vuedraggable 4 renders rows through an `item` slot; this wrapper lets call sites write the row once,
    in the default slot (`<pb-draggable v-model="rows"><template #default="{ element: row }">...`).
-->
<template>
  <draggable
    v-model="model"
    :item-key="resolvedItemKey"
    v-bind="$attrs"
    :disabled="isLocked"
    :move="onMove"
    @start="$emit('start', $event)"
    @end="$emit('end', $event)"
  >
    <template #item="{ element, index }">
      <slot :element="element" :index="index"></slot>
    </template>
  </draggable>
</template>

<script lang="ts">
import { defineComponent, getCurrentInstance } from 'vue';
import draggable from 'vuedraggable';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

let _anonymousKeySeq = 0;
const _anonymousKeys = new WeakMap<Record<string, unknown>, string>();

/**
 * Row key when the call site named none: `id`, `uid` or `getId()`, a primitive as itself, else a stable
 * generated key (vuedraggable 4 turns `undefined` into one shared key for every row).
 */
export function defaultItemKey(element: any): string | number {
  if (element === null || element === undefined) {
    return 'pb-empty';
  }

  if (typeof element !== 'object') {
    return element;
  }

  const id = typeof element.getId === 'function' ? element.getId() : (element.id ?? element.uid);

  if (id !== undefined && id !== null && id !== '') {
    return id;
  }

  let key = _anonymousKeys.get(element);

  if (!key) {
    key = `pb-row-${++_anonymousKeySeq}`;
    _anonymousKeys.set(element, key);
  }

  return key;
}

export default defineComponent({
  name: 'PbDraggable',

  components: { draggable },

  inheritAttrs: false,

  props: {
    modelValue: { type: Array, default: () => [] },
    // vuedraggable 4 requires `item-key`: a property name or a function of the row.
    itemKey: { type: [String, Function], default: null }
  },

  emits: ['update:modelValue', 'start', 'end'],

  // A list is not draggable where moving is refused, and a locked block is not picked up. Without Pinia
  // (no editor) nothing is restricted.
  setup() {
    const pinia = getCurrentInstance()?.appContext.config.globalProperties.$pinia;

    return { store: pinia ? usePageBuilderStore(pinia) : null };
  },

  computed: {
    isLocked(): boolean {
      return !!(this as any).$attrs.disabled || !((this as any).store?.can('move', null) ?? true);
    },

    resolvedItemKey(): string | ((element: any) => string | number) {
      return (this as any).itemKey || defaultItemKey;
    },

    model: {
      get(): any[] {
        return this.modelValue || [];
      },
      set(next: any[]) {
        // Defence in depth: a reorder that got through is not handed on while moving is refused.
        if (!(this as any).isLocked) {
          this.$emit('update:modelValue', next);
        }
      }
    }
  },

  methods: {
    /** vuedraggable's `move` hook: false cancels the drag over this target. */
    onMove(evt: any): boolean {
      return (this as any).store?.can('move', evt?.draggedContext?.element ?? null) ?? true;
    }
  }
});
</script>
