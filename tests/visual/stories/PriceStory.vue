<template>
  <div>
    <h4 class="p-2 bg-light">Pricing</h4>
    <story-wrapper
      :component="PriceRender"
      identifier="price"
      :data="{
        main: {
          title: { en: 'Simple Pricing' },
          'plan-1': {
            title: { en: 'Starter' },
            price: '0',
            currency: '$',
            period: '/ mo',
            'benefit-1': 'Up to 3 projects',
            'benefit-2': '5GB storage'
          },
          'plan-2': {
            title: { en: 'Pro' },
            price: '29',
            currency: '$',
            period: '/ mo',
            popular: true,
            'benefit-1': 'Unlimited projects',
            'benefit-2': '50GB storage',
            'benefit-3': 'Priority support'
          },
          'plan-3': {
            title: { en: 'Enterprise' },
            price: '99',
            currency: '$',
            period: '/ mo',
            'benefit-1': 'Everything in Pro',
            'benefit-2': 'Custom integrations',
            'benefit-3': 'SLA guarantee',
            'benefit-4': 'Dedicated support'
          }
        }
      }"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import PriceRender from '../../../src/sections/render/bootstrap/Price.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ PriceRender })
});
</script>
