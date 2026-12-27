# Events & Hooks

What the editor emits, what props it watches, and how to integrate persistence cleanly.

## Component emits

### Saving — the `save-handler` prop (recommended)

The editor does no HTTP itself; the host stores the page. Give it a function that returns the
Promise of that request, on `<page-builder>` or `<pb-editor>`:

```ts
saveHandler: (payload: SavePayload) => Promise<unknown> | unknown
```

| Moment | What the editor does |
|---|---|
| Save clicked (toolbar, Ctrl+S, command palette, status-bar Retry) | Validates (empty page, `required-settings`, unreadable-blocks question), then takes the **current history entry as the save token** and calls `saveHandler(payload)`. Status bar: "Saving…". A second Save while it runs does nothing. |
| Promise **resolves** (any value) | The entry taken at the START becomes the saved one: `isDirty` is false unless the user edited during the request (those edits stay unsaved). The local draft and stored history are deleted if nothing was edited meanwhile. Status bar: "Saved · last saved just now". Emits `saved` (payload). |
| Promise **rejects** / the handler throws | Nothing moves: still dirty, the local draft and the undo history stay, leaving the page warns. Status bar: "Not saved · Retry" (the error's `message` is the tooltip). Emits `save-error` (the error). |

With `save-handler`, `@save` is **not** emitted (a host that left its old listener does not save
twice). Recommended error shape: `{ code: 'conflict' | 'validation' | 'network', message }` (any
value works; `message` is shown). Saving does not cut the undo history: undo reaches back past a
save, and returning to the saved entry is clean again.

```vue
<page-builder
  mode="edit"
  :schema="page.schema"
  :settings="page.settings"
  :page-key="page.id"
  :server-updated-at="page.updated_at"
  :save-handler="savePage"
  @saved="onSaved"
  @save-error="onSaveError"
/>
```

```ts
function savePage(payload: SavePayload) {
    // Return the request: resolve = stored, reject = not stored. Nothing else to call.
    return http.patch(`/api/admin/pages/${page.id}`, payload);
}
```

`page-key` turns on the crash-recovery draft in `localStorage` (see "Recovery modal"); enable it
together with `save-handler`, so the draft is deleted only after the server has the page. A
`page-key` that becomes known only after mount (the page loads first) is picked up when it arrives.

### Autosave — the `autosave` prop

Save to the server on its own while there is unsaved work, instead of (or besides) the author's Save:

```ts
autosave: { handler?: (payload: SavePayload) => Promise<unknown> | unknown, intervalMs?: number, onIdleMs?: number }
```

```vue
<page-builder
  mode="edit"
  :schema="page.schema"
  :settings="page.settings"
  :page-key="page.id"
  :save-handler="savePage"
  :autosave="{ handler: savePage, onIdleMs: 3000, intervalMs: 30000 }"
/>
```

| Option | Meaning |
|---|---|
| `handler` | A `save-handler`: resolve = stored, reject = not stored. Without it the `save-handler` prop is used; with neither, the legacy contract applies (`save` is emitted, the page counts as "Sent"). |
| `onIdleMs` | Save this long after the last change. Default `3000`; `0` turns it off. A change before it is up postpones it. |
| `intervalMs` | While there is unsaved work, save at least this often. Default `30000`; `0` turns it off. It is also the retry after a failure. |

It runs on the same state machine as a save by hand, so the contract above holds:

- **Never alongside a save.** While a save by hand (or an earlier autosave) is running, or the unreadable-blocks question is open, nothing starts: the idle timer is armed again, the interval tries next time. A Save click while an autosave runs does nothing, as with two Save clicks.
- **Only when there is unsaved work.** A page that is not dirty is never sent.
- **Resolve = Saved.** The history entry current at the START of the request becomes the saved one (edits made meanwhile stay unsaved and go out next), the local draft is deleted, the status bar says "Saved · last saved just now".
- **Reject = Not saved.** Nothing moves, the draft stays, the status bar offers "Retry"; the interval tries again.
- **Never nags.** A page a save by hand would refuse (empty, `required-settings` missing, blocks this build cannot read) is skipped silently: no notice, no options modal, no `save-validation-error`. `saved` and `save-error` are the author's saves; an autosave does not emit them (the host has the handler's own Promise).
- It stops with the editor. Changing the `autosave` prop restarts the timers.

