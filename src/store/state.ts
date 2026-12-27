// @ts-nocheck - pre-existing type errors (see `tsc` with this line removed); fix them, then drop this line
import type { ComponentPublicInstance as Vue } from 'vue';
import { IBaseElement } from '../core/interfaces';
import { HISTORY_COUNT_CAP } from '../composables/useHistoryStorage';
import type { EditorPermissions } from './permissions';
import type { BrandRoles } from '../utils/brandRoles';
import { historyState, isDirty as historyIsDirty, savedIndex, type HistoryState } from './history';

/**
 * Where the last save stands. `idle`: nothing in flight (`saveConfirmed` says whether the last
 * save was confirmed); `saving`: the host's `saveHandler` has not settled yet; `failed`: it
 * rejected - the saved marker did not move, the local draft and history are kept.
 */
export type SaveState = 'idle' | 'saving' | 'failed';

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export type RadiusScale = 'none' | 'sm' | 'md' | 'lg';

export interface BrandKit {
  colors: string[];
  /** Semantic colour roles the author set explicitly (`primary`, `surface`, ...); absent on a page saved before roles. */
  roles?: BrandRoles;
  fonts: { heading: string; body: string };
  radius: RadiusScale;
}

/**
 * When a profile becomes active at RENDER time (in the editor the toolbar picks the profile directly).
 *  - `class`: legacy; `document.querySelector(target)` has `value` in its classList. Still evaluated for
 *    old pages; the editor authors `selector` only.
 *  - `selector`: `document.querySelector(selector)` matches (e.g. `body.dark-layout`, `[data-theme="dark"]`).
 *  - `js`: `_.get(window, path) === equals`. Not reactive; re-checked on an interval (useProfileTrigger.ts).
 * `null`/absent = never auto-activates.
 */
export type ProfileTrigger =
  | { type: 'selector'; selector: string }
  | { type: 'class'; target: string; value: string }
  | { type: 'js'; path: string; equals: unknown };

/**
 * Profile supplied by the host or authored in the page's global settings: the host/editor owns the list
 * the user can switch between (editor) or that auto-activates from a trigger (public render). `class` is
 * applied to `.pb-editor` so the host's theme styles activate inside the canvas; `defaultColors` is the
 * fallback palette when the page schema has no per-profile overrides.
 */
export interface ProfileOption {
  id: string;
  name: string;
  class?: string;
  defaultColors?: string[];
  trigger?: ProfileTrigger | null;
  /**
   * Semantic hint for the library's own internals (canvas defaults, preset dark variants), deliberately
   * NOT a class name so the library never couples to a host's theme convention. Absent -> heuristic
   * ("dark" in name/class/trigger) -> 'light'.
   */
  appearance?: 'light' | 'dark';
}

/** @deprecated renamed to ProfileOption */
export type ThemeOption = ProfileOption;

export interface PageSeo {
  title: string;
  description: string;
  ogImage: string;
  canonical: string;
  robots: string;
}

type PBVueComponent = Vue & {
  id: number | string;
  isPageBuilderElement: boolean;
  element: IBaseElement;
  onSelected: { (): void };
};

export interface IPageBuilderState {
  isGodMode: boolean; // Mouse drag / etc...
  isEditorMode: boolean;
  /** Preview mode: the canvas hides editor chrome so the page looks as it will render. */
  isPreviewMode: boolean;
  /** Fullscreen mode: editor pinned to the viewport (`position: fixed`), pure CSS, no Fullscreen API. */
  isFullscreen: boolean;
  isSelected: boolean;
  activeDevice: DeviceMode;

  hovered: PBVueComponent | null;
  selected: {
    id: number | string | null;
    vue: PBVueComponent | null;
    element: IBaseElement | null;
  };
  /** Layers-panel multi-select (Ctrl/Cmd+click), additive to `selected` (the last-clicked node); used for bulk delete. */
  multiSelected: Array<{ id: string | number; element: any }>;
  componentsData: {
    [key: string]: Record<string, unknown>;
  };

  layoutMode: 'push' | 'drawer';

  insertModal: {
    types: any[];
    isShow: boolean;
    atRoot: boolean;
    atIndex: number | null;
  };
  layersPanel: { isShow: boolean };
  optionsModal: {
    isShow: boolean;
  };
  shortcutsHelp: {
    isShow: boolean;
  };
  exportModal: {
    isShow: boolean;
  };
  contrastModal: {
    isShow: boolean;
  };
  focusOrderModal: {
    isShow: boolean;
  };
  pageChecksModal: {
    isShow: boolean;
  };
  importModal: {
    isShow: boolean;
  };
  commandPalette: {
    isShow: boolean;
  };
  /** Undo/redo entries + the saved marker (`savedSeq`), see src/store/history.ts. */
  history: HistoryState;
  /** Most entries the history keeps (the `history-limit` prop); the oldest go first. */
  historyLimit: number;
  isHistoryEnabled: boolean;
  saveState: SaveState;
  /** What the host's `saveHandler` rejected with, while `saveState === 'failed'`. */
  saveError: unknown;
  /**
   * When the server copy was last saved (epoch ms): `server-updated-at` on open, then each
   * confirmed save. null = unknown, and the status bar shows no "last saved".
   */
  lastSavedAt: number | null;
  /**
   * false after a save that only emitted `save` (no `saveHandler`): the editor handed the page
   * over but never heard back whether the server stored it, so it says "Sent", not "Saved".
   */
  saveConfirmed: boolean;
  builderRef: any | null;
  /** What the user of this editor may do to the page (the `permissions` prop), see store/permissions.ts. */
  permissions: EditorPermissions;
  pageUid: string | null;
  /**
   * Where the history and the draft are kept (the host's `draft-storage`, wrapped in the memory
   * fallback guard); null = `window.localStorage`. See src/core/draftStorage.ts.
   */
  draftStorage: any | null;
  brandKit: BrandKit;
  /** Host-injected or globally authored profiles; empty = no profile switcher and no extra `.pb-editor` class. */
  profiles: ProfileOption[];
  /** Per-profile palette overrides persisted in the page schema, keyed by profile id; fallback is `ProfileOption.defaultColors`, then `brandKit`. */
  profilePalettes: Record<string, BrandKit>;
  activeProfileId: string;
  seo: PageSeo;
  rtl: boolean;
  /** Drag flag from the canvas/layers draggable; gates hover handlers and hides ElementInfoBar. */
  isDragging: boolean;
  /** Transient status notice (e.g. deletion undo toast) */
  notice: {
    message: string;
    undoAction?: () => void;
    timer?: any;
  } | null;
}

