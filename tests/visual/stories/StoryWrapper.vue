<template>
  <div class="story-wrapper p-3">
    <component :is="component" :id="elementId" :element="element" />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SchemaElementList } from '../../../src/core/SchemaParser';

export default defineComponent({
  props: {
    component: { type: Object, required: true },
    identifier: { type: String, required: true },
    data: { type: Object, default: () => ({}) },
    items: { type: Array, default: () => [] }
  },
  computed: {
    elementId(): string {
      return `story-${this.identifier}`;
    },
    element() {
      const list = new SchemaElementList(null);
      const el = list.addByName(this.identifier);
      if (Object.keys(this.data).length) {
        el.setData(this.data);
      }
      for (const item of this.items as any[]) {
        const child = el.getItems().addByName(item.identifier);
        if (child && item.data) child.setData(item.data);
      }
      return el;
    }
  }
});
</script>
