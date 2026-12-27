<template>
  <link-list-body :id="id" :element="element" kit="native" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import LinkListBody from '../LinkListBody.vue';

export default defineComponent({
  name: 'PbLinkListNative',
  components: { LinkListBody },
  props: blockProps
});
</script>
