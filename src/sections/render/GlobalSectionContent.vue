<template>
  <child-render v-for="item in elements" :key="item.getId()" :element="item" />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import ChildRender from '../../components/ChildRender.vue';
import type { IBaseSchemaElement } from '../../core/interfaces';
import { PB_IN_GLOBAL_KEY } from '../../composables/useGlobalSections';

// A component of its own so that only the global's blocks see the flag: the reference's own selection box must not.
export default defineComponent({
  name: 'PbGlobalSectionContent',
  components: { ChildRender },
  provide: { [PB_IN_GLOBAL_KEY]: true },
  props: { elements: { type: Array as PropType<IBaseSchemaElement[]>, default: () => [] } }
});
</script>
