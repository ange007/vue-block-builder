<template>
  <pb-element :id="id" :element="element">
    <component
      :is="ui.card"
      :class="['pb-price-card', getData('main.popular') ? 'pb-price-card--popular' : '']"
      :style="readStyles()"
    >
      <component :is="ui.cardBody">
        <h3 class="pb-price-title" v-html="safeHtml(getMultiLangData('main.title', ''))"></h3>
        <p
          v-if="getMultiLangData('main.subtitle', '')"
          class="pb-price-subtitle"
          v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
        ></p>
        <div class="pb-price-amount">
          <span class="pb-price-currency">{{ getData('main.currency', '$') }}</span>
          <span class="pb-price-value">{{ displayPrice }}</span>
          <span class="pb-price-period">{{ displayPeriod }}</span>
        </div>
        <component :is="ui.listGroup" class="pb-price-benefits">
          <component
            :is="ui.listGroupItem"
            v-for="benefit in visibleBenefits"
            :key="benefit.index"
            class="pb-price-benefit"
          >
            {{ benefit.text }}
          </component>
        </component>
      </component>
    </component>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { usePriceBilling } from '../../../composables/usePriceBilling';

export default defineComponent({
  name: 'PbPriceCardNative',
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const billingPeriod = usePriceBilling();

    const isYearly = computed(() => billingPeriod?.value === 'yearly');
    const displayPrice = computed(() => {
      const yearly = block.getData('main.price-yearly', '');

      return isYearly.value && yearly ? yearly : block.getData('main.price', '0');
    });
    const displayPeriod = computed(() => {
      if (!isYearly.value) {
        return block.getData('main.period', '/ mo');
      }

      return block.getData('main.period-yearly', '') || block.getData('main.period', '/ mo');
    });

    // A blank benefit is not drawn. Filtered here, not via `v-if` inside `v-for`, which asked the store
    // three times per row. The original index travels with the entry: it is the key and the editor path.
    const visibleBenefits = computed(() => {
      const rows = block.getData('main.benefits', []) as unknown[];

      return rows
        .map((_, index) => ({
          index,
          text: block.getData(`main.benefits.${index}.text`, '') as string
        }))
        .filter(benefit => Boolean(benefit.text));
    });

    return { ui, ...block, displayPrice, displayPeriod, visibleBenefits };
  }
});
</script>
