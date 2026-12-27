<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="getMultiLangData('main.title', '')" class="tw-text-center tw-mb-12">
          <section-title
            class="tw-text-3xl tw-font-bold"
            :html="safeHtml(getMultiLangData('main.title', ''))"
            :tag="getData('main.title-tag', 'h2')"
          />
          <div
            v-if="getMultiLangData('main.subtitle', '')"
            class="tw-text-[var(--pb-color-muted,#6b7280)] tw-mt-3"
            v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
          ></div>
        </div>
        <div
          v-if="dataList.showList && layout === 'grid'"
          v-bind="dataList.listAttrs"
          :class="`tw-grid tw-gap-6 tw-grid-cols-1 pb-grid-md-cols-${columns}`"
          :style="gridStyle"
        >
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
        </div>
        <div v-else-if="dataList.showList" class="tw-relative" v-bind="dataList.listAttrs">
          <div ref="strip" class="tw-flex tw-overflow-x-auto tw-gap-4 tw-scroll-smooth">
            <component
              :is="child.getRenderTemplate()"
              v-for="(child, idx) in itemList"
              :id="child.getId()"
              :key="child.getId()"
              :element="child"
              :class="['pb-slide', activeIndex === idx ? 'is-active' : '']"
              style="flex: 0 0 100%; scroll-snap-align: start"
            />
          </div>
          <button
            type="button"
            class="pb-slider-prev tw-absolute tw-top-1/2 tw-start-2 -tw-translate-y-1/2 tw-bg-black/50 tw-text-white tw-rounded-full tw-w-10 tw-h-10 tw-z-10"
            :aria-label="carouselLabels.prev"
            @click="prev"
          >
            &#8249;
          </button>
          <button
            type="button"
            class="pb-slider-next tw-absolute tw-top-1/2 tw-end-2 -tw-translate-y-1/2 tw-bg-black/50 tw-text-white tw-rounded-full tw-w-10 tw-h-10 tw-z-10"
            :aria-label="carouselLabels.next"
            @click="next"
          >
            &#8250;
          </button>
          <div class="tw-flex tw-justify-center tw-gap-2 tw-mt-4">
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
        <pb-data-list-state :list="dataList" />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import SectionTitle from '../SectionTitle.vue';
import { useDataSource } from '../../../composables/useDataSource';
import { useCarousel } from '../../../composables/useCarousel';

export default defineComponent({
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const columns = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const gap = computed(() => block.getData('main.gap', 0));
    const gridStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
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
      ...block,
      columns,
      gridStyle,
      size,
      layout,
      activeIndex,
      strip,
      goTo,
      prev,
      next,
      carouselLabels
    };
  }
});
</script>
