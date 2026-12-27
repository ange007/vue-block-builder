<template>
  <pb-element v-if="store && store.isEditorMode" :id="id" :element="element">
    <div class="pb-unknown-block" :title="title">{{ label }}</div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { getActivePinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { blockProps } from '../../../composables/useBlock';

// The placeholder of UnknownElement: a dashed box in the editor so the author sees the block is
// there (and can move or delete it), nothing at all in the public render.
export default defineComponent({
  name: 'PbUnknownBlock',
  props: blockProps,

  setup(props) {
    const store = getActivePinia() ? usePageBuilderStore() : null;
    const original = (props.element as any)?.getOriginalIdentifier?.() ?? '';
    const label = original ? `Unknown block: ${original}` : 'Unknown block (no identifier)';

    return {
      store,
      label,
      title: 'This block is not known to this build; it is kept as it is and saved unchanged.'
    };
  }
});
</script>

<style scoped>
.pb-unknown-block {
  border: 2px dashed #b58900;
  background: rgba(181, 137, 0, 0.08);
  color: #7a5c00;
  padding: 1rem;
  text-align: center;
  font: 14px/1.4 monospace;
}
</style>
