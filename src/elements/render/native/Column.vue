<template>
  <pb-element :id="id" :element="element" :class="colClass" :style="readStyles()">
    <pb-draggable
      v-if="isEditorMode"
      v-model="itemList"
      :group="{ name: 'column-items' }"
      handle=".pb-move-element"
      tag="div"
      class="pb-column-items"
      :animation="180"
    >
      <template #default="{ element: item }">
        <component :is="item.getRenderTemplate()" :id="item.getId()" :key="item.getId() || index" :element="item" />
      </template>
    </pb-draggable>
    <template v-else>
      <component
        :is="item.getRenderTemplate()"
        v-for="(item, index) in itemList"
        :id="item.getId()"
        :key="item.getId() || index"
        :element="item"
      />
    </template>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, defineAsyncComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useEditorMode } from '../../../composables/useEditorMode';

export default defineComponent({
  name: 'PbColumnNative',
  // Editor-only (v-if="isEditorMode"): loading it lazily keeps the optional vuedraggable peer off public pages.
  components: { PbDraggable: defineAsyncComponent(() => import('../../../components/PbDraggable.vue')) },
  props: blockProps,

  setup(props) {
    const block = useBlock(props);
    const isEditorMode = useEditorMode();
    const colClass = computed(() => {
      const size = block.getProp('size');

      return [`pb-col-md-${size ?? 12}`, 'pb-col-12'];
    });

    return { ...block, colClass, isEditorMode };
  }
});
</script>

<style scoped></style>
