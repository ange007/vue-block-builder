<template>
  <div>
    <h4 class="p-2 bg-light">Slider</h4>
    <story-wrapper
      :component="SliderRender"
      identifier="slider"
      :data="{}"
      :items="[
        {
          identifier: 'slide-item',
          data: { main: { title: { en: 'Slide One' }, caption: { en: 'First slide caption' } } }
        },
        {
          identifier: 'slide-item',
          data: { main: { title: { en: 'Slide Two' }, caption: { en: 'Second slide caption' } } }
        }
      ]"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import StoryWrapper from './StoryWrapper.vue';
import SliderRender from '../../../src/sections/render/bootstrap/Slider.vue';

export default defineComponent({
  components: { StoryWrapper },
  data: () => ({ SliderRender })
});
</script>
