<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-price-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="getMultiLangData('main.title', '')" class="pb-section-header pb-text-center pb-mb-4">
          <section-title :html="safeHtml(getMultiLangData('main.title', ''))" :tag="getData('main.title-tag', 'h2')" />
          <div
            v-if="getMultiLangData('main.subtitle', '')"
            class="pb-section-subtitle"
            v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
          ></div>
        </div>
        <div v-if="billingToggleEnabled" class="pb-price-billing-toggle">
          <button
            type="button"
            :class="{ 'is-active': billingPeriod === 'monthly' }"
            @click="setBillingPeriod('monthly')"
          >
            Monthly
          </button>
          <button
            type="button"
            :class="{ 'is-active': billingPeriod === 'yearly' }"
            @click="setBillingPeriod('yearly')"
          >
            Yearly
          </button>
        </div>
        <component
          :is="ui.row"
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          class="pb-justify-center"
          :style="rowStyle"
        >
          <component
            :is="ui.col"
            v-for="child in itemList"
            :key="child.getId()"
            :class="[
              'pb-col-md-' + colSize,
              'pb-col-12',
              highlightPopular && child.getData('main.popular', false) ? 'pb-price-popular' : ''
            ]"
            :cols="colSize"
          >
            <component :is="child.getRenderTemplate()" :id="child.getId()" :element="child" />
          </component>
        </component>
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
import { providePriceBilling } from '../../../composables/usePriceBilling';
import SectionTitle from '../SectionTitle.vue';

export default defineComponent({
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const columns = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const colSize = computed(() => Math.floor(12 / columns.value));
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
    const highlightPopular = computed(() => block.getData('main.highlight-popular', true));
    const size = computed(() => block.getData('main.size', 'boxed'));

    const billingToggleEnabled = computed(() => block.getData('main.billing-toggle', false));
    const billingPeriod = providePriceBilling();

    function setBillingPeriod(period: 'monthly' | 'yearly'): void {
      billingPeriod.value = period;
    }

    return {
      dataList,
      ui,
      ...block,
      colSize,
      rowStyle,
      highlightPopular,
      size,
      billingToggleEnabled,
      billingPeriod,
      setBillingPeriod
    };
  }
});
</script>

<style scoped>
/* Scale-up only where a card has room to protrude — several per row. On a narrow screen the card
   is full-width and the same 5% overflows the page (410px at 390) — horizontal scroll on the
   landing. So on narrow we lift with a shadow, not size: a shadow takes no space.

   Container query, not media: the builder has its own device toggle, and a section's room is
   defined by its container, not the browser window. */
.pb-price-popular {
  z-index: 1;
  position: relative;
}

@container pb-canvas (min-width: 768px) {
  .pb-price-popular {
    transform: scale(1.05);
  }
}
.pb-price-popular > * {
  box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.175);
}
</style>
