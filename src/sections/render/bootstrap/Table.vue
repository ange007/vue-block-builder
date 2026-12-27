<template>
  <table-body :id="id" :element="element" kit="bootstrap" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import TableBody from '../TableBody.vue';

export default defineComponent({
  name: 'PbTableBootstrap',
  components: { TableBody },
  props: blockProps
});
</script>
