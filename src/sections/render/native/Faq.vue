<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-faq-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="getMultiLangData('main.title', '')" class="pb-section-header pb-text-center pb-mb-4">
          <section-title :html="safeHtml(getMultiLangData('main.title', ''))" :tag="getData('main.title-tag', 'h2')" />
        </div>
        <div
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          :class="['pb-faq-list', variant === 'flush' ? 'pb-faq-list--flush' : '']"
          :data-accordion-mode="mode"
        >
          <component
            :is="child.getRenderTemplate()"
            v-for="child in structuralChildren"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
          />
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
import { useFaqStructuredData } from '../../../composables/useStructuredData';
import SectionTitle from '../SectionTitle.vue';

export default defineComponent({
  name: 'PbFaqNative',
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const source = useDataSource(() => props.element);
    const dataList = source.list;

    useFaqStructuredData(
      () => props.element,
      () => source.ready
    );
    const variant = computed(() => block.getData('main.variant', 'boxed'));
    const mode = computed(() => block.getData('main.accordion-mode', 'single'));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { dataList, ui, ...block, variant, mode, size };
  }
});
</script>
