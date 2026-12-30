<template>
  <component
    :is="ui.modal"
    ref="elements-modal"
    v-model="pageBuilderStore.insertModal.isShow"
    data-pb-scope="chrome"
    :title="t('page-builder.editor.add-modal-title')"
    size="xl"
    hide-footer
  >
    <div class="pb-insert-toolbar">
      <input
        v-model="search"
        type="search"
        class="form-control pb-insert-search"
        :placeholder="t('page-builder.editor.search-placeholder')"
      />
      <div class="pb-insert-view-toggle" role="group" :aria-label="t('page-builder.editor.view-mode')">
        <button
          type="button"
          :class="['pb-insert-view-btn', { 'is-active': viewMode === 'mini' }]"
          :title="t('page-builder.editor.view-mini')"
          @click="viewMode = 'mini'"
        >
          <component :is="ui.icon" icon="grid-3x3-gap" />
        </button>
        <button
          type="button"
          :class="['pb-insert-view-btn', { 'is-active': viewMode === 'full' }]"
          :title="t('page-builder.editor.view-full')"
          @click="viewMode = 'full'"
        >
          <component :is="ui.icon" icon="grid" />
        </button>
      </div>
    </div>

    <component :is="ui.tabs" v-model="currentTabId" class="pb-insert-tabs">
      <component :is="ui.tab" v-for="tab in tabs" :id="tabId(tab)" :key="tab.key" :title="tab.label">
        <div class="pb-insert-layout">
          <aside v-if="tab.subcategories.length > 1" class="pb-insert-sidebar">
            <ul class="pb-insert-cat-list">
              <li v-for="cat in tab.subcategories" :key="cat.key" class="pb-insert-cat-item">
                <button
                  type="button"
                  :class="['pb-insert-cat', { 'is-active': activeCategory === cat.key }]"
                  :aria-pressed="activeCategory === cat.key"
                  @click="activeCategory = cat.key"
                >
                  {{ cat.label }}
                  <span class="pb-insert-cat__count">{{ cat.count }}</span>
                </button>
              </li>
            </ul>
          </aside>

          <main class="pb-insert-main">
            <ul v-if="displayEntries(tab).length > 0" :class="['pb-insert-grid', `pb-insert-grid--${viewMode}`]">
              <li v-for="entry in displayEntries(tab)" :key="entry.key" class="pb-insert-grid__item">
                <component
                  :is="ui.link"
                  :class="[
                    'pb-insert-card',
                    `pb-insert-card--${viewMode}`,
                    { 'pb-insert-card--variant': !!entry.variant }
                  ]"
                  :title="trOrRaw(entry.description)"
                  :data-pb-id="entry.key"
                  @click.prevent="
                    () =>
                      tab.key === 'globals'
                        ? addGlobal(entry.item)
                        : tab.key === 'sections'
                          ? addSection(entry.item, entry.variant)
                          : addElement(entry.item, entry.variant)
                  "
                >
                  <div v-if="viewMode === 'full'" class="pb-insert-card__media">
                    <img v-if="entry.preview" :src="entry.preview" :alt="entry.title" class="pb-insert-card__preview" />
                    <div v-else class="pb-insert-card__icon pb-insert-card__icon--big">
                      <component :is="ui.icon" :icon="entry.icon" scale="2.5" />
                    </div>
                  </div>
                  <div v-else class="pb-insert-card__icon">
                    <component :is="ui.icon" :icon="entry.icon" scale="2" />
                  </div>
                  <div class="pb-insert-card__name">
                    {{ entry.title }}
                    <span v-if="entry.variant" class="pb-insert-card__variant-tag">
                      {{ trOrRaw(entry.variant.label) }}
                    </span>
                  </div>
                </component>
              </li>
            </ul>
            <div v-else class="pb-insert-empty">
              {{ t('page-builder.editor.search-no-results') }}
            </div>
          </main>
        </div>
      </component>
    </component>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import * as _ from 'lodash-es';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import usePageBuilder from '../usePageBuilder';
