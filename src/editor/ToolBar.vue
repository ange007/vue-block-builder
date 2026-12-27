<template>
  <component :is="ui.card" class="pb-toolbar-card">
    <div class="pb-toolbar-zones">
      <!-- LEFT: page-level actions -->
      <div class="pb-toolbar-left">
        <slot name="toolbar-start" />
        <component :is="ui.buttonGroup">
          <component
            :is="ui.button"
            :title="$t('page-builder.toolbar.options')"
            :aria-label="$t('page-builder.toolbar.options')"
            @click.stop="pageBuilderStore.showOptionsModal()"
          >
            <component :is="ui.icon" icon="gear" />
          </component>
          <component
            :is="ui.button"
            v-if="pageBuilderStore.isFeatureEnabled('layers')"
            :variant="pageBuilderStore.layersPanel.isShow ? 'primary' : 'secondary'"
            :title="$t('page-builder.toolbar.layers')"
            :aria-label="$t('page-builder.toolbar.layers')"
            @click.stop="pageBuilderStore.toggleLayersPanel()"
          >
            <component :is="ui.icon" icon="layers" />
          </component>
        </component>

        <!-- More: wrapper provides dropdown anchor, button is in its own group -->
        <div class="pb-toolbar-more-group">
          <component :is="ui.buttonGroup">
            <component
              :is="ui.button"
              :title="$t('page-builder.toolbar.more')"
              :aria-label="$t('page-builder.toolbar.more')"
              @click.stop="showMore = !showMore"
            >
              <component :is="ui.icon" icon="three-dots-vertical" />
            </component>
          </component>
          <div v-show="showMore" class="pb-toolbar-more-menu" role="menu">
            <button
              type="button"
              class="pb-toolbar-more-item"
              role="menuitem"
              @click="
                pageBuilderStore.showShortcutsHelp();
                showMore = false;
              "
            >
              <component :is="ui.icon" icon="question-circle" />
              {{ $t('page-builder.editor.help.title') }}
            </button>
            <button
              v-if="templates && templates.canApply()"
              type="button"
              class="pb-toolbar-more-item"
              role="menuitem"
              data-test="pb-more-templates"
              @click="
                templates.openModal();
                showMore = false;
              "
            >
              <component :is="ui.icon" icon="layout-text-window" />
              {{ $t('page-builder.templates.menu') }}
            </button>
            <template v-if="pageBuilderStore.isFeatureEnabled('a11y')">
              <div class="pb-toolbar-more-divider" role="separator"></div>
              <button
                type="button"
                class="pb-toolbar-more-item"
                role="menuitem"
                @click="
                  pageBuilderStore.showContrastModal();
                  showMore = false;
                "
              >
                <component :is="ui.icon" icon="droplet-half" />
                {{ $t('page-builder.editor.contrast.title') }}
              </button>
              <button
                type="button"
                class="pb-toolbar-more-item"
                role="menuitem"
                @click="
                  pageBuilderStore.showFocusOrderModal();
                  showMore = false;
                "
              >
                <component :is="ui.icon" icon="universal-access" />
                {{ $t('page-builder.editor.focus-order.title') }}
              </button>
              <button
                type="button"
                class="pb-toolbar-more-item"
                role="menuitem"
                @click="
                  pageBuilderStore.showPageChecksModal();
                  showMore = false;
                "
              >
                <component :is="ui.icon" icon="check2-square" />
                {{ $t('page-builder.editor.page-checks.title') }}
              </button>
            </template>
            <template v-if="pageBuilderStore.isFeatureEnabled('export-import')">
              <div class="pb-toolbar-more-divider" role="separator"></div>
              <button
                v-if="pageBuilderStore.can('insert', null)"
                type="button"
                class="pb-toolbar-more-item"
                role="menuitem"
                @click="
                  pageBuilderStore.showImportModal();
                  showMore = false;
                "
              >
                <component :is="ui.icon" icon="box-arrow-in-down" />
                {{ $t('page-builder.editor.import.title') }}
              </button>
              <button
                type="button"
                class="pb-toolbar-more-item"
                role="menuitem"
                @click="
                  pageBuilderStore.showExportModal();
                  showMore = false;
                "
              >
                <component :is="ui.icon" icon="box-arrow-up" />
                {{ $t('page-builder.editor.export.title') }}
              </button>
            </template>
          </div>
        </div>

        <!-- Undo / Redo / History: wrapper provides dropdown anchor, group has only buttons -->
        <div v-if="pageBuilderStore.isFeatureEnabled('history')" class="pb-history-group">
          <component :is="ui.buttonGroup">
            <component
              :is="ui.button"
              :disabled="!pageBuilderStore.canUndo"
              :title="$t('page-builder.toolbar.undo')"
              :aria-label="$t('page-builder.toolbar.undo')"
              @click="pageBuilderStore.undo()"
            >
              <component :is="ui.icon" icon="arrow-counterclockwise" />
            </component>
            <component
              :is="ui.button"
              :disabled="!pageBuilderStore.canRedo"
              :title="$t('page-builder.toolbar.redo')"
              :aria-label="$t('page-builder.toolbar.redo')"
              @click="pageBuilderStore.redo()"
            >
              <component :is="ui.icon" icon="arrow-clockwise" />
            </component>
            <component
              :is="ui.button"
              :title="$t('page-builder.toolbar.history')"
              :aria-label="$t('page-builder.toolbar.history')"
              @click.stop="showHistory = !showHistory"
            >
              <component :is="ui.icon" icon="clock-history" />
            </component>
          </component>
          <pb-history-dropdown v-if="showHistory" class="pb-history-popover" @jumped="showHistory = false" />
        </div>

        <component :is="ui.buttonGroup">
          <component
            :is="ui.button"
            :variant="pageBuilderStore.isPreviewMode ? 'primary' : 'secondary'"
            :title="$t('page-builder.toolbar.preview')"
            :aria-label="$t('page-builder.toolbar.preview')"
            @click="pageBuilderStore.togglePreviewMode()"
          >
            <component :is="ui.icon" :icon="pageBuilderStore.isPreviewMode ? 'eye-slash' : 'eye'" />
          </component>
          <component
            :is="ui.button"
            :variant="pageBuilderStore.isFullscreen ? 'primary' : 'secondary'"
            :title="$t('page-builder.toolbar.fullscreen')"
            :aria-label="$t('page-builder.toolbar.fullscreen')"
            @click="pageBuilderStore.toggleFullscreen()"
          >
            <component :is="ui.icon" :icon="pageBuilderStore.isFullscreen ? 'fullscreen-exit' : 'arrows-fullscreen'" />
          </component>
          <!-- Theme switcher: hidden when 0/1 themes; toggle for 2; dropdown for 3+. -->
          <component
            :is="ui.button"
            v-if="pageBuilderStore.isFeatureEnabled('profiles') && themeMode === 'switch'"
            :variant="isAlternateTheme ? 'primary' : 'secondary'"
            :title="$t('page-builder.toolbar.theme-toggle')"
            :aria-label="$t('page-builder.toolbar.theme-toggle')"
            @click="onThemeToggle()"
          >
            <component :is="ui.icon" :icon="isAlternateTheme ? 'sun' : 'moon-stars'" />
          </component>
          <div
            v-else-if="pageBuilderStore.isFeatureEnabled('profiles') && themeMode === 'dropdown'"
            class="pb-toolbar-theme-group"
          >
            <component
              :is="ui.button"
              :title="$t('page-builder.toolbar.theme-switcher')"
              :aria-label="$t('page-builder.toolbar.theme-switcher')"
              :aria-expanded="showThemeMenu ? 'true' : 'false'"
              @click.stop="showThemeMenu = !showThemeMenu"
            >
              <component :is="ui.icon" icon="palette" />
            </component>
            <div v-show="showThemeMenu" class="pb-toolbar-theme-menu" role="menu">
              <button
                v-for="theme in pageBuilderStore.availableThemes"
                :key="theme.id"
                type="button"
                class="pb-toolbar-theme-menu-item"
                :class="{ 'is-active': theme.id === pageBuilderStore.activeThemeId }"
                role="menuitem"
                @click="onThemePick(theme.id)"
              >
                {{ theme.name }}
              </button>
            </div>
          </div>
          <component
            :is="ui.button"
            variant="primary"
            :title="$t('page-builder.toolbar.save')"
            :aria-label="$t('page-builder.toolbar.save')"
            @click="onSave"
          >
            <component :is="ui.icon" icon="save" />
          </component>
        </component>
      </div>

      <!-- CENTER: device toggle -->
      <div class="pb-toolbar-center">
        <pb-device-toggle />
      </div>

      <!-- RIGHT: element actions (only when selected) -->
      <div class="pb-toolbar-right">
        <pb-element-toolbar v-if="pageBuilderStore.isSelected" :page-structure="pageStructure" />
        <component :is="ui.buttonGroup" v-if="toolbarCommands.length > 0" class="pb-toolbar-host-commands">
          <component
            :is="ui.button"
            v-for="command in toolbarCommands"
            :key="command.id"
            :title="command.label"
            :aria-label="command.label"
            :data-pb-command="command.id"
            @click="pageBuilderStore.runHostCommand(command.id)"
          >
            <component :is="ui.icon" v-if="command.icon" :icon="command.icon" />
            <span v-else>{{ command.label }}</span>
          </component>
        </component>
        <slot name="toolbar-end" />
      </div>
    </div>
  </component>
