import type { UIAdapter, UIAdapterTemplates, TemplateEntry } from './base/UIAdapter';
import { createEmptyTemplates } from './base/UIAdapter';
import { createBootstrapVue3Adapter } from './vue3/bootstrap-vue3';

/**
 * The name of the default adapter (bootstrap-vue-next) for the editor and the global registry
 * (`getAdapter()`). The renderer has its own default, `native` (see render-adapter.ts), so that
 * public pages need no UI framework.
 */
const DEFAULT_ADAPTER = 'bootstrap-vue3';

export function resolveDefaultAdapterName(): 'bootstrap-vue3' {
  return DEFAULT_ADAPTER;
}

/**
 * A fresh instance of the default adapter (bootstrap-vue3 / bootstrap-vue-next). The ONE place
 * that picks it: `<PageBuilder>`'s `adapter` prop, `useUIAdapter()`'s last resort, the editor's
 * form adapter and the package entry's registration all go through it.
 */
export function resolveDefaultAdapter(): UIAdapter {
  return createBootstrapVue3Adapter();
}

const _adapters = new Map<string, UIAdapter>();
let _currentName = '';
let _defaultEnsured = false;

/**
 * Guarantee a usable default adapter (bootstrap-vue3) is registered AND selected.
 * Idempotent. Called by usePageBuilderRoot so the standalone `/editor` and `/renderer`
 * sub-entry bundles work without the host having to manually register+set an adapter —
 * without this, getRenderTemplate() returns undefined and the page renders blank.
 * A host can still override by registering+setting another adapter afterwards.
 */
export function ensureDefaultAdapter(): void {
  if (_defaultEnsured) {
    return;
  }

  if (!_adapters.has(DEFAULT_ADAPTER)) {
    registerAdapter(resolveDefaultAdapter());
  }

  if (!_currentName) {
    setAdapter(DEFAULT_ADAPTER);
  }

  _defaultEnsured = true;
}

export function registerAdapter(adapter: UIAdapter): void {
  if (!adapter.templates) {
    adapter.templates = createEmptyTemplates();
  }

  _adapters.set(adapter.name, adapter);
}

export function setAdapter(name: string): void {
  if (!_adapters.has(name)) {
    console.warn(`[page-builder] Adapter "${name}" not registered.`);

    return;
  }

  _currentName = name;
}

export function getAdapter(name?: string): UIAdapter | undefined {
  if (name) {
    return _adapters.get(name);
  }

  return _currentName ? _adapters.get(_currentName) : undefined;
}

function setTemplate(
  target: { caller: string; scope: keyof UIAdapterTemplates; mode: 'render' | 'edit' },
  identifier: string,
  adapterName: string,
  fn: TemplateEntry
): void {
  const adapter = _adapters.get(adapterName);

  if (!adapter) {
    console.warn(`[page-builder] ${target.caller}: adapter "${adapterName}" not found.`);

    return;
  }

  if (!adapter.templates) {
    adapter.templates = createEmptyTemplates();
  }

  adapter.templates[target.scope][target.mode][identifier] = fn;
}

export function registerSection(
  identifier: string,
  adapterName: string,
  mode: 'render' | 'edit',
  fn: TemplateEntry
): void {
  setTemplate({ caller: 'registerSection', scope: 'sections', mode }, identifier, adapterName, fn);
}

export function registerBlock(
  identifier: string,
  adapterName: string,
  mode: 'render' | 'edit',
  fn: TemplateEntry
): void {
  setTemplate({ caller: 'registerBlock', scope: 'blocks', mode }, identifier, adapterName, fn);
}

export function registerElement(
  identifier: string,
  adapterName: string,
  mode: 'render' | 'edit',
  fn: TemplateEntry
): void {
  setTemplate({ caller: 'registerElement', scope: 'elements', mode }, identifier, adapterName, fn);
}

export function overrideTemplate(
  scope: keyof UIAdapterTemplates,
  mode: 'render' | 'edit',
  identifier: string,
  adapterName: string,
  fn: TemplateEntry
): void {
  setTemplate({ caller: 'overrideTemplate', scope, mode }, identifier, adapterName, fn);
}

/** Test helper — resets all state */
export function clearAdapterRegistry(): void {
  _adapters.clear();
  _currentName = '';
}
