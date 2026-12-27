<template>
  <div class="pb-icon-browser">
    <input
      :value="search"
      type="text"
      class="form-control form-control-sm pb-icon-browser__search"
      :placeholder="placeholder || t('page-builder.icon-picker.search-placeholder')"
      :disabled="disabled"
      @input="onSearchInput"
    />

    <div class="pb-icon-browser__grid" role="listbox">
      <template v-if="search.trim() || !groups.length">
        <div class="pb-icon-browser__flat-cells">
          <button
            v-for="name in filteredIcons"
            :key="name"
            type="button"
            class="pb-icon-browser__cell"
            :class="{ 'is-active': isActive(name) }"
            :title="name"
            :disabled="disabled"
            @click="select(name)"
          >
            <i :class="previewClass(name)"></i>
            <span class="pb-icon-browser__cell-name">{{ name }}</span>
          </button>
        </div>
        <div v-if="!filteredIcons.length" class="pb-icon-browser__empty">
          {{ t('page-builder.icon-picker.no-match', { query: search }) }}
        </div>
      </template>

      <template v-else>
        <div v-for="group in groups" :key="group.label" class="pb-icon-browser__group">
          <div class="pb-icon-browser__group-label">{{ t(group.label) }}</div>
          <div class="pb-icon-browser__group-cells">
            <button
              v-for="name in group.icons"
              :key="name"
              type="button"
              class="pb-icon-browser__cell"
              :class="{ 'is-active': isActive(name) }"
              :title="name"
              :disabled="disabled"
              @click="select(name)"
            >
              <i :class="previewClass(name)"></i>
              <span class="pb-icon-browser__cell-name">{{ name }}</span>
            </button>
          </div>
        </div>
      </template>
    </div>

    <details class="pb-icon-browser__custom">
      <summary>{{ t('page-builder.icon-picker.custom-name') }}</summary>
      <input
        :value="selectedIcon || ''"
        type="text"
        class="form-control form-control-sm mt-1"
        :placeholder="t('page-builder.icon-picker.custom-name-placeholder')"
        :disabled="disabled"
        @change="onCustomChange"
      />
    </details>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed, type PropType } from 'vue';
import { ICON_GROUPS, ALL_ICONS, type IconGroup } from './iconList';
import { iconClass } from '../composables/useIcon';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';

/**
 * Shared search + groups + grid + custom-name UI used by the inline grid and the modal of
 * BuilderIconPickerPlugin.vue. `catalog`/`groups` default to the curated subset (`iconList.ts`); a full
 * `icons.catalog` replaces `catalog` and clears `groups`, so the full set is browsed via search.
 */
export default defineComponent({
  name: 'PbBuilderIconBrowser',
  props: {
    catalog: { type: Array as PropType<string[]>, default: () => ALL_ICONS },
    groups: { type: Array as PropType<IconGroup[]>, default: () => ICON_GROUPS },
    selectedIcon: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    disabled: { type: Boolean, default: false }
  },
  emits: ['select'],
  setup(props, { emit }) {
    const { t } = usePageBuilderI18n();
    const search = ref('');

    const filteredIcons = computed(() => {
      const q = search.value.trim().toLowerCase();

      if (!q) {
        return props.catalog;
      }

      return props.catalog.filter(name => name.includes(q));
    });

    function previewClass(name: string): string {
      return iconClass(name) || 'bi';
    }

    function isActive(name: string): boolean {
      return props.selectedIcon === name;
    }

    function select(name: string): void {
      emit('select', name);
    }

    function onSearchInput(e: Event): void {
      search.value = (e.target as HTMLInputElement).value;
    }

    function onCustomChange(e: Event): void {
      select((e.target as HTMLInputElement).value.trim());
    }

    return {
      t,
      search,
      filteredIcons,
      previewClass,
      isActive,
      select,
      onSearchInput,
      onCustomChange
    };
  }
});
</script>

<style scoped lang="scss">
.pb-icon-browser {
  display: flex;
  flex-direction: column;
  gap: var(--pb-spacing-xs, 0.375rem);
}
.pb-icon-browser__grid {
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.pb-icon-browser__group-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--pb-color-muted, rgba(0, 0, 0, 0.5));
  margin-bottom: 0.25rem;
}
.pb-icon-browser__group-cells,
.pb-icon-browser__flat-cells {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}
.pb-icon-browser__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.15rem;
  width: 64px;
  padding: 0.4rem 0.2rem;
  background: var(--pb-color-bg, #fff);
  color: var(--pb-color-fg, inherit);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.375rem;
  cursor: pointer;
  transition:
    border-color 0.12s ease,
    transform 0.12s ease;

  i {
    font-size: 1.1rem;
    line-height: 1;
  }

  &:hover {
    border-color: var(--bs-primary, #0d6efd);
    transform: translateY(-1px);
  }
  &.is-active {
    border-color: var(--bs-primary, #0d6efd);
    box-shadow: 0 0 0 2px var(--bs-primary, #0d6efd) inset;
    background: rgba(13, 110, 253, 0.06);
  }
  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}
.pb-icon-browser__cell-name {
  font-size: 0.6rem;
  color: var(--pb-color-muted, rgba(0, 0, 0, 0.55));
  max-width: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pb-icon-browser__empty {
  font-size: 0.8rem;
  color: var(--pb-color-muted, rgba(0, 0, 0, 0.5));
  padding: 0.5rem;
}
.pb-icon-browser__custom {
  font-size: 0.8rem;
  color: var(--pb-color-fg, inherit);
  summary {
    cursor: pointer;
    color: var(--pb-color-muted, rgba(0, 0, 0, 0.6));
  }
}
</style>
