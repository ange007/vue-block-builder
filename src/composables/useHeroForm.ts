import { computed, getCurrentInstance, nextTick, reactive, ref } from 'vue';
import { pickLocale } from '../utils/multiLang';
import { buildFormPayload, useFormSubmitHandler, type FormSubmitFn } from './useFormSubmit';
import { useEditorMode } from './useEditorMode';
import { usePageBuilderI18n } from './usePageBuilderI18n';
import { LEGACY_HERO_FORM_SUBMIT_LABEL } from '../core/legacy-defaults';
import type { IBaseElement } from '../core/interfaces';

export type HeroFormStatus = 'idle' | 'busy' | 'success' | 'error' | 'preview';

interface HeroFormField {
  name: string;
  type: string;
  required: boolean;
  /** Key under `page-builder.sections.hero.form`. */
  label: string;
}

/** The with-form hero's lead card: a fixed trio (the one older pages drew), name and email required. */
export const HERO_FORM_FIELDS: HeroFormField[] = [
  { name: 'name', type: 'text', required: true, label: 'name' },
  { name: 'email', type: 'email', required: true, label: 'email' },
  { name: 'company', type: 'text', required: false, label: 'company' }
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What a host's `onFormSubmit` may resolve with to refuse a submission or to word the answer itself. */
function readAnswer(answer: unknown): { ok: boolean; message: string } {
  const result = answer && typeof answer === 'object' ? (answer as { ok?: unknown; message?: unknown }) : {};

  return {
    ok: result.ok !== false,
    message: typeof result.message === 'string' ? result.message : ''
  };
}

/** The submission as the host's hook gets it. */
function heroPayload(blockId: string, values: Record<string, string>, label: (field: HeroFormField) => string) {
  return buildFormPayload({
    blockId,
    formKey: 'hero',
    actionType: 'none',
    actionUrl: '',
    fields: HERO_FORM_FIELDS.map(f => ({ name: f.name, type: f.type, label: label(f) })),
    formData: HERO_FORM_FIELDS.map(f => (values[f.name] ?? '').trim())
  });
}

type Translate = (key: string) => string;

/** What is wrong with the card's values, by field name. */
function heroFormErrors(values: Record<string, string>, t: Translate): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of HERO_FORM_FIELDS) {
    const value = (values[field.name] ?? '').trim();

    if (field.required && !value) {
      errors[field.name] = t('page-builder.sections.hero.form.required');
    } else if (field.type === 'email' && value && !EMAIL.test(value)) {
      errors[field.name] = t('page-builder.sections.hero.form.invalid-email');
    }
  }

  return errors;
}

/**
 * State and submit logic of the "with form" hero. A submission goes to the host's `onFormSubmit` (the same hook the
 * form and newsletter sections use, `formKey: 'hero'`). Without one nothing is sent: the editor says so, a visitor
 * is told the message could not be sent rather than shown a success that did not happen.
 */
export function useHeroForm(getElement: () => IBaseElement) {
  const instance = getCurrentInstance()?.proxy as any;
  const handler = useFormSubmitHandler();
  const editorMode = useEditorMode();
  const { t } = usePageBuilderI18n();

  const values = reactive<Record<string, string>>({ name: '', email: '', company: '' });
  const errors = reactive<Record<string, string>>({});
  const status = ref<HeroFormStatus>('idle');
  const message = ref('');

  const locale = (): string | undefined => instance?.$i18n?.locale;
  const fallback = (): string | undefined => instance?.$i18n?.fallbackLocale;
  const setting = (key: string): string =>
    String(pickLocale(getElement().getData(`main.${key}`, ''), locale(), fallback(), '') ?? '').trim();
  const label = (field: HeroFormField): string => t(`page-builder.sections.hero.form.${field.label}`);
  const errorId = (field: HeroFormField): string => `pb-hero-${getElement().getId()}-${field.name}-error`;
  const inputId = (field: HeroFormField): string => `pb-hero-${getElement().getId()}-${field.name}`;
  const failure = (): string => setting('form-error-message') || t('page-builder.sections.hero.form.error');

  async function send(submit: FormSubmitFn): Promise<void> {
    status.value = 'busy';
    const payload = heroPayload(String(getElement().getId()), values, label);

    try {
      const answer = readAnswer(await submit(payload));

      status.value = answer.ok ? 'success' : 'error';
      message.value =
        answer.message ||
        (answer.ok ? setting('form-success-message') || t('page-builder.sections.hero.form.success') : failure());
    } catch {
      status.value = 'error';
      message.value = failure();
    }
  }

  async function onSubmit(event?: Event): Promise<void> {
    event?.preventDefault();

    if (status.value === 'busy') {
      return;
    }

    message.value = '';
    status.value = 'idle';
    Object.keys(errors).forEach(key => delete errors[key]);
    Object.assign(errors, heroFormErrors(values, t));
    const invalid = HERO_FORM_FIELDS.find(field => errors[field.name]);

    if (invalid) {
      await nextTick();
      document.getElementById(inputId(invalid))?.focus();
    } else if (typeof handler === 'function') {
      await send(handler);
    } else {
      status.value = editorMode.value ? 'preview' : 'error';
      message.value = editorMode.value ? t('page-builder.sections.hero.form.not-connected') : failure();
    }
  }

  return {
    fields: HERO_FORM_FIELDS,
    values,
    errors,
    status,
    message,
    busy: computed(() => status.value === 'busy'),
    submitLabel: computed(() => setting('form-submit-label') || LEGACY_HERO_FORM_SUBMIT_LABEL),
    label,
    inputId,
    errorId,
    onSubmit,
    t
  };
}
