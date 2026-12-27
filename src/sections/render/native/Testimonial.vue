<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-testimonial-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="getMultiLangData('main.title', '')" class="pb-section-header pb-text-center pb-mb-5">
          <section-title :html="safeHtml(getMultiLangData('main.title', ''))" :tag="getData('main.title-tag', 'h2')" />
          <div
            v-if="getMultiLangData('main.subtitle', '')"
            class="pb-section-subtitle"
            v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
          ></div>
        </div>
        <component
          :is="ui.row"
          v-if="dataList.showList && layout === 'grid'"
          v-bind="dataList.listAttrs"
          :style="rowStyle"
        >
          <component :is="ui.col" v-for="child in itemList" :key="child.getId()" :cols="colSize" class="pb-mb-4">
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </component>
        </component>
        <div v-else-if="dataList.showList" class="pb-slider-container" v-bind="dataList.listAttrs">
          <div ref="strip" class="pb-slider-wrapper">
            <component
              :is="child.getRenderTemplate()"
              v-for="(child, idx) in itemList"
              :id="child.getId()"
              :key="child.getId()"
              :element="child"
              :class="['pb-slide', activeIndex === idx ? 'is-active' : '']"
            />
          </div>
          <button type="button" class="pb-slider-prev" :aria-label="carouselLabels.prev" @click="prev">&#8249;</button>
          <button type="button" class="pb-slider-next" :aria-label="carouselLabels.next" @click="next">&#8250;</button>
          <div class="pb-slider-dots">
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
        <pb-data-list-state :list="dataList" />
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useDataSource } from '../../../composables/useDataSource';
import { useCarousel } from '../../../composables/useCarousel';
import SectionTitle from '../SectionTitle.vue';

export default defineComponent({
  name: 'PbTestimonialNative',
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const colSize = computed(() => {
      const cols = parseInt(block.getData('main.columns', '3')) || 3;

      return Math.floor(12 / cols);
    });
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));
    const layout = computed(() => block.getData('main.layout', 'grid'));

    const loop = computed(() => true);
    const autoplay = computed(() => false);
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

    return {
      dataList,
      ui,
      colSize,
      rowStyle,
      size,
      layout,
      activeIndex,
      strip,
      goTo,
      prev,
      next,
      ...block,
      carouselLabels
    };
  }
});
</script>
