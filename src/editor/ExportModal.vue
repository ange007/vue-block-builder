<template>
  <component
    :is="ui.modal"
    v-if="isShow"
    v-model="isShow"
    data-pb-scope="chrome"
    size="xl"
    :title="$t('page-builder.editor.export.title')"
    :ok-only="true"
    :ok-title="$t('page-builder.editor.export.close')"
    @ok="onClose"
  >
    <div class="pb-export__tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        :class="['pb-export__tab', { 'is-active': activeTab === tab.key }]"
        @click.stop="activeTab = tab.key"
      >
        {{ $t(tab.labelKey) }}
      </button>
    </div>

    <div class="pb-export__toolbar">
      <button
        type="button"
        class="pb-export__action"
        :title="$t('page-builder.editor.export.copy')"
        @click.stop="onCopy"
      >
        <component :is="ui.icon" icon="clipboard" />
        {{ copied ? $t('page-builder.editor.export.copied') : $t('page-builder.editor.export.copy') }}
      </button>
      <button
        type="button"
        class="pb-export__action"
        :title="$t('page-builder.editor.export.download')"
        @click.stop="onDownload"
      >
        <component :is="ui.icon" icon="download" />
        {{ $t('page-builder.editor.export.download') }}
      </button>
    </div>

    <pre class="pb-export__pre"><code>{{ activeContent }}</code></pre>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useExporter, type ExportResult } from '../composables/useExporter';

const TABS = [
  { key: 'schema', labelKey: 'page-builder.editor.export.tab-schema', ext: 'json', mime: 'application/json' },
  { key: 'html', labelKey: 'page-builder.editor.export.tab-html', ext: 'html', mime: 'text/html' },
  { key: 'css', labelKey: 'page-builder.editor.export.tab-css', ext: 'css', mime: 'text/css' }
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default defineComponent({
  name: 'PbExportModal',

  props: {
    getStructure: {
      type: Function,
      default: () => () => []
    }
  },

  setup() {
    const ui = useUIAdapter().components;
    const exporter = useExporter();

    return { ui, exporter };
  },

  data() {
    return {
      activeTab: 'schema' as TabKey,
      copied: false,
      cached: { schema: '', html: '', css: '' } as ExportResult
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.exportModal.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showExportModal();
        } else {
          this.pageBuilderStore.hideExportModal();
        }
      }
    },

    tabs(): typeof TABS {
      return TABS;
    },

    activeContent(): string {
      return this.cached[this.activeTab] ?? '';
    }
  },

  watch: {
    isShow: {
      immediate: true,
      handler(open: boolean) {
        if (open) {
          // Recompute on each open so we capture the latest canvas state.
          this.cached = (this as any).exporter.exportPage(
            (this as any).getStructure,
            (this as any).pageBuilderStore.brandKit ?? null
          );
          this.copied = false;
        }
      }
    }
  },

  methods: {
    onClose(): void {
      this.pageBuilderStore.hideExportModal();
    },

    onCopy(): void {
      const text = this.activeContent;

      if (!text || typeof navigator === 'undefined' || !navigator.clipboard) {
        return;
      }

      navigator.clipboard.writeText(text).then(() => {
        this.copied = true;
        setTimeout(() => {
          this.copied = false;
        }, 1500);
      });
    },

    onDownload(): void {
      const tab = TABS.find(t => t.key === this.activeTab);

      if (!tab || typeof document === 'undefined') {
        return;
      }

      const blob = new Blob([this.activeContent], { type: tab.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');

      a.href = url;
      a.download = `page-export.${tab.ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }
});
</script>

<style scoped lang="scss">
.pb-export__tabs {
  display: flex;
  gap: var(--pb-spacing-xs, 0.25rem);
  border-bottom: 1px solid var(--pb-color-border, #d0d4dc);
  margin-bottom: var(--pb-spacing-md, 0.5rem);
}

.pb-export__tab {
  background: none;
  border: 0;
  border-bottom: 2px solid transparent;
  padding: var(--pb-spacing-sm, 0.375rem) var(--pb-spacing-md, 0.5rem);
  cursor: pointer;
  color: var(--pb-color-fg-muted, #6b7280);
  font-size: var(--pb-font-size-md, 0.875rem);

  &:hover {
    color: var(--pb-color-fg, #111827);
  }

  &.is-active {
    color: var(--pb-color-primary, #0d6efd);
    border-bottom-color: var(--pb-color-primary, #0d6efd);
  }
}

.pb-export__toolbar {
  display: flex;
  gap: var(--pb-spacing-sm, 0.375rem);
  margin-bottom: var(--pb-spacing-sm, 0.375rem);
}

.pb-export__action {
  display: inline-flex;
  align-items: center;
  gap: var(--pb-spacing-xs, 0.25rem);
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-md, 0.5rem);
  background: var(--pb-color-bg-soft, #f3f4f6);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  cursor: pointer;
  font-size: 0.85em;
  color: var(--pb-color-fg, #111827);

  &:hover {
    background: var(--pb-color-bg, #fff);
  }
}

.pb-export__pre {
  max-height: 60vh;
  overflow: auto;
  padding: var(--pb-spacing-md, 0.5rem);
  background: var(--pb-color-bg-soft, #f8f9fa);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  font-size: 0.78em;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
}
</style>
