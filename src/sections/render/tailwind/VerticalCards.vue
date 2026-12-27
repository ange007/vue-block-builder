<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="getMultiLangData('main.title', '')" class="tw-mb-8">
          <section-title
            class="tw-text-3xl tw-font-bold"
            :html="safeHtml(getMultiLangData('main.title', ''))"
            :tag="getData('main.title-tag', 'h2')"
          />
        </div>
        <div class="tw-flex tw-flex-col" :style="listStyle">
          <div
            v-for="(child, idx) in itemList"
            :key="child.getId()"
            :class="divider && idx < itemList.length - 1 ? 'pb-vc-divider tw-border-b tw-border-gray-200 tw-pb-4' : ''"
          >
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </div>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import SectionTitle from '../SectionTitle.vue';

export default defineComponent({
  components: { SectionTitle },
  name: 'PbVerticalCardsTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const gap = computed(() => block.getData('main.gap', 16));
    const divider = computed(() => block.getData('main.divider', false));
    const listStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ...block, divider, listStyle, size };
  }
});
</script>
