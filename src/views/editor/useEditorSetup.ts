import { inject, provide, computed, watch, onMounted, onBeforeUnmount, getCurrentInstance } from 'vue';
import { startAutosave } from './autosave';
import { createPluginRegistry, pluginRegistry as globalPluginRegistry } from 'vue-edit-form-inputs';
import { initializeBuilderPlugins } from '../../editor-inputs';
import { usePageBuilderStore } from '../../store/usePageBuilderStore';
import { usePageBuilderRoot } from '../../composables/usePageBuilderRoot';
import { useUIAdapter, setAdapter } from '../../composables/useUIAdapter';
import { resolveDefaultAdapterName } from '../../adapters/registry';
import { useAnimationObserver } from '../../composables/useAnimationObserver';
import { useKeyboardShortcuts } from '../../composables/useKeyboardShortcuts';
import { PB_CATALOG_KEY, createCatalogFilter } from '../../composables/useCatalog';
import { provideEditorIntegrations } from '../../composables/useIntegrations';
import { provideGlobalSections } from '../../composables/useGlobalSections';
import { provideGlobalSectionsEditor } from '../../editor/useGlobalSectionsEditor';
import { providePageTemplates } from '../../editor/usePageTemplates';
import { stopHostEvents, commandContext } from './hostEvents';
import { usePageBuilderI18n } from '../../composables/usePageBuilderI18n';
import { BRAND_ROLE_NAMES, roleValueVar } from '../../utils/brandRoles';

const EFI_ADAPTER_MAP: Record<string, string> = {
  'tailwind-vue3': 'tailwind3',
  'bootstrap-vue3': 'bootstrap-vue3',
  native: 'native'
};

/** Wires the PB adapter and provides the adapter-related and flag injections. */
function provideAdapterAndFlags(props: any): void {
  // Wire PB adapter + matching EFI adapter when `adapter` prop provided.
  if (props.adapter) {
    setAdapter(props.adapter);
  }

  // Falls back to the default adapter (`resolveDefaultAdapterName()`), not null: a null fallback left the sidebar's
  // schema-driven structural inputs (Main/Additional/Custom tabs) on vue-edit-form-inputs' bare 'native' adapter,
  // unstyled, for every consumer that omits the `adapter` prop.
  const resolvedEfiAdapter = computed<string>(
    () => EFI_ADAPTER_MAP[props.adapter] ?? EFI_ADAPTER_MAP[resolveDefaultAdapterName()]
  );

  provide('pb-efi-adapter', resolvedEfiAdapter);
  provide('pb-allow-custom-js', !!props.allowCustomJs);
  provide('pb-allow-raw-html', !!props.allowRawHtml);
  // Per-editor insert catalog (allowedBlocks / hiddenBlocks), read lazily from the props.
  provide(
    PB_CATALOG_KEY,
    createCatalogFilter(() => props)
  );
  provideEditorIntegrations(props);
}

/** Builder-scoped plugin registry plus the brand-colour injections for the pickers. */
function providePluginsAndBrand(props: any, store: any): void {
  // Builder-scoped registry overlaying the global one, so `image` (and future plugins) can be overridden without
  // leaking into project-level forms.
  const builderRegistry = createPluginRegistry(globalPluginRegistry);

  initializeBuilderPlugins(builderRegistry, {
    uploadConfig: props.imageUpload || undefined
  });
  // Provide the registry itself (EditFormInputs injects it) and the upload config (BuilderImagePlugin reads it).
  provide('pbPluginRegistry', builderRegistry);
  provide('pbBuilderImageUpload', props.imageUpload || null);
  provide('pbBuilderIconConfig', props.icons || null);

  const { t } = usePageBuilderI18n();

  store.applyBrandRoleVars?.();

  // Brand colors → color picker swatches.
  // efi-color-palette: reactive array consumed by color-palette inputs as custom swatches.
  // pb-theme-color-tokens: named CSS-var tokens consumed when useThemeColors:true.
  provide(
    'efi-color-palette',
    computed(() => store.brandKit.colors.filter((c: string) => !!c))
  );
  provide(
    'pb-theme-color-tokens',
    computed(() => [
      ...store.brandKit.colors
        .map((c: string, i: number) => ({
          name: `color${i + 1}`,
          label: `Color ${i + 1}`,
          cssVar: `--pb-brand-color-${i + 1}`
        }))
        .filter((_: any, i: number) => !!store.brandKit.colors[i]),
      // The colour roles: a swatch stores `var(--pb-role-<role>)`, which the render root always defines.
      ...BRAND_ROLE_NAMES.map(role => ({
        name: `role-${role}`,
        label: t(`page-builder.brand.roles.names.${role}`),
        cssVar: roleValueVar(role)
      }))
    ])
  );
}

