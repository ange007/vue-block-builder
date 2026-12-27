<template>
  <div>
    <h4 class="p-2 bg-light">CTA — with buttons</h4>
    <story-wrapper
      :component="CtaRender"
      identifier="cta"
      :data="{
        main: {
          title: { en: '<strong>Ready to get started?</strong>' },
          subtitle: { en: 'Join thousands of teams already using our platform.' },
          button: { text: { en: 'Get Started Free' }, url: '#', variant: 'primary' },
          'button-secondary': { text: { en: 'Talk to Sales' }, url: '#', variant: 'outline-secondary' }
        }
      }"
    />
    <h4 class="p-2 bg-light mt-4">CTA — title only</h4>
    <story-wrapper
      :component="CtaRender"
      identifier="cta"
      :data="{ main: { title: { en: 'Simple CTA — no subtitle' } } }"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import CtaRender from '../../../src/sections/render/bootstrap/Cta.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ CtaRender })
});
</script>