</template>

<script lang="ts">
import { defineComponent, getCurrentInstance, onBeforeUnmount } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { SchemaElementList } from '../core/SchemaParser';
import ElementToolBar from './ElementToolBar.vue';
import DeviceToggle from './DeviceToggle.vue';
import HistoryDropdown from './HistoryDropdown.vue';
import { usePageTemplates } from './usePageTemplates';

export default defineComponent({
  name: 'PbToolbar',

  components: {
    'pb-element-toolbar': ElementToolBar,
    'pb-device-toggle': DeviceToggle,
    'pb-history-dropdown': HistoryDropdown
  },

  props: {
    pageStructure: {
      type: SchemaElementList,
      default: null
    }
  },

  emits: ['save'],

  setup() {
    const ui = useUIAdapter().components;

    const instance = getCurrentInstance();

    onBeforeUnmount(() => {
      const vm = instance!.proxy as any;

      if (vm._historyClickOutside) {
        document.removeEventListener('click', vm._historyClickOutside);
      }

      if (vm._themeMenuClickOutside) {
        document.removeEventListener('click', vm._themeMenuClickOutside);
      }

      if (vm._moreClickOutside) {
        document.removeEventListener('click', vm._moreClickOutside);
      }
    });

    return { ui, templates: usePageTemplates() };
  },

  data() {
    return {
      showHistory: false,
      showThemeMenu: false,
      showMore: false
    };
  },

  computed: {
    /** @var pageBuilderStore */
    ...mapStores(usePageBuilderStore),

    /** The host commands that asked for a toolbar button (and are on offer now). */
    toolbarCommands(): any[] {
      return this.pageBuilderStore.availableHostCommands().filter((command: any) => command.toolbar);
    },

    themeMode(): 'none' | 'switch' | 'dropdown' {
      const count = (this.pageBuilderStore.availableThemes ?? []).length;

      if (count <= 1) {
        return 'none';
      }

      if (count === 2) {
        return 'switch';
      }

      return 'dropdown';
    },

    /** True when the active theme is the SECOND in the list (used for moon/sun icon + variant). */
    isAlternateTheme(): boolean {
      const list = this.pageBuilderStore.availableThemes ?? [];

      if (list.length < 2) {
        return false;
      }

      return this.pageBuilderStore.activeThemeId === list[1].id;
    }
  },

  mounted() {
    this._historyClickOutside = (e: MouseEvent) => {
      if (!this.showHistory) {
        return;
      }

      const wrap = (this.$el as HTMLElement).querySelector('.pb-history-group');

      if (wrap && !wrap.contains(e.target as Node)) {
        this.showHistory = false;
      }
    };

    this._themeMenuClickOutside = (e: MouseEvent) => {
      if (!this.showThemeMenu) {
        return;
      }

      const wrap = (this.$el as HTMLElement).querySelector('.pb-toolbar-theme-group');

      if (wrap && !wrap.contains(e.target as Node)) {
        this.showThemeMenu = false;
      }
    };

    this._moreClickOutside = (e: MouseEvent) => {
      if (!this.showMore) {
        return;
      }

      const wrap = (this.$el as HTMLElement).querySelector('.pb-toolbar-more-group');

      if (wrap && !wrap.contains(e.target as Node)) {
        this.showMore = false;
      }
    };

    document.addEventListener('click', this._historyClickOutside);
    document.addEventListener('click', this._themeMenuClickOutside);
    document.addEventListener('click', this._moreClickOutside);
  },

  methods: {
    onSave() {
      this.$emit('save');
    },

    onThemeToggle() {
      const list = this.pageBuilderStore.availableThemes ?? [];

      if (list.length < 2) {
        return;
      }

      const currentId = this.pageBuilderStore.activeThemeId;
      const nextId = list[0].id === currentId ? list[1].id : list[0].id;

      this.pageBuilderStore.setActiveTheme(nextId);
    },

    onThemePick(themeId: string) {
      this.pageBuilderStore.setActiveTheme(themeId);
      this.showThemeMenu = false;
    }
  }
});
</script>

