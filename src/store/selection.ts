// @ts-nocheck - pre-existing type errors (see `tsc` with this line removed); fix them, then drop this line

import { markRaw } from 'vue';
import type { ComponentPublicInstance as Vue } from 'vue';
import { deepFindById } from '../core/treeUtils';
import * as _ from 'lodash-es';

/** The PbElement wrapper; `PBVueComponent` in state.ts is not exported, so the used surface is mirrored here. */
export type PBVueComponent = Vue & {
  id: number | string;
  isPageBuilderElement: boolean;
  element: any;
};

/** The store surface the selection helpers need, injected to avoid a circular import. */
export interface SelectionStore {
  isSelected: boolean;
  selected: { id: string | number | null; element: any | null; vue: PBVueComponent | null };
  multiSelected: Array<{ id: string | number; element: any }>;
  hovered: PBVueComponent | null;
  isHovered: boolean;
  isHoveredOther: boolean;
  isDragging: boolean;
  getVueComponent(vueElement: Vue): PBVueComponent | null;
}

const RADIUS_MAP: Record<string, string> = { none: '0', sm: '0.25rem', md: '0.5rem', lg: '1rem' };

/** Debounced (50ms) so rapid cursor movement over siblings doesn't flicker hover outlines. */
const _debouncedHover = _.debounce((store: SelectionStore, component: Vue | null) => {
  if (!component) {
    store.hovered = null;
    store.isHovered = false;
    store.isHoveredOther = false;

    return;
  }

  const targetComponent: PBVueComponent = store.getVueComponent(component);

  store.hovered = targetComponent;
  store.isHovered = true;
  store.isHoveredOther = store.selected.id && targetComponent.id !== store.selected.id;
}, 50);

/** Resolve a passed Vue instance to its PbElement wrapper. */
export function getVueComponent(store: SelectionStore, vueElement: Vue): PBVueComponent | null {
  if ((vueElement as any).isPageBuilderElement) {
    return vueElement as PBVueComponent;
  }

  let targetComponent: PBVueComponent = vueElement.$parent as PBVueComponent;

  if (
    vueElement.$slots.default &&
    (!targetComponent.isPageBuilderElement || targetComponent.element.getIdentifier() !== 'column')
  ) {
    targetComponent = vueElement.$slots.default[0]?.componentInstance as PBVueComponent;
  }

  if (!targetComponent) {
    throw new Error('[PB][Builder] Component not found');
  }

  return targetComponent;
}

/** Attach the resolved wrapper to `selected.vue`; a non-PbElement target drops the selection. */
export function updateSelectedVue(store: SelectionStore, vueElement: Vue) {
  const targetComponent: PBVueComponent = store.getVueComponent(vueElement);

  if (!targetComponent.isPageBuilderElement) {
    store.isSelected = false;
    store.selected = {
      id: null,
      element: null,
      vue: null
    };

    return;
  }

  store.selected.vue = targetComponent;
}

/**
 * Select an element by id, walking a tree (typically `builder.items()`). Sets `selected.element`
 * only; the vue instance cannot be resolved without a component reference.
 */
export function selectElementById(store: SelectionStore, rootStructure: any, id: string) {
  if (!id || !rootStructure) {
    return;
  }

  const el = deepFindById(rootStructure, id);

  if (!el) {
    return;
  }

  store.isSelected = true;
  store.selected = {
    id,
    element: markRaw(el),
    vue: null as any
  };
}

/** Select a component clicked on the canvas / layers panel; drops any multi-selection so the bulk-action bar doesn't show a stale one. */
export function selectElement(store: SelectionStore, component: Vue) {
  if (!component) {
    return;
  }

  let targetComponent: PBVueComponent = component as PBVueComponent;

  if (!component.isPageBuilderElement) {
    targetComponent = store.getVueComponent(component);
  }

  if ((store.selected.id && store.selected.id === targetComponent.id) || !targetComponent.element.canBeSelected()) {
    return;
  }

  if (!targetComponent.isPageBuilderElement) {
    unselectedElement(store);

    return;
  }

  store.multiSelected = [];
  store.isSelected = true;
  store.selected = {
    id: targetComponent.id,
    element: markRaw(targetComponent.element),
    vue: markRaw(targetComponent)
  };
}

/** Drop the current selection and any multi-selection. */
export function unselectedElement(store: SelectionStore) {
  store.isSelected = false;
  store.selected = {
    id: null,
    element: null,
    vue: null
  };
  store.multiSelected = [];
}

/** Ctrl/Cmd+click on a layers-panel node: add if absent, remove if present. */
export function toggleMultiSelected(store: SelectionStore, entry: { id: string | number; element: any }) {
  const idx = store.multiSelected.findIndex((e: any) => e.id === entry.id);

  if (idx >= 0) {
    store.multiSelected = store.multiSelected.filter((_: any, i: number) => i !== idx);
  } else {
    store.multiSelected = [...store.multiSelected, entry];
  }
}

/** Clear the layers-panel multi-selection. */
export function clearMultiSelected(store: SelectionStore) {
  store.multiSelected = [];
}

/** Debounced; ignored while a drag is in progress. */
export function doHover(store: SelectionStore, component: Vue) {
  if (store.isDragging) {
    return;
  }

  _debouncedHover(store, component);
}

export { RADIUS_MAP };
