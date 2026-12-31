<template>
  <!-- Push mode: inline panel inside the editor grid -->
  <aside
    v-if="layoutMode === 'push' && isShow"
    class="pb-options pb-sidebar-push"
    :style="{ width: 'var(--pb-sidebar-width, 360px)' }"
  >
    <div
      class="pb-sidebar-resize"
      :title="$t('page-builder.toolbar.options')"
      @mousedown.prevent.stop="onResizeStart"
    ></div>
    <header class="pb-sidebar-push__header">
      <strong>{{ currentElementTitle || $t('page-builder.toolbar.options') }}</strong>
      <component
        :is="ui.button"
        size="sm"
        variant="link"
        class="pb-sidebar-push__close"
        :title="$t('page-builder.editor.close')"
        :aria-label="$t('page-builder.editor.close')"
        @click.stop="pageBuilderStore.hideOptionsPanel()"
      >
        <component :is="ui.icon" icon="x" />
      </component>
    </header>
    <div class="scrollable-container scroll-area pb-sidebar__body">
      <slot name="sidebar-top" />
      <div v-if="editingProfileName" class="pb-sidebar__profile-banner">
        <span>{{ $t('page-builder.profiles.editing-banner', { name: editingProfileName }) }}</span>
        <button
          v-if="currentElementHasProfileOverride"
          type="button"
          class="pb-sidebar__profile-reset"
          @click="clearCurrentProfileOverride"
        >
          {{ $t('page-builder.profiles.reset-override') }}
        </button>
      </div>
      <edit-form-inputs
        ref="pb-options-inputs"
        :key="currentId"
        :model-value="currentOptionsData"
        :schema="currentInputs"
        :is-multi-lang="true"
        :ui-adapter="efiAdapter"
        :locale="efiLocale"
        :options="{ debounceWait: 50, isFlatten: false, logging: { enabled: false } }"
        @update:model-value="onFormUpdate"
      >
        <template #label-append="{ field }">
          <pb-responsive-field-marks :input="field" part="label" />
        </template>
        <template #after-field="{ field }">
          <pb-responsive-field-marks :input="field" part="after" />
        </template>
      </edit-form-inputs>
      <children-manager
        v-if="structuralConfig"
        :key="`cm-${currentId}`"
        :element="currentElement"
        :config="structuralConfig"
      />
      <slot name="sidebar-bottom" />
    </div>
  </aside>

  <!-- Drawer mode: BSidebar overlay (narrow viewports) -->
  <component
    :is="ui.sidebar"
    v-else
    ref="pb-options"
    v-model="isShow"
    class="pb-options pb-sidebar-drawer"
    :title="$t('page-builder.toolbar.options')"
    bg-variant="white"
    sidebar-class="sidebar-lg"
    shadow
    :right="!isOptionsLeft"
    @shown="onShowOptions"
  >
    <div class="scrollable-container scroll-area pb-sidebar__body">
      <slot name="sidebar-top" />
      <div v-if="editingProfileName" class="pb-sidebar__profile-banner">
        <span>{{ $t('page-builder.profiles.editing-banner', { name: editingProfileName }) }}</span>
        <button
          v-if="currentElementHasProfileOverride"
          type="button"
          class="pb-sidebar__profile-reset"
          @click="clearCurrentProfileOverride"
        >
          {{ $t('page-builder.profiles.reset-override') }}
        </button>
      </div>
      <edit-form-inputs
        v-if="isShow"
        ref="pb-options-inputs"
        :key="currentId"
        :model-value="currentOptionsData"
        :schema="currentInputs"
        :is-multi-lang="true"
        :ui-adapter="efiAdapter"
        :locale="efiLocale"
        :options="{ debounceWait: 50, isFlatten: false, logging: { enabled: false } }"
        @update:model-value="onFormUpdate"
      >
        <template #label-append="{ field }">
          <pb-responsive-field-marks :input="field" part="label" />
        </template>
        <template #after-field="{ field }">
          <pb-responsive-field-marks :input="field" part="after" />
        </template>
      </edit-form-inputs>
      <children-manager
        v-if="isShow && structuralConfig"
        :key="`cm-${currentId}`"
        :element="currentElement"
        :config="structuralConfig"
      />
      <slot name="sidebar-bottom" />
    </div>

    <template #footer>
      <div class="pb-sidebar__footer">
        <strong class="pb-sidebar__footer-label">{{ currentElementTitle }}</strong>
        <component
          :is="ui.button"
          pill
          variant="outline-danger"
          size="sm"
          class="pb-sidebar__footer-btn"
          :title="$t('page-builder.editor.close')"
          :aria-label="$t('page-builder.editor.close')"
          @click.stop="pageBuilderStore.hideOptionsPanel()"
        >
          <component :is="ui.icon" icon="x" class="cursor-pointer" />
        </component>
        <component
          :is="ui.button"
          pill
          variant="outline-secondary"
          size="sm"
          class="pb-sidebar__footer-btn"
          :title="$t(isOptionsLeft ? 'page-builder.editor.dock-right' : 'page-builder.editor.dock-left')"
          :aria-label="$t(isOptionsLeft ? 'page-builder.editor.dock-right' : 'page-builder.editor.dock-left')"
          @click="() => (isOptionsLeft = !isOptionsLeft)"
        >
          <component :is="ui.icon" :icon="isOptionsLeft ? 'arrow-right' : 'arrow-left'" class="cursor-pointer" />
        </component>
      </div>
    </template>
  </component>
