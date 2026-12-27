<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-pricing-table-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="titleText || billingToggle" class="pb-text-center pb-mb-4 text-center">
          <h2 v-if="titleText" class="fw-bold" v-html="safeHtml(titleText)"></h2>
          <div v-if="billingToggle" class="btn-group mt-2" role="group">
            <button
              type="button"
              :class="['btn btn-sm', period === 'month' ? 'btn-primary' : 'btn-outline-primary']"
              @click="period = 'month'"
            >
              Month
            </button>
            <button
              type="button"
              :class="['btn btn-sm', period === 'year' ? 'btn-primary' : 'btn-outline-primary']"
              @click="period = 'year'"
            >
              Year <span class="badge bg-success ms-1">−20%</span>
            </button>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table align-middle bg-white rounded-4 overflow-hidden shadow-sm mb-0 pb-pricing-table">
            <thead>
              <tr>
                <th class="p-3 pb-pricing-table__feature-col" style="min-width: 200px"></th>
                <th
                  v-for="plan in plans"
                  :key="plan.index"
                  class="text-center p-3"
                  :class="plan.popular ? 'bg-primary-subtle' : ''"
                >
                  {{ plan.name }}
                  <span v-if="plan.popular" class="badge bg-primary ms-1">popular</span>
                  <div class="fw-normal text-muted small">
                    {{ plan.price }}{{ plan.price ? ' ' : '' }}{{ plan.period }}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in features" :key="i">
                <td class="p-3">{{ row.label }}</td>
                <td
                  v-for="plan in plans"
                  :key="plan.index"
                  class="text-center"
                  :class="plan.popular ? 'bg-primary-subtle fw-semibold' : ''"
                >
                  <i v-if="row.values[plan.index - 1].type === 'check'" class="bi bi-check-lg text-success"></i>
                  <i v-else-if="row.values[plan.index - 1].type === 'cross'" class="bi bi-x-lg text-danger"></i>
                  <template v-else>{{ row.values[plan.index - 1].text }}</template>
                </td>
              </tr>
              <tr>
                <td class="p-3"></td>
                <td
                  v-for="plan in plans"
                  :key="plan.index"
                  class="text-center p-3"
                  :class="plan.popular ? 'bg-primary-subtle' : ''"
                >
                  <a
                    v-if="plan.ctaText"
                    v-bind="linkAttrs(plan.ctaUrl || '#')"
                    :class="['btn btn-sm', plan.popular ? 'btn-primary pb-hover-lift' : 'btn-outline-primary']"
                    >{{ plan.ctaText }}</a
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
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
  name: 'PbPricingTableBootstrap',
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));
    const titleText = computed(() => block.getMultiLangData('main.title', ''));
    const billingToggle = computed(() => block.getData('main.billing-toggle', false));
    // Presentational only: there are no separate monthly/annual price fields.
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
