<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="titleText || billingToggle" class="tw-text-center tw-mb-8">
          <h2 v-if="titleText" class="tw-text-3xl tw-font-bold" v-html="safeHtml(titleText)"></h2>
          <div v-if="billingToggle" class="tw-inline-flex tw-gap-1 tw-mt-3">
            <button
              type="button"
              :class="[
                'tw-rounded tw-px-3 tw-py-1 tw-text-sm',
                period === 'month'
                  ? 'tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white'
                  : 'tw-border tw-border-gray-300'
              ]"
              @click="period = 'month'"
            >
              Month
            </button>
            <button
              type="button"
              :class="[
                'tw-rounded tw-px-3 tw-py-1 tw-text-sm',
                period === 'year'
                  ? 'tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white'
                  : 'tw-border tw-border-gray-300'
              ]"
              @click="period = 'year'"
            >
              Year (−20%)
            </button>
          </div>
        </div>

        <div class="tw-overflow-x-auto">
          <table class="pb-pricing-table tw-shadow-sm">
            <thead>
              <tr>
                <th></th>
                <th v-for="plan in plans" :key="plan.index" :class="plan.popular ? 'pb-pricing-table__popular' : ''">
                  {{ plan.name }}
                  <span
                    v-if="plan.popular"
                    class="tw-inline-block tw-text-xs tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white tw-rounded tw-px-2 tw-py-0.5 tw-ms-1"
                    >popular</span
                  >
                  <div class="tw-text-[var(--pb-color-muted,#6b7280)] tw-text-sm tw-font-normal">
                    {{ plan.price }}{{ plan.price ? ' ' : '' }}{{ plan.period }}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in features" :key="i">
                <td>{{ row.label }}</td>
                <td v-for="plan in plans" :key="plan.index" :class="plan.popular ? 'pb-pricing-table__popular' : ''">
                  <span
                    v-if="row.values[plan.index - 1].type === 'check'"
                    class="tw-text-[var(--pb-color-success,#16a34a)]"
                    >✓</span
                  >
                  <span
                    v-else-if="row.values[plan.index - 1].type === 'cross'"
                    class="tw-text-[var(--pb-color-danger,#dc2626)]"
                    >✗</span
                  >
                  <template v-else>{{ row.values[plan.index - 1].text }}</template>
                </td>
              </tr>
              <tr>
                <td></td>
                <td v-for="plan in plans" :key="plan.index" :class="plan.popular ? 'pb-pricing-table__popular' : ''">
                  <a
                    v-if="plan.ctaText"
                    v-bind="linkAttrs(plan.ctaUrl || '#')"
                    class="tw-inline-flex tw-items-center tw-rounded tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white tw-px-3 tw-py-1.5 tw-text-sm"
                    >{{ plan.ctaText }}</a
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

interface CellValue {
  type: 'check' | 'cross' | 'text';
  text: string;
}

function classifyValue(raw: any): CellValue {
  const v = String(raw ?? '')
    .trim()
    .toLowerCase();

  if (v === 'yes' || v === 'true') {
    return { type: 'check', text: '' };
  }

  if (v === 'no' || v === 'false') {
    return { type: 'cross', text: '' };
  }

  return { type: 'text', text: raw ?? '' };
}

export default defineComponent({
  name: 'PbPricingTableTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));
    const titleText = computed(() => block.getMultiLangData('main.title', ''));
    const billingToggle = computed(() => block.getData('main.billing-toggle', false));
    const period = ref<'month' | 'year'>('month');

    const plans = computed(() =>
      [1, 2, 3].map(n => {
        const key = `plan${n}`;

        return {
          index: n,
          name: block.getMultiLangData(`main.${key}.name`, ''),
          price: block.getData(`main.${key}.price`, ''),
          period: block.getData(`main.${key}.period`, ''),
          popular: !!block.getData(`main.${key}.popular`, false),
          ctaText: block.getMultiLangData(`main.${key}.cta-text`, ''),
          ctaUrl: block.getData(`main.${key}.cta-url`, '#')
        };
      })
    );

    const features = computed(() => {
      const list = (block.getData('main.features', []) as any[]) ?? [];

      return list.map((_item, i) => ({
        label: block.getMultiLangData(`main.features.${i}.label`, ''),
        values: [1, 2, 3].map(n => classifyValue(block.getData(`main.features.${i}.value-${n}`, '')))
      }));
    });

    return { ...block, size, titleText, billingToggle, period, plans, features };
  }
});
</script>
