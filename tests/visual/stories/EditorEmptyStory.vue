<template>
  <page-builder mode="editor" :schema="[]" :messages="messages" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import PageBuilder from '../../../src/Index.vue';
import en from '../../../src/locales/en.json';

export default defineComponent({
  components: { PageBuilder },
  data: () => ({ messages: { en } })
});
</script>
