<template>
  <div>
    <h4 class="p-2 bg-light">Statistics</h4>
    <story-wrapper
      :component="StatisticsRender"
      identifier="statistics"
      :data="{
        main: {
          title: { en: 'By The Numbers' },
          'stat-1': { value: '10K+', label: { en: 'Users' } },
          'stat-2': { value: '99.9%', label: { en: 'Uptime' } },
          'stat-3': { value: '24/7', label: { en: 'Support' } },
          'stat-4': { value: '50+', label: { en: 'Countries' } }
        }
      }"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import StatisticsRender from '../../../src/sections/render/bootstrap/Statistics.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ StatisticsRender })
});
</script>