</template>

<script lang="ts">
import { mapStores } from 'pinia';
import { defineComponent, watch, inject, type Ref } from 'vue';
import * as _ from 'lodash-es';
import { EditFormInputs } from 'vue-edit-form-inputs';

import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useViewport } from '../composables/useViewport';
import { changedOptions, remapOptionsPayload } from './optionsRemap';
import ChildrenManager from './ChildrenManager.vue';
import PbResponsiveFieldMarks from './ResponsiveFieldMarks.vue';

/** Deep merge into a copy; an array is replaced whole, the way the element's own setData() does. */
const mergeReplacingArrays = (target: Record<string, any>, source: Record<string, any>): Record<string, any> =>
  _.mergeWith(_.cloneDeep(target), source, (_objValue: unknown, srcValue: unknown) =>
    Array.isArray(srcValue) ? srcValue : undefined
  );

export default defineComponent({
  name: 'PbElementSidebar',
  components: { EditFormInputs, ChildrenManager, PbResponsiveFieldMarks },

  setup() {
    const ui = useUIAdapter().components;
    const { isWide } = useViewport(1024);
    const store = usePageBuilderStore();

    watch(
      isWide,
      wide => {
        store.setLayoutMode(wide ? 'push' : 'drawer');
      },
      { immediate: true }
    );

    // Null = use the form library's own global adapter registry.
    const efiAdapter = inject<Ref<string | null> | null>('pb-efi-adapter', null);

    return { ui, efiAdapter };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    layoutMode(): 'push' | 'drawer' {
      return this.pageBuilderStore.layoutMode;
    },

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.optionsPanel.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showOptionsPanel();
        } else {
          this.pageBuilderStore.hideOptionsPanel();
        }
      }
    },

    currentElement(): any {
      return this.pageBuilderStore.selected?.element ?? null;
    },

    currentElementTitle(): string {
      const el = this.currentElement;

      if (!el) {
        return '';
      }

      const customName = typeof el.getMetaField === 'function' ? String(el.getMetaField('name') ?? '').trim() : '';

      if (customName) {
        return customName;
      }

      if (typeof el.getTitle === 'function') {
        return el.getTitle() || '';
      }

      return (el.constructor as any)?.getTitle?.() ?? el.getIdentifier?.() ?? '';
    },

    structuralConfig(): any {
      const el = this.currentElement;

      if (!el || typeof el.getStructuralChildrenConfig !== 'function' || !this.pageBuilderStore.can('update', el)) {
        return null;
      }

      return el.getStructuralChildrenConfig();
    },

    /** The profile being edited, or '' for the default appearance (hides the banner). */
    editingProfileName(): string {
      const id = this.pageBuilderStore.activeProfileId;

      if (!id || id === 'default') {
        return '';
      }

      const profile = (this.pageBuilderStore.profiles ?? []).find((p: any) => p.id === id);

      return profile?.name ?? '';
    },

    currentElementHasProfileOverride(): boolean {
      const el = this.currentElement;
      const id = this.pageBuilderStore.activeProfileId;

      return !!el && !!id && typeof el.hasProfileOverride === 'function' && el.hasProfileOverride(id);
    },

    // The form library has its own i18n store driven by this `locale` prop. It is the host UI
    // locale, not `currentLang` (the content tab being edited): interface and content language
    // are independent.
    efiLocale(): string {
      return (this as any).$i18n?.locale ?? 'en';
    }
  },

  data() {
    return {
      isOptionsLeft: false,
      currentId: 0,
      currentOptionsData: {},
      currentInputs: [],
      // What the form holds, as last reported (schema defaults included), and the edits not saved yet.
      formOptions: {} as Record<string, any>,
      pendingOptions: {} as Record<string, any>,
      pendingTarget: null as { id: string | number; element: any } | null,
      loadedElement: null as any,
      saveDebounced: null as _.DebouncedFunc<() => void> | null
    };
  },

  watch: {
    'pageBuilderStore.selected': {
      deep: false,
      handler() {
        if (!this.isShow) {
          return;
        }

        this.onShowOptions();
      }
    },
    // Push mode shows inline (no @shown event), so trigger load when shown; flush pending edits on close.
    isShow(value) {
      if (value && this.layoutMode === 'push') {
        this.$nextTick(() => this.onShowOptions());
      } else if (!value) {
        this.saveDebounced?.flush();
      }
    },

    // Schema labels are cached in `currentInputs` per selection, so rebuild them on a locale change.
    // Do not bump `currentId` (the `:key` remount would drop debounced pending edits and reset
    // scroll/tab state) and do not touch `currentOptionsData` (values do not change with locale).
    '$i18n.locale'(): void {
      const selected = this.pageBuilderStore.selected;

      if (!this.isShow || !selected?.element) {
        return;
      }

      this.currentInputs = [...selected.element.getEditOptions()];
    }
  },

  created() {
    // Per instance and kept in data: a method is re-bound by Vue, which loses the debounced function's flush().
    this.saveDebounced = _.debounce(() => this.savePendingOptions(), 500);
  },

  beforeUnmount() {
    this.saveDebounced?.flush();
  },

  methods: {
    /** Main-tab keys flagged `options.profileScoped: true`; everything else in `main` stays global. */
    getProfileScopedMainKeys(): Set<string> {
      const tabs = (this.currentInputs?.[0] as any)?.items ?? [];
      const mainTab = tabs.find((t: any) => t.key === 'main');
      const inputs = mainTab?.inputs ?? [];

      return new Set(
        inputs
          .filter((input: any) => input?.key && input?.options?.profileScoped === true)
          .map((input: any) => input.key)
      );
    },

    /** Merges live element data with main/additional resolved against the
     *  active profile, so the sidebar form shows the value that's actually
     *  active for the profile currently being edited (not the shared base). */
    buildCurrentOptionsData(componentData: any, element: any): Record<string, unknown> {
      const raw = element.getAllData();

      return Object.assign({}, componentData, raw, {
        main: element.getMainData(),
        additional: element.getAdditionalData()
      });
    },

    /**
     * Every form report goes through here; only what the user changed reaches the element. The form
     * also reports the schema defaults it filled in, and saving those rewrote elements on open.
     */
    onFormUpdate(data: Record<string, any>): void {
      const form: any = this.$refs['pb-options-inputs'];
      // Before the form is mounted (it announces its defaults while it is created) nothing can be an edit.
      const pristine = !form || form.isDirty === false;
      const changes = changedOptions(this.formOptions, data, pristine);

      this.formOptions = _.cloneDeep(data);

      if (!changes) {
        return;
      }

      if (this.loadedElement) {
        this.pendingTarget = { id: this.currentId, element: this.loadedElement };
      }

      this.pendingOptions = mergeReplacingArrays(this.pendingOptions, changes);
      this.saveDebounced?.();
    },

    savePendingOptions(): void {
      const data = this.pendingOptions;
      const target = this.pendingTarget;

      this.pendingOptions = {};
      this.pendingTarget = null;

      if (Object.keys(data).length === 0) {
        return;
      }

      // Element identity, not id: after undo/redo the same id is a new element that must not get the discarded edit.
      const isTargetCurrent = !target || target.element === this.pageBuilderStore.selected?.element;
      const targetComponent =
        !isTargetCurrent && target ? { id: target.id, element: target.element, isPageBuilderElement: true } : null;

      if (!targetComponent && !this.pageBuilderStore.isSelected) {
        return;
      }

      const payload = remapOptionsPayload(data, {
        device: this.pageBuilderStore.activeDevice,
        profileId: this.pageBuilderStore.activeProfileId,
        isNonDefaultProfile: this._isNonDefaultProfile(),
        profileScopedMainKeys: this.getProfileScopedMainKeys()
      });

      this.pageBuilderStore.saveComponentData(targetComponent, payload);
      this.pageBuilderStore.commitHistoryDebounced('data');

      if (!targetComponent) {
        this._reloadAfterOptionsSave(data);
      }
    },

    _isNonDefaultProfile(): boolean {
      const profileId = this.pageBuilderStore.activeProfileId;

      return (
        !!profileId &&
        profileId !== 'default' &&
        (this.pageBuilderStore.profiles ?? []).some((p: any) => p.id === profileId)
      );
    },

    _reloadAfterOptionsSave(data: Record<string, any>): void {
      // A changed picture has a new natural size; the element measures it and the result is saved like an edit.
      if (data.main && ('src' in data.main || 'src-per-language' in data.main)) {
        this.syncMeasuredData();
      }

      // Reload from live element state so the form shows cascade-resolved values,
      // not the raw responsive-bucket payload that was just written.
      const sel = this.pageBuilderStore.selected;

      if (!sel?.element) {
        return;
      }

      const componentData = this.pageBuilderStore.getComponentData(sel.id);

      this.currentOptionsData = this.buildCurrentOptionsData(componentData, sel.element);
      this.formOptions = mergeReplacingArrays(this.formOptions, this.currentOptionsData);

      // The picture field is another control once the picture is per language, and back.
      if ('src-per-language' in (data.main ?? {})) {
        this.currentInputs = [...sel.element.getEditOptions()];
      }
    },

    /** Saves the data an element derives from its own data (an image's natural size) once it is known. */
    async syncMeasuredData(): Promise<void> {
      const element = this.pageBuilderStore.selected?.element;

      if (!element || typeof element.measureSource !== 'function') {
        return;
      }

      const patch = await element.measureSource();

      // The user may have selected another element while the picture loaded.
      if (!patch || this.pageBuilderStore.selected?.element !== element) {
        return;
      }

      this.pageBuilderStore.saveComponentData(null, patch);
      this.pageBuilderStore.commitHistoryDebounced('data');
    },

    clearCurrentProfileOverride(): void {
      const el = this.currentElement;
      const id = this.pageBuilderStore.activeProfileId;

      if (!el || !id || typeof el.clearProfileOverride !== 'function') {
        return;
      }

      el.clearProfileOverride(id);
      this.pageBuilderStore.commitHistoryDebounced('data');
      this.currentOptionsData = this.buildCurrentOptionsData(this.currentOptionsData, el);
      this.formOptions = mergeReplacingArrays(this.formOptions, this.currentOptionsData);
    },

    onShowOptions() {
      this.saveDebounced?.flush();

      const selected = this.pageBuilderStore.selected;

      const hasOptions =
        selected?.element &&
        (selected.element.isHaveOptions() ||
          (typeof selected.element.getStructuralChildrenConfig === 'function' &&
            selected.element.getStructuralChildrenConfig() !== null));

      if (!selected || !selected.element || !hasOptions) {
        this.currentId = 0;
        this.loadedElement = null;
        this.pendingTarget = null;
        this.pendingOptions = {};
        this.isShow = false;
        this.currentOptionsData = {};
        this.currentInputs = [];

        return;
      }

      this.currentId = selected.id;
      this.loadedElement = selected.element;
      this.currentInputs = [...selected.element.getEditOptions()];

      const componentData = this.pageBuilderStore.getComponentData(selected.id);

      this.currentOptionsData = this.buildCurrentOptionsData(componentData, selected.element);
      this.formOptions = _.cloneDeep(this.currentOptionsData);
      this.pendingOptions = {};
      this.pendingTarget = null;

      this.isShow = !!selected;
    },

    onResizeStart(e: MouseEvent) {
      const root = (this.$el as HTMLElement)?.closest('.pb-editor-main') as HTMLElement;

      if (!root) {
        return;
      }

      const startX = e.clientX;
      const styles = getComputedStyle(root);
      const startWidth = parseFloat(styles.getPropertyValue('--pb-sidebar-width')) || 360;
      const min = parseFloat(styles.getPropertyValue('--pb-sidebar-min')) || 280;
      const max = parseFloat(styles.getPropertyValue('--pb-sidebar-max')) || 600;

      const onMove = (ev: MouseEvent) => {
        const dx = startX - ev.clientX;
        const next = Math.max(min, Math.min(max, startWidth + dx));

        root.style.setProperty('--pb-sidebar-width', `${next}px`);
      };

      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    }
  }
});
</script>

