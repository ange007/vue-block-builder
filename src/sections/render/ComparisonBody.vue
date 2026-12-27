<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="columns.length && rows.length"
      :class="sectionClasses('comparison')"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="container" v-bind="containerProps">
        <div v-if="title || subtitle" class="pb-section-header pb-text-center pb-mb-4">
          <section-title v-if="title" :html="safeHtml(title)" :tag="getData('main.title-tag', 'h2')" />
          <div v-if="subtitle" class="pb-section-subtitle" v-html="safeHtml(subtitle)"></div>
        </div>
        <!-- Narrow screens scroll the table sideways; the shadow at the edge of the box is the visible cue. -->
        <div class="pb-comparison pb-scroll-cue" role="region" tabindex="0" :aria-label="regionLabel">
          <table class="pb-comparison__table">
            <caption v-if="regionLabel" class="pb-ds-sr">
              {{
                regionLabel
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col" class="pb-comparison__corner">{{ criteriaHeader }}</th>
                <th
                  v-for="column in columns"
                  :key="column.index"
                  scope="col"
                  :class="['pb-comparison__col', { 'pb-comparison__col--highlight': column.highlight }]"
                >
                  <span v-if="column.highlight" class="pb-comparison__badge">{{ highlightLabel }}</span>
                  <span class="pb-comparison__name">{{ column.title }}</span>
                  <span v-if="column.note" class="pb-comparison__note">{{ column.note }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
                <th scope="row" class="pb-comparison__criterion">{{ row.criterion }}</th>
                <td
                  v-for="(cell, cellIndex) in row.cells"
                  :key="cellIndex"
                  :class="[
                    'pb-comparison__cell',
                    `pb-comparison__cell--${cell.kind}`,
                    { 'pb-comparison__cell--highlight': columns[cellIndex].highlight }
                  ]"
                >
                  <template v-if="cell.kind === 'text'">{{ cell.text }}</template>
                  <template v-else>
                    <span aria-hidden="true">{{ marks[cell.kind] }}</span>
                    <span class="pb-ds-sr">{{ labels[cell.kind] }}</span>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </component>
    </section>
    <p v-else-if="editorMode" class="pb-data-empty">{{ emptyHint }}</p>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { blockProps } from '../../composables/useBlock';
import { useDataSection } from '../../composables/useDataSection';
import {
  normalizeComparisonColumns,
  normalizeComparisonRows,
  wordFor,
  type IComparisonColumn,
  type IComparisonRow
} from '../../utils/dataSections';
import SectionTitle from './SectionTitle.vue';

export default defineComponent({
  name: 'PbComparisonBody',
  components: { SectionTitle },
  props: { ...blockProps, kit: { type: String as PropType<'bootstrap' | 'native' | 'tailwind'>, default: 'native' } },
  setup(props) {
    return { ...useDataSection(props, props.kit), marks: { yes: '✓', no: '✗', none: '–' } as Record<string, string> };
  },
  computed: {
    title(): string {
      return String(this.getMultiLangData('main.title', '') || '');
    },
    subtitle(): string {
      return String(this.getMultiLangData('main.subtitle', '') || '');
    },
    regionLabel(): string {
      return this.title.replace(/<[^>]*>/g, '').trim();
    },
    columns(): IComparisonColumn[] {
      return normalizeComparisonColumns(this.getData('main.columns', []), this.ctx());
    },
    rows(): IComparisonRow[] {
      return normalizeComparisonRows(this.getData('main.rows', []), this.columns, this.ctx());
    },
    criteriaHeader(): string {
      return String(this.getMultiLangData('main.criteria-header', '') || '');
    },
    highlightLabel(): string {
      return String(this.getMultiLangData('main.highlight-label', '') || '') || wordFor('recommended', this.ctx());
    },
    labels(): Record<string, string> {
      const own = (key: string): string => String(this.getMultiLangData(`main.${key}-label`, '') || '').trim();

      return {
        yes: own('yes') || wordFor('yes', this.ctx()),
        no: own('no') || wordFor('no', this.ctx()),
        none: own('none') || wordFor('none', this.ctx())
      };
    },
    emptyHint(): string {
      return (this as any).$t?.('page-builder.sections.comparison.empty') ?? '';
    }
  }
});
</script>
