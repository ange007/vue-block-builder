<template>
  <pb-element :id="id" :element="element">
    <component
      :is="ui.card"
      :class="['pb-price-card', getData('main.popular') ? 'pb-price-card--popular' : '', ...readClasses()]"
      :style="readStyles()"
    >
      <component :is="ui.cardBody">
        <span v-if="getMultiLangData('main.badge', '')" class="pb-price-badge">{{
          getMultiLangData('main.badge', '')
        }}</span>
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
          <component :is="ui.listGroupItem" v-for="benefit in visibleBenefits" :key="benefit.index">
            {{ benefit.text }}
          </component>
        </component>
        <a
          v-if="getMultiLangData('main.button.text', '')"
          v-bind="linkAttrs(getData('main.button.url', '#'))"
          :class="['btn', 'btn-block', 'pb-price-cta', `btn-${getData('main.button.variant', 'primary')}`]"
          >{{ getMultiLangData('main.button.text', '') }}</a
        >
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
      // getMultiLangData so a {en,uk} period label resolves to the active
      // locale string instead of rendering the raw object.
      if (!isYearly.value) {
        return block.getMultiLangData('main.period', '/ mo');
      }

      return block.getMultiLangData('main.period-yearly', '') || block.getMultiLangData('main.period', '/ mo');
    });

    // A blank row is not drawn. The filter lives here, not as a `v-if` on the `v-for` element: Vue 3 runs
    // the `v-if` first, with the loop variable undefined. The original index is kept: it is the key.
    const visibleBenefits = computed(() => {
      const rows = block.getData('main.benefits', []) as unknown[];

      return rows
        .map((_, index) => ({ index, text: block.getMultiLangData(`main.benefits.${index}.text`, '') as string }))
        .filter(benefit => Boolean(benefit.text));
    });

    return { ui, ...block, displayPrice, displayPeriod, visibleBenefits };
  }
});
</script>
