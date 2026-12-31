<template>
  <div
    :id="id !== undefined ? String(id) : undefined"
    data-pb-scope="chrome"
    :class="[
      'pb-editor-main',
      {
        'pb-preview-mode': pageBuilderStore.isPreviewMode,
        'pb-fullscreen': pageBuilderStore.isFullscreen,
        'pb-rtl': pageBuilderStore.rtl
      }
    ]"
    @contextmenu="onContextMenu"
    @click="ctxVisible = false"
  >
    <div class="pb-select-box"></div>

    <!-- One banner when the saved schema held blocks this build cannot read -->
    <div
      v-if="unreadableBlockIds.length > 0"
      class="pb-unreadable-blocks-banner"
      role="alert"
      data-test="pb-unreadable-blocks-banner"
    >
      {{
        $t('page-builder.editor.unreadable-blocks-banner', {
          count: unreadableBlockIds.length,
          ids: unreadableBlockIds.join(', ')
        })
      }}
    </div>

    <pb-toolbar :page-structure="builder.items()" @save="onSave">
      <template #toolbar-start><slot name="toolbar-start" v-bind="hostScope" /></template>
      <template #toolbar-end><slot name="toolbar-end" v-bind="hostScope" /></template>
    </pb-toolbar>

    <pb-insert-modal :page-structure="builder.items()" @update:page-structure="builder.set($event)" />

    <pb-options-modal :data="pageOptions" :page-settings-schema="pageSettingsSchema" @update="onOptionsUpdate" />

    <pb-element-code-modal />

    <pb-templates-modal />

    <pb-global-save-modal />

    <pb-element-infobar :page-structure="builder.items()" />

    <div class="pb-shell">
      <pb-layers-panel :page-structure="builder.items()" />

      <pb-canvas-frame>
        <div :class="['pb-editor', pageBuilderStore.getActiveThemeClass()]" :dir="pageBuilderStore.rtl ? 'rtl' : 'ltr'">
          <template v-if="builder.count() > 0">
            <pb-draggable
              v-model="sectionList"
              :group="{ name: 'sections' }"
              tag="div"
              handle=".pb-move-element"
              class="pb-sections-list"
              :animation="180"
              @start="pageBuilderStore.setDragging(true)"
              @end="pageBuilderStore.setDragging(false)"
            >
              <template #default="{ element: section, index: idx }">
                <div :key="section.getId()" class="pb-section-row">
                  <pb-section-divider :index="idx" />

                  <component :is="section.getRenderTemplate()" :id="section.getId()" :element="section" />
                </div>
              </template>
            </pb-draggable>

            <pb-section-divider :index="builder.count()" />
          </template>

          <!-- Empty canvas: a CTA to seed the first section (dividers are not discoverable on a blank
               canvas); the host replaces it with the empty-canvas slot. -->
          <div v-else class="pb-empty-canvas">
            <pb-template-picker dismissible />
            <slot name="empty-canvas" v-bind="hostScope">
              <component
                :is="ui.button"
                v-if="hostScope.canInsert"
                variant="primary"
                size="lg"
                class="pb-empty-canvas__btn"
                @click="hostScope.openInsert()"
              >
                <component :is="ui.icon" icon="plus" />
                {{ $t('page-builder.sections.actions.add') }}
              </component>
            </slot>
          </div>
        </div>
      </pb-canvas-frame>

      <!-- Sidebar lives inside the shell so it can take its own column in push mode -->
      <pb-element-sidebar>
        <template #sidebar-top><slot name="sidebar-top" v-bind="hostScope" /></template>
        <template #sidebar-bottom><slot name="sidebar-bottom" v-bind="hostScope" /></template>
      </pb-element-sidebar>
    </div>

    <pb-status-bar :page-structure="builder.items()" @retry-save="onSave" />

    <!-- Inline notice for a blocked save (empty schema / options); the host is told separately via `save-validation-error`. -->
    <div v-if="saveNotice" class="pb-save-notice" role="alert">
      {{ saveNotice }}
    </div>

    <pb-element-context-menu
      :visible="ctxVisible"
      :x="ctxX"
      :y="ctxY"
      :page-structure="builder.items()"
      @close="ctxVisible = false"
    />

    <pb-history-recovery-modal
      :visible="recoveryModal.visible"
      :type="recoveryModal.type"
      :ago="recoveryModal.ago"
      :n="recoveryModal.n"
      @update:visible="recoveryModal.visible = $event"
      @confirm="_onRecoveryConfirm"
      @dismiss="_onRecoveryDismiss"
    />

    <pb-save-confirm-modal
      :visible="saveConfirm.visible"
      :message="saveConfirm.message"
      @confirm="_answerSaveConfirm(true)"
      @dismiss="_answerSaveConfirm(false)"
    />

    <pb-keyboard-shortcuts-modal />

    <pb-export-modal
      v-if="pageBuilderStore.isFeatureEnabled('export-import')"
      :get-structure="() => builder.toArray()"
    />

    <pb-contrast-report-modal v-if="pageBuilderStore.isFeatureEnabled('a11y')" />

    <pb-focus-order-modal v-if="pageBuilderStore.isFeatureEnabled('a11y')" />

    <pb-page-checks-modal v-if="pageBuilderStore.isFeatureEnabled('a11y')" />

    <pb-import-modal v-if="pageBuilderStore.isFeatureEnabled('export-import')" :apply="applyImport" />

    <pb-command-palette
      v-if="pageBuilderStore.isFeatureEnabled('command-palette')"
      :page-structure="builder.items()"
      @update:page-structure="builder.set($event)"
      @save="onSave"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

