<template>
  <pb-element :id="id" :element="element">
    <section v-if="showSection" :class="sectionClasses('table')" v-bind="readAttrs()" :style="readStyles()">
      <component :is="container" v-bind="containerProps">
        <div v-if="title || subtitle" class="pb-section-header pb-text-center pb-mb-4">
          <section-title v-if="title" :html="safeHtml(title)" :tag="getData('main.title-tag', 'h2')" />
          <div v-if="subtitle" class="pb-section-subtitle" v-html="safeHtml(subtitle)"></div>
        </div>
        <!-- The wrapper scrolls sideways on a narrow screen (the edge shadow is the cue) and, with a sticky header,
             scrolls vertically too, so the header sticks to the wrapper. -->
        <div
          v-if="columns.length && rows.length && dataList.showList"
          :class="['pb-table-wrap', 'pb-scroll-cue', { 'pb-table-wrap--sticky': sticky }]"
          v-bind="dataList.listAttrs"
          role="region"
          tabindex="0"
          :aria-label="captionText"
        >
          <table :class="['pb-table', { 'pb-table--striped': striped }]">
            <caption v-if="captionText" :class="caption ? 'pb-table__caption' : 'pb-ds-sr'">
              {{
                captionText
              }}
            </caption>
            <thead>
              <tr>
                <th v-for="column in columns" :key="column.key" scope="col" :class="`pb-table__cell--${column.align}`">
                  {{ column.header || column.key }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
                <template v-for="(column, columnIndex) in columns" :key="column.key">
                  <component
                    :is="rowHeader && columnIndex === 0 ? 'th' : 'td'"
                    :scope="rowHeader && columnIndex === 0 ? 'row' : undefined"
                    :class="`pb-table__cell--${column.align}`"
                  >
                    <a v-if="row[column.key].kind === 'link'" v-bind="linkAttrs(row[column.key].url)">{{
                      row[column.key].text
                    }}</a>
                    <template v-else>{{ row[column.key].text }}</template>
                  </component>
                </template>
              </tr>
            </tbody>
          </table>
        </div>
        <pb-data-list-state :list="dataList" />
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
  formatCell,
  normalizeTableColumns,
  normalizeTableRows,
  type ITableCell,
  type ITableColumn
} from '../../utils/dataSections';
import SectionTitle from './SectionTitle.vue';

export default defineComponent({
  name: 'PbTableBody',
  components: { SectionTitle },
  props: { ...blockProps, kit: { type: String as PropType<'bootstrap' | 'native' | 'tailwind'>, default: 'native' } },
  setup(props) {
    return { ...useDataSection(props, props.kit) };
  },
  computed: {
    title(): string {
      return String(this.getMultiLangData('main.title', '') || '');
    },
    subtitle(): string {
      return String(this.getMultiLangData('main.subtitle', '') || '');
    },
    caption(): string {
      return String(this.getMultiLangData('main.caption', '') || '').trim();
    },
    captionText(): string {
      return this.caption || this.title.replace(/<[^>]*>/g, '').trim();
    },
    striped(): boolean {
      return !!this.getData('main.striped', false);
    },
    sticky(): boolean {
      return !!this.getData('main.sticky-header', false);
    },
    rowHeader(): boolean {
      return this.getData('main.row-header', true) !== false;
    },
    columns(): ITableColumn[] {
      return normalizeTableColumns(this.getData('main.columns', []), this.ctx());
    },
    rows(): Array<Record<string, ITableCell>> {
      const ctx = this.ctx();

      return normalizeTableRows(this.getData('main.rows', []), this.columns, ctx).map(row =>
        Object.fromEntries(this.columns.map(column => [column.key, formatCell(row[column.key], column, ctx)]))
      );
    },
    /** Something to draw: rows, or a data source (its loading, empty and error states are drawn too). */
    showSection(): boolean {
      return (
        !this.dataList.hideSection &&
        ((this.columns.length > 0 && this.rows.length > 0) || this.dataList.state !== 'idle')
      );
    },
    emptyHint(): string {
      return (this as any).$t?.('page-builder.sections.table.empty') ?? '';
    }
  }
});
</script>
