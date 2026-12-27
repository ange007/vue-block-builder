import { defineStore } from 'pinia';
import { storeGetters, storeState } from './state';
import { makeGetComponentData, saveComponentData as saveComponentDataData } from './data';
import type { ComponentPublicInstance as Vue } from 'vue';
import { historyActions } from './historyActions';
import { profileActions } from './profiles';
import { selectionActions } from './selectionActions';
import { nodeActions } from './nodeActions';
import { globalActions } from './globalActions';
import { hostCommandActions } from './hostCommands';
import { permissionActions, editableData } from './permissions';
import { uiActions } from './ui';
import type { DeviceMode, PageSeo } from './state';
import { matchesTrigger as matchesTriggerModule } from './profileTrigger';

// Re-exported for existing importers; implemented in src/store/profileTrigger.ts and src/store/state.ts.
export { matchesTriggerModule as matchesTrigger };
export type { ProfileOption, ProfileTrigger, ThemeOption } from './profileTrigger';
export type { BrandKit, DeviceMode, IPageBuilderState, PageSeo, RadiusScale, SaveState } from './state';

// Pinia's inferred store type is too large for TS to serialize into a .d.ts.
// `any` here is intentional - the store's public methods are used through
// the running instance, not consumed via static typing in host apps.
// The store is a thin composition: state and getters, the small view-flag setters below,
// and the action groups of src/store/{profiles,selectionActions,historyActions,ui}.ts.
export const usePageBuilderStore: any = defineStore('pageBuilder', {
  state: storeState,

  getters: {
    ...storeGetters,
    getComponentData: makeGetComponentData
  },

  actions: {
    setFeatures(features: Record<string, boolean> | null | undefined) {
      this.features = features ?? {};
    },

    setEditorMode(value: boolean) {
      this.isEditorMode = value;
    },

    setPreviewMode(value: boolean): void {
      this.isPreviewMode = value;
      if (value) {
        // Drop selection so chrome (element-tools, sidebar) won't reappear.
        this.unselectedElement();
        this.optionsPanel = { isShow: false };
        this.layersPanel = { isShow: false };
      }
    },

    togglePreviewMode(): void {
      this.setPreviewMode(!this.isPreviewMode);
    },

    setFullscreen(value: boolean): void {
      this.isFullscreen = value;
      // Lock host page scroll while editor occupies the viewport
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('pb-fullscreen-host', value);
      }
    },

    toggleFullscreen(): void {
      this.setFullscreen(!this.isFullscreen);
    },

    setActiveDevice(device: DeviceMode): void {
      this.activeDevice = device;
    },

    setLayoutMode(mode: 'push' | 'drawer'): void {
      this.layoutMode = mode;
    },

    setSeo(seo: Partial<PageSeo>): void {
      this.seo = { ...this.seo, ...seo };
    },

    toggleRtl(): void {
      this.rtl = !this.rtl;
    },

    setRtl(value: boolean): void {
      this.rtl = !!value;
    },

    ...profileActions,
    ...selectionActions,
    ...nodeActions,
    ...globalActions,
    ...hostCommandActions,
    ...permissionActions,
    ...historyActions,
    ...uiActions,

    setDragging(value: boolean) {
      this.isDragging = !!value;

      if (value) {
        // Drop any in-flight hover from before the drag started.
        this.hovered = null;
        this.isHovered = false;
        this.isHoveredOther = false;
      }
    },

    /** Writes a block's data payload via src/store/data.ts; forwards the store slice and the getVueComponent resolver. */
    saveComponentData(component: Vue, data: Record<string, unknown>) {
      // The options sidebar writes through here: what the permissions refuse is never written.
      const element = (component as any)?.element ?? this.selected?.element ?? null;
      const writable = element ? editableData(this.permissions ?? {}, element, data) : data;

      if (!writable || (Object.keys(writable).length === 0 && Object.keys(data).length > 0)) {
        return;
      }

      saveComponentDataData(this, component as any, writable, (vue: any) => this.getVueComponent(vue));
    }
  }
});
