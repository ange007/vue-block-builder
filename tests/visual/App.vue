<template>
  <div>
    <component :is="activeStory" v-if="activeStory" />
    <div v-else class="container py-4">
      <h1>Page Builder — Visual Stories</h1>
      <ul>
        <li v-for="name in storyNames" :key="name">
          <a :href="`?story=${name}`">{{ name }}</a>
        </li>
      </ul>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
  components: {
    HeroStory: () => import('./stories/HeroStory.vue'),
    CtaStory: () => import('./stories/CtaStory.vue'),
    CardsStory: () => import('./stories/CardsStory.vue'),
    AboutStory: () => import('./stories/AboutStory.vue'),
    StatisticsStory: () => import('./stories/StatisticsStory.vue'),
    FaqStory: () => import('./stories/FaqStory.vue'),
    SliderStory: () => import('./stories/SliderStory.vue'),
    PriceStory: () => import('./stories/PriceStory.vue'),
    EditorEmptyStory: () => import('./stories/EditorEmptyStory.vue'),
    EditorPopulatedStory: () => import('./stories/EditorPopulatedStory.vue'),
    EditorRichStory: () => import('./stories/EditorRichStory.vue'),
    EditorSiblingsStory: () => import('./stories/EditorSiblingsStory.vue')
  },

  computed: {
    storyNames(): string[] {
      return [
        'hero',
        'cta',
        'cards',
        'about',
        'statistics',
        'faq',
        'slider',
        'price',
        'editor-empty',
        'editor-populated',
        'editor-rich',
        'editor-siblings'
      ];
    },
    activeStory(): string | null {
      const name = new URLSearchParams(window.location.search).get('story');
      if (!name) return null;
      const camel = name
        .split('-')
        .map(s => s.charAt(0).toUpperCase() + s.slice(1))
        .join('');
      return camel + 'Story';
    }
  }
});
</script>
