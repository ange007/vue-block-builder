<template>
  <component :is="element.getRenderTemplate()" v-if="element" :id="element.getId()" :element="element" />
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { IBaseSchemaElement } from '../core/interfaces';

export default defineComponent({
  name: 'ChildRender',
  props: {
    element: {
      type: Object as PropType<IBaseSchemaElement | null>,
      default: null
    }
  }
});
</script>