import PbDraggable from '../components/PbDraggable.vue';

import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

import OptionsModal from './../editor/OptionsModal.vue';
import ToolBar from './../editor/ToolBar.vue';
import InsertModal from './../editor/InsertModal.vue';

import ElementSidebar from './../editor/ElementSidebar.vue';
import ElementCodeModal from './../editor/ElementCodeModal.vue';
import ElementInfoBar from './../editor/ElementInfoBar.vue';

import PbElement from '../components/PbElement.vue';
import CanvasFrame from './../editor/CanvasFrame.vue';
import SectionDivider from './../editor/SectionDivider.vue';
import LayersPanel from './../editor/LayersPanel.vue';
import StatusBar from './../editor/StatusBar.vue';
import ElementContextMenu from './../editor/ElementContextMenu.vue';
import HistoryRecoveryModal from './../editor/HistoryRecoveryModal.vue';
import SaveConfirmModal from './../editor/SaveConfirmModal.vue';
import KeyboardShortcutsModal from './../editor/KeyboardShortcutsModal.vue';
import ExportModal from './../editor/ExportModal.vue';
import ContrastReportModal from './../editor/ContrastReportModal.vue';
import FocusOrderModal from './../editor/FocusOrderModal.vue';
import PageChecksModal from './../editor/PageChecksModal.vue';
import ImportModal from './../editor/ImportModal.vue';
import TemplatePicker from './../editor/TemplatePicker.vue';
import TemplatesModal from './../editor/TemplatesModal.vue';
import GlobalSectionSaveModal from './../editor/GlobalSectionSaveModal.vue';
import CommandPalette from './../editor/CommandPalette.vue';
import { formatTimeAgo } from './../composables/useTimeAgo';
import { unreadableBlocks } from '../core/unreadableBlocks';
import { editorProps } from './editor/editorProps';
import { setupEditor } from './editor/useEditorSetup';
import { initHistoryAndDraft, checkDraft, confirmRecovery, dismissRecovery, watchPageUid } from './editor/history';
import { scheduleStructureEmit, installStructureEmitHook, restoreStructureEmitHook } from './editor/structureHook';
import { applyPageOptions, mirrorActiveProfileIntoOptions } from './editor/pageOptions';
import { runSave, answerSaveConfirm } from './editor/save';
import { publicEditorMethods, EXPOSED_EDITOR_METHODS } from './editor/publicApi';
import { addSection, addCustomSection } from './editor/sampleSections';
import { openContextMenu } from './editor/contextMenu';
import { announceReady, reportComponentError, hostSlotScope } from './editor/hostEvents';

