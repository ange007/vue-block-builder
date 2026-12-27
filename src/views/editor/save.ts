// The editor's save flow. `ctx` is the Editor component instance.
//
// The contract with the host (docs/page-builder/events.md, "Saving"):
// - `saveHandler` prop given: it is called with the payload and its Promise decides. Resolve =
//   saved: the entry current at the START of the save becomes the saved one (edits made while the
//   request ran stay unsaved), the stored draft is deleted, `saved` is emitted. Reject/throw = not
//   saved: nothing moves, the draft and the history stay, `save-error` is emitted. While it runs,
//   another save does nothing. The `save` event is NOT emitted in this mode.
// - no `saveHandler` (legacy): `save` is emitted and the editor cannot know the outcome. It marks
//   the page as sent (not dirty, status "Sent") and deletes nothing stored.
import * as _ from 'lodash-es';
import { unreadableBlocks } from '../../core/unreadableBlocks';

/** What the editor hands the host on save: the `save` event payload and the `saveHandler` argument. */
export interface SavePayload {
  schema: any[];
  settings: Record<string, any>;
  seo: Record<string, any>;
}

/** The `saveHandler` prop: settle the returned Promise when the server has (or has not) stored the page. */
export type SaveHandler = (payload: SavePayload) => unknown;

/**
 * The `autosave` prop: save to the host's server on its own while there is unsaved work.
 * `handler` is a `saveHandler` (resolve = stored, reject = not); without it the `saveHandler` is used.
 * `onIdleMs`: save this long after the last change (default 3000, 0 = off). `intervalMs`: while dirty,
 * save at least this often (default 30000, 0 = off), which also retries after a failure.
 */
export interface AutosaveConfig {
  handler?: SaveHandler;
  intervalMs?: number;
  onIdleMs?: number;
}

/** Ids of the blocks this build cannot read (kept as inert placeholders). */
function unreadableIdsOf(ctx: any): string[] {
  // `unreadableBlockIds` is a computed that derives from builder.items();
  // the guarded fallback covers hosts/tests that drive onSave with a
  // bare ctx whose builder stub exposes only `toArray()`.
  const items = typeof ctx.builder?.items === 'function' ? ctx.builder.items() : null;

  return ctx.unreadableBlockIds ?? (items ? unreadableBlocks(items) : []);
}

/**
 * Ask the author in the editor's own modal (the adapter's, not `window.confirm`) and wait for the
 * answer: true = go on. The modal is `<pb-save-confirm-modal>` in Editor.vue.
 */
export function askSaveConfirm(ctx: any, message: string): Promise<boolean> {
  return new Promise<boolean>(resolve => {
    ctx._saveConfirmResolve = resolve;
    ctx.saveConfirm = { visible: true, message };
  });
}

/** The modal's answer (OK = true, Cancel = false): closes it and lets the waiting save go on or stop. */
export function answerSaveConfirm(ctx: any, answer: boolean): void {
  const resolve = ctx._saveConfirmResolve;

  ctx._saveConfirmResolve = null;
  ctx.saveConfirm = { visible: false, message: '' };

  if (typeof resolve === 'function') {
    resolve(answer);
  }
}

/**
 * A schema saved by a newer block library may hold blocks this build cannot
 * read; they are kept as inert placeholders, so ask once and let the author
 * decide whether to save them through unchanged. Resolves true to go on.
 */
function confirmUnreadable(ctx: any, unreadableIds: string[]): Promise<boolean> {
  const message = ctx.$t('page-builder.editor.unreadable-blocks-confirm', {
    count: unreadableIds.length,
    ids: unreadableIds.join(', ')
  }) as string;

  return askSaveConfirm(ctx, message);
}

/** Blocks the save with an inline notice and the host-facing `save-validation-error` emit. */
function rejectSave(ctx: any, message: string): void {
  ctx.saveNotice = message;
  ctx.$emit('save-validation-error', message);
}

/** True when the page options miss the object itself or any host-required key. */
function optionsAreIncomplete(ctx: any): boolean {
  // Iterate the host-declared `requiredSettings`, not a hard-coded list; with the default empty array only the
  // presence of the options object is checked.
  const settingsForCheck = ctx.requiredSettings;
  const successSettings = settingsForCheck.filter((key: string) => !_.isEmpty(_.get(ctx.pageOptions, key)));

  return _.isEmpty(ctx.pageOptions) || successSettings.length !== settingsForCheck.length;
}

/**
 * Snapshot profile state into pageOptions.brand (profile list with each palette override + the active profile):
 * the single source of truth the Profiles tab authors and applyProfilesFromBrand() reloads, for editor and
 * renderer alike. The flat color1..5 keys are already kept by the OptionsModal save flow.
 */
