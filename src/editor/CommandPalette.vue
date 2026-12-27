<template>
  <component
    :is="ui.modal"
    ref="palette-modal"
    v-model="pageBuilderStore.commandPalette.isShow"
    data-pb-scope="chrome"
    :title="t('page-builder.editor.command-palette-title')"
    size="md"
    hide-footer
    @shown="onShown"
  >
    <div class="pb-cmdk">
      <input
        ref="input"
        v-model="query"
        type="search"
        class="form-control pb-cmdk-search"
        :placeholder="t('page-builder.editor.command-palette-placeholder')"
        @keydown.down.prevent="moveActive(1)"
        @keydown.up.prevent="moveActive(-1)"
        @keydown.enter.prevent="runActive"
        @keydown.esc="close"
      />

      <ul v-if="flatItems.length > 0" class="pb-cmdk-list">
        <!-- The group carries no key; the items below carry their own. -->
        <template v-for="group in groups">
          <!-- eslint-disable-next-line vue/require-v-for-key -->
          <li v-if="group.items.length > 0" class="pb-cmdk-group-label">
            {{ group.label }}
          </li>
          <li
            v-for="item in group.items"
            :key="item.id"
            :class="['pb-cmdk-item', { 'is-active': item.id === activeId, 'is-disabled': item.disabled }]"
            @mouseenter="activeId = item.id"
            @click="!item.disabled && run(item)"
          >
            <component :is="ui.icon" v-if="item.icon" :icon="item.icon" class="pb-cmdk-item__icon" />
            <span class="pb-cmdk-item__label">{{ item.label }}</span>
            <kbd v-if="item.hint" class="pb-cmdk-item__hint">{{ item.hint }}</kbd>
          </li>
        </template>
      </ul>
      <div v-else class="pb-cmdk-empty">
        {{ t('page-builder.editor.search-no-results') }}
      </div>
    </div>
  </component>
</template>

<script lang="ts">
import { defineComponent, nextTick } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import usePageBuilder from '../usePageBuilder';
import { useUIAdapter } from '../composables/useUIAdapter';
import { SchemaElementList } from '../core/SchemaParser';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { useCatalogFilter } from '../composables/useCatalog';

