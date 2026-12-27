<template>
  <div>
    <h4 class="p-2 bg-light">Hero — text-image (default)</h4>
    <story-wrapper
      :component="HeroRender"
      identifier="hero"
      :data="{
        main: {
          layout: 'text-image',
          title: { en: '<p>Build Something <strong>Amazing</strong></p>' },
          subtitle: { en: '<p>The platform for modern teams.</p>' },
          button: { text: { en: 'Get Started' }, url: '#', variant: 'primary' },
          'button-secondary': { text: { en: 'Learn More' }, url: '#', variant: 'outline-secondary' }
        }
      }"
    />
    <h4 class="p-2 bg-light mt-4">Hero — centered</h4>
    <story-wrapper
      :component="HeroRender"
      identifier="hero"
      :data="{
        main: {
          layout: 'centered',
          badge: 'New',
          title: { en: '<p>Centered Hero Title</p>' },
          subtitle: { en: '<p>Short tagline here.</p>' },
          button: { text: { en: 'Start Now' }, url: '#', variant: 'primary' }
        }
      }"
    />
    <h4 class="p-2 bg-light mt-4">Hero — bg-image</h4>
    <story-wrapper
      :component="HeroRender"
      identifier="hero"
      :data="{ main: { layout: 'bg-image', title: { en: '<p>Full Background Hero</p>' } } }"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import HeroRender from '../../../src/sections/render/bootstrap/Hero.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ HeroRender })
});
</script>