function snapshotProfilesIntoOptions(ctx: any): void {
  const brand = ctx.pageOptions?.brand ? { ...ctx.pageOptions.brand } : {};
  const palettes = ctx.pageBuilderStore.profilePalettes ?? {};

  brand.profiles = (ctx.pageBuilderStore.profiles ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    class: p.class,
    trigger: p.trigger ?? null,
    appearance: p.appearance,
    palette: palettes[p.id] ? JSON.parse(JSON.stringify(palettes[p.id])) : undefined
  }));
  brand.activeProfileId = ctx.pageBuilderStore.activeProfileId;
  // Drop the superseded split shape so re-saves converge on `profiles`.
  delete brand.themes;
  delete brand.activeThemeId;
  ctx.pageOptions = { ...ctx.pageOptions, brand };
}

/** The payload of the page as it is: the profiles are snapshotted into the options first. */
function payloadOf(ctx: any, pageSchema: any[]): SavePayload {
  snapshotProfilesIntoOptions(ctx);

  return {
    schema: pageSchema,
    settings: ctx.pageOptions,
    seo: ctx.pageOptions?.seo ?? {}
  };
}

/** The validated payload, or null when the page cannot be saved (notice shown, host told). */
function buildPayload(ctx: any): SavePayload | null {
  const pageSchema = ctx.builder.toArray();

  if (_.isEmpty(pageSchema)) {
    rejectSave(ctx, 'Empty page schema!');

    return null;
  }

  if (optionsAreIncomplete(ctx)) {
    rejectSave(ctx, 'Empty options!');
    ctx.pageBuilderStore.showOptionsModal();

    return null;
  }

  return payloadOf(ctx, pageSchema);
}

/** Hands the payload to the host and moves the saved marker as far as the host's answer allows. */
async function deliver(ctx: any, payload: SavePayload): Promise<void> {
  const store = ctx.pageBuilderStore;
  // The token is taken BEFORE the request: the entry being saved, not whatever is current when
  // the answer arrives.
  const token = store.beginSave();

  if (typeof ctx.saveHandler !== 'function') {
    ctx.$emit('save', payload);
    store.markSent(token);

    return;
  }

  try {
    await ctx.saveHandler(payload);
  } catch (error) {
    store.markSaveFailed(error);
    ctx.$emit('save-error', error);

    return;
  }

  store.markSaved(token);
  ctx.$emit('saved', payload);
}

/**
 * Save the page. Settles when the save is over (handed over, confirmed, failed or declined).
 * Without the unreadable-blocks question and without a `saveHandler` it runs synchronously up to
 * the `save` emit.
 */
export async function runSave(ctx: any): Promise<void> {
  // One save at a time: Ctrl+S or a second click while the host's request runs, or while the
  // unreadable-blocks question is open, does nothing.
  if (ctx.pageBuilderStore.saveState === 'saving' || ctx.saveConfirm?.visible) {
    return;
  }

  // Clear a stale notice so a later successful save leaves no old banner.
  ctx.saveNotice = '';

  // Awaits only when there is something to ask, so a plain save stays synchronous.
  const unreadableIds = unreadableIdsOf(ctx);

  if (unreadableIds.length > 0 && !(await confirmUnreadable(ctx, unreadableIds))) {
    return;
  }

  const payload = buildPayload(ctx);

  if (!payload) {
    return;
  }

  await deliver(ctx, payload);
}

/** What a run of the automatic save did: `busy` = something else was in the way, try again soon. */
export type AutosaveOutcome = 'saved' | 'failed' | 'skipped' | 'busy';

/**
 * One automatic save, on the same state machine as `runSave`: nothing happens while a save runs or
 * its question is open ('busy'), nothing when there is no unsaved work, and a page that could not be
 * saved by hand (empty, required settings missing, unreadable blocks that need the author's answer)
 * is skipped silently - an automatic save never raises a notice, a modal or `save-validation-error`.
 * The handler is the `autosave.handler`, else the `saveHandler`; with neither the legacy contract
 * applies: `save` is emitted and the page is marked "sent". Resolve = saved (the entry taken at the
 * start becomes the saved one, the stored draft goes), reject = failed (status bar: "Not saved ·
 * Retry", the draft stays). `saved` / `save-error` are NOT emitted: they belong to the author's saves.
 */
export async function runAutosave(ctx: any): Promise<AutosaveOutcome> {
  const store = ctx.pageBuilderStore;

  store.flushHistoryDebounce();

  if (store.saveState === 'saving' || ctx.saveConfirm?.visible) {
    return 'busy';
  }

  if (!store.isDirty || unreadableIdsOf(ctx).length > 0) {
    return 'skipped';
  }

  const pageSchema = ctx.builder.toArray();

  if (_.isEmpty(pageSchema) || optionsAreIncomplete(ctx)) {
    return 'skipped';
  }

  const payload = payloadOf(ctx, pageSchema);
  const handler = ctx.autosave?.handler ?? ctx.saveHandler;
  const token = store.beginSave();

  if (typeof handler !== 'function') {
    ctx.$emit('save', payload);
    store.markSent(token);

    return 'saved';
  }

  try {
    await handler(payload);
  } catch (error) {
    store.markSaveFailed(error);

    return 'failed';
  }

  store.markSaved(token);

  return 'saved';
}
