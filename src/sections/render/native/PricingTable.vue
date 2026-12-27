<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-pricing-table-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="titleText || billingToggle" class="pb-text-center pb-mb-4">
          <section-title :html="safeHtml(titleText)" :tag="getData('main.title-tag', 'h2')" />
          <div v-if="billingToggle" class="pb-pricing-table__toggle">
            <button
              type="button"
              :class="['pb-btn pb-btn--sm', period === 'month' ? 'pb-pricing-table__toggle-active' : '']"
              @click="period = 'month'"
            >
              Month
            </button>
            <button
              type="button"
              :class="['pb-btn pb-btn--sm', period === 'year' ? 'pb-pricing-table__toggle-active' : '']"
              @click="period = 'year'"
            >
              Year (−20%)
            </button>
          </div>
        </div>

        <table class="pb-pricing-table">
          <thead>
            <tr>
              <th></th>
              <th v-for="plan in plans" :key="plan.index" :class="plan.popular ? 'pb-pricing-table__popular' : ''">
                {{ plan.name }}<span v-if="plan.popular" class="pb-badge pb-badge--pill">popular</span>
                <div class="pb-text-muted pb-text-sm">{{ plan.price }}{{ plan.price ? ' ' : '' }}{{ plan.period }}</div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in features" :key="i">
              <td>{{ row.label }}</td>
              <td v-for="plan in plans" :key="plan.index" :class="plan.popular ? 'pb-pricing-table__popular' : ''">
                <span v-if="row.values[plan.index - 1].type === 'check'">✓</span>
                <span v-else-if="row.values[plan.index - 1].type === 'cross'">✗</span>
                <template v-else>{{ row.values[plan.index - 1].text }}</template>
              </td>
            </tr>
            <tr>
              <td></td>
              <td v-for="plan in plans" :key="plan.index" :class="plan.popular ? 'pb-pricing-table__popular' : ''">
                <a v-if="plan.ctaText" v-bind="linkAttrs(plan.ctaUrl || '#')" class="pb-btn pb-btn--sm">{{
                  plan.ctaText
                }}</a>
              </td>
            </tr>
          </tbody>
        </table>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import SectionTitle from '../SectionTitle.vue';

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
  name: 'PbPricingTableNative',
  components: { SectionTitle },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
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

    return { ui, ...block, size, titleText, billingToggle, period, plans, features };
  }
});
</script>

<style scoped>
.pb-pricing-table__toggle {
  display: inline-flex;
  gap: 0.25rem;
  margin-top: 0.5rem;
}
.pb-pricing-table__toggle-active {
  background-color: var(--bs-primary, #0d6efd);
  color: #fff;
}
</style>
