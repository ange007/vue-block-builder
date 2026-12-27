<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-gallery-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title" class="pb-section-header pb-text-center pb-mb-4">
          <child-render :element="title" />
        </div>
        <div
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          :class="['pb-gallery', `pb-gallery--${layout}`]"
          :style="gridStyle"
        >
          <figure v-for="(img, i) in getData('main.images', [])" :key="i" class="pb-gallery__item">
            <img
              v-bind="mediaAttrs({ src: img.src, alt: img.alt || '', lead: i === 0 })"
              v-if="img.src"
              class="pb-gallery__image"
            />
            <div v-else class="pb-img-placeholder"></div>
            <figcaption
              v-if="getMultiLangData(`main.images.${i}.caption`, '')"
              class="pb-gallery__caption"
              v-html="safeHtml(getMultiLangData(`main.images.${i}.caption`, ''))"
            ></figcaption>
          </figure>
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
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbGalleryBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const cols = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const layout = computed(() => block.getData('main.layout', 'grid'));
    const gap = computed(() => block.getData('main.gap', 12));
    const size = computed(() => block.getData('main.size', 'boxed'));
    const gridStyle = computed(() => ({
      gap: `${gap.value}px`,
      gridTemplateColumns: `repeat(${cols.value}, minmax(0, 1fr))`
    }));

    return {
      dataList,
      ui,
      ...block,
      layout,
      gridStyle,
      size,
      title: block.getChild('title')
    };
  }
});
</script>

<style scoped>
.pb-gallery {
  display: grid;
}
.pb-gallery--masonry {
  grid-auto-flow: dense;
  grid-auto-rows: 80px;
}
.pb-gallery--masonry .pb-gallery__item:nth-child(3n + 1) {
  grid-row: span 3;
}
.pb-gallery--masonry .pb-gallery__item:nth-child(5n + 2) {
  grid-row: span 2;
}
.pb-gallery__item {
  margin: 0;
  overflow: hidden;
  border-radius: 0.375rem;
  background: #f3f4f6;
}
.pb-gallery__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.pb-gallery__caption {
  font-size: 0.85rem;
  color: #6c757d;
  padding: 0.25rem 0.5rem;
}
</style>
