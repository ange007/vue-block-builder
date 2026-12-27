import { inject, provide } from 'vue';
import type { UIAdapter } from '../adapters/base/UIAdapter';
import { PB_ADAPTER_KEY } from '../adapters/base/UIAdapter';
import { getAdapter, resolveDefaultAdapter } from '../adapters/registry';

export {
  registerAdapter,
  setAdapter,
  getAdapter,
  registerSection,
  registerBlock,
  registerElement,
  overrideTemplate
} from '../adapters/registry';

let _fallbackAdapter: UIAdapter | null = null;

export function provideUIAdapter(adapter: UIAdapter): void {
  provide(PB_ADAPTER_KEY, adapter);
}

export function useUIAdapter(): UIAdapter {
  // 1. Check component-tree injection (per-editor-instance override)
  const injected = inject<UIAdapter | undefined>(PB_ADAPTER_KEY, undefined);

  if (injected) {
    return injected;
  }

  // 2. Fall back to global registry active adapter
  const global = getAdapter();

  if (global) {
    return global;
  }

  // 3. Hard fallback: the default adapter
  if (!_fallbackAdapter) {
    _fallbackAdapter = resolveDefaultAdapter();
  }

  return _fallbackAdapter;
}

export function useAdapterComponent(key: keyof UIAdapter['components']): UIAdapter['components'][typeof key] {
  const adapter = useUIAdapter();

  return adapter.components[key];
}
