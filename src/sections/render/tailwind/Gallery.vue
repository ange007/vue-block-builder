<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title" class="tw-text-center tw-mb-8">
          <child-render :element="title" />
        </div>
        <div v-if="dataList.showList" v-bind="dataList.listAttrs" class="tw-grid" :style="gridStyle">
          <figure
            v-for="(img, i) in getData('main.images', [])"
            :key="i"
            class="tw-m-0 tw-overflow-hidden tw-rounded-md tw-bg-gray-100"
            :style="itemStyle(Number(i))"
          >
            <img
              v-bind="mediaAttrs({ src: img.src, alt: img.alt || '', lead: i === 0 })"
              v-if="img.src"
              class="tw-w-full tw-h-full tw-object-cover tw-block"
            />
            <div v-else class="pb-img-placeholder"></div>
            <figcaption
              v-if="getMultiLangData(`main.images.${i}.caption`, '')"
              class="tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)] tw-px-2 tw-py-1"
              v-html="safeHtml(getMultiLangData(`main.images.${i}.caption`, ''))"
            ></figcaption>
          </figure>
        </div>
        <pb-data-list-state :list="dataList" />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';
import { useDataSource } from '../../../composables/useDataSource';

export default defineComponent({
  name: 'PbGalleryTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const cols = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const layout = computed(() => block.getData('main.layout', 'grid'));
    const gap = computed(() => block.getData('main.gap', 12));
    const size = computed(() => block.getData('main.size', 'boxed'));
    const gridStyle = computed(() => ({
      gap: `${gap.value}px`,
      gridTemplateColumns: `repeat(${cols.value}, minmax(0, 1fr))`,
      ...(layout.value === 'masonry' ? { gridAutoFlow: 'dense', gridAutoRows: '80px' } : {})
    }));
    // Mirrors the bootstrap adapter's `.pb-gallery--masonry` nth-child CSS
    // (3n+1 -> span 3, 5n+2 -> span 2, later rule wins on overlap) as an
    // inline per-item style since tailwind render templates carry no
    // scoped <style> block.
    const itemStyle = (index: number) => {
      if (layout.value !== 'masonry') {
        return {};
      }

      let span = 1;

      if ((index + 1) % 3 === 1) {
        span = 3;
      }

      if ((index + 1) % 5 === 2) {
        span = 2;
      }

      return { gridRow: `span ${span}` };
    };

    return {
      dataList,
      ...block,
      layout,
      gridStyle,
      size,
      itemStyle,
      title: block.getChild('title')
    };
  }
});
</script>