import { useUIAdapter } from '../composables/useUIAdapter';
import { IBaseElement, ISectionVariant } from '../core/interfaces';
import { SchemaElementList } from '../core/SchemaParser';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { useCatalogFilter } from '../composables/useCatalog';
import { deepFindById } from '../core/treeUtils';
import { getVariantsFor } from '../core/PluginRegistry';
import { useGlobalSectionsEditor } from './useGlobalSectionsEditor';
import { GLOBAL_SECTION } from '../utils/globalSections';
import { probeFor } from './insertProbes';

/** The host's global sections, offered next to the sections: choosing one inserts a reference to it. */
function globalsTabOf(
  types: string[],
  globals: any,
  catalog: any,
  t: (key: string, params?: any) => string
): any | null {
  const list: Array<{ key: string; name: string }> = globals?.list() ?? [];

  if (
    types.indexOf('sections') < 0 ||
    list.length === 0 ||
    (typeof catalog === 'function' && !catalog(GLOBAL_SECTION))
  ) {
    return null;
  }

  const items = list.map(({ key, name }) => ({
    getIdentifier: () => `global:${key}`,
    globalKey: key,
    getTitle: () => name,
    getDescription: () => t('page-builder.global-sections.insert-hint', { name }),
    getIcon: () => 'globe2',
    getCategory: () => 'global'
  }));

  return { key: 'globals', label: t('page-builder.global-sections.group'), items };
}

const classId = (cls: any): string => cls.getIdentifier?.() ?? cls._identifier;

const locksChildInsertion = (parent: any): boolean =>
  !!(parent && typeof parent.allowsManualChildInsertion === 'function' && !parent.allowsManualChildInsertion());

// Hero/Cta/Card lock manual insertion yet still accept leaf elements through their declared free slots.
const hasFreeSlotsWhileLocked = (parent: any): boolean =>
  locksChildInsertion(parent) &&
  typeof parent.getFreeContentSlots === 'function' &&
  parent.getFreeContentSlots().length > 0;

const filterByFreeSlots = (items: any[], parent: any): any[] => {
  const slotItems = (parent.getFreeContentSlots() as any[]).flatMap(slot => slot?.items ?? []);
  const accepted = new Set<string>(
    slotItems.filter(slotItem => slotItem?.identifier).map(slotItem => slotItem.identifier)
  );

  return items.filter(cls => accepted.has(classId(cls)));
};

