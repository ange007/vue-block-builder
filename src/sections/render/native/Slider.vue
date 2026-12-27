<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-slider-section', 'pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <component :is="ui.container" :fluid="size === 'full'">
        <div class="pb-slider-container">
          <div ref="strip" class="pb-slider-wrapper" :style="{ '--slides-per-view': perView }">
            <component
              :is="child.getRenderTemplate()"
              v-for="(child, idx) in itemList"
              :id="child.getId()"
              :key="child.getId()"
              :element="child"
              :class="['pb-slide', activeIndex === idx ? 'is-active' : '']"
            />
          </div>
          <button v-if="arrows" type="button" class="pb-slider-prev" :aria-label="carouselLabels.prev" @click="prev">
            &#8249;
          </button>
          <button v-if="arrows" type="button" class="pb-slider-next" :aria-label="carouselLabels.next" @click="next">
            &#8250;
          </button>
          <div v-if="dots" class="pb-slider-dots">
            <button
              v-for="(_, idx) in itemList"
              :key="idx"
              type="button"
              :class="['pb-slider-dot', activeIndex === idx ? 'is-active' : '']"
              :aria-label="carouselLabels.slide(idx)"
              :aria-current="activeIndex === idx ? 'true' : undefined"
              @click="goTo(idx)"
            ></button>
          </div>
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useCarousel } from '../../../composables/useCarousel';

export default defineComponent({
  name: 'PbSliderNative',
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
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

    return { ui, ...block, arrows, dots, perView, activeIndex, strip, prev, next, goTo, size, carouselLabels };
  }
});
</script>
