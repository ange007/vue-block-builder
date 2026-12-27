<template>
  <table-body :id="id" :element="element" kit="tailwind" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import TableBody from '../TableBody.vue';

export default defineComponent({
  name: 'PbTableTailwind',
  components: { TableBody },
  props: blockProps
});
</script>
