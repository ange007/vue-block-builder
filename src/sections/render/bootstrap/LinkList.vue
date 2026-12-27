<template>
  <link-list-body :id="id" :element="element" kit="bootstrap" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { blockProps } from '../../../composables/useBlock';
import LinkListBody from '../LinkListBody.vue';

export default defineComponent({
  name: 'PbLinkListBootstrap',
  components: { LinkListBody },
  props: blockProps
});
</script>
