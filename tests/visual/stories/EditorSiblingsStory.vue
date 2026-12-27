<template>
  <page-builder mode="editor" :schema="schema" :messages="messages" />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import PageBuilder from '../../../src/Index.vue';
import en from '../../../src/locales/en.json';

export default defineComponent({
  components: { PageBuilder },
  data: () => ({
    messages: { en },
    schema: [
      {
        identifier: 'section',
        data: {},
        items: [
          {
            identifier: 'column',
            data: {},
            items: [
              { identifier: 'text', data: { main: { text: { en: 'Sibling A' } } } },
              { identifier: 'text', data: { main: { text: { en: 'Sibling B' } } } }
            ]
          }
        ]
      }
    ]
  })
});
</script>
