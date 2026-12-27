<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4 tw-max-w-3xl'">
        <div v-if="getMultiLangData('main.title', '')" class="tw-text-center tw-mb-12">
          <section-title
            class="tw-text-3xl tw-font-bold"
            :html="safeHtml(getMultiLangData('main.title', ''))"
            :tag="getData('main.title-tag', 'h2')"
          />
        </div>
        <div
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          :class="[
            'pb-faq-list',
            variant === 'flush' ? 'pb-faq-list--flush' : 'tw-rounded-lg tw-border tw-border-gray-200 tw-overflow-hidden'
          ]"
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
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import SectionTitle from '../SectionTitle.vue';
import { useDataSource } from '../../../composables/useDataSource';
import { useFaqStructuredData } from '../../../composables/useStructuredData';

export default defineComponent({
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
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

    return { dataList, ...block, variant, mode, size };
  }
});
</script>
