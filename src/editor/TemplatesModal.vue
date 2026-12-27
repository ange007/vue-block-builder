<template>
  <component
    :is="ui.modal"
    v-if="isShown"
    v-model="isShown"
    data-pb-scope="chrome"
    size="lg"
    :title="$t('page-builder.templates.menu')"
    :ok-title="$t('page-builder.templates.close')"
    ok-only
    @ok="templates.closeModal()"
  >
    <div v-if="templates.modal.pending" class="pb-template-confirm" data-test="pb-template-confirm">
      <p>
        {{ $t('page-builder.templates.confirm', { name: templates.nameOf(templates.modal.pending) }) }}
      </p>
      <button type="button" class="pb-btn pb-btn-primary" data-test="pb-template-replace" @click="onReplace">
        {{ $t('page-builder.templates.replace') }}
      </button>
      <button type="button" class="pb-btn" data-test="pb-template-keep" @click="templates.cancelPending()">
        {{ $t('page-builder.templates.keep') }}
      </button>
    </div>
    <pb-template-picker v-else @pick="onPick" />
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useUIAdapter } from '../composables/useUIAdapter';
import { usePageTemplates } from './usePageTemplates';
import TemplatePicker from './TemplatePicker.vue';

export default defineComponent({
  name: 'PbTemplatesModal',

  components: { 'pb-template-picker': TemplatePicker },

  setup() {
    return { ui: useUIAdapter().components, templates: usePageTemplates()! };
  },

  computed: {
    isShown: {
      get(): boolean {
        return this.templates.modal.open;
      },
      set(value: boolean) {
        if (!value) {
          this.templates.closeModal();
        }
      }
    }
  },

  methods: {
    onPick(template: any): void {
      if (this.templates.choose(template)) {
        this.templates.closeModal();
      }
    },

    onReplace(): void {
      this.templates.confirmPending();
    }
  }
});
</script>

<style scoped lang="scss">
.pb-template-confirm {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--pb-spacing-md, 0.5rem);
}
</style>
