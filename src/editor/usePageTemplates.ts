// Page templates in the editor: the built-in ones plus the host's `page-templates`, offered on an empty page and from
// the toolbar's "more" menu. Applying one writes a copy with fresh ids as one undo step.
import { inject, provide, reactive, type PropType } from 'vue';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { getBuiltInTemplates } from '../utils/pageTemplates';
import { withFreshIds, type PageTemplate } from '../utils/globalSections';

/** The injection key of the editor's template API. */
export const PB_PAGE_TEMPLATES_KEY = 'pb-page-templates';

export const pageTemplateProps = {
  /** `[{ id, name, thumbnail?, schema }]`: the host's own page templates, offered next to the built-in ones. */
  pageTemplates: {
    type: Array as PropType<PageTemplate[]>,
    default: () => []
  }
};

export interface IPageTemplates {
  list(): PageTemplate[];
  /** What the picker shows for a template: the translated name of a built-in one, else its own name. */
  nameOf(template: PageTemplate): string;
  pageEmpty(): boolean;
  canApply(): boolean;
  /** The "Start from template" dialog of the toolbar menu. */
  modal: { open: boolean; pending: PageTemplate | null };
  openModal(): void;
  closeModal(): void;
  /** Apply now on an empty page; on a page with content ask first (`modal.pending`). */
  choose(template: PageTemplate): boolean;
  confirmPending(): boolean;
  cancelPending(): void;
  apply(template: PageTemplate): boolean;
}

/** Editor `setup()`: builds the template API and provides it to the picker, the dialog and the toolbar. */
export function providePageTemplates(props: any, store: any): IPageTemplates {
  const { t } = usePageBuilderI18n();
  const builtIn = getBuiltInTemplates();
  const modal = reactive<{ open: boolean; pending: PageTemplate | null }>({ open: false, pending: null });

  const api: IPageTemplates = {
    list: () => [...builtIn, ...(Array.isArray(props.pageTemplates) ? props.pageTemplates : [])],
    nameOf: template => {
      const key = `page-builder.templates.names.${template.id}`;
      const text = builtIn.includes(template) ? t(key) : key;

      return text === key ? template.name : text;
    },
    pageEmpty: () => (store.builderRef?.count() ?? 0) === 0,
    canApply: () => store.can('insert', null) && (api.pageEmpty() || store.can('remove', null)),
    modal,
    openModal: () => {
      modal.open = true;
      modal.pending = null;
    },
    closeModal: () => {
      modal.open = false;
      modal.pending = null;
    },
    apply: template => !!store.replacePageWith(withFreshIds(template.schema)).ok,
    choose: template => {
      if (!api.pageEmpty()) {
        modal.pending = template;

        return false;
      }

      return api.apply(template);
    },
    confirmPending: () => {
      const template = modal.pending;

      api.closeModal();

      return template ? api.apply(template) : false;
    },
    cancelPending: () => {
      modal.pending = null;
    }
  };

  provide(PB_PAGE_TEMPLATES_KEY, api);

  return api;
}

export function usePageTemplates(): IPageTemplates | null {
  return inject<IPageTemplates | null>(PB_PAGE_TEMPLATES_KEY, null);
}