/** Unmount cleanup: the beforeunload guard, fullscreen, the commit hook and the pending emit. */
function registerUnmountCleanup(store: any, beforeUnloadRef: { fn: ((e: BeforeUnloadEvent) => void) | null }): void {
  // The instance proxy, for the unmount cleanup below — setup() has no `this`, and the
  // data()/methods it must reach exist only on the proxy.
  const editorInstance = getCurrentInstance();

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined' && beforeUnloadRef.fn) {
      window.removeEventListener('beforeunload', beforeUnloadRef.fn);
    }

    if (store.isFullscreen) {
      store.setFullscreen(false);
    }

    // The store outlives the editor: hand its commitHistory back before dropping the
    // pending emit, so a later commit schedules nothing for this (dead) instance.
    const self = editorInstance?.proxy as any;

    if (self && typeof self._restoreStructureEmitHook === 'function') {
      self._restoreStructureEmitHook();
    }

    stopHostEvents(self);

    if (self?.structureEmitTimer) {
      clearTimeout(self.structureEmitTimer);
      self.structureEmitTimer = null;
    }
  });
}

/**
 * Connects the host's `commands` prop to the store (palette, toolbar and shortcuts read them there). The
 * binding reads the props and the instance lazily; the instance is the proxy that exists once mounted.
 */
function bindHostCommands(props: any, store: any): void {
  const instance = getCurrentInstance();
  const self = (): any => instance?.proxy;

  store.bindHostCommands({
    commands: () => props.commands,
    context: () => commandContext(self()),
    report: (error: Record<string, unknown>) => self()?.$emit('error', error)
  });
  onMounted(() => store.reportHostCommandProblems());
  watch(
    () => props.commands,
    () => store.reportHostCommandProblems()
  );
  onBeforeUnmount(() => store.unbindHostCommands());
}

/** Editor `setup()`: binds the store and the builder, provides the injections, returns the setup state. */
export function setupEditor(props: any) {
  const store = usePageBuilderStore();

  store.setEditorMode(true);
  const ui = useUIAdapter().components;
  const root = usePageBuilderRoot(props);
  // The host's stable page identity (Index.vue's `page-key`), '' when it gave none: history
  // then lives in memory only and nothing is stored or offered for recovery. Read now and
  // watched after mount (watchPageUid): a host may only know it once the page has loaded.
  const pageUidFn = inject<() => string>('pb-page-uid', () => '');
  const pageUid = pageUidFn ? pageUidFn() : '';
  // When the server copy of the page was last saved (`server-updated-at`); decides whether a
  // stored draft is newer than it.
  const serverUpdatedAtFn = inject<() => unknown>('pb-server-updated-at', () => null);

  if (root.builder) {
    store.bindBuilder(root.builder, pageUid || null);
  }

  store.setHistoryLimit(props.historyLimit);
  store.setPermissions(props.permissions);
  watch(
    () => props.permissions,
    value => store.setPermissions(value),
    { deep: true }
  );
  store.setDraftStorage(props.draftStorage);

  provideAdapterAndFlags(props);

  if (props.rtl !== null) {
    store.setRtl(!!props.rtl);
  }

  // Wire host-supplied themes into the store. Empty list = no switcher.
  store.setAvailableThemes(props.themes ?? []);

  // Feature switches (default all-on; explicit false disables).
  store.setFeatures(props.features ?? null);

  providePluginsAndBrand(props, store);

  // Global sections (shown read-only on the canvas, picked in the insert modal) and page templates.
  provideGlobalSections(props);

  const globals = provideGlobalSectionsEditor(props, store);
  const templates = providePageTemplates(props, store);

  // Mutable slot — filled by mounted() once component data is ready
  const onSaveRef: { fn: () => void } = { fn: () => {} };

  useKeyboardShortcuts(
    (key: string) => (root as any).t?.(key) ?? key,
    () => root.builder?.items() ?? [],
    () => onSaveRef.fn(),
    (e: KeyboardEvent) => store.runHostShortcut(e)
  );

  bindHostCommands(props, store);

  // Editor: reveal immediately; the canvas scrolls in its own container, so scroll triggers would leave sections at opacity:0.
  useAnimationObserver(undefined, { revealImmediately: true });

  const beforeUnloadRef: { fn: ((e: BeforeUnloadEvent) => void) | null } = { fn: null };

  registerUnmountCleanup(store, beforeUnloadRef);

  // The `autosave` prop: save on its own while dirty (the timers stop with the editor).
  const instance = getCurrentInstance();

  onMounted(() => startAutosave(instance?.proxy));

  return { ui, ...root, globals, templates, onSaveRef, beforeUnloadRef, serverUpdatedAtFn, pageUidFn };
}
