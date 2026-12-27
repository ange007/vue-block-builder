<template>
  <comparison-body :id="id" :element="element" kit="bootstrap" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import ComparisonBody from '../ComparisonBody.vue';

export default defineComponent({
  name: 'PbComparisonBootstrap',
  components: { ComparisonBody },
  props: blockProps
});
</script>
