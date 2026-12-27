<template>
  <component
    :is="ui.modal"
    v-if="isShow"
    v-model="isShow"
    data-pb-scope="chrome"
    size="xl"
    :title="$t('page-builder.editor.import.title')"
    :ok-title="$t('page-builder.editor.import.apply')"
    :cancel-title="$t('page-builder.editor.import.cancel')"
    :ok-disabled="!isValid"
    @ok="onApply"
    @cancel="onClose"
  >
    <p class="pb-import__hint">{{ $t('page-builder.editor.import.hint') }}</p>

    <div class="pb-import__mode">
      <label>
        <input v-model="mode" type="radio" value="append" />
        {{ $t('page-builder.editor.import.mode-append') }}
      </label>
      <label>
        <input v-model="mode" type="radio" value="replace" />
        {{ $t('page-builder.editor.import.mode-replace') }}
      </label>
    </div>

    <textarea
      v-model="raw"
      class="pb-import__textarea"
      :placeholder="placeholder"
      spellcheck="false"
      @input="onInput"
    ></textarea>

    <div v-if="error" class="pb-import__error">
      {{ error }}
    </div>
    <div v-else-if="isValid" class="pb-import__ok">
      {{ $t('page-builder.editor.import.valid', { n: parsedCount }) }}
    </div>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';

const noop = (): void => undefined;

export default defineComponent({
  name: 'PbImportModal',

  props: {
    apply: {
      // A modal opened without a handler closes quietly instead of throwing.
      type: Function,
      default: (): (() => void) => noop
    }
  },

  setup() {
    const ui = useUIAdapter().components;

    return { ui };
  },

  data() {
    return {
      raw: '',
      mode: 'append' as 'append' | 'replace',
      error: '',
      parsed: [] as any[]
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.importModal.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showImportModal();
        } else {
          this.pageBuilderStore.hideImportModal();
        }
      }
    },

    isValid(): boolean {
      return !this.error && this.parsed.length > 0;
    },

    parsedCount(): number {
      return this.parsed.length;
    },

    placeholder(): string {
      return '[\n  {\n    "identifier": "hero",\n    "data": { "main": { "title": "Welcome" } },\n    "items": []\n  }\n]';
    }
  },

  watch: {
    isShow(open: boolean): void {
      if (open) {
        this.raw = '';
        this.error = '';
        this.parsed = [];
        this.mode = 'append';
      }
    }
  },

  methods: {
    onInput(): void {
      this.validate();
    },

    validate(): void {
      const text = (this.raw || '').trim();

      if (!text) {
        this.error = '';
        this.parsed = [];

        return;
      }

      try {
        const json = JSON.parse(text);

        if (!Array.isArray(json)) {
          this.error = this.$t('page-builder.editor.import.error-not-array') as string;
          this.parsed = [];

          return;
        }

        for (const item of json) {
          if (!item || typeof item !== 'object' || typeof item.identifier !== 'string') {
            this.error = this.$t('page-builder.editor.import.error-bad-shape') as string;
            this.parsed = [];

            return;
          }
        }

        this.error = '';
        this.parsed = json;
      } catch (e: any) {
        this.error = (this.$t('page-builder.editor.import.error-json') as string) + ': ' + (e.message || String(e));
        this.parsed = [];
      }
    },

    onApply(): void {
      if (!this.isValid) {
        return;
      }

      (this as any).apply(this.parsed, this.mode);
      this.pageBuilderStore.hideImportModal();
    },

    onClose(): void {
      this.pageBuilderStore.hideImportModal();
    }
  }
});
</script>

<style scoped lang="scss">
.pb-import__hint {
  color: var(--pb-color-fg-muted, #6b7280);
  font-size: 0.85em;
  margin: 0 0 var(--pb-spacing-sm, 0.375rem);
}

.pb-import__mode {
  display: flex;
  gap: var(--pb-spacing-md, 0.5rem);
  margin-bottom: var(--pb-spacing-sm, 0.375rem);
  font-size: 0.9em;

  label {
    display: inline-flex;
    align-items: center;
    gap: var(--pb-spacing-xs, 0.25rem);
    cursor: pointer;
  }
}

.pb-import__textarea {
  width: 100%;
  min-height: 320px;
  padding: var(--pb-spacing-sm, 0.375rem);
  background: var(--pb-color-bg-soft, #f8f9fa);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  font-size: 0.85em;
  resize: vertical;
}

.pb-import__error {
  margin-top: var(--pb-spacing-sm, 0.375rem);
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.375rem);
  background: #fee2e2;
  color: #991b1b;
  border-radius: var(--pb-radius-sm, 4px);
  font-size: 0.85em;
}

.pb-import__ok {
  margin-top: var(--pb-spacing-sm, 0.375rem);
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.375rem);
  background: #d1fae5;
  color: #065f46;
  border-radius: var(--pb-radius-sm, 4px);
  font-size: 0.85em;
}
</style>
