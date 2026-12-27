<template>
  <pb-editor
    v-if="['edit', 'editor'].indexOf(mode) >= 0"
    :id="id"
    ref="editor"
    :schema="schema"
    :structure="structure"
    :settings="settings"
    :image-upload="imageUpload"
    :icons="icons"
    :save-handler="saveHandler"
    :history-limit="historyLimit"
    :draft-storage="draftStorage"
    :autosave="autosave"
    :allowed-blocks="allowedBlocks"
    :hidden-blocks="hiddenBlocks"
    :resolve-links="resolveLinks"
    :commands="commands"
    :permissions="permissions"
    :global-sections="globalSections"
    :global-section-list="globalSectionList"
    :on-edit-global-section="onEditGlobalSection"
    :on-save-global-section="onSaveGlobalSection"
    :page-templates="pageTemplates"
    @save="onSave"
    @saved="$emit('saved', $event)"
    @save-error="$emit('save-error', $event)"
    @ready="$emit('ready', $event)"
    @select="$emit('select', $event)"
    @change="$emit('change', $event)"
    @error="$emit('error', $event)"
  >
    <template v-for="name in forwardedSlots()" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>
  </pb-editor>
  <pb-render
    v-else
    :id="id"
    :schema="schema"
    :structure="structure"
    :settings="settings"
    :adapter="adapter"
    :data-source-headers="dataSourceHeaders"
    :data-source-request-fn="dataSourceRequestFn"
    :data-source-fetch="dataSourceFetch"
    :data-source-locale-param="dataSourceLocaleParam"
    :on-form-submit="onFormSubmit"
    :on-structured-data="onStructuredData"
    :on-search-submit="onSearchSubmit"
    :input-registry="inputRegistry"
    :resolve-url="resolveUrl"
    :consent="consent"
    :on-consent-request="onConsentRequest"
    :router="router"
    :global-sections="globalSections"
  />
</template>

<script lang="ts">
import { defineComponent, onBeforeUnmount, PropType } from 'vue';
import { v4 as uuidv4 } from 'uuid';

import Render from './views/Render.vue';
import Editor from './views/Editor.vue';
import { IBaseSchemaElement, TBaseElementStructure, TDataSourceRequestFn } from './core/interfaces';
import pbMessages from './locales';
import type { UIAdapter } from './adapters/base/UIAdapter';
import { PB_ADAPTER_KEY } from './adapters';
import { registerAdapter, setAdapter, resolveDefaultAdapter } from './adapters/registry';
import type { PBPlugin } from './core/PluginRegistry';
import { registerPlugin } from './core/PluginRegistry';
import { PB_I18N_KEY, TTranslateFn, setSchemaTranslator } from './composables/usePageBuilderI18n';
import { HISTORY_COUNT_CAP } from './composables/useHistoryStorage';
import type { DraftStorage } from './core/draftStorage';
import type { AutosaveConfig } from './views/editor/save';
import type { SaveHandler } from './views/editor/save';
import type { HostCommand } from './store/hostCommands';
import type { EditorPermissions } from './store/permissions';
import { editorIntegrationProps, renderIntegrationProps } from './composables/useIntegrations';
import { EXPOSED_EDITOR_METHODS, EDITOR_SLOTS, editorForwarders } from './views/editor/publicApi';
import { globalSectionsProps } from './composables/useGlobalSections';
import { globalSectionEditorProps } from './editor/useGlobalSectionsEditor';
import { pageTemplateProps } from './editor/usePageTemplates';

