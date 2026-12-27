<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-about-section', 'pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title || subtitle" class="pb-section-header pb-text-center pb-mb-5">
          <child-render :element="title" />
          <child-render :element="subtitle" />
        </div>

        <component
          :is="ui.row"
          v-for="(_, index) in getData('main.items', [])"
          :key="index"
          :class="['pb-items-center pb-mb-5', shouldReverse(Number(index)) ? 'pb-flex-row-reverse' : '']"
          :style="rowStyle"
        >
          <component :is="ui.col" :cols="6">
            <img
              v-bind="
                mediaAttrs({
                  src: getData(`main.items.${index}.image`, ''),
                  decorative: true,
                  lead: Number(index) === 0
                })
              "
              v-if="getData(`main.items.${index}.image`, '')"
              class="img-fluid rounded"
            />
            <div v-else class="pb-img-placeholder"></div>
          </component>
          <component :is="ui.col" :cols="6">
            <h3
              v-if="getMultiLangData(`main.items.${index}.title`, '')"
              v-html="safeHtml(getMultiLangData(`main.items.${index}.title`, ''))"
            ></h3>
            <div
              v-if="getMultiLangData(`main.items.${index}.content`, '')"
              v-html="safeHtml(getMultiLangData(`main.items.${index}.content`, ''))"
            ></div>
          </component>
        </component>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbAboutBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const alternate = computed(() => block.getData('main.image-position-alternate', true));
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const shouldReverse = (index: number) => alternate.value && index % 2 !== 0;
    const size = computed(() => block.getData('main.size', 'boxed'));

    return {
      ui,
      ...block,
      rowStyle,
      shouldReverse,
      size,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle')
    };
  }
});
</script>