<style scoped lang="scss">
.scrollable-container {
  overflow-y: auto;
  max-height: calc(100vh - 120px);
}
.pb-sidebar__body {
  padding: var(--pb-spacing-md, 0.5rem);
  flex: 1;
  min-height: 0;
}
.pb-sidebar__profile-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.8125rem;
  /* Editor tokens, not the page brand: the brand colours are the page content (any colour), and the banner text
     inherited the sidebar ink over them. A host dark skin re-points --pb-color-bg/fg, so it stays readable there. */
  color: var(--pb-color-fg, #212529);
  background: color-mix(in srgb, var(--pb-color-primary, #0d6efd) 12%, var(--pb-color-bg, #ffffff));
  border: 1px solid color-mix(in srgb, var(--pb-color-primary, #0d6efd) 32%, var(--pb-color-border, #e5e7eb));
  border-radius: var(--pb-radius-md, 0.375rem);
  padding: 0.375rem 0.625rem;
  margin-bottom: 0.5rem;
}
.pb-sidebar__profile-reset {
  border: none;
  background: none;
  color: inherit;
  text-decoration: underline;
  cursor: pointer;
  white-space: nowrap;
  flex: 0 0 auto;
}
.pb-sidebar__footer {
  display: flex;
  align-items: center;
  background-color: var(--pb-color-dark-bg, #212529);
  color: var(--pb-color-dark-fg, #f8f9fa);
  padding: var(--pb-spacing-md, 0.5rem) var(--pb-spacing-lg, 1rem);
  gap: var(--pb-spacing-md, 0.5rem);
}
.pb-sidebar__footer-label {
  flex: 1;
}
.pb-sidebar__footer-btn {
  flex-shrink: 0;
}

.pb-sidebar-push {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--pb-color-bg, #fff);
  border-left: 1px solid var(--pb-color-border, #e5e7eb);
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.05);
  height: 100%;
  overflow: hidden;
  flex-shrink: 0;

  .pb-sidebar-push__header {
    display: flex;
    align-items: center;
    gap: var(--pb-spacing-sm, 0.375rem);
    padding: var(--pb-spacing-md, 0.5rem) var(--pb-spacing-lg, 1rem);
    border-bottom: 1px solid var(--pb-color-border, #e5e7eb);
    font-size: var(--pb-font-size-md, 0.875rem);

    strong {
      flex: 1;
    }
  }

  .pb-sidebar-push__close {
    flex-shrink: 0;
  }

  .pb-sidebar-resize {
    position: absolute;
    left: -3px;
    top: 0;
    width: 6px;
    height: 100%;
    cursor: col-resize;
    z-index: 1;

    &:hover {
      background: var(--pb-color-primary, #0d6efd);
      opacity: 0.3;
    }
  }
}
</style>