export default defineComponent({
  name: 'PageBuilder',

  components: {
    'pb-render': Render,
    'pb-editor': Editor
  },

  provide(): Record<string | symbol, any> {
    const adapter = this.adapter;

    return {
      [PB_ADAPTER_KEY]: adapter,
      // PB_I18N_KEY is a branded `InjectionKey<T>` (not a `unique symbol` literal), which TS rejects as a computed key without `any`.
      [PB_I18N_KEY as any]: (key: string, ...args: any[]) => (this as any).$t(key, ...args) as string,
      'efi-color-palette': this.palette,
      // color-palette input reads this lazy-fn so adapter swaps don't need re-mount.
      'pb-theme-color-tokens': () =>
        typeof adapter?.getThemeColorTokens === 'function' ? adapter.getThemeColorTokens() : [],
      'pb-data-source-headers': this.dataSourceHeaders,
      'pb-data-source-request-fn': this.dataSourceRequestFn,
      // Where history/draft recovery is stored: derived from the host's `page-key`, '' = none.
      'pb-page-uid': () => (this as any).storageKey,
      'pb-server-updated-at': () => (this as any).serverUpdatedAt
    };
  },

  props: {
    ...editorIntegrationProps,
    ...renderIntegrationProps,
    ...globalSectionsProps,
    ...globalSectionEditorProps,
    ...pageTemplateProps,

    mode: {
      type: String,
      default: 'render',
      required: true
    },

    schema: {
      type: Array as PropType<TBaseElementStructure[]>,
      required: false
    },

    structure: {
      type: Array as PropType<IBaseSchemaElement[]>,
      required: false
    },

    settings: {
      type: Object,
      required: false
    },

    /**
     * Upload/browse config of the built-in `image` field plugin (see BuilderImagePlugin). The one prop forwarded
     * to <pb-editor>: it is meaningless outside edit mode.
     */
    imageUpload: {
      type: Object as PropType<Record<string, unknown>>,
      default: null
    },

    /** Config of the built-in `icon-picker` field plugin (mode, full catalog); forwarded to <pb-editor> like `imageUpload`. */
    icons: {
      type: Object as PropType<Record<string, unknown>>,
      default: null
    },

    /**
     * The page's stable identity, given by the host (its page id; add the tenant if one origin
     * serves several). It keys the editor's undo history and crash-recovery draft in
     * localStorage, so reopening the same page finds them again. Without it nothing is stored
     * and no recovery is offered (undo/redo still work in memory). Never a random value: a
     * new key on every open is a key that is never found again.
     */
    pageKey: {
      type: [String, Number] as PropType<string | number>,
      default: null
    },

    /**
     * When the server copy of the page was last saved (its `updated_at`: ISO string, epoch
     * or Date). A stored draft is offered for recovery only if it is newer than this; an
     * older one is discarded. Without it the user is shown the choice and nothing is applied
     * on its own.
     */
    serverUpdatedAt: {
      type: [String, Number, Date] as PropType<string | number | Date>,
      default: null
    },

    adapter: {
      type: Object as PropType<UIAdapter>,
      default: () => resolveDefaultAdapter()
    },

    plugins: {
      type: Array as PropType<PBPlugin[]>,
      default: () => []
    },

    messages: {
      type: Object as PropType<Record<string, Record<string, unknown>>>,
      default: null
    },

    palette: {
      type: Array as PropType<string[]>,
      default: () => []
    },

    /**
     * Static headers added to every fetch request made by sections that
     * have `getDataSourceConfig()` enabled (Team, BlogList, etc.). Use for
     * a global Authorization token, API key, or X-Tenant identifier.
     */
    dataSourceHeaders: {
      type: Object as PropType<Record<string, string>>,
      default: () => ({})
    },

    /**
     * Optional callback invoked before each data-source fetch. Receives
     * `{ url, headers, method }` and returns a (possibly mutated) request
     * — sync or async. Use for per-request auth refresh, server vs client
     * URL rewrites (SSR), or query-param injection.
     */
    dataSourceRequestFn: {
      type: Function as PropType<TDataSourceRequestFn>,
      default: null
    },

    /**
     * How the host stores the page: `(payload) => Promise`, resolved once the server has it,
     * rejected (or throwing) when it has not. Forwarded to <pb-editor>, which then marks the
     * page saved only on resolve and keeps its local draft until then. Without it the legacy
     * `save` event is emitted. See docs/page-builder/events.md, "Saving".
     */
    saveHandler: {
      type: Function as PropType<SaveHandler>,
      default: null
    },

    /** Insert catalog of the editor: only these identifiers are offered (see <pb-editor>). */
    allowedBlocks: {
      type: Array as PropType<string[]>,
      default: null
    },

    /** Identifiers never offered in the insert catalog. */
    hiddenBlocks: {
      type: Array as PropType<string[]>,
      default: null
    },

    /** What the user of this editor may do (insert, remove, move, edit styles, locked blocks, read-only), see <pb-editor>. */
    permissions: {
      type: Object as PropType<EditorPermissions>,
      default: null
    },

    /** Commands the host adds to the editor (palette, toolbar, shortcuts), see <pb-editor>. */
    commands: {
      type: Array as PropType<HostCommand[]>,
      default: () => []
    },

    /** Most undo steps the editor keeps (in memory and in localStorage). */
    historyLimit: {
      type: Number,
      default: HISTORY_COUNT_CAP
    },

    /** Where the history and the draft are kept (needs `page-key`): a DraftStorage, sync or async. Default: localStorage. */
    draftStorage: {
      type: Object as PropType<DraftStorage | null>,
      default: null
    },

    /** Save to the server on its own while dirty: `{ handler, intervalMs?, onIdleMs? }`. */
    autosave: {
      type: Object as PropType<AutosaveConfig | null>,
      default: null
    }
  },

  emits: ['save', 'saved', 'save-error', 'ready', 'select', 'change', 'error'],

  // Delegated to the editor (see Editor.vue); in render mode they do nothing / return empty values.
  expose: EXPOSED_EDITOR_METHODS,

  setup() {
    onBeforeUnmount(() => setSchemaTranslator(null));
  },

  data() {
    return {
      id: uuidv4()
    };
  },

  computed: {
    /** The localStorage key of this page's history/draft; '' = the host gave no page-key. */
    storageKey(): string {
      const key = (this as any).pageKey;

      return key === null || key === undefined || String(key) === '' ? '' : `page:${key}`;
    }
  },

  watch: {
    // A host that loads locales lazily installs the new locale's tree with `setLocaleMessage`, which
    // replaces the whole tree, including what was merged in `created`. Merge again for the new locale; this
    // watcher belongs to an ancestor of every component that reads these keys, so it runs first.
    '$root.$i18n.locale'(locale: string) {
      this.mergeEditorMessages(locale);
    }
  },

  created() {
    // Register adapter in the global module registry so BaseSchemaElement.getRenderTemplate()
    // (which uses getAdapter(), not Vue inject) can resolve template functions.
    registerAdapter(this.adapter);
    setAdapter(this.adapter.name);

    (this.plugins as PBPlugin[]).forEach(registerPlugin);

    this.mergeEditorMessages();

    // Schema classes build their option schemas outside any component's render context and cannot read a live
    // `$t`; register this instance's `$t` as the schema translator so `pbT(...)` follows the host locale.
    setSchemaTranslator((key: string, ...args: any[]) => (this as any).$t(key, ...args) as string);
  },

  methods: {
    /** Merge the editor's messages (and the host's `messages` prop) into the host's i18n: all locales, or one. */
    mergeEditorMessages(only?: string) {
      const globalI18n = (this as any).$root?.$i18n;

      if (!globalI18n?.mergeLocaleMessage) {
        return;
      }

      [pbMessages, this.messages].forEach(source => {
        Object.entries(source ?? {}).forEach(([locale, msgs]) => {
          if (only === undefined || locale === only) {
            globalI18n.mergeLocaleMessage(locale, msgs);
          }
        });
      });
    },

    onSave(data: any) {
      this.$emit('save', data);
    },

    /** The host's editor slots (EDITOR_SLOTS) that it filled in, handed on to the editor. */
    forwardedSlots(): string[] {
      return EDITOR_SLOTS.filter(name => !!(this as any).$slots[name]);
    },

    // save, undo, redo, getPage, setPage, isDirty, select, getSelected, insert, remove, move, update:
    // each one calls the editor behind the ref (publicApi.ts).
    ...editorForwarders()
  }
});
</script>

<style lang="scss"></style>
