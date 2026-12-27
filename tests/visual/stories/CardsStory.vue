<template>
  <div>
    <h4 class="p-2 bg-light">Cards — 3 columns</h4>
    <story-wrapper
      :component="CardsRender"
      identifier="cards"
      :data="{
        main: {
          title: { en: 'Our Features' },
          subtitle: { en: 'Everything you need to build great products.' },
          columns: '3',
          'card-1': { icon: 'lightning', title: { en: 'Fast' }, content: { en: 'Blazing fast performance.' } },
          'card-2': { icon: 'shield', title: { en: 'Secure' }, content: { en: 'Enterprise-grade security.' } },
          'card-3': { icon: 'gear', title: { en: 'Flexible' }, content: { en: 'Customize everything.' } }
        }
      }"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import CardsRender from '../../../src/sections/render/bootstrap/Cards.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ CardsRender })
});
</script>