/** Ctrl+K launcher: toolbar actions plus root-level section insertion in one searchable list. */
export default defineComponent({
  name: 'PbCommandPalette',

  props: {
    pageStructure: {
      type: SchemaElementList
    }
  },

  emits: ['update:page-structure', 'save'],

  setup() {
    const ui = useUIAdapter().components;
    const { t } = usePageBuilderI18n();

    const catalog = useCatalogFilter();

    return { ui, t, catalog };
  },

  data() {
    return {
      query: '',
      activeId: null as string | null
    };
  },

  computed: {
    /** @var pageBuilderStore */
    ...mapStores(usePageBuilderStore),

    groups(): Array<{ key: string; label: string; items: any[] }> {
      const q = (this.query || '').toLowerCase().trim();
      const store = this.pageBuilderStore;

      const matches = (label: string, keywords: string[] = []): boolean => {
        if (!q) {
          return true;
        }

        if (label.toLowerCase().includes(q)) {
          return true;
        }

        return keywords.some(k => k.toLowerCase().includes(q));
      };

      const actions: any[] = [
        {
          id: 'action-save',
          icon: 'save',
          label: this.t('page-builder.toolbar.save'),
          run: () => this.$emit('save')
        },
        {
          id: 'action-undo',
          icon: 'arrow-counterclockwise',
          label: this.t('page-builder.toolbar.undo'),
          disabled: !store.canUndo,
          run: () => store.undo()
        },
        {
          id: 'action-redo',
          icon: 'arrow-clockwise',
          label: this.t('page-builder.toolbar.redo'),
          disabled: !store.canRedo,
          run: () => store.redo()
        },
        {
          id: 'action-preview',
          icon: store.isPreviewMode ? 'eye-slash' : 'eye',
          label: this.t('page-builder.toolbar.preview'),
          run: () => store.togglePreviewMode()
        },
        {
          id: 'action-fullscreen',
          icon: store.isFullscreen ? 'fullscreen-exit' : 'arrows-fullscreen',
          label: this.t('page-builder.toolbar.fullscreen'),
          run: () => store.toggleFullscreen()
        },
        {
          id: 'action-layers',
          icon: 'layers',
          label: this.t('page-builder.toolbar.layers'),
          run: () => store.toggleLayersPanel()
        },
        {
          id: 'action-options',
          icon: 'gear',
          label: this.t('page-builder.toolbar.options'),
          run: () => store.showOptionsModal()
        },
        {
          id: 'action-rtl',
          icon: 'text-right',
          label: this.t('page-builder.toolbar.rtl'),
          run: () => store.toggleRtl()
        },
        {
          id: 'action-export',
          icon: 'box-arrow-up',
          label: this.t('page-builder.editor.export.title'),
          run: () => store.showExportModal()
        },
        {
          id: 'action-import',
          icon: 'box-arrow-in-down',
          label: this.t('page-builder.editor.import.title'),
          disabled: !store.can('insert', null),
          run: () => store.showImportModal()
        },
        {
          id: 'action-contrast',
          icon: 'droplet-half',
          label: this.t('page-builder.editor.contrast.title'),
          run: () => store.showContrastModal()
        },
        {
          id: 'action-focus-order',
          icon: 'universal-access',
          label: this.t('page-builder.editor.focus-order.title'),
          run: () => store.showFocusOrderModal()
        },
        {
          id: 'action-help',
          icon: 'question-circle',
          label: this.t('page-builder.editor.help.title'),
          run: () => store.showShortcutsHelp()
        }
      ];

      for (const device of ['desktop', 'tablet', 'mobile']) {
        actions.push({
          id: `action-device-${device}`,
          icon: device === 'desktop' ? 'display' : device === 'tablet' ? 'tablet' : 'phone',
          label: `${this.t('page-builder.device.label')}: ${this.t(`page-builder.device.${device}`)}`,
          disabled: store.activeDevice === device,
          run: () => store.setActiveDevice(device)
        });
      }

      for (const theme of store.availableThemes || []) {
        actions.push({
          id: `action-theme-${theme.id}`,
          icon: 'palette',
          label: `${this.t('page-builder.toolbar.theme-switcher')}: ${theme.name}`,
          disabled: store.activeThemeId === theme.id,
          run: () => store.setActiveTheme(theme.id)
        });
      }

      const insertItems: any[] = [];

      if (this.pageStructure && store.can('insert', null)) {
        const { getSectionComponents } = usePageBuilder();

        // TRegistrableBlock only declares getIdentifier(); getTitle/getIcon/getKeywords are static
        // members every registered class implements.
        for (const cls of getSectionComponents().filter((c: any) => this.catalog(c.getIdentifier?.())) as any[]) {
          const identifier = cls.getIdentifier?.();
          const title = cls.getTitle?.() ?? identifier;

          if (!identifier) {
            continue;
          }

          insertItems.push({
            id: `insert-${identifier}`,
            icon: cls.getIcon?.() ?? 'plus-square',
            label: `${this.t('page-builder.editor.sections')}: ${title}`,
            keywords: cls.getKeywords?.() ?? [],
            run: () => {
              if (!store.can('insert', null)) {
                return;
              }

              this.pageStructure.addByName(identifier);
              this.pageBuilderStore.commitHistory('structural');
            }
          });
        }
      }

      const hostItems = store.availableHostCommands().map((command: any) => ({
        id: `host-${command.id}`,
        icon: command.icon,
        label: command.label,
        hint: command.shortcut,
        run: () => store.runHostCommand(command.id)
      }));

      return [
        {
          key: 'actions',
          label: this.t('page-builder.editor.command-palette-group-actions'),
          items: actions.filter(item => matches(item.label, item.keywords))
        },
        {
          key: 'host',
          label: this.t('page-builder.editor.command-palette-group-host'),
          items: hostItems.filter(item => matches(item.label))
        },
        {
          key: 'insert',
          label: this.t('page-builder.editor.command-palette-group-insert'),
          items: insertItems.filter(item => matches(item.label, item.keywords))
        }
      ];
    },

    flatItems(): any[] {
      return this.groups.flatMap(g => g.items);
    }
  },

  watch: {
    'pageBuilderStore.commandPalette.isShow'(isShown) {
      if (isShown) {
        this.query = '';
        this.activeId = null;
      }
    },

    flatItems(items) {
      if (!items.some((i: any) => i.id === this.activeId)) {
        this.activeId = items.length > 0 ? items[0].id : null;
      }
    }
  },

  methods: {
    onShown() {
      nextTick(() => {
        (this.$refs.input as HTMLInputElement | undefined)?.focus();
      });
    },

    moveActive(delta: number): void {
      const items = this.flatItems;

      if (items.length === 0) {
        return;
      }

      const currentIndex = items.findIndex((i: any) => i.id === this.activeId);
      const nextIndex = (currentIndex + delta + items.length) % items.length;

      this.activeId = items[nextIndex].id;
    },

    run(item: any): void {
      if (item.disabled) {
        return;
      }

      item.run();
      this.close();
    },

    runActive(): void {
      const item = this.flatItems.find((i: any) => i.id === this.activeId);

      if (item) {
        this.run(item);
      }
    },

    close(): void {
      this.pageBuilderStore.hideCommandPalette();
    }
  }
});
</script>

<style scoped lang="scss">
.pb-cmdk-search {
  margin-bottom: var(--pb-spacing-md, 0.5rem);
}
.pb-cmdk-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 360px;
  overflow-y: auto;
}
.pb-cmdk-group-label {
  font-size: var(--pb-font-size-sm, 0.7rem);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--pb-color-muted, #6c757d);
  padding: var(--pb-spacing-sm, 0.375rem) var(--pb-spacing-sm, 0.375rem) 0.2rem;
}
.pb-cmdk-item {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-sm, 0.375rem);
  padding: var(--pb-spacing-sm, 0.375rem) var(--pb-spacing-md, 0.5rem);
  border-radius: var(--pb-radius-sm, 0.2rem);
  cursor: pointer;
  color: var(--pb-color-fg, #212529);

  &.is-active {
    background: rgba(13, 110, 253, 0.12);
    color: var(--pb-color-primary, #0d6efd);
  }
  &.is-disabled {
    opacity: 0.5;
    cursor: default;
  }
}
.pb-cmdk-item__icon {
  flex: 0 0 auto;
  color: var(--pb-color-muted, #6c757d);
}
.pb-cmdk-item__hint {
  margin-left: auto;
  font-size: var(--pb-font-size-xs, 0.7rem);
  color: var(--pb-color-muted, #6c757d);
  background: transparent;
}
.pb-cmdk-item__label {
  font-size: var(--pb-font-size-sm, 0.8125rem);
}
.pb-cmdk-empty {
  padding: var(--pb-spacing-xl, 1.5rem);
  text-align: center;
  color: var(--pb-color-muted, #6c757d);
}
</style>
