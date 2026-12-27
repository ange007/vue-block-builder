<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div class="tw-relative">
          <div
            ref="strip"
            class="tw-flex tw-overflow-x-auto tw-gap-4 tw-scroll-smooth"
            :style="{ '--slides-per-view': perView }"
          >
            <component
              :is="child.getRenderTemplate()"
              v-for="(child, idx) in itemList"
              :id="child.getId()"
              :key="child.getId()"
              :element="child"
              :class="['pb-slide', activeIndex === idx ? 'is-active' : '']"
              :style="{ flex: '0 0 calc(100% / var(--slides-per-view, 1))', scrollSnapAlign: 'start' }"
            />
          </div>
          <button
            v-if="arrows"
            type="button"
            class="pb-slider-prev tw-absolute tw-top-1/2 tw-start-2 -tw-translate-y-1/2 tw-bg-black/50 tw-text-white tw-rounded-full tw-w-10 tw-h-10 tw-z-10"
            :aria-label="carouselLabels.prev"
            @click="prev"
          >
            &#8249;
          </button>
          <button
            v-if="arrows"
            type="button"
            class="pb-slider-next tw-absolute tw-top-1/2 tw-end-2 -tw-translate-y-1/2 tw-bg-black/50 tw-text-white tw-rounded-full tw-w-10 tw-h-10 tw-z-10"
            :aria-label="carouselLabels.next"
            @click="next"
          >
            &#8250;
          </button>
          <div v-if="dots" class="tw-flex tw-justify-center tw-gap-2 tw-mt-4">
            <button
              v-for="(_, idx) in itemList"
              :key="idx"
              type="button"
              :class="[
                'pb-slider-dot tw-w-2.5 tw-h-2.5 tw-rounded-full tw-border-0',
                activeIndex === idx ? 'tw-bg-gray-800' : 'tw-bg-gray-300'
              ]"
              :aria-label="carouselLabels.slide(idx)"
              :aria-current="activeIndex === idx ? 'true' : undefined"
              @click="goTo(idx)"
            ></button>
          </div>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useCarousel } from '../../../composables/useCarousel';

export default defineComponent({
  name: 'PbSliderTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const arrows = computed(() => block.getData('main.arrows', true));
    const dots = computed(() => block.getData('main.dots', true));
    const autoplay = computed(() => block.getData('main.autoplay', false));
    const loop = computed(() => block.getData('main.loop', true));
    const perView = computed(() => block.getData('main.slides-per-view', '1'));

    const {
      activeIndex,
      strip,
      goTo,
      prev,
      next,
      labels: carouselLabels
    } = useCarousel({
      getCount: () => block.itemList.value?.length ?? 0,
      loop,
      autoplay
    });

    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ...block, arrows, dots, perView, activeIndex, strip, prev, next, goTo, size, carouselLabels };
  }
});
</script>
