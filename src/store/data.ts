// Pinia-free: the store passes in its state slice and `getVueComponent`, so there is no
// circular import with usePageBuilderStore.ts.
// Keep under 500 lines and every exported function under 80 - data.spec.ts enforces both.

import type { ComponentPublicInstance as Vue } from 'vue';

/** The PbElement wrapper; `PBVueComponent` in state.ts is not exported, so the used surface is mirrored here. */
type PBVueComponent = Vue & {
  id: number | string;
  isPageBuilderElement: boolean;
  element: any;
};

/** The store surface saveComponentData needs, injected to avoid a circular import. */
export interface DataStore {
  /** Store-side per-id data cache, read by `getComponentData`. */
  componentsData: Record<string, Record<string, unknown>>;
  /** Current selection; the sidebar path edits `selected.vue` / `selected.element`. */
  selected: { id: string | number | null; element: any | null; vue: PBVueComponent | null };
}

/**
 * Writes a block's data into both places that hold it: the live element (`setData`, what the
 * rendered block reads) and `store.componentsData[id]` (read by `getComponentData` and history
 * snapshots). Both must stay in sync.
 */
export function saveComponentData(
  store: DataStore,
  component: PBVueComponent | null,
  data: Record<string, unknown>,
  getVueComponent?: (vue: PBVueComponent) => PBVueComponent | null
): void {
  let targetComponent: PBVueComponent;
  let selectedId: string | number | null;

  // Sidebar path (no component passed): target `selected.element`, not `selected.vue`. The vue
  // reference is dropped when the tree is rebuilt (undo/redo/draft restore) and re-attached
  // asynchronously, while the element stays the live instance, so the next commitHistory serialises the edit.
  const fallbackElement = store.selected?.element;

  if (!component && !store.selected?.vue && !fallbackElement) {
    return;
  }

  if (!component) {
    selectedId = store.selected.id;
    targetComponent = (store.selected.vue ?? fallbackElement) as PBVueComponent;
  } else {
    selectedId = component.id;
    targetComponent = getVueComponent ? getVueComponent(component) : (component as unknown as PBVueComponent);
  }

  store.componentsData = Object.assign({}, store.componentsData, { [selectedId]: { ...data } });

  const element = (targetComponent as any)?.element ?? store.selected?.element;

  if (element && typeof element.setData === 'function') {
    element.setData(data);
  }
}

/** Getter factory: per-id reader over the data cache. */
export function makeGetComponentData(state: { componentsData: Record<string, Record<string, unknown>> }) {
  return (componentId: string): Record<string, unknown> => state.componentsData[componentId];
}
