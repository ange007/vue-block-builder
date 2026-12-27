import { computed, getCurrentInstance, inject, nextTick, reactive, type Component } from 'vue';
import { pickLocale } from '../utils/multiLang';
import {
  BUILT_IN_FIELD_TYPES,
  navigateTo,
  normalizeSearchFields,
  plainValue,
  resolveSearchUrl,
  submitTemplates,
  type ISearchField
} from '../utils/searchForm';
import { useEditorMode } from './useEditorMode';
import { useLinks } from './useLinks';
import { usePageBuilderI18n } from './usePageBuilderI18n';
import type { IBaseElement } from '../core/interfaces';

/** The host's `onSearchSubmit` hook, as the renderer provides it. */
export const PB_SEARCH_SUBMIT_KEY = 'pb-search-submit';
/** The host's registry of input plugins (`inputRegistry` prop), as the renderer provides it. */
export const PB_INPUT_REGISTRY_KEY = 'pb-input-registry';

export interface ISearchSubmitContext {
  /** The URL the section's templates give for these values, or null. */
  url: string | null;
  /** The shown text of each field (the label of a chosen option), by field key. */
  labels: Record<string, string>;
  /** The page language, as `{locale}` in a template gets it; empty when the page has none. */
  locale: string;
}

/**
 * `(values) => string | false | void`, called when a valid form is submitted. A string is the URL to go to (the
 * section's templates are skipped); `false` means the host handled it and the builder does nothing; nothing means
 * "use the section's URL templates".
 */
export type TSearchSubmitHook = (
  values: Record<string, string>,
  context: ISearchSubmitContext
) => string | false | void | Promise<string | false | void>;

/** What the builder needs of the host's registry of input plugins: EFI's `pluginRegistry` has it. */
export interface IInputRegistry {
  get(type: string): Component | null;
}

type TFieldsState = ReturnType<typeof useSearchFields>;

/** The fields of the section and what the visitor has put into them. */
function useSearchFields(getElement: () => IBaseElement) {
  const instance = getCurrentInstance()?.proxy as any;
  const registry = inject<IInputRegistry | null>(PB_INPUT_REGISTRY_KEY, null);
  const { pageLocale } = useLinks();
  const locale = (): string | undefined => instance?.$i18n?.locale;
  const fallback = (): string | undefined => instance?.$i18n?.fallbackLocale;
  const data = (key: string, defaultValue: unknown = ''): unknown => getElement().getData(key, defaultValue);

  const fields = computed<ISearchField[]>(() => normalizeSearchFields(data('main.fields', []), locale(), fallback()));
  const values = reactive<Record<string, string>>({});
  const labels = reactive<Record<string, string>>({});
  const errors = reactive<Record<string, string>>({});

  const inputId = (field: ISearchField): string => `pb-search-${getElement().getId()}-${field.key}`;

  return {
    data,
    text: (key: string): string => String(pickLocale(data(key), locale(), fallback(), '') ?? '').trim(),
    fields,
    values,
    labels,
    errors,
    inputId,
    /** The host i18n's language, else `<html lang>`: what `{locale}` in a URL template stands for. */
    pageLocale,
    errorId: (field: ISearchField): string => `${inputId(field)}-error`,
    /** The component of a field that is neither text, select nor autocomplete, when the host registered one by that name. */
    pluginFor: (field: ISearchField): Component | null =>
      BUILT_IN_FIELD_TYPES.includes(field.type) ? null : (registry?.get(field.type) ?? null),
    /** A field reports what the visitor chose; `label` is what to show of it. */
    setValue(field: ISearchField, value: unknown, label?: string): void {
      const next = plainValue(value);

      values[field.key] = next;
      labels[field.key] = label ?? next;

      if (next.trim() !== '') {
        delete errors[field.key];
      }
    }
  };
}

/** Validation, the URL and the navigation of a submit. */
function useSearchSubmit(state: TFieldsState) {
  const instance = getCurrentInstance()?.proxy as any;
  const editorMode = useEditorMode();
  const { t } = usePageBuilderI18n();
  const hook = inject<TSearchSubmitHook | null>(PB_SEARCH_SUBMIT_KEY, null);
  const { fields, values, labels, errors, data, inputId, pageLocale } = state;
  const { router } = useLinks();

  async function onSubmit(event?: Event): Promise<void> {
    event?.preventDefault();

    Object.keys(errors).forEach(key => delete errors[key]);
    const missing = fields.value.filter(field => field.required && !(values[field.key] ?? '').trim());

    missing.forEach(field => {
      errors[field.key] = field.requiredMessage || t('page-builder.sections.search.required');
    });

    if (missing.length) {
      // The first problem gets the focus; the alert next to it is read out as it appears.
      await nextTick();
      document.getElementById(inputId(missing[0]))?.focus();

      return;
    }

    if (editorMode.value) {
      return;
    }

    const submitted: Record<string, string> = {};

    fields.value.forEach(field => (submitted[field.key] = (values[field.key] ?? '').trim()));
    const locale = pageLocale();
    const fromTemplates = resolveSearchUrl(
      submitTemplates(data('main.submit-url', ''), data('main.submit-fallbacks', '')),
      submitted,
      { locale }
    );
    const answer =
      typeof hook === 'function'
        ? await hook(submitted, { url: fromTemplates, labels: { ...labels }, locale })
        : undefined;

    if (answer === false) {
      return;
    }

    const url = typeof answer === 'string' && answer ? answer : fromTemplates;

    if (url) {
      navigateTo(url, router());
    }
  }

  return { onSubmit, t };
}

/** The state and the submit logic of the search section; the field widgets live in the template. */
export function useSearchForm(getElement: () => IBaseElement) {
  const state = useSearchFields(getElement);
  const { text, data } = state;
  const { t, onSubmit } = useSearchSubmit(state);

  return {
    fields: state.fields,
    values: state.values,
    labels: state.labels,
    errors: state.errors,
    title: computed(() => text('main.title')),
    subtitle: computed(() => text('main.subtitle')),
    trust: computed(() => text('main.trust-text')),
    submitLabel: computed(() => text('main.submit-label') || t('page-builder.sections.search.submit')),
    variant: computed(() => (data('main.variant', 'card') === 'stacked' ? 'stacked' : 'card')),
    inputId: state.inputId,
    errorId: state.errorId,
    pluginFor: state.pluginFor,
    setValue: state.setValue,
    onSubmit,
    t
  };
}