export default defineComponent({
  name: 'PbInsertModal',

  props: {
    pageStructure: {
      type: SchemaElementList
    }
  },

  emits: ['update:page-structure'],

  setup() {
    const ui = useUIAdapter().components;
    const { t } = usePageBuilderI18n();

    const catalog = useCatalogFilter();

    return { ui, t, catalog, globals: useGlobalSectionsEditor() };
  },

  data() {
    let storedView: 'mini' | 'full' = 'mini';

    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem('pb-insert-view');

        if (v === 'full' || v === 'mini') {
          storedView = v;
        }
      }
    } catch (e) {
      /* SSR / privacy mode */
    }

    return {
      search: '',
      activeTabId: '',
      activeCategory: 'all',
      viewMode: storedView as 'mini' | 'full'
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    // bootstrap-vue-next marks a tab active by comparing ids. A tab without an explicit id gets one from
    // useId() inside a computed, which is undefined there, so a numeric v-model left every tab inactive.
    currentTabId: {
      get(): string {
        const known = this.tabs.some((tab: any) => this.tabId(tab) === this.activeTabId);

        return known ? this.activeTabId : this.tabs[0] ? this.tabId(this.tabs[0]) : '';
      },
      set(id: string) {
        this.activeTabId = id;
      }
    },

    tabs(): any[] {
      const raw = this.getTabs();

      return raw.map((tab: any) => {
        const counts = new Map<string, number>();

        for (const item of tab.items) {
          const cat = (item as any).getCategory?.() ?? 'other';

          counts.set(cat, (counts.get(cat) ?? 0) + 1);
        }

        // The host's globals are one flat list: no category sidebar.
        const subcategories =
          tab.key === 'globals'
            ? []
            : [
                { key: 'all', label: this.t('page-builder.editor.categories.all'), count: tab.items.length },
                ...[...counts.entries()].map(([key, count]) => ({
                  key,
                  label: this.categoryLabel(key),
                  count
                }))
              ];

        return { ...tab, subcategories };
      });
    }
  },

  watch: {
    'pageBuilderStore.insertModal.isShow'(v) {
      if (v) {
        this.search = '';
        this.activeCategory = 'all';
      }
    },
    viewMode(v) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('pb-insert-view', v);
        }
      } catch (e) {
        /* storage unavailable (privacy mode) */
      }
    }
  },

  methods: {
    tabId(tab: { key: string }): string {
      return `pb-insert-tab-${tab.key}`;
    },

    isOffered(cls: any): boolean {
      return typeof this.catalog !== 'function' || this.catalog(classId(cls));
    },

    categoryLabel(key: string): string {
      const known = ['marketing', 'content', 'social-proof', 'commerce', 'media', 'footer', 'other'];

      return known.indexOf(key) >= 0 ? this.t(`page-builder.editor.categories.${key}`) : key;
    },

    /**
     * Built-in variants carry i18n keys, host-registered ones plain text;
     * translating the latter would log missing-key warnings.
     */
    trOrRaw(s?: string): string {
      return s && s.startsWith('page-builder.') ? this.t(s) : (s ?? '');
    },

    getPreview(item: any): string | undefined {
      return item?.getPreview?.() ?? undefined;
    },

    displayEntries(tab: any): any[] {
      const entries: any[] = [];

      for (const item of this.filteredItems(tab)) {
        const id = item.getIdentifier();
        const icon = item.getIcon?.() ?? 'file-image';

        entries.push({
          key: id,
          item,
          title: item.getTitle(),
          description: item.getDescription?.() ?? '',
          preview: this.getPreview(item),
          icon
        });

        const variants: Record<string, ISectionVariant> = getVariantsFor(id);

        for (const [variantKey, variant] of Object.entries(variants)) {
          entries.push({
            key: `${id}:${variantKey}`,
            item,
            variant,
            title: item.getTitle(),
            description: variant.description ?? '',
            preview: variant.preview ?? this.getPreview(item),
            icon
          });
        }
      }

      return entries;
    },

    filteredItems(tab: any): any[] {
      const q = (this.search || '').toLowerCase().trim();

      return tab.items.filter((item: any) => {
        const cat = item.getCategory?.() ?? 'other';

        if (tab.key !== 'globals' && this.activeCategory !== 'all' && cat !== this.activeCategory) {
          return false;
        }

        if (!q) {
          return true;
        }

        const title = (item.getTitle?.() ?? '').toLowerCase();
        const desc = (item.getDescription?.() ?? '').toLowerCase();
        const kw = (item.getKeywords?.() ?? []).map((s: string) => s.toLowerCase());

        return title.includes(q) || desc.includes(q) || kw.some((k: string) => k.includes(q));
      });
    },

    /** `canBeInsertedInto` is an instance method, so a throwaway instance is needed to probe it. */
    instantiateForCheck(componentClass: any): IBaseElement | null {
      return probeFor(componentClass);
    },

    filterByParent(items: any[], parent: IBaseElement | null): any[] {
      if (!parent) {
        return items;
      }

      return items.filter(cls => {
        const probe = this.instantiateForCheck(cls);

        if (!probe) {
          return false;
        }

        if (typeof probe.canBeInsertedInto !== 'function') {
          return true;
        }

        return probe.canBeInsertedInto(parent);
      });
    },

    getTabs() {
      const { getElementComponents, getSectionComponents, getBlockComponents } = usePageBuilder();

      const types = this.pageBuilderStore.insertModal.types;
      // Root insertion ("Add Section" page-level button) is independent of selection;
      // child insertion ("Insert+" toolbar) needs parent context for filtering.
      const parent = this.pageBuilderStore.insertModal.atRoot ? null : this.getSelectedObject();
      const freeSlotParent = hasFreeSlotsWhileLocked(parent);

      if (locksChildInsertion(parent) && !freeSlotParent) {
        return [];
      }

      const byParent = (items: any[]) => (parent ? this.filterByParent(items, parent) : items);
      const sources: Record<string, () => any[]> = {
        elements: () =>
          freeSlotParent ? filterByFreeSlots(getElementComponents(), parent) : byParent(getElementComponents()),
        blocks: () => byParent(getBlockComponents()),
        sections: () => getSectionComponents()
      };
      const tabs: any[] = [];

      for (const key of ['elements', 'blocks', 'sections']) {
        if (types.indexOf(key) < 0) {
          continue;
        }

        const items = sources[key]().filter((cls: any) => this.isOffered(cls));

        if (items.length > 0) {
          tabs.push({ key, label: this.t(`page-builder.editor.${key}`), items });
        }
      }

      const globalsTab = globalsTabOf(types, this.globals, this.catalog, this.t);

      if (globalsTab) {
        tabs.push(globalsTab);
      }

      return tabs;
    },

    getSelectedObject(): IBaseElement | null {
      const id = this.pageBuilderStore.selected.id;

      if (!id) {
        return null;
      }

      return deepFindById(this.pageStructure, id) as any;
    },

    /** Clone so repeated insertions never share nested object references. */
    variantSchema(variant?: ISectionVariant): any {
      return variant ? _.cloneDeep(variant.schema) : undefined;
    },

    addSection(item, variant?: ISectionVariant): void {
      if (!this.pageBuilderStore.can('insert', null)) {
        return;
      }

      const idx = this.pageBuilderStore.insertModal.atIndex;
      const schema = this.variantSchema(variant);

      if (typeof idx === 'number') {
        this.pageStructure.addByNameAt(idx, item.getIdentifier(), schema);
      } else {
        this.pageStructure.addByName(item.getIdentifier(), schema);
      }

      this.pageBuilderStore.commitHistory('structural');
      this.pageBuilderStore.hideAddModal();
    },

    addGlobal(item: { globalKey: string }): void {
      if (!this.pageBuilderStore.can('insert', null)) {
        return;
      }

      const idx = this.pageBuilderStore.insertModal.atIndex;

      if (this.globals?.insertReference(item.globalKey, idx)) {
        this.pageBuilderStore.hideAddModal();
      }
    },

    addElement(item, variant?: ISectionVariant): void {
      const target = this.pageBuilderStore.insertModal.atRoot ? null : this.getSelectedObject();

      if (!this.pageBuilderStore.can('insert', target)) {
        return;
      }

      const schema = this.variantSchema(variant);

      if (this.pageBuilderStore.insertModal.atRoot) {
        const idx = this.pageBuilderStore.insertModal.atIndex;

        if (typeof idx === 'number') {
          this.pageStructure.addByNameAt(idx, item.getIdentifier(), schema);
        } else {
          this.pageStructure.addByName(item.getIdentifier(), schema);
        }

        this.pageBuilderStore.commitHistory('structural');
        this.pageBuilderStore.hideAddModal();

        return;
      }

      if (!this.pageBuilderStore.isSelected) {
        return;
      }

      const elementObject = this.getSelectedObject();

      if (!elementObject || !elementObject.canBeInserted()) {
        return;
      }

      // Locked composed sections still accept leaf elements through their free slots.
      const hasFreeSlots =
        typeof elementObject.getFreeContentSlots === 'function' && elementObject.getFreeContentSlots().length > 0;

      if (
        typeof elementObject.allowsManualChildInsertion === 'function' &&
        !elementObject.allowsManualChildInsertion() &&
        !hasFreeSlots
      ) {
        return;
      }

      const probe = this.instantiateForCheck(item);

      if (probe && typeof probe.canBeInsertedInto === 'function' && !probe.canBeInsertedInto(elementObject)) {
        console.warn('[PB] Rejected insertion: child does not accept this parent type.');

        return;
      }

      elementObject.getItems().addByName(item.getIdentifier(), schema);
      this.pageBuilderStore.commitHistory('structural');
      this.pageBuilderStore.hideAddModal();
    }
  }
});
</script>

