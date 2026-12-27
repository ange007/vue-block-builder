<template>
  <pb-element :id="id" :element="element">
    <section v-if="showSection" :class="sectionClasses('link-list')" v-bind="readAttrs()" :style="readStyles()">
      <component :is="container" v-bind="containerProps">
        <div v-if="title || subtitle" class="pb-section-header pb-text-center pb-mb-4">
          <div v-if="title" :id="headingId">
            <section-title :html="safeHtml(title)" :tag="getData('main.title-tag', 'h2')" />
          </div>
          <div v-if="subtitle" class="pb-section-subtitle" v-html="safeHtml(subtitle)"></div>
        </div>
        <component
          :is="title ? 'nav' : 'div'"
          v-if="links.length && dataList.showList"
          class="pb-link-list"
          :aria-labelledby="title ? headingId : undefined"
          v-bind="dataList.listAttrs"
        >
          <ul class="pb-link-list__items" :style="gridStyle">
            <li v-for="(item, index) in links" :key="index" class="pb-link-list__item">
              <a v-if="item.href" v-bind="linkAttrs(item.url)" class="pb-link-list__link">
                <i v-if="item.icon" :class="iconClass(item.icon)" aria-hidden="true"></i>
                <span class="pb-link-list__label">{{ item.label }}</span>
                <span v-if="item.badge" class="pb-link-list__badge">{{ item.badge }}</span>
              </a>
              <span v-else class="pb-link-list__link pb-link-list__link--plain">
                <i v-if="item.icon" :class="iconClass(item.icon)" aria-hidden="true"></i>
                <span class="pb-link-list__label">{{ item.label }}</span>
                <span v-if="item.badge" class="pb-link-list__badge">{{ item.badge }}</span>
              </span>
            </li>
          </ul>
          <p v-if="showAll" class="pb-link-list__more">
            <a v-bind="linkAttrs(showAll.url)" class="pb-link-list__all">{{ showAll.label }}</a>
          </p>
        </component>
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
import { iconClass } from '../../composables/useIcon';
import { normalizeLinkItems, resolveItemHref, wordFor, type ILinkItem } from '../../utils/dataSections';
import SectionTitle from './SectionTitle.vue';

export default defineComponent({
  name: 'PbLinkListBody',
  components: { SectionTitle },
  props: { ...blockProps, kit: { type: String as PropType<'bootstrap' | 'native' | 'tailwind'>, default: 'native' } },
  setup(props) {
    return { ...useDataSection(props, props.kit), iconClass };
  },
  computed: {
    headingId(): string {
      return `pb-link-list-${this.element.getId()}-title`;
    },
    title(): string {
      return String(this.getMultiLangData('main.title', '') || '');
    },
    subtitle(): string {
      return String(this.getMultiLangData('main.subtitle', '') || '');
    },
    links(): ILinkItem[] {
      return normalizeLinkItems(this.getData('main.items', []), this.ctx());
    },
    gridStyle(): Record<string, string> {
      const columns = Math.min(6, Math.max(2, parseInt(this.getData('main.columns', '3')) || 3));
      const gap = Number(this.getData('main.gap', 0)) || 0;

      return { '--pb-link-list-cols': String(columns), ...(gap ? { gap: `${gap}px` } : {}) };
    },
    showAll(): { url: string; label: string } | null {
      const url = String(this.getData('main.show-all-url', '') || '');

      if (!resolveItemHref(url, this.ctx())) {
        return null;
      }

      const label = String(this.getMultiLangData('main.show-all-label', '') || '').trim();

      return { url, label: label || wordFor('show-all', this.ctx()) };
    },
    /** Something to draw: links, or a data source (its loading, empty and error states are drawn too). */
    showSection(): boolean {
      return !this.dataList.hideSection && (this.links.length > 0 || this.dataList.state !== 'idle');
    },
    emptyHint(): string {
      return (this as any).$t?.('page-builder.sections.link-list.empty') ?? '';
    }
  }
});
</script>
