<template>
  <table-body :id="id" :element="element" kit="native" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import TableBody from '../TableBody.vue';

export default defineComponent({
  name: 'PbTableNative',
  components: { TableBody },
  props: blockProps
});
</script>