<style scoped lang="scss">
.pb-insert-toolbar {
  display: flex;
  gap: var(--pb-spacing-md, 0.5rem);
  align-items: center;
  padding: var(--pb-spacing-md, 0.5rem) 0;
}
.pb-insert-search {
  flex: 1;
}
.pb-insert-view-toggle {
  display: inline-flex;
  border: 1px solid var(--pb-color-border, #e5e7eb);
  border-radius: var(--pb-radius-md, 0.375rem);
  overflow: hidden;
}
.pb-insert-view-btn {
  background: var(--pb-color-bg, #fff);
  border: 0;
  padding: 6px 10px;
  cursor: pointer;
  color: var(--pb-color-muted, #6c757d);

  &.is-active {
    background: var(--pb-color-primary, #0d6efd);
    color: var(--pb-color-bg, #fff);
  }
  &:hover:not(.is-active) {
    background: rgba(13, 110, 253, 0.08);
  }
}
.pb-insert-tabs {
  margin-top: var(--pb-spacing-sm, 0.375rem);
}

.pb-insert-layout {
  display: grid;
  grid-template-columns: 180px 1fr;
  gap: var(--pb-spacing-lg, 1rem);
  min-height: 400px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.pb-insert-sidebar {
  border-right: 1px solid var(--pb-color-border, #e5e7eb);
  padding-right: var(--pb-spacing-md, 0.5rem);
  @media (max-width: 768px) {
    border-right: 0;
    border-bottom: 1px solid var(--pb-color-border, #e5e7eb);
    padding-right: 0;
    padding-bottom: var(--pb-spacing-md, 0.5rem);
  }
}
.pb-insert-cat-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.pb-insert-cat-item {
  list-style: none;
}
.pb-insert-cat {
  display: flex;
  align-items: center;
  width: 100%;
  border: 0;
  background: none;
  text-align: left;
  padding: var(--pb-spacing-sm, 0.375rem) var(--pb-spacing-md, 0.5rem);
  border-radius: var(--pb-radius-sm, 0.2rem);
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.75rem);
  color: var(--pb-color-fg, #212529);
  user-select: none;

  &:hover {
    background: rgba(13, 110, 253, 0.06);
  }
  &:focus-visible {
    outline: 2px solid var(--pb-color-primary, #0d6efd);
    outline-offset: -2px;
  }
  &.is-active {
    background: rgba(13, 110, 253, 0.12);
    color: var(--pb-color-primary, #0d6efd);
    font-weight: 500;
  }
}
.pb-insert-cat__count {
  margin-left: auto;
  font-size: 0.7rem;
  color: var(--pb-color-muted, #6c757d);
  background: var(--pb-color-bg, #fff);
  border-radius: 999px;
  padding: 0 6px;
  min-width: 18px;
  text-align: center;
}

.pb-insert-grid {
  display: grid;
  gap: var(--pb-spacing-md, 0.5rem);
  list-style: none;
  padding: 0;
  margin: 0;
}
.pb-insert-grid--mini {
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
}
.pb-insert-grid--full {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}

.pb-insert-card {
  display: block;
  text-decoration: none;
  color: inherit;
  text-align: center;
  border-radius: var(--pb-radius-md, 0.375rem);
  border: 1px solid var(--pb-color-border, #e5e7eb);
  overflow: hidden;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
  cursor: pointer;
  background: var(--pb-color-bg, #fff);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    border-color: var(--pb-color-primary, #0d6efd);
  }
}
.pb-insert-card--mini {
  padding: var(--pb-spacing-md, 0.5rem);

  .pb-insert-card__icon {
    padding: var(--pb-spacing-md, 0.5rem) 0;
  }
  .pb-insert-card__name {
    font-size: var(--pb-font-size-sm, 0.75rem);
  }
}
.pb-insert-card__media {
  aspect-ratio: 16 / 10;
  background: var(--pb-color-bg-soft, #f3f4f6);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.pb-insert-card__preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.pb-insert-card__icon {
  color: var(--pb-color-muted, #6c757d);
}
.pb-insert-card__icon--big {
  padding: var(--pb-spacing-xl, 1.5rem) 0;
}
.pb-insert-card__name {
  font-size: var(--pb-font-size-sm, 0.75rem);
  color: var(--pb-color-fg, #212529);
  padding: var(--pb-spacing-sm, 0.375rem);
}
.pb-insert-card__variant-tag {
  display: block;
  margin-top: 2px;
  font-size: 0.7rem;
  color: var(--pb-color-primary, #0d6efd);
  font-weight: 500;
}
.pb-insert-card--variant {
  border-style: dashed;
}
.pb-insert-card--full .pb-insert-card__name {
  border-top: 1px solid var(--pb-color-border, #e5e7eb);
}
.pb-insert-empty {
  padding: var(--pb-spacing-xl, 1.5rem);
  text-align: center;
  color: var(--pb-color-muted, #6c757d);
}
</style>
