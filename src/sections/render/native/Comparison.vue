<template>
  <comparison-body :id="id" :element="element" kit="native" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import ComparisonBody from '../ComparisonBody.vue';

export default defineComponent({
  name: 'PbComparisonNative',
  components: { ComparisonBody },
  props: blockProps
});
</script>
