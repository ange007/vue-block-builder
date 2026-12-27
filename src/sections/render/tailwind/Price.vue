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
            class="tw-text-lg tw-text-[var(--pb-color-muted,#6b7280)]"
            v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
          ></div>
        </div>
        <div v-if="billingToggleEnabled" class="pb-price-billing-toggle tw-mx-auto">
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
        <div
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          :class="['tw-grid tw-grid-cols-1 tw-gap-6', gridColsClass]"
          :style="gridStyle"
        >
          <component
            :is="child.getRenderTemplate()"
            v-for="child in itemList"
            :id="child.getId()"
            :key="child.getId()"
            :element="child"
            :class="
              highlightPopular && child.getData('main.popular', false)
                ? 'tw-scale-105 tw-shadow-lg tw-z-10 pb-price-popular'
                : ''
            "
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
import { providePriceBilling } from '../../../composables/usePriceBilling';

export default defineComponent({
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const columns = computed(() => parseInt(block.getData('main.columns', '3')) || 3);
    const gridColsClass = computed(() => `pb-grid-md-cols-${columns.value}`);
    const gap = computed(() => block.getData('main.gap', 0));
    const gridStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const highlightPopular = computed(() => block.getData('main.highlight-popular', true));
    const size = computed(() => block.getData('main.size', 'boxed'));

    const billingToggleEnabled = computed(() => block.getData('main.billing-toggle', false));
    const billingPeriod = providePriceBilling();

    function setBillingPeriod(period: 'monthly' | 'yearly'): void {
      billingPeriod.value = period;
    }

    return {
      dataList,
      ...block,
      gridColsClass,
      gridStyle,
      highlightPopular,
      size,
      billingToggleEnabled,
      billingPeriod,
      setBillingPeriod
    };
  }
});
</script>
