// The editor's side of global sections: what the badge of a reference, the "Global sections" group of the insert
// modal and the "Save as global section" button do. The host answers through hooks (props of the editor); the
// page changes through the store's replace / insert actions, so each is one undo step.
import { inject, provide, reactive, type PropType } from 'vue';
import { deepFindById } from '../core/treeUtils';
import {
  PB_GLOBAL_EDITOR_KEY,
  globalNodesOf,
  globalReferenceNode,
  withFreshIds,
  withoutGlobalRefs,
  type GlobalSectionListItem,
  type GlobalSectionMap,
  type IGlobalEditor,
  type SaveGlobalSectionFn
} from '../utils/globalSections';
import { referenceKey } from '../composables/useGlobalSections';

export const globalSectionEditorProps = {
  /** `[{ key, name }]`: the globals the picker offers ("Global sections" group of the add-section modal). */
  globalSectionList: {
    type: Array as PropType<GlobalSectionListItem[]>,
    default: () => []
  },
  /** `(key) => void`: the host opens the global for editing ("Edit globally"). Without it the action is hidden. */
  onEditGlobalSection: {
    type: Function as PropType<((key: string) => void) | null>,
    default: null
  },
  /**
   * `({ name, nodes }) => Promise<string>`: the host stores the section as a new global and answers its key. Without it
   * "Save as global section" is not offered.
   */
  onSaveGlobalSection: {
    type: Function as PropType<SaveGlobalSectionFn | null>,
    default: null
  }
};

/** The "Save as global section" request in progress: shown in a modal, read by the toolbar button. */
export interface IGlobalSaveRequest {
  elementId: string | null;
  name: string;
  busy: boolean;
  error: string;
}

export interface IGlobalSectionsEditor extends IGlobalEditor {
  list(): GlobalSectionListItem[];
  /** Insert a reference to `key` at the zero-based `index` of the page (appended without it). */
  insertReference(key: string, index?: number | null): boolean;
  canSave(element: unknown): boolean;
  save: IGlobalSaveRequest;
  requestSave(element: any): void;
  cancelSave(): void;
  confirmSave(name: string): Promise<boolean>;
}

function readableError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : String(error ?? 'Error');
}

/** Editor `setup()`: builds the API and provides it to the badge, the insert modal and the toolbar. */
export function provideGlobalSectionsEditor(props: any, store: any): IGlobalSectionsEditor {
  const save = reactive<IGlobalSaveRequest>({ elementId: null, name: '', busy: false, error: '' });
  const topLevel = (element: any): boolean => !!element && !element.getParent?.();

  const api: IGlobalSectionsEditor = {
    list: () => (Array.isArray(props.globalSectionList) ? props.globalSectionList : []),
    nameOf: key => api.list().find(item => item.key === key)?.name ?? key,
    canEdit: () => typeof props.onEditGlobalSection === 'function',
    edit: key => {
      props.onEditGlobalSection?.(key);
    },
    canDetach: (element: any) => store.can('remove', element) && store.can('insert', null),
    detach: (element: any) => {
      const nodes = globalNodesOf(props.globalSections as GlobalSectionMap | null, referenceKey(element));

      if (nodes) {
        store.replaceSectionWith(element.getId(), withFreshIds(withoutGlobalRefs(nodes)));
      }
    },
    insertReference: (key, index) =>
      store.insertNode(globalReferenceNode(key), typeof index === 'number' ? { index } : {}).ok === true,
    canSave: (element: any) =>
      typeof props.onSaveGlobalSection === 'function' &&
      topLevel(element) &&
      element.getIdentifier() !== 'global-section' &&
      store.can('remove', element) &&
      store.can('insert', null),
    save,
    requestSave: (element: any) => {
      Object.assign(save, { elementId: element.getId(), name: '', busy: false, error: '' });
    },
    cancelSave: () => {
      Object.assign(save, { elementId: null, name: '', busy: false, error: '' });
    },
    confirmSave: async (name: string) => {
      const element: any = save.elementId ? deepFindById(store.builderRef?.items(), save.elementId) : null;

      if (!element || typeof props.onSaveGlobalSection !== 'function') {
        api.cancelSave();

        return false;
      }

      save.busy = true;
      save.error = '';

      try {
        const key = await props.onSaveGlobalSection({
          name,
          nodes: [JSON.parse(JSON.stringify(element.toObject(true)))]
        });

        if (typeof key !== 'string' || key === '') {
          throw new Error('The host did not answer with the key of the new global section.');
        }

        const result = store.replaceSectionWith(element.getId(), [globalReferenceNode(key)]);

        if (!result.ok) {
          throw new Error(result.message);
        }
      } catch (error) {
        save.busy = false;
        save.error = readableError(error);

        return false;
      }

      api.cancelSave();

      return true;
    }
  };

  provide(PB_GLOBAL_EDITOR_KEY, api);

  return api;
}

/** The editor API of the surrounding editor; null outside one. */
export function useGlobalSectionsEditor(): IGlobalSectionsEditor | null {
  return inject<IGlobalSectionsEditor | null>(PB_GLOBAL_EDITOR_KEY, null);
}
