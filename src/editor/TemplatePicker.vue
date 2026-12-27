<template>
  <div v-if="visible" class="pb-template-picker" data-test="pb-template-picker" data-pb-scope="chrome">
    <div class="pb-template-picker__head">
      <p class="pb-template-picker__title">{{ $t('page-builder.templates.title') }}</p>
      <button
        v-if="dismissible"
        type="button"
        class="pb-template-picker__dismiss"
        data-test="pb-template-dismiss"
        :aria-label="$t('page-builder.templates.dismiss')"
        :title="$t('page-builder.templates.dismiss')"
        @click="dismissed = true"
      >
        &times;
      </button>
    </div>
    <ul class="pb-template-picker__grid">
      <li v-for="template in templates.list()" :key="template.id">
        <button
          type="button"
          class="pb-template-card"
          :data-pb-template="template.id"
          :disabled="!templates.canApply()"
          @click="pick(template)"
        >
          <img v-if="template.thumbnail" :src="template.thumbnail" alt="" class="pb-template-card__thumb" />
          <span v-else class="pb-template-card__thumb pb-template-card__thumb--blank" aria-hidden="true">
            <component :is="ui.icon" icon="layout-text-window" />
          </span>
          <span class="pb-template-card__name">{{ templates.nameOf(template) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useUIAdapter } from '../composables/useUIAdapter';
import { usePageTemplates } from './usePageTemplates';
import type { PageTemplate } from '../utils/globalSections';

export default defineComponent({
  name: 'PbTemplatePicker',

  props: {
    dismissible: { type: Boolean, default: false }
  },

  // Dismissible: the offer of an empty page. It applies the template itself, hides itself where the editor may not
  // insert (or has no templates) and stays away once closed. Otherwise it only reports the pick (the toolbar dialog).
  emits: ['pick'],

  setup() {
    return { ui: useUIAdapter().components, templates: usePageTemplates()! };
  },

  data() {
    return { dismissed: false };
  },

  computed: {
    visible(): boolean {
      return !this.dismissible || (!this.dismissed && this.templates.canApply() && this.templates.list().length > 0);
    }
  },

  methods: {
    pick(template: PageTemplate) {
      if (this.dismissible) {
        this.templates.apply(template);
      } else {
        this.$emit('pick', template);
      }
    }
  }
});
</script>

<style scoped lang="scss">
.pb-template-picker {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: var(--pb-spacing-lg, 1rem);
  text-align: start;
}
.pb-template-picker__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--pb-spacing-md, 0.5rem);
}
.pb-template-picker__title {
  margin: 0;
  font-weight: 600;
  color: var(--pb-color-fg, #212529);
}
.pb-template-picker__dismiss {
  appearance: none;
  border: 0;
  background: transparent;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  color: var(--pb-color-muted, #6c757d);
}
.pb-template-picker__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--pb-spacing-md, 0.5rem);
  list-style: none;
  margin: 0;
  padding: 0;
}
.pb-template-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  text-align: center;
  color: inherit;
  background: var(--pb-color-bg, #fff);
  border: 1px solid var(--pb-color-border, #e5e7eb);
  border-radius: var(--pb-radius-md, 0.375rem);

  &:hover:not(:disabled) {
    border-color: var(--pb-color-primary, #0d6efd);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  }
  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}
.pb-template-card__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 10;
  width: 100%;
  object-fit: cover;
  background: var(--pb-color-bg-soft, #f3f4f6);
  color: var(--pb-color-muted, #6c757d);
}
.pb-template-card__name {
  padding: var(--pb-spacing-sm, 0.375rem);
  font-size: var(--pb-font-size-sm, 0.8125rem);
}
</style>
