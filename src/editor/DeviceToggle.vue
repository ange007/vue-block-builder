<template>
  <div class="pb-device-toggle" role="group" :aria-label="t('page-builder.device.label')">
    <button
      v-for="d in devices"
      :key="d.key"
      type="button"
      class="pb-device-toggle__btn"
      :class="{ 'pb-device-toggle__btn--active': store.activeDevice === d.key }"
      :aria-pressed="store.activeDevice === d.key ? 'true' : 'false'"
      :title="d.label"
      @click="store.setActiveDevice(d.key)"
    >
      {{ d.label }}
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import type { DeviceMode } from '../store/usePageBuilderStore';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';

export default defineComponent({
  name: 'PbDeviceToggle',

  setup() {
    const store = usePageBuilderStore();
    const { t } = usePageBuilderI18n();

    // Computed so the labels follow a language switch (`t` reads the reactive locale).
    const devices = computed(() => [
      { key: 'desktop' as DeviceMode, label: t('page-builder.device.desktop') },
      { key: 'tablet' as DeviceMode, label: t('page-builder.device.tablet') },
      { key: 'mobile' as DeviceMode, label: t('page-builder.device.mobile') }
    ]);

    return { store, devices, t };
  }
});
</script>

<style scoped lang="scss">
.pb-device-toggle {
  display: flex;
  align-items: center;
  gap: 0;
  border-radius: 0.25rem;
  background-color: var(--pb-color-bg-muted, #f8f9fa);
  padding: 0.125rem;
  flex-shrink: 0;
}

.pb-device-toggle__btn {
  flex: 1;
  min-width: 60px;
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.375rem);
  border: 1px solid var(--pb-color-border, #dee2e6);
  background-color: transparent;
  color: var(--pb-color-text, #212529);
  font-size: var(--pb-font-size-sm, 0.875rem);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  white-space: nowrap;

  &:hover:not(&--active) {
    background-color: var(--pb-color-bg, #ffffff);
    border-color: var(--pb-color-border-hover, #adb5bd);
  }

  &:focus {
    outline: 2px solid var(--pb-color-primary, #0d6efd);
    outline-offset: -2px;
  }

  &--active {
    background-color: var(--pb-color-primary, #0d6efd);
    color: #ffffff;
    border-color: var(--pb-color-primary, #0d6efd);
  }
}
</style>
