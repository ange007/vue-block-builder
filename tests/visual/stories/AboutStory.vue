<template>
  <div>
    <h4 class="p-2 bg-light">About — with items</h4>
    <story-wrapper
      :component="AboutRender"
      identifier="about"
      :data="{
        main: {
          title: { en: 'About Our Product' },
          'item-1': { title: { en: 'Our Mission' }, content: { en: 'We build tools that help teams move faster.' } },
          'item-2': {
            title: { en: 'Our Vision' },
            content: { en: 'A world where great software is accessible to all.' }
          }
        }
      }"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import AboutRender from '../../../src/sections/render/bootstrap/About.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ AboutRender })
});
</script>
