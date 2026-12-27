<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-vertical-cards-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="getMultiLangData('main.title', '')" class="pb-section-header pb-mb-4">
          <section-title :html="safeHtml(getMultiLangData('main.title', ''))" :tag="getData('main.title-tag', 'h2')" />
        </div>
        <div class="pb-vc-list" :style="listStyle">
          <div
            v-for="(child, idx) in itemList"
            :key="child.getId()"
            :class="['pb-vc-item', divider && idx < itemList.length - 1 ? 'pb-vc-divider' : '']"
          >
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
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
import SectionTitle from '../SectionTitle.vue';

export default defineComponent({
  name: 'PbVerticalCardsNative',
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const gap = computed(() => block.getData('main.gap', 16));
    const divider = computed(() => block.getData('main.divider', false));
    const listStyle = computed(() =>
      gap.value ? { display: 'flex', flexDirection: 'column' as const, gap: `${gap.value}px` } : {}
    );
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ui, ...block, divider, listStyle, size };
  }
});
</script>

<style scoped>
.pb-vc-divider {
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 1rem;
}
</style>
