<template>
  <pb-element :id="id" :element="element">
    <div
      :class="['pb-testimonial-item card pb-h-100 border-0 shadow-sm pb-p-4', ...readClasses()]"
      :style="readStyles()"
    >
      <div v-if="rating > 0" class="pb-testimonial-stars pb-mb-2">
        <!-- Own class, not `text-warning`: Bootstrap amber on a white card scores 2.15 against
             the 3.0 icon threshold, and the star carries the rating rather than decorating. -->
        <span v-for="n in 5" :key="n" :class="['pb-testimonial-star', n <= rating ? '' : 'pb-testimonial-star--dim']"
          >★</span
        >
      </div>
      <div class="pb-testimonial-quote flex-grow-1 pb-mb-3" v-html="safeHtml(getMultiLangData('main.quote', ''))"></div>
      <div class="pb-flex pb-items-center pb-gap-3 mt-auto">
        <img
          v-bind="mediaAttrs({ src: getData('main.avatar', ''), decorative: true })"
          v-if="getData('main.avatar', '')"
          class="pb-testimonial-avatar rounded-circle"
          style="width: 48px; height: 48px; object-fit: cover"
        />
        <div
          v-else
          class="pb-img-placeholder pb-img-placeholder-circle"
          style="width: 48px; height: 48px; flex: 0 0 48px"
        ></div>
        <div>
          <div class="pb-fw-semibold" v-html="safeHtml(getMultiLangData('main.author', ''))"></div>
          <div class="pb-text-muted pb-text-sm" v-html="safeHtml(getMultiLangData('main.role', ''))"></div>
        </div>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const rating = computed(() => Number(block.getData('main.rating', 0)));

    return { ...block, rating };
  }
});
</script>

<style scoped>
.pb-testimonial-star {
  color: var(--pb-rating-color, #b45309);
}
.pb-testimonial-star--dim {
  opacity: 0.25;
}
</style>
