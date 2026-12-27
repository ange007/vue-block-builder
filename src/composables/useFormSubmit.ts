/**
 * Form submissions as a host function.
 *
 * The `form` and `newsletter` sections hand a submission to the host's `onFormSubmit` function when
 * the host gave one (CSRF token, captcha, CRM, a queue, its own API client); without it the builtin
 * behaviour stays: POST to the section's `action-url` ("webhook"), or open a `mailto:` ("email").
 */
import { inject, ref } from 'vue';

/** The injection key of the host's submission function. */
export const PB_FORM_SUBMIT_KEY = 'pb-on-form-submit';

export interface FormSubmitField {
  /** Stable machine name: the field's `name`/`key` when the schema has one, else a slug of the label. */
  name: string;
  label: string;
  type: string;
  value: unknown;
}

export interface FormSubmitPayload {
  /** Id of the section's node in the page (`element.getId()`). */
  blockId: string;
  /** Which kind of form: `form` (the Form section), `newsletter` or `hero` (the "with form" hero). */
  formKey: string;
  /** The section's `action-type` (`none`, `webhook`, `email`) and `action-url`, as the page author set them. */
  actionType: string;
  actionUrl: string;
  /** Text values keyed by the field LABEL (`field_<n>` for an unlabelled one): the shape the builtin webhook posts. */
  values: Record<string, unknown>;
  /** The same fields as a list, with stable names. */
  fields: FormSubmitField[];
  /** Files the visitor chose, keyed like `values`. */
  files: Record<string, File>;
}

/** What the host gives: resolve when the submission is accepted, reject (or throw) to show an error. */
export type FormSubmitFn = (payload: FormSubmitPayload) => unknown | Promise<unknown>;

interface RawField {
  type?: string;
  label?: string;
  name?: string;
  key?: string;
}

const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const isFileField = (f: RawField): boolean => f.type === 'file' || f.type === 'image';

export interface BuildFormPayloadInput {
  blockId: string;
  formKey?: string;
  actionType: string;
  actionUrl: string;
  fields: RawField[];
  /** Values by position in `fields`. */
  formData: unknown[];
  /** Chosen files by position in `fields`. */
  fileData?: Record<number, File | null>;
}

export function buildFormPayload(input: BuildFormPayloadInput): FormSubmitPayload {
  const values: Record<string, unknown> = {};
  const files: Record<string, File> = {};
  const fields: FormSubmitField[] = [];

  input.fields.forEach((f, i) => {
    if (f.type === 'iframe') {
      return;
    }

    const label = f.label || `field_${i}`;
    const file = input.fileData?.[i];

    if (isFileField(f) && file) {
      files[label] = file;
    } else {
      values[label] = input.formData[i] ?? '';
    }

    fields.push({
      name: f.name || f.key || slug(f.label ?? '') || `field_${i}`,
      label,
      type: f.type ?? 'text',
      value: isFileField(f) && file ? file : (input.formData[i] ?? '')
    });
  });

  return {
    blockId: input.blockId,
    formKey: input.formKey ?? 'form',
    actionType: input.actionType,
    actionUrl: input.actionUrl,
    values,
    fields,
    files
  };
}

/** The builtin "webhook" behaviour: POST the values as JSON, or as multipart when a file was chosen. */
export async function webhookSubmit(payload: FormSubmitPayload): Promise<void> {
  const hasFiles = Object.keys(payload.files).length > 0;
  let body: FormData | string;
  let headers: Record<string, string> = {};

  if (hasFiles) {
    const fd = new FormData();

    for (const [key, value] of Object.entries(payload.values)) {
      fd.append(key, String(value ?? ''));
    }

    for (const [key, file] of Object.entries(payload.files)) {
      fd.append(key, file);
    }

    body = fd;
  } else {
    body = JSON.stringify(payload.values);
    headers = { 'Content-Type': 'application/json' };
  }

  const res = await fetch(payload.actionUrl, { method: 'POST', headers, body });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

/** The builtin "email" behaviour: open the visitor's mail client with the values in the body. */
export function emailSubmit(payload: FormSubmitPayload): void {
  const parts = Object.entries(payload.values).map(
    ([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value ?? ''))}`
  );

  window.location.href = `mailto:${payload.actionUrl}?body=${parts.join('%0A')}`;
}

/** Run one submission: the host's function when there is one, else the builtin behaviour for the action type. */
export async function submitForm(payload: FormSubmitPayload, handler: FormSubmitFn | null | undefined): Promise<void> {
  if (typeof handler === 'function') {
    await handler(payload);

    return;
  }

  if (payload.actionType === 'webhook' && payload.actionUrl) {
    await webhookSubmit(payload);
  } else if (payload.actionType === 'email' && payload.actionUrl) {
    emailSubmit(payload);
  }
}

/** The host's submission function, or null. Call inside setup(). */
export function useFormSubmitHandler(): FormSubmitFn | null {
  return inject<FormSubmitFn | null>(PB_FORM_SUBMIT_KEY, null);
}

/**
 * The newsletter section's form. Without a host function the browser posts the form to `action` (the handler
 * leaves the event alone); with one, the submission goes to it and the template shows `done` / `failed`.
 */
export function useNewsletterSubmit(getBlockId: () => string, getAction: () => string) {
  const handler = useFormSubmitHandler();
  const done = ref(false);
  const failed = ref('');

  async function onSubmit(ev: Event): Promise<void> {
    if (!handler) {
      return;
    }

    ev.preventDefault();
    failed.value = '';

    const email = String(new FormData(ev.target as HTMLFormElement).get('email') ?? '');

    try {
      await submitForm(
        buildFormPayload({
          blockId: getBlockId(),
          formKey: 'newsletter',
          actionType: 'form',
          actionUrl: getAction(),
          fields: [{ type: 'email', label: 'email', name: 'email' }],
          formData: [email]
        }),
        handler
      );
      done.value = true;
    } catch (e: any) {
      failed.value = e?.message ?? 'Submission failed. Please try again.';
    }
  }

  return { onSubmit, done, failed };
}