<style scoped lang="scss">
.pb-toolbar-zones {
  display: flex;
  align-items: center;
  padding: var(--pb-spacing-sm, 0.375rem) var(--pb-spacing-md, 0.5rem);
  gap: var(--pb-spacing-md, 0.5rem);
  flex-wrap: wrap;
}
.pb-toolbar-left {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--pb-spacing-xs, 0.25rem);
}
.pb-toolbar-center {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: center;
}
.pb-toolbar-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: auto;
}
.pb-history-group {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.pb-history-popover {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 1000;
  margin-top: 4px;
}
.pb-toolbar-theme-group {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.pb-toolbar-theme-menu {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 1000;
  margin-top: 4px;
  min-width: 160px;
  padding: var(--pb-spacing-xs, 0.25rem);
  background: var(--pb-color-bg, #fff);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-md, 0.375rem);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pb-toolbar-theme-menu-item {
  appearance: none;
  border: 0;
  background: transparent;
  text-align: left;
  padding: var(--pb-spacing-xs, 0.375rem) var(--pb-spacing-sm, 0.5rem);
  font-size: var(--pb-font-size-sm, 0.875rem);
  color: var(--pb-color-fg, #1f2937);
  border-radius: var(--pb-radius-sm, 0.25rem);
  cursor: pointer;

  &:hover {
    background: var(--pb-color-bg-soft, #f3f4f6);
  }
  &.is-active {
    background: var(--pb-color-primary, #0d6efd);
    color: #fff;
  }
}

.pb-toolbar-zones :deep(.pb-btn) {
  padding: 0.3rem 0.55rem;
}

.pb-toolbar-more-group {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.pb-toolbar-more-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 1050;
  min-width: 180px;
  padding: var(--pb-spacing-xs, 0.25rem);
  background: var(--pb-color-bg, #fff);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-md, 0.375rem);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pb-toolbar-more-item {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-sm, 0.375rem);
  width: 100%;
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.5rem);
  font-size: var(--pb-font-size-sm, 0.8125rem);
  color: var(--pb-color-fg, #1f2937);
  background: transparent;
  border: 0;
  border-radius: var(--pb-radius-sm, 0.25rem);
  cursor: pointer;
  text-align: left;

  &:hover {
    background: var(--pb-color-bg-soft, #f3f4f6);
  }
}
.pb-toolbar-more-divider {
  height: 1px;
  background: var(--pb-color-border, #e5e7eb);
  margin: 2px var(--pb-spacing-xs, 0.25rem);
}

@media (max-width: 1023px) {
  .pb-toolbar-zones {
    flex-direction: column;
    align-items: stretch;
  }
  .pb-toolbar-left,
  .pb-toolbar-right {
    justify-content: space-between;
    width: 100%;
  }
  .pb-toolbar-center {
    justify-content: center;
    width: 100%;
  }
}
</style>
