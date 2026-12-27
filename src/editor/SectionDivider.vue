<template>
  <div v-if="pageBuilderStore.can('insert', null)" class="pb-section-divider" :data-index="index">
    <button
      type="button"
      class="pb-section-divider__btn"
      :title="$t('page-builder.sections.actions.add')"
      :aria-label="$t('page-builder.sections.actions.add')"
      @click.stop="onClick"
    >
      <component :is="ui.icon" icon="plus" />
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';

export default defineComponent({
  name: 'PbSectionDivider',
  props: {
    index: { type: Number, required: true }
  },
  setup() {
    const ui = useUIAdapter().components;

    return { ui };
  },
  computed: {
    ...mapStores(usePageBuilderStore)
  },
  methods: {
    onClick() {
      this.pageBuilderStore.showAddModal(['sections'], {
        atRoot: true,
        atIndex: this.index
      });
    }
  }
});
</script>

<style scoped lang="scss">
.pb-section-divider {
  position: relative;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.2;
  transition: opacity 0.15s ease;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 1px;
    background: var(--pb-color-primary, #0d6efd);
    transform: scaleY(0);
    transform-origin: center;
    transition: transform 0.15s ease;
  }

  &:hover {
    opacity: 1;

    &::before {
      transform: scaleY(1);
    }
  }
}

.pb-section-divider__btn {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--pb-color-primary, #0d6efd);
  background: var(--pb-color-bg, #fff);
  color: var(--pb-color-primary, #0d6efd);
  cursor: pointer;
  padding: 0;

  &:hover {
    background: var(--pb-color-primary, #0d6efd);
    color: var(--pb-color-bg, #fff);
  }
}
</style>
