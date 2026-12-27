import type { PropType } from 'vue';
import type { BuilderImageUploadConfig, BuilderIconConfig } from '../../editor-inputs/config';
import { pageBuilderRootProps } from '../../composables/usePageBuilderRoot';
import { HISTORY_COUNT_CAP } from '../../composables/useHistoryStorage';
import type { SaveHandler, AutosaveConfig } from './save';
import type { DraftStorage } from '../../core/draftStorage';
import { editorIntegrationProps } from '../../composables/useIntegrations';
import type { PageSettingsSchemaFn } from '../../editor/pageSettings';
import type { HostCommand } from '../../store/hostCommands';
import type { EditorPermissions } from '../../store/permissions';
import { globalSectionsProps } from '../../composables/useGlobalSections';
import { globalSectionEditorProps } from '../../editor/useGlobalSectionsEditor';
import { pageTemplateProps } from '../../editor/usePageTemplates';

/** The props of the editor root component (Editor.vue). */
export const editorProps = {
  ...pageBuilderRootProps,
  ...editorIntegrationProps,
  ...globalSectionsProps,
  ...globalSectionEditorProps,
  ...pageTemplateProps,

  id: {
    type: [String, Number]
  },
  settings: {
    type: Object
  },
  /**
   * Keys of the page options (OptionsModal schema) the host requires before a save. Each must hold a non-empty
   * value; otherwise an inline status-bar notice (`saveNotice`) shows and `save-validation-error` is emitted.
   */
  requiredSettings: {
    type: Array as PropType<string[]>,
    default: () => []
  },
  /**
   * The host's say over the Main tab of the page options: `(defaults, context) => fields`. Without it
   * the tab has the fields every page has (title, languages); a CMS-backed host adds its own (slug,
   * status, show_in_menu: see `pageSettingsPresets`). See editor/pageSettings.ts.
   */
  pageSettingsSchema: {
    type: Function as PropType<PageSettingsSchemaFn | null>,
    default: null
  },
  /**
   * How the host stores the page: `(payload) => Promise`. Resolve when the server has the page
   * (the editor then marks the page as saved at the moment the save STARTED and deletes its
   * local draft), reject or throw when it has not (nothing is marked, the draft stays, the
   * status bar offers a retry). With it, `save` is not emitted; `saved` / `save-error` are.
   * Without it the legacy `save` event is emitted and the save is only "sent".
   * See docs/page-builder/events.md, "Saving".
   */
  saveHandler: {
    type: Function as PropType<SaveHandler>,
    default: null
  },
  /** Most undo steps the history keeps, in memory and in localStorage (the oldest go first). */
  historyLimit: {
    type: Number,
    default: HISTORY_COUNT_CAP
  },
  /**
   * Where the history and the crash-recovery draft are kept (they need a `page-key`): any object
   * with `get(key)`, `set(key, value)`, `remove(key)` and optionally `keys()`, each returning its
   * result or a Promise of it (IndexedDB, sessionStorage, a server). Default: `localStorage`.
   * A write the storage refuses (quota, a rejected request) is kept in memory instead, with one
   * console warning. See docs/page-builder/events.md, "Storage".
   */
  draftStorage: {
    type: Object as PropType<DraftStorage | null>,
    default: null
  },
  /**
   * Save to the host's server on its own while there is unsaved work: `{ handler, intervalMs?,
   * onIdleMs? }`. It runs on the save state machine (never alongside a save by hand), resolve =
   * saved, reject = "Not saved" with a retry. See docs/page-builder/events.md, "Autosave".
   */
  autosave: {
    type: Object as PropType<AutosaveConfig | null>,
    default: null
  },
  /**
   * Optional upload endpoint configuration forwarded to the builder
   * image plugin. When omitted, the image plugin operates in URL-only
   * mode (no upload UI rendered).
   */
  imageUpload: {
    type: Object as () => BuilderImageUploadConfig,
    default: null
  },
  /**
   * Optional config for the builder icon-picker plugin — `mode`
   * ('inline'/'modal'/'both', default 'both') and an optional full
   * icon-name `catalog` to browse instead of the library's small
   * curated subset (see `BuilderIconPickerPlugin.vue`).
   */
  icons: {
    type: Object as () => BuilderIconConfig,
    default: null
  },
  /**
   * Adapter name to activate for both the PB chrome and EFI sidebar
   * forms. When omitted the host project is responsible for calling
   * setAdapter() / registering the EFI adapter directly.
   * Example: 'tailwind-vue3', 'bootstrap-vue3'.
   */
  adapter: {
    type: String as PropType<string>,
    default: null
  },
  /**
   * Opt-in flag forwarded to the runtime when sections have
   * `data.custom.js` strings. Editor never executes user JS regardless
   * — this is provided so a preview-mode renderer (if host wires one)
   * can pick it up via inject('pb-allow-custom-js').
   */
  allowCustomJs: {
    type: Boolean,
    default: false
  },

  /**
   * Opt-in flag: when true, the `raw` element renders its content as given, unsanitised
   * (a trusted editor who needs an iframe, a script-free embed, custom markup). Default
   * false - the content is sanitised like every other rich-text field (see core/sanitize).
   */
  allowRawHtml: {
    type: Boolean,
    default: false
  },

  /** Force RTL direction. When provided it overrides the page-settings checkbox. */
  rtl: {
    type: Boolean,
    default: null
  },

  /**
   * Theme switcher options shown in the toolbar. The host owns this list
   * and wires up the matching CSS for each theme's `class`. When empty
   * (default) no theme switcher is rendered.
   *
   * Each entry: `{ id, name, class?, defaultColors? }`.
   */
  themes: {
    type: Array as PropType<Array<{ id: string; name: string; class?: string; defaultColors?: string[] }>>,
    default: () => []
  },

  /**
   * Insert catalog, per editor: only these identifiers are offered in the insert modal and the
   * command palette (`['hero', 'banner']`). Omit for the full catalog. Blocks already on the
   * page stay renderable and editable whatever the list says.
   */
  allowedBlocks: {
    type: Array as PropType<string[]>,
    default: null
  },

  /** Identifiers never offered in the insert catalog (applied after `allowedBlocks`). */
  hiddenBlocks: {
    type: Array as PropType<string[]>,
    default: null
  },

  /**
   * What the user of THIS editor may do: `{ canInsert, canRemove, canMove, canEditStyles, lockedIds, readonly }`
   * (everything is allowed when omitted). Enforced in the store actions and the editor actions, and the
   * controls it forbids are hidden. See docs/page-builder/host-api.md.
   */
  permissions: {
    type: Object as PropType<EditorPermissions>,
    default: null
  },

  /**
   * Commands the host adds to the editor: `{ id, label, icon?, shortcut?, run(ctx), when?(ctx), toolbar? }`.
   * They are listed in the command palette (Ctrl+K), get a toolbar button when `toolbar` is true and
   * run from `shortcut` (`Mod+Shift+L`) while the focus is in the editor canvas or chrome. `ctx` is
   * `{ editor, selectedId, selected, isDirty, ... }`. See docs/page-builder/host-api.md.
   */
  commands: {
    type: Array as PropType<HostCommand[]>,
    default: () => []
  },

  /**
   * Feature switches — everything defaults to ON; pass explicit `false`
   * per key to hide modules this project doesn't need. See the store's
   * `features` state docblock for the recognized keys (profiles, brand,
   * seo, custom-code, history, layers, export-import, a11y,
   * command-palette, data-source, animation, hover, transform,
   * position, font, dividers).
   */
  features: {
    type: Object as PropType<Record<string, boolean>>,
    default: null
  }
};
