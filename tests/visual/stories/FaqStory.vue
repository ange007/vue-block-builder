<template>
  <div>
    <h4 class="p-2 bg-light">FAQ</h4>
    <story-wrapper
      :component="FaqRender"
      identifier="faq"
      :data="{ main: { title: { en: 'Frequently Asked Questions' } } }"
      :items="[
        {
          identifier: 'faq-item',
          data: { main: { question: { en: 'What is this product?' }, answer: { en: 'It is an amazing platform.' } } }
        },
        {
          identifier: 'faq-item',
          data: {
            main: {
              question: { en: 'How do I get started?' },
              answer: { en: 'Sign up and follow the onboarding guide.' }
            }
          }
        },
        {
          identifier: 'faq-item',
          data: {
            main: { question: { en: 'Is there a free plan?' }, answer: { en: 'Yes, we offer a generous free tier.' } }
          }
        }
      ]"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import FaqRender from '../../../src/sections/render/bootstrap/Faq.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ FaqRender })
});
</script>
