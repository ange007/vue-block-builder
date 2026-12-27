<template>
  <pb-element :id="id" :element="element">
    <div
      :class="[
        'tw-bg-white tw-rounded-xl tw-border tw-p-8 tw-flex tw-flex-col',
        getData('main.popular')
          ? 'tw-border-[var(--pb-color-primary,#2563eb)] tw-shadow-xl tw-scale-105'
          : 'tw-border-gray-200 tw-shadow'
      ]"
      :style="readStyles()"
    >
      <div v-if="getData('main.popular')" class="tw-text-center tw-mb-4">
        <span
          class="tw-inline-flex tw-items-center tw-px-3 tw-py-1 tw-rounded-full tw-text-xs tw-font-medium tw-bg-[color-mix(in_srgb,var(--pb-color-primary,#2563eb)_12%,transparent)] tw-text-[var(--pb-color-primary,#2563eb)]"
        >
          Most Popular
        </span>
      </div>
      <div class="tw-text-center tw-mb-6">
        <h3 class="tw-text-xl tw-font-bold tw-mb-2" v-html="safeHtml(getMultiLangData('main.title', ''))"></h3>
        <p
          v-if="getMultiLangData('main.subtitle', '')"
          class="tw-text-[var(--pb-color-muted,#6b7280)] tw-text-sm"
          v-html="safeHtml(getMultiLangData('main.subtitle', ''))"
        ></p>
      </div>
      <div class="tw-text-center tw-mb-8">
        <span class="tw-text-2xl tw-font-semibold tw-text-[var(--pb-color-muted,#6b7280)]">{{
          getData('main.currency', '$')
        }}</span>
        <span class="tw-text-5xl tw-font-bold">{{ displayPrice }}</span>
        <span class="tw-text-[var(--pb-color-muted,#6b7280)] tw-text-sm tw-ms-1">{{ displayPeriod }}</span>
      </div>
      <ul class="tw-space-y-3 tw-mb-8 tw-flex-1">
        <li v-for="benefit in visibleBenefits" :key="benefit.index" class="tw-flex tw-items-center tw-gap-3">
          <span class="tw-text-[var(--pb-color-success,#16a34a)] tw-flex-shrink-0">
            <svg class="tw-w-5 tw-h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clip-rule="evenodd"
              />
            </svg>
          </span>
          {{ benefit.text }}
        </li>
      </ul>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { usePriceBilling } from '../../../composables/usePriceBilling';

export default defineComponent({
  name: 'PbPriceCardTailwind',
  props: blockProps,
  setup(props) {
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

    // A blank row is not drawn. The filter lives here, not as a `v-if` on the `v-for` element: Vue 3 runs
    // the `v-if` first, with the loop variable undefined. The original index is kept: it is the key.
    const visibleBenefits = computed(() => {
      const rows = block.getData('main.benefits', []) as unknown[];

      return rows
        .map((_, index) => ({ index, text: block.getMultiLangData(`main.benefits.${index}.text`, '') as string }))
        .filter(benefit => Boolean(benefit.text));
    });

    return { ...block, displayPrice, displayPeriod, visibleBenefits };
  }
});
</script>
