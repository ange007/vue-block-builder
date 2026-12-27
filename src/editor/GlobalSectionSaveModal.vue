<template>
  <component
    :is="ui.modal"
    v-if="isShown"
    v-model="isShown"
    data-pb-scope="chrome"
    :title="$t('page-builder.global-sections.save-title')"
    :ok-title="$t('page-builder.global-sections.save-ok')"
    :cancel-title="$t('page-builder.global-sections.save-cancel')"
    :ok-disabled="!canSubmit"
    no-close-on-backdrop
    @ok="onOk"
    @cancel="globals.cancelSave()"
  >
    <p class="pb-global-save__hint">{{ $t('page-builder.global-sections.save-hint') }}</p>
    <label class="pb-global-save__label">
      {{ $t('page-builder.global-sections.save-name') }}
      <input
        v-model="name"
        type="text"
        class="form-control pb-global-save__input"
        data-test="pb-global-save-name"
        @keydown.enter.prevent="onOk()"
      />
    </label>
    <p v-if="globals.save.error" class="pb-global-save__error" role="alert" data-test="pb-global-save-error">
      {{ globals.save.error }}
    </p>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useGlobalSectionsEditor } from './useGlobalSectionsEditor';

export default defineComponent({
  name: 'PbGlobalSectionSaveModal',

  setup() {
    return { ui: useUIAdapter().components, globals: useGlobalSectionsEditor()! };
  },

  computed: {
    isShown: {
      get(): boolean {
        return this.globals.save.elementId !== null;
      },
      set(value: boolean) {
        if (!value && !this.globals.save.busy) {
          this.globals.cancelSave();
        }
      }
    },

    name: {
      get(): string {
        return this.globals.save.name;
      },
      set(value: string) {
        this.globals.save.name = value;
      }
    },

    canSubmit(): boolean {
      return this.name.trim() !== '' && !this.globals.save.busy;
    }
  },

  methods: {
    onOk(event?: { preventDefault?: () => void }): void {
      // The modal stays open until the host has stored the section: a failure is shown in it.
      event?.preventDefault?.();

      if (this.canSubmit) {
        void this.globals.confirmSave(this.name.trim());
      }
    }
  }
});
</script>

<style scoped lang="scss">
.pb-global-save__label {
  display: block;
  width: 100%;
}
.pb-global-save__input {
  width: 100%;
  margin-top: var(--pb-spacing-xs, 0.25rem);
}
.pb-global-save__error {
  margin: var(--pb-spacing-md, 0.5rem) 0 0;
  color: var(--pb-color-danger, #dc3545);
}
</style>