/** Base store state, handed to Pinia's `state` option: the defaults a fresh store starts from. */
const uiState = (): Partial<IPageBuilderState> => ({
  isSelected: false,
  isEditorMode: false,
  isPreviewMode: false,
  isFullscreen: false,
  activeDevice: 'desktop' as DeviceMode,
  layoutMode: 'drawer' as 'push' | 'drawer',

  isHovered: false,
  isHoveredOther: true
});

const selectionState = (): Partial<IPageBuilderState> => ({
  selected: {
    id: null,
    element: null, // PB-Component (block/section/element)
    vue: null // Vue-Component
  },
  multiSelected: [],

  hovered: null,

  componentsData: {}
});

const modalsState = (): Partial<IPageBuilderState> => ({
  insertModal: {
    isShow: false,
    types: [],
    atRoot: false,
    atIndex: null
  },

  layersPanel: {
    isShow: false
  },

  optionsModal: {
    isShow: false
  },

  shortcutsHelp: {
    isShow: false
  },

  exportModal: {
    isShow: false
  },

  contrastModal: {
    isShow: false
  },

  focusOrderModal: {
    isShow: false
  },

  pageChecksModal: {
    isShow: false
  },

  importModal: {
    isShow: false
  },

  commandPalette: {
    isShow: false
  },

  codeModal: {
    isShow: false
  },

  optionsPanel: {
    isShow: false
  }
});

const metaState = (): Partial<IPageBuilderState> => ({
  history: historyState(),
  historyLimit: HISTORY_COUNT_CAP,
  isHistoryEnabled: true,
  saveState: 'idle' as SaveState,
  saveError: null,
  lastSavedAt: null,
  saveConfirmed: true,
  builderRef: null,
  permissions: {},
  pageUid: null,
  draftStorage: null,
  brandKit: {
    colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
    fonts: { heading: '', body: '' },
    radius: 'md'
  },
  profiles: [],
  profilePalettes: {},
  activeProfileId: '',
  seo: { title: '', description: '', ogImage: '', canonical: '', robots: 'index,follow' },
  rtl: false,
  isDragging: false,
  notice: null,
  /**
   * Host feature switches (`:features="{ profiles: false }"`); everything defaults to ENABLED and unknown
   * keys are ignored (see isFeatureEnabled). Keys: UI modules 'profiles', 'brand', 'seo', 'custom-code',
   * 'history', 'layers', 'export-import', 'a11y', 'command-palette', 'data-source'; element option
   * sections 'animation', 'hover', 'transform', 'position', 'font', 'dividers'.
   */
  features: {} as Record<string, boolean>
});

export const storeState = (): IPageBuilderState => ({
  ...uiState(),
  ...selectionState(),
  ...modalsState(),
  ...metaState()
});

/** Derived reads over the state; Pinia merges this object in as `getters`. */
export const storeGetters = {
  getComponentData: state => {
    return (componentId: string): Record<string, unknown> => state.componentsData[componentId];
  },
  /** Default-on switch: only an explicit `false` disables a feature. */
  isFeatureEnabled: state => {
    return (key: string): boolean => state.features?.[key] !== false;
  },
  isDesktop: state => state.activeDevice === 'desktop',
  isTablet: state => state.activeDevice === 'tablet',
  isMobile: state => state.activeDevice === 'mobile',
  canUndo: (state): boolean => state.history.currentIndex > 0,
  canRedo: (state): boolean => state.history.currentIndex < state.history.entries.length - 1,
  /** Unsaved work: the current history entry is not the saved one (marker by entry id, survives trimming). */
  isDirty: (state): boolean => historyIsDirty(state.history),
  /** Index of the saved entry, -1 when it is not in the history. Derived from `history.savedSeq`; read-only. */
  lastSavedIndex: (state): number => savedIndex(state.history),
  historyEntries: state => state.history.entries,

  /** @deprecated renamed to `profiles` */
  availableThemes: state => state.profiles,
  /** @deprecated renamed to `activeProfileId` */
  activeThemeId: state => state.activeProfileId,
  /** @deprecated renamed to `profilePalettes` */
  themePalettes: state => state.profilePalettes
};
