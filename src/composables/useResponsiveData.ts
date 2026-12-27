import { getActivePinia } from 'pinia';
import type { DeviceMode } from '../store/usePageBuilderStore';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

/**
 * Resolve a key across the responsive cascade for the given device.
 * Cascade: mobile → tablet → desktop (flat).
 * Pure function — accepts plain data object, callable from any context.
 */
export function resolveResponsiveData(data: any, key: string, device: DeviceMode): any {
  if (!data) {
    return undefined;
  }

  if (device === 'mobile') {
    const m = data?.responsive?.mobile?.[key];

    if (m !== undefined) {
      return m;
    }

    const t = data?.responsive?.tablet?.[key];

    if (t !== undefined) {
      return t;
    }

    return data[key];
  }

  if (device === 'tablet') {
    const t = data?.responsive?.tablet?.[key];

    if (t !== undefined) {
      return t;
    }

    return data[key];
  }

  return data[key];
}

/** Reads activeDevice from the store, accessed lazily so tests without Pinia can import useBlock. */
export function useResponsiveData(element: any) {
  let store: ReturnType<typeof usePageBuilderStore> | null = null;

  function getResponsiveData(key: string, defaultValue?: any): any {
    // The pure renderer can run without an active Pinia (a consumer that never installs the editor store):
    // no per-device override then, so resolve against 'desktop'.
    let device: DeviceMode = 'desktop';

    if (getActivePinia()) {
      store ??= usePageBuilderStore();
      device = store.activeDevice as DeviceMode;
    }

    const data = element?.getData?.('main') ?? {};
    const value = resolveResponsiveData(data, key, device);

    return value !== undefined ? value : defaultValue;
  }

  return { getResponsiveData };
}
