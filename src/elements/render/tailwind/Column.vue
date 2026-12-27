<template>
  <pb-element :id="id" :element="element">
    <div :class="`tw-col-span-${getProp('size') || 12}`" :style="readStyles()">
      <pb-draggable
        v-if="isEditorMode"
        v-model="itemList"
        :group="{ name: 'column-items' }"
        handle=".pb-move-element"
        tag="div"
        :animation="180"
      >
        <template #default="{ element: item, index }">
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
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, defineAsyncComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useEditorMode } from '../../../composables/useEditorMode';

export default defineComponent({
  name: 'PbColumnTailwind',
  // Editor-only (v-if="isEditorMode"): loading it lazily keeps the optional vuedraggable peer off public pages.
  components: { PbDraggable: defineAsyncComponent(() => import('../../../components/PbDraggable.vue')) },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const isEditorMode = useEditorMode();

    return { ...block, isEditorMode };
  }
});
</script>
