<template>
  <div class="pb-icon-picker-plugin">
    <div v-if="modelValue" class="pb-icon-picker-plugin__current">
      <span class="pb-icon-picker-plugin__current-preview">
        <i :class="previewClass(modelValue)"></i>
      </span>
      <span class="pb-icon-picker-plugin__current-name">{{ modelValue }}</span>
      <button type="button" class="pb-icon-picker-plugin__clear" :disabled="disabled" @click="select('')">
        &times;
      </button>
      <button v-if="hasModalBrowse" type="button" class="pb-icon-picker-plugin__browse-btn" @click="modalOpen = true">
        {{ hasInlineBrowse ? t('page-builder.image-plugin.expand') : t('page-builder.image-plugin.browse') }}
      </button>
    </div>
    <button
      v-else-if="hasModalBrowse"
      type="button"
      class="pb-icon-picker-plugin__browse-btn pb-icon-picker-plugin__browse-btn--full"
      :disabled="disabled"
      @click="modalOpen = true"
    >
      {{ t('page-builder.image-plugin.browse') }}
    </button>

    <builder-icon-browser
      v-if="hasInlineBrowse"
      :catalog="catalog"
      :groups="groups"
      :selected-icon="currentValue"
      :placeholder="placeholder"
      :disabled="disabled"
      @select="select"
    />

    <component
      :is="ui.modal"
      v-if="hasModalBrowse"
      v-model="modalOpen"
      data-pb-scope="chrome"
      :title="t('page-builder.image-plugin.browse')"
      :ok-title="t('page-builder.image-plugin.close')"
      :cancel-title="t('page-builder.image-plugin.close')"
      @ok="modalOpen = false"
    >
      <builder-icon-browser
        v-if="modalOpen"
        :catalog="catalog"
        :groups="groups"
        :selected-icon="currentValue"
        :placeholder="placeholder"
        :disabled="disabled"
        @select="onModalSelect"
      />
    </component>
  </div>
</template>

<script lang="ts">
import { defineComponent, inject, ref, computed, type PropType } from 'vue';
import { ICON_GROUPS, ALL_ICONS, type IconGroup } from './iconList';
import { iconClass } from '../composables/useIcon';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { useUIAdapter } from '../composables/useUIAdapter';
import BuilderIconBrowser from './BuilderIconBrowser.vue';
import type { BuilderIconConfig } from './config';

/** Config of the icon-picker plugin, injected via `pbBuilderIconConfig` (provided by Editor.vue from its `icons` prop). */
export type { BuilderIconConfig } from './config';

/**
 * Builder-scoped `icon-picker` plugin, registered by `initializeBuilderPlugins`. Stores a bare icon
 * identifier string, the shape blocks already save under `data.main.icon`. Inline and modal browsing
 * (`icons.mode`) share BuilderIconBrowser.vue.
 */
export default defineComponent({
  name: 'PbBuilderIconPickerPlugin',
  components: { BuilderIconBrowser },
  props: {
    modelValue: { type: String, default: '' },
    value: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    disabled: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'input', 'change'],
  setup(props, { emit }) {
    const { t } = usePageBuilderI18n();
    const ui = useUIAdapter().components;
    const iconConfig = inject<BuilderIconConfig | null>('pbBuilderIconConfig', null);

    const mode = iconConfig?.mode ?? 'both';
    const catalog = computed<string[]>(() => (iconConfig?.catalog?.length ? iconConfig.catalog : ALL_ICONS));
    const groups = computed<IconGroup[]>(() => (iconConfig?.catalog?.length ? [] : ICON_GROUPS));

    const hasInlineBrowse = mode === 'inline' || mode === 'both';
    const hasModalBrowse = mode === 'modal' || mode === 'both';

    const modalOpen = ref(false);

    const currentValue = computed(() => (props.modelValue ?? props.value ?? '') as string);

    function previewClass(name: string): string {
      return iconClass(name) || 'bi';
    }

    function select(name: string): void {
      emit('update:modelValue', name);
      emit('input', name);
      emit('change', name);
    }

    function onModalSelect(name: string): void {
      select(name);
      modalOpen.value = false;
    }

    return {
      t,
      ui,
      catalog,
      groups,
      hasInlineBrowse,
      hasModalBrowse,
      modalOpen,
      currentValue,
      previewClass,
      select,
      onModalSelect
    };
  }
});
</script>

<style scoped lang="scss">
.pb-icon-picker-plugin {
  display: flex;
  flex-direction: column;
  gap: var(--pb-spacing-xs, 0.375rem);
}
.pb-icon-picker-plugin__current {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.5rem;
  background: var(--pb-color-surface-2, #f8f9fa);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
}
.pb-icon-picker-plugin__current-preview {
  display: inline-flex;
  font-size: 1.25rem;
  line-height: 1;
  color: var(--bs-primary, #0d6efd);
}
.pb-icon-picker-plugin__current-name {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, monospace;
  font-size: 0.8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pb-icon-picker-plugin__clear {
  background: transparent;
  border: 1px solid var(--pb-color-border, rgba(0, 0, 0, 0.15));
  border-radius: 4px;
  width: 24px;
  height: 24px;
  line-height: 1;
  color: var(--pb-color-fg, inherit);
  cursor: pointer;
  flex-shrink: 0;
  &:hover {
    background: var(--pb-color-hover, rgba(0, 0, 0, 0.05));
  }
}
.pb-icon-picker-plugin__browse-btn {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 0 var(--pb-spacing-md, 0.75rem);
  height: 24px;
  background: var(--pb-color-surface-2, #f8f9fa);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.8rem);
  white-space: nowrap;

  &:hover {
    background: var(--pb-color-surface-3, #e9ecef);
  }

  &--full {
    width: 100%;
    height: 32px;
    justify-content: center;
  }
}
</style>