### Storage — the `draft-storage` prop

The undo history and the crash-recovery draft (they exist when the host gives a `page-key`) are kept in `localStorage` by default, under `pb-history:<page>` and `pb-draft:<page>`. To keep them elsewhere (IndexedDB, `sessionStorage`, a server, a namespaced wrapper) give the `draft-storage` prop on `<page-builder>` or `<pb-editor>` any object with this shape; each method returns its result or a Promise of it:

```ts
interface DraftStorage {
    get(key: string): string | null | undefined | Promise<string | null | undefined>;
    set(key: string, value: string): void | Promise<void>;   // throw / reject when it does not fit
    remove(key: string): void | Promise<void>;
    keys?(): string[] | Promise<string[]>;                   // optional, see below
}
```

Values are the JSON strings the editor writes; do not interpret them. `keys()` lets the editor tidy up on open (other pages' leftovers older than 7 days, at most 5 other pages kept); without it nothing is cleaned up for you.

- **Async storages.** Reads on open are awaited before the recovery modal is offered or the history starts. Writes are queued: a slow write never lands after a newer one. Each history change writes the history and the draft, so debounce in your adapter if a write is a network request.
- **When the storage refuses a write** (quota, a blocked IndexedDB, a rejected request): history writes first retry once with half the entries, then the editor keeps the data **in memory** for the rest of the session and logs **one** `console.warn`. Undo/redo and the draft keep working; only the survival of a crash is lost. A later write that works clears the memory copy.
- **Helpers** exported from `vue-block-builder`: `createMemoryDraftStorage()` (tests, or a "do not persist" mode), `createLocalDraftStorage()` (the default, `null` without `localStorage`), `createGuardedDraftStorage(storage, { onFallback })` (the memory fallback; the editor applies it to whatever you pass).
- The clipboard (copy/paste between pages) is separate and stays in `localStorage`.

### `<pb-editor>` — `@save` (legacy, no `save-handler`)

Emitted when the user clicks Save and no `save-handler` is given. The editor cannot know whether
the host stored the page, so the save is **optimistic but never destructive**: the page counts as
handed over (not dirty, no leave warning, status bar "Sent" instead of "Saved"), and nothing stored
locally is deleted. If the request failed, the next open of the page (with `page-key`) offers the
stored copy, and a copy equal to the server page is discarded silently. Payload:

```ts
interface SavePayload {
    schema:   TBaseElementStructure[];          // page sections + nested children
    settings: {
        main:   Record<string, any>;             // title, slug, lang, status, show_in_menu
        custom: Record<string, any>;             // page-size, style (CSS), class
        seo:    PageSeo;                         // title, description, og-image, canonical, robots
        brand:  BrandKit;                        // colors[5], fonts.{heading,body}, radius
    };
    seo:      PageSeo;   // alias of settings.seo for convenience
}
```

Listening:

```vue
<pb-editor :structure="schema" :settings="settings" @save="onSave" />
```

```ts
async function onSave(payload) {
    await fetch('/api/pages/' + pageId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
}
```

The save handler is responsible for persistence + error handling. The editor does not perform any HTTP calls itself.

#### Migrating a host from `@save` to `save-handler`

`admin/pages/Edit.vue` today listens `@save="onSave"`, fires the request and shows its own toasts;
the editor never hears the outcome. Change the binding and return the request's promise:

```diff
 <page-builder
     :schema="pageData?.schema ?? []"
     :settings="pageData?.settings ?? {}"
     mode="edit"
     :image-upload="imageUploadConfig"
-    @save="onSave"
+    :page-key="pageData?.id ?? null"
+    :server-updated-at="pageData?.updated_at ?? null"
+    :save-handler="onSave"
 />
```

Take the key from the loaded page (`pageData`), not from the route id: then it arrives together
with the page, and the editor compares what is stored with the real page rather than with the `[]`
placeholder it was mounted with. A new page (no id yet) stores nothing until it is reopened.

```diff
 onSave(data) {
     ...
-    responsePromise
+    return responsePromise
         .then((response) => {
             const { data } = response.data;
             this.isBusy = false;
-            if (!this.isEdit && !data.id) {
-                return false;
-            }
+            if (!this.isEdit && !data.id) {
+                throw new Error(this.$t('admin.pages.dialogs.save-error'));
+            }
             ...
         })
         .catch((response) => {
             this.isBusy = false;
             this.$showToast(...);
+            throw response;   // the editor must see the failure
         });
 }
```

The two `throw`s matter: a promise that resolves after a failure tells the editor the page is saved.

### `<pb-editor>` — `@update:structure`

Emitted whenever the structure changes via the editor (adds/removes sections/blocks/elements).
The event is debounced ~300ms so that rapid edits (a burst of edits) collapse into a single emit,
carrying the current structure at the moment the debounce window completes. Payload is the full
section structure as returned by `builder.toArray()`:

```ts
TBaseElementStructure[]   // current sections + nested children
```

This event is only available on `<pb-editor>` (the Editor.vue component). The main
`PageBuilder` component (`<page-builder>`) does NOT re-emit it.

Listening:

```vue
<pb-editor
  :structure="schema"
  :settings="settings"
  @update:structure="onUpdateStructure"
/>
```

```ts
function onUpdateStructure(structure: TBaseElementStructure[]) {
    // live persistence without the full save flow
}
```

### Editor events — `ready`, `select`, `change`, `error`

Emitted by `<pb-editor>` and re-emitted by `<page-builder mode="edit">`, so a host can follow the editor without
reaching into the store. All four are declared in `emits`.

| Event | Payload | When |
|---|---|---|
| `ready` | the editor API (`{ save, undo, redo, getPage, setPage, isDirty, select, getSelected, insert, remove, move, update }`, bound to this editor) | Once, after the page has been handed to the editor and the history is bound to it (also when the recovery modal is open). The same functions the template ref exposes, so `@ready="api => editor = api"` needs no ref. Not emitted without a `schema`/`structure`. |
| `select` | `string | null` | The selected block changed: its id, or `null` when the selection is cleared (Esc, removal, `select(null)`). Fires for clicks and for `select(id)` alike. |
| `change` | `{ isDirty: boolean, page: Node[] }` | The page moved on: an edit (of any kind), undo/redo, a restore, or a save that made it clean (`isDirty` false). **Debounced** 300 ms: a burst of edits is one event, with the page as of the quiet moment. Not fired for the load itself. Unlike `update:structure` it also covers data edits, and it carries `isDirty`. |
| `error` | `{ code, message, source, ... }` | A **non-fatal** editor error; the editor keeps working. See below. |

`error` payloads (`source` says where it came from):

| `source` | `code` | Meaning |
|---|---|---|
| `'api'` | `not-found`, `unknown-block`, `invalid-argument`, `not-allowed`, `permission-denied`, `no-page` | A call of the editor API (`select`, `insert`, ...) failed. The call also returned `{ ok: false, code, message }`; nothing changed. |
| `'editor'` | `unreadable-blocks` (+ `ids`) | The loaded page holds blocks this build cannot read (they are kept as placeholders and saved unchanged). |
| `'component'` | `component-error` (+ `error`) | A Vue error was raised below the editor. It is reported here and still reaches Vue's own error handler. |

Save problems keep their own events (`save-error`, `save-validation-error`).

```vue
<page-builder
  mode="edit"
  :schema="page.schema"
  @ready="api => (editorApi = api)"
  @select="id => (selectedId = id)"
  @change="({ isDirty }) => (unsaved = isDirty)"
  @error="e => report(e.code, e.message)"
/>
```

### `<pb-render>` — no emits

Renderer is read-only. No events.

## Prop watching

The editor watches the following props with `immediate: true`:

### `structure` / `schema`
On change, calls `builder.parse(schema)` (when given JSON) or `builder.set(structure)` (when given live element instances). Host can swap pages by simply binding a new array.

`schemaProvided` (internal flag) flips to true once the host provides real data — `Editor.vue` waits for this before initializing history (avoids capturing the placeholder empty array as the first history entry).

### `settings`
On change, dispatches into the store via `setBrandKit()` and `setSeo()`. Host can pass new settings any time and they apply live (CSS vars updated, color picker swatches refreshed).

### `imageUpload`
Forwarded to the builder image plugin via `provide('pbBuilderImageUpload', config)`. Initialized once in `setup()`. Changes after mount take effect on next plugin instance creation.

The config is either the REST description (`url`, `headers`, `fieldName`, `responseExtractor`, `urlPrefix`, `browse: { url, ... }`) or host functions (`upload(file, ctx)`, `browse(state)`); a function wins over the REST value. See [backend-hooks.md](./backend-hooks.md).

### `adapter`
Initialized once in `setup()`. Changes after mount have no effect — adapter is locked at mount time. Host should remount the editor (use `:key`) to switch adapters.

## Methods (template ref)

`<page-builder>` and `<pb-editor>` expose a few methods for the host, so a "Save" button of the host's own, an
import button or a keyboard shortcut does not have to reach into the store:

```vue
<page-builder ref="pb" mode="edit" :schema="page" :save-handler="store" />
<button @click="pb.save()">Publish</button>
```

| Method | Does |
|--------|------|
| `save(): Promise<void>` | The toolbar's save: validation, `save-handler`, `saved` / `save-error`. Resolves when the save is over (confirmed, failed or declined). |
| `undo()` / `redo()` | One history step; no-op at the ends. |
| `getPage(): Node[]` | The page as JSON (what `save` hands over as `schema`). |
| `setPage(nodes)` | Replace the page (an array, like the `schema` prop) and record it as an undoable step. Throws a `TypeError` for anything else. |
| `isDirty(): boolean` | The page has unsaved changes. |
| `select(id | null)`, `getSelected()` | Select a block by id (`null` clears), read the selection as `{ id, identifier, parentId, index, data }`. |
| `insert(identifierOrNode, { parentId?, index? })` | Add a block (by identifier or as a node) under a parent (page root by default). |
| `remove(id)`, `move(id, { parentId?, index })`, `update(id, data)` | Remove, move or merge data into a block. |

The last four return `{ ok: true, id, ... }` or `{ ok: false, code, message }` (and fire `error`); each is one undo step. See [host-api.md](./host-api.md).

Only these are reachable through the ref (`expose`); the store and the builder stay internal. In `mode="render"`
`<page-builder>` has the same names but they do nothing and `getPage()` returns `[]`.

## Store-level hooks (advanced)

The page-builder store (`usePageBuilderStore()`) exposes Pinia subscriptions if you need finer-grained event handling than the component emits provide.

```ts
import { usePageBuilderStore } from 'vue-block-builder';

const store = usePageBuilderStore();

// Subscribe to all state changes
store.$subscribe((mutation, state) => {
    if (mutation.events.key === 'isDirty') {
        // dirty flag changed
    }
});

// Subscribe to actions
store.$onAction(({ name, args, after, onError }) => {
    if (name === 'commitHistory') {
        after(() => console.log('history committed'));
    }
});
```

## History hooks

The store exposes:

| Getter           | Description                                      |
|------------------|--------------------------------------------------|
| `canUndo`        | true if `currentIndex > 0`                       |
| `canRedo`        | true if `currentIndex < entries.length - 1`     |
| `isDirty`        | true if the current entry is not the saved one (`entries[currentIndex].seq !== history.savedSeq`) |
| `lastSavedIndex` | index of the saved entry, -1 when it is no longer in the history (derived, read-only) |
| `historyEntries` | full entries array (read-only)                   |

The history keeps at most `history-limit` entries (default 50), with or without `page-key`; the
oldest go first. Each entry has an increasing `seq` id and the saved marker is that id, so dropping
old entries never moves it: once the saved entry has been dropped, every remaining entry is
unsaved work.

| State / action                      | Description                                 |
|-------------------------------------|---------------------------------------------|
| `saveState`                         | `'idle'` \| `'saving'` \| `'failed'`        |
| `saveError`                         | what the last failed `saveHandler` rejected with |
| `saveConfirmed`                     | false after a legacy `@save` (status "Sent") |
| `lastSavedAt`                       | epoch ms of the server copy: `server-updated-at`, then each confirmed save; null = unknown |
| `commitHistory(scope)`              | Push current state to history. scope = 'structural' | 'data' | 'content'  |
| `commitHistoryDebounced(scope)`     | Debounced version (used during text input)  |
| `undo()`                            | Revert to previous entry                    |
| `redo()`                            | Re-apply next entry                         |
| `beginSave()`                       | Commits pending edits, `saveState = 'saving'`, returns the token (current entry's `seq`) |
| `markSaved(token)`                  | Confirmed: entry `token` is saved, stored copies deleted if it is still current |
| `markSaveFailed(error)`             | Not saved: marker and stored copies untouched |
| `markSent(token)`                   | Legacy `@save`: marker moves, nothing stored is deleted |
| `pruneOnSave()`                     | Deprecated: `markSaved` of the current entry (no longer cuts the history) |
| `restoreFullHistory(snapshot)`      | Replace history (used by recovery modal); the result is unsaved (dirty) |

## Recovery modal

The history and the draft live in `localStorage` (or the host's `draft-storage`, see "Storage" above) under the host's page identity: the `page-key` prop of `<page-builder>` (typically the page id; add the tenant if one origin serves several). **No `page-key` = nothing is stored and no modal is ever shown** (undo/redo still work in memory). The key is never generated.

On mount, `Editor.vue` looks at what is stored for that key and offers it only if it is unsaved work:
- it must differ from the page just loaded (a normally saved page never shows the modal; the stored copies are deleted on a confirmed save - `save-handler` resolved - and on open);
- when the host passes `server-updated-at` (the server copy's `updated_at`), it must not be older than that (5 minutes of clock skew are tolerated); older ones are deleted. Without `server-updated-at` the user is shown the choice and nothing is applied on its own.

What is offered:
- A persisted history → "Restore N steps from <ago>" modal
- Otherwise a draft (autosave entry) → "Restore unsaved changes from <ago>" modal

Storage is bounded: one history + one draft key per page; on open, keys of other pages older than 7 days (or unreadable) are removed, at most 5 other pages are kept, and the throwaway random-uid keys of older builds are removed at once.

User clicks Confirm → store.restoreFullHistory(...) applied → editor displays restored state, marked unsaved (leaving warns until it is saved).
User clicks Dismiss → localStorage cleared, current `:structure` used.

The recovery modal does NOT trigger any host event. If you need to know whether a recovery happened (for analytics, etc.), subscribe to `store.$onAction` and listen for `restoreFullHistory` / `restoreFromDraft`.

## Custom event emission from sections

If you need a custom event from a section render template (e.g. "video played"), use Vue's standard emit:

```vue
<script setup>
const emit = defineEmits(['video-played']);
function onPlay() { emit('video-played'); }
</script>
```

`<pb-render>` will forward unknown emits to its parent via `v-bind="$attrs"` if you set `inheritAttrs: false` on the render template — but this is uncommon. Most sections are static rendered content; dynamic events should be implemented via custom JavaScript in the host page, not through the section schema.
