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
        identifier: 'hero',
        data: {
          main: {
            layout: 'centered',
            title: { en: '<p>My Hero Title</p>' },
            subtitle: { en: '<p>Sub</p>' }
          }
        }
      },
      {
        identifier: 'cta',
        data: {
          main: {
            title: { en: '<p>My CTA Title</p>' }
          }
        }
      }
    ]
  })
});
</script>
