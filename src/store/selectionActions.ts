import { markRaw } from 'vue';
import type { ComponentPublicInstance as Vue } from 'vue';
import { deepFindById } from '../core/treeUtils';
import {
  getVueComponent as getVueComponentSel,
  updateSelectedVue as updateSelectedVueSel,
  selectElementById as selectElementByIdSel,
  selectElement as selectElementSel,
  unselectedElement as unselectedElementSel,
  toggleMultiSelected as toggleMultiSelectedSel,
  clearMultiSelected as clearMultiSelectedSel,
  doHover as doHoverSel,
  type SelectionStore
} from './selection';
import type { PBVueComponent } from './selection';

export const selectionActions = {
  /** Resolve a passed Vue instance to its PbElement wrapper (delegates to `selection.ts`). */
  getVueComponent(vueElement: Vue): PBVueComponent | null {
    return getVueComponentSel(this as unknown as SelectionStore, vueElement);
  },

  updateSelectedVue(vueElement: Vue) {
    updateSelectedVueSel(this as unknown as SelectionStore, vueElement);
  },

  /**
   * Select an element by id, walking a tree (typically `builder.items()`). Sets `selected.element`
   * only; the vue instance cannot be resolved without a component reference.
   */
  selectElementById(rootStructure: any, id: string) {
    selectElementByIdSel(this as unknown as SelectionStore, rootStructure, id);
  },

  selectElement(component: Vue) {
    selectElementSel(this as unknown as SelectionStore, component);
  },

  unselectedElement() {
    unselectedElementSel(this as unknown as SelectionStore);
  },

  /** Ctrl/Cmd+click on a layers-panel node: toggle membership. */
  toggleMultiSelected(entry: { id: string | number; element: any }) {
    toggleMultiSelectedSel(this as unknown as SelectionStore, entry);
  },

  clearMultiSelected() {
    clearMultiSelectedSel(this as unknown as SelectionStore);
  },

  doHover(component: Vue) {
    // Hover changes are suppressed during a drag inside the shared helper.
    doHoverSel(this as unknown as SelectionStore, component);
  },

  /**
   * Re-point `selected` / `multiSelected` at the instances of the CURRENT element tree. Call right
   * after an action that swaps the tree wholesale (undo/redo parse, draft restore, import): the old
   * references keep their ids but are detached, so writing into them changes nothing on the page.
   * A found selection gets a NEW `selected` object (ElementSidebar shallow-watches it) with `vue`
   * reset (PbElement's mounted() re-attaches it); a missing id drops the selection.
   */
  _revalidateSelectedElements(): void {
    if (this.selected?.id) {
      const live = deepFindById(this.builderRef.items(), String(this.selected.id));

      if (live) {
        if (this.selected.element !== live) {
          this.selected = {
            id: this.selected.id,
            element: markRaw(live),
            vue: null as any
          };
        } else {
          this.selected.vue = null as any;
        }
      } else if (this.isSelected) {
        this.unselectedElement();
      }
    }

    if (this.multiSelected.length > 0) {
      const next: Array<{ id: string | number; element: any }> = [];

      for (const entry of this.multiSelected) {
        const live = deepFindById(this.builderRef.items(), String(entry.id));

        if (live) {
          next.push({ id: entry.id, element: live });
        }
      }

      this.multiSelected = next;
    }
  }
};
