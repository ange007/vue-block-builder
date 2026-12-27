<template>
  <pb-element :id="id" :element="element">
    <div class="pb-testimonial-item pb-h-100 pb-p-4" :style="readStyles()">
      <div v-if="rating > 0" class="pb-testimonial-stars pb-mb-2">
        <span v-for="n in 5" :key="n" :class="['pb-testimonial-star', n <= rating ? '' : 'pb-testimonial-star--dim']"
          >★</span
        >
      </div>
      <div class="pb-testimonial-quote pb-flex-1 pb-mb-3" v-html="safeHtml(getMultiLangData('main.quote', ''))"></div>
      <div class="pb-flex pb-items-center pb-gap-3" style="margin-top: auto">
        <img
          v-bind="mediaAttrs({ src: getData('main.avatar', ''), decorative: true })"
          v-if="getData('main.avatar', '')"
          class="pb-testimonial-avatar"
          style="width: 48px; height: 48px; object-fit: cover; border-radius: 50%"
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
  name: 'PbTestimonialItemNative',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const rating = computed(() => Number(block.getData('main.rating', 0)));

    return { ...block, rating };
  }
});
</script>

<style scoped>
.pb-testimonial-item {
  border-radius: 0.75rem;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.1),
    0 1px 2px rgba(0, 0, 0, 0.06);
  background: #fff;
}
/* Stars carry the rating, so they must be legible: `#f5b400` on a white card scores 2.15 against the 3.0
   icon threshold. `#b45309` still reads as gold at ~4.6. The hue can be overridden via the variable,
   provided it clears the same check. */
.pb-testimonial-star {
  color: var(--pb-rating-color, #b45309);
}
.pb-testimonial-star--dim {
  opacity: 0.25;
}
</style>