/** Debounce (ms) of the `update:structure` emit: a burst of commits emits once, with the final structure. */
const STRUCTURE_EMIT_DEBOUNCE_MS = 300;

// vue-tsc drops the methods slot of the instance type it infers for the template render context when data()
// is present, so template method calls fail typecheck; the other slots stay inferred via any.
const editorOptions = {
  name: 'PageBuilder',

  // Every `pb-*` tag of the template must be registered here (src/__tests__/unit/editor/template-components.spec.ts).
  components: {
    PbDraggable,

    'pb-toolbar': ToolBar,
    'pb-options-modal': OptionsModal,
    'pb-insert-modal': InsertModal,

    'pb-element-sidebar': ElementSidebar,
    'pb-element-code-modal': ElementCodeModal,
    'pb-element-infobar': ElementInfoBar,

    'pb-element': PbElement,
    'pb-canvas-frame': CanvasFrame,
    'pb-section-divider': SectionDivider,
    'pb-layers-panel': LayersPanel,
    'pb-status-bar': StatusBar,
    'pb-element-context-menu': ElementContextMenu,
    'pb-history-recovery-modal': HistoryRecoveryModal,
    'pb-save-confirm-modal': SaveConfirmModal,
    'pb-keyboard-shortcuts-modal': KeyboardShortcutsModal,
    'pb-export-modal': ExportModal,
    'pb-contrast-report-modal': ContrastReportModal,
    'pb-focus-order-modal': FocusOrderModal,
    'pb-page-checks-modal': PageChecksModal,
    'pb-import-modal': ImportModal,
    'pb-template-picker': TemplatePicker,
    'pb-templates-modal': TemplatesModal,
    'pb-global-save-modal': GlobalSectionSaveModal,
    'pb-command-palette': CommandPalette
  },

  props: editorProps,

  emits: [
    'save',
    'saved',
    'save-error',
    'update:structure',
    'save-validation-error',
    'ready',
    'select',
    'change',
    'error'
  ],

  expose: EXPOSED_EDITOR_METHODS, // what a host reaches through a template ref (publicApi.ts)

  computed: {
    ...mapStores(usePageBuilderStore),

    /** What the host's slots (toolbar, sidebar, empty canvas) receive: see editor/hostEvents.ts. */
    hostScope(): Record<string, unknown> {
      return hostSlotScope(this);
    },

    sectionList: {
      get() {
        return this.builder.list();
      },
      set(value) {
        this.builder.set(value);
        this.pageBuilderStore.commitHistory('structural');
      }
    },

    /** Identifiers of blocks the parser could not instantiate (kept as inert placeholders); drives the unreadable-blocks banner. */
    unreadableBlockIds(): string[] {
      return unreadableBlocks(this.builder.items());
    }
  },

  setup(props) {
    return setupEditor(props);
  },

  data() {
    return {
      hovered: null,
      isVisibleAddModal: false,
      pageOptions: {},
      /** Inline status-bar notice for a blocked save (e.g. a `requiredSettings` option is missing); empty = none. */
      saveNotice: '',
      // The unreadable-blocks question a save waits on (src/views/editor/save.ts).
      saveConfirm: { visible: false, message: '' },
      ctxVisible: false,
      ctxX: 0,
      ctxY: 0,
      recoveryModal: {
        visible: false,
        type: null as 'history' | 'draft' | null,
        ago: '',
        n: 0
      },
      // Pending debounce timer for the `update:structure` emit — one per mounted editor
      // (see `_scheduleStructureEmit`); cleared on every re-commit and on unmount.
      structureEmitTimer: null as ReturnType<typeof setTimeout> | null,
      // Stops the `change` watch (set by announceReady, see editor/hostEvents.ts)
      hostEventsStop: null as (() => void) | null
    };
  },

  watch: {
    settings: {
      immediate: true,
      handler(settings) {
        this.onOptionsUpdate(settings ?? {});
      }
    },
    'pageBuilderStore.selected.id'(id: string | number | null) {
      this.$emit('select', id || null);
    },
    'pageBuilderStore.activeProfileId': {
      handler() {
        mirrorActiveProfileIntoOptions(this);
      }
    }
  },

  errorCaptured(error: unknown) {
    reportComponentError(this, error);
  },

  mounted() {
    // Init history + draft recovery only once the host has provided schema data (schemaProvided is true even for
    // []), so a placeholder schema=[] before async data arrives is not captured.
    let historyDone = false;
    let unwatchReady: (() => void) | null = null;

    unwatchReady = this.$watch(
      'schemaProvided',
      (ready: boolean) => {
        if (ready && !historyDone) {
          historyDone = true;
          this.$nextTick(() => {
            this._initHistoryAndDraft();
            announceReady(this);
          });
          if (unwatchReady) {
            unwatchReady();
          }
        }
      },
      { immediate: true }
    );

    // A page-key that arrives after mount (host loads the page first) still binds storage.
    watchPageUid(this);

    // beforeunload guard — warn when leaving with unsaved changes or a save not confirmed yet
    (this as any).beforeUnloadRef.fn = (e: BeforeUnloadEvent) => {
      if (this.pageBuilderStore.isDirty || this.pageBuilderStore.saveState !== 'idle') {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    // Route every structural commit through the debounced `update:structure` emit.
    this._installStructureEmitHook();

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', (this as any).beforeUnloadRef.fn);
    }

    // Wire Ctrl+S → onSave (useKeyboardShortcuts registered the listener in setup)
    (this as any).onSaveRef.fn = () => this.onSave();
  },

  methods: {
    ...publicEditorMethods,

    _initHistoryAndDraft() {
      initHistoryAndDraft(this);
    },

    _checkDraft() {
      checkDraft(this);
    },

    _onRecoveryConfirm() {
      confirmRecovery(this);
    },

    _onRecoveryDismiss() {
      dismissRecovery(this);
    },

    addSection() {
      addSection(this.builder);
    },

    addCustomSection() {
      addCustomSection(this.builder);
    },

    onOptionsUpdate(data) {
      applyPageOptions(this, data);
    },

    _formatTimeAgo(ts: number): string {
      return formatTimeAgo(ts, (key, params) => this.$t(key, params) as string);
    },

    applyImport(parsed: any[], mode: 'append' | 'replace'): void {
      const store = this.pageBuilderStore;

      if (
        !Array.isArray(parsed) ||
        parsed.length === 0 ||
        !store.can('insert', null) ||
        (mode === 'replace' && !store.can('remove', null))
      ) {
        return;
      }

      if (mode === 'replace') {
        this.builder.parse(parsed);
      } else {
        const current = this.builder.toArray() ?? [];

        this.builder.parse([...current, ...parsed]);
      }

      this.pageBuilderStore.commitHistory('structural');
    },

    _scheduleStructureEmit(): void {
      scheduleStructureEmit(this, STRUCTURE_EMIT_DEBOUNCE_MS);
    },

    _installStructureEmitHook(): void {
      installStructureEmitHook(this);
    },

    _restoreStructureEmitHook(): void {
      restoreStructureEmitHook(this);
    },

    onContextMenu(e: MouseEvent) {
      openContextMenu(this, e);
    },

    _answerSaveConfirm(answer: boolean) {
      answerSaveConfirm(this, answer);
    },

    onSave(): Promise<void> {
      return runSave(this);
    }
  }
};

export default defineComponent<any, any, any, any, NonNullable<typeof editorOptions.methods>>(editorOptions);
</script>

<style lang="scss">
@import '../style/index';
</style>
