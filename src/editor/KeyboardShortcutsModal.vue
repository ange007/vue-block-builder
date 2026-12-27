<template>
  <component
    :is="ui.modal"
    v-model="isShow"
    data-pb-scope="chrome"
    :title="$t('page-builder.editor.help.title')"
    :ok-only="true"
    :ok-title="$t('page-builder.editor.help.close')"
    @ok="onClose"
  >
    <div v-for="section in sections" :key="section.titleKey" class="pb-shortcuts-section">
      <h6 class="pb-shortcuts-section__title">
        {{ $t(section.titleKey) }}
      </h6>
      <table class="pb-shortcuts-table">
        <tbody>
          <tr v-for="row in section.rows" :key="row.actionKey">
            <td class="pb-shortcuts-table__keys">
              <span v-for="(combo, i) in row.combos" :key="i" class="pb-shortcuts-combo">
                <span v-if="i > 0" class="pb-shortcuts-or">
                  {{ $t('page-builder.editor.help.or') }}
                </span>
                <kbd class="pb-shortcuts-kbd">{{ combo }}</kbd>
              </span>
            </td>
            <td class="pb-shortcuts-table__action">
              {{ $t(row.actionKey) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';

interface ShortcutRow {
  combos: string[];
  actionKey: string;
}

interface ShortcutSection {
  titleKey: string;
  rows: ShortcutRow[];
}

// Mirrors the handlers `useKeyboardShortcuts.ts` binds, grouped for scanability.
const SHORTCUTS: ShortcutSection[] = [
  {
    titleKey: 'page-builder.editor.help.section-general',
    rows: [
      { combos: ['?'], actionKey: 'page-builder.editor.help.action-help' },
      { combos: ['Esc'], actionKey: 'page-builder.editor.help.action-deselect' },
      { combos: ['Del', 'Backspace'], actionKey: 'page-builder.editor.help.action-delete' }
    ]
  },
  {
    titleKey: 'page-builder.editor.help.section-movement',
    rows: [
      { combos: ['↑'], actionKey: 'page-builder.editor.help.action-move-up' },
      { combos: ['↓'], actionKey: 'page-builder.editor.help.action-move-down' }
    ]
  },
  {
    titleKey: 'page-builder.editor.help.section-history',
    rows: [
      { combos: ['Ctrl+Z'], actionKey: 'page-builder.toolbar.undo' },
      { combos: ['Ctrl+Shift+Z', 'Ctrl+Y'], actionKey: 'page-builder.toolbar.redo' }
    ]
  },
  {
    titleKey: 'page-builder.editor.help.section-clipboard',
    rows: [
      { combos: ['Ctrl+C'], actionKey: 'page-builder.editor.copy' },
      { combos: ['Ctrl+X'], actionKey: 'page-builder.editor.cut' },
      { combos: ['Ctrl+V'], actionKey: 'page-builder.editor.paste' }
    ]
  },
  {
    titleKey: 'page-builder.editor.help.section-selection',
    rows: [{ combos: ['Ctrl+D'], actionKey: 'page-builder.editor.duplicate' }]
  },
  {
    titleKey: 'page-builder.editor.help.section-editor',
    rows: [
      { combos: ['Ctrl+S'], actionKey: 'page-builder.toolbar.save' },
      { combos: ['Ctrl+K'], actionKey: 'page-builder.editor.help.action-command-palette' }
    ]
  }
];

export default defineComponent({
  name: 'PbKeyboardShortcutsModal',

  setup() {
    const ui = useUIAdapter().components;

    return { ui };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.shortcutsHelp.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showShortcutsHelp();
        } else {
          this.pageBuilderStore.hideShortcutsHelp();
        }
      }
    },

    sections(): ShortcutSection[] {
      return SHORTCUTS;
    }
  },

  methods: {
    onClose(): void {
      this.pageBuilderStore.hideShortcutsHelp();
    }
  }
});
</script>

<style scoped lang="scss">
.pb-shortcuts-section {
  margin-bottom: var(--pb-spacing-lg, 1rem);

  &:last-child {
    margin-bottom: 0;
  }
}

.pb-shortcuts-section__title {
  margin: 0 0 var(--pb-spacing-sm, 0.375rem);
  font-size: var(--pb-font-size-md, 0.875rem);
  font-weight: 600;
  color: var(--pb-color-fg-muted, #6b7280);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.pb-shortcuts-table {
  width: 100%;
  border-collapse: collapse;

  td {
    padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.375rem);
    vertical-align: middle;
  }
}

.pb-shortcuts-table__keys {
  width: 40%;
  white-space: nowrap;
}

.pb-shortcuts-kbd {
  display: inline-block;
  padding: 0.15rem 0.4rem;
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  font-size: 0.8em;
  color: var(--pb-color-fg, #111827);
  background: var(--pb-color-bg-soft, #f3f4f6);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-bottom-width: 2px;
  border-radius: var(--pb-radius-sm, 4px);

  & + & {
    margin-left: 0.25rem;
  }
}

.pb-shortcuts-or {
  margin-left: 0.4rem;
  color: var(--pb-color-fg-muted, #6b7280);
  font-size: 0.85em;
}
</style>
