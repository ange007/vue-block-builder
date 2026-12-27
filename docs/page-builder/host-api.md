# Host API: integrate and customise the editor

The editor is a component you embed, not an application. Besides the data props (`schema`, `settings`,
`save-handler`, ...) it gives the host five ways in. All of them work on `<page-builder mode="edit">` and on
`<pb-editor>` (`vue-block-builder/editor`):

| You want to | Use | Section |
|---|---|---|
| Drive the page from your own code (select, insert, move, change, remove) | methods on the template ref | [Methods](#methods-on-the-ref) |
| Know what the user is doing | events `ready`, `select`, `change`, `error` | [Events](#events) |
| Put your own controls into the editor | slots `toolbar-start`, `toolbar-end`, `sidebar-top`, `sidebar-bottom`, `empty-canvas` | [Slots](#slots) |
| Add your own actions (palette, toolbar button, shortcut) | `commands` prop | [Commands](#commands) |
| Limit what one editor's user may do | `permissions` prop | [Permissions](#permissions) |
| Check a page before it is published | `checkPage(schema)` | [Page checks](#page-checks) |
| Share a section between pages, start a page from a template | `global-sections`, `global-section-list`, `on-save-global-section`, `on-edit-global-section`, `page-templates` | [Global sections and page templates](#global-sections-and-page-templates) |

Types (`HostCommand`, `HostCommandContext`, `EditorPermissions`, `NodeResult`, `NodeInfo`, `InsertOptions`,
`MoveOptions`) are exported from `vue-block-builder`.

## Methods on the ref

```vue
<page-builder ref="pb" mode="edit" :schema="page" />
```

```ts
pb.value.insert('hero')                                   // appended to the page
pb.value.insert('text', { parentId: columnId, index: 0 }) // first child of a column
```

| Method | Does | Returns |
|---|---|---|
| `save()` / `undo()` / `redo()` | The toolbar's save, one history step back / forward | `Promise<void>` / nothing |
| `getPage()` / `setPage(nodes)` / `isDirty()` | Read the page as JSON, replace it (one undo step), unsaved changes? | see [events.md](./events.md#methods-template-ref) |
| `select(id \| null)` | Select a block by id; `null` clears the selection | `NodeResult` |
| `getSelected()` | The selected block, in plain values | `NodeInfo \| null` |
| `insert(identifierOrNode, { parentId?, index? })` | Add a block by identifier (`'hero'`) or as a node (`{ identifier, props, data, items }`). `parentId` omitted = the page root; `index` is zero-based, omitted or too large = append | `NodeResult` (`id` of the new block) |
| `remove(id)` | Remove a block and what it holds | `NodeResult` |
| `move(id, { parentId?, index })` | Move to `index` among the children of `parentId` (omitted = its own parent, `null` = the page root) | `NodeResult` |
| `update(id, data)` | Merge `data` into the block's data (`{ main: {...}, additional: {...}, custom: {...} }`, like the sidebar writes it; arrays replace) | `NodeResult` |

```ts
type NodeResult =
  | { ok: true; id: string | null; identifier?: string; index?: number; parentId?: string | null }
  | { ok: false; code: 'not-found' | 'unknown-block' | 'invalid-argument' | 'not-allowed' | 'permission-denied' | 'no-page'; message: string }

interface NodeInfo { id: string; identifier: string; parentId: string | null; index: number; data: Record<string, unknown> }
```

- Nothing throws: a refused call returns `{ ok: false, code, message }`, leaves the page untouched and also fires the
  `error` event (`source: 'api'`).
- `insert`, `remove`, `move` and `update` go through the store's history: each one is **one undo step**
  (`undo()` takes it back; `isDirty()` turns true; `change` fires).
- Structure rules of the editor apply: a block that does not accept children (`canBeInserted`), a locked composed
  section (Hero, Cta, ...) or a block that cannot be placed inside the given parent answers `not-allowed`; a block cannot
  be moved into itself.
- The insert catalog (`allowed-blocks` / `hidden-blocks`) filters what the **user** is offered; `insert()` is yours
  and accepts any registered identifier.
- `setPage`, `undo` and `redo` are not restricted by `permissions` (they are the host's own page-level actions).
- In `mode="render"` the same names exist and answer `{ ok: false, code: 'no-page' }` / `null` / `[]`.

## Events

| Event | Payload | When |
|---|---|---|
| `ready` | the editor API (the methods above, bound) | once, after the page is loaded and the history is bound |
| `select` | `string \| null` | the selection changed |
| `change` | `{ isDirty, page }` | the page moved on; debounced 300 ms; also when a save made it clean |
| `error` | `{ code, message, source, ... }` | a non-fatal editor error; a failed API call, an invalid command, unreadable blocks on load, a Vue error below the editor |

Details and the list of error codes: [events.md](./events.md#editor-events--ready-select-change-error).

## Slots

Fill a slot on `<page-builder>` (it forwards them to the editor) or on `<pb-editor>`.

| Slot | Where |
|---|---|
| `toolbar-start` | first thing in the left zone of the toolbar |
| `toolbar-end` | last thing in the right zone of the toolbar (after host commands that asked for a toolbar button) |
| `sidebar-top` / `sidebar-bottom` | above / below the options form of the selected block |
| `empty-canvas` | replaces the default "Add section" button on an empty page |

Every slot gets the same scope:

| Property | |
|---|---|
| `editor` | the editor API (`insert`, `select`, `save`, ...) |
| `selectedId` | id of the selected block or `null` |
| `isDirty`, `canUndo`, `canRedo`, `isPreview` | editor state |
| `pageEmpty` | the page has no blocks |
| `readonly`, `canInsert`, `permissions` | what the [permissions](#permissions) of this editor say |
| `openInsert(types?)` | open the insert modal at the end of the page |

```vue
<template #toolbar-end="{ editor, isDirty }">
  <button :disabled="!isDirty" @click="editor.save()">Publish</button>
</template>
<template #empty-canvas="{ editor, openInsert }">
  <p>Start from a template</p>
  <button @click="editor.setPage(template)">Landing page</button>
  <button @click="openInsert()">Or add a section</button>
</template>
```

## Commands

```ts
interface HostCommand {
  id: string                              // unique
  label: string
  icon?: string                           // an icon name of the UI adapter
  shortcut?: string                       // 'Mod+Shift+L': Mod = Ctrl (Cmd on a Mac), Alt, Shift, one key
  run(ctx: HostCommandContext): unknown   // may return a promise
  when?(ctx: HostCommandContext): boolean // offered only while true (default: always)
  toolbar?: boolean                       // also a button in the toolbar
}
interface HostCommandContext { editor; selectedId; selected: NodeInfo | null; isDirty; canUndo; canRedo; /* + the slot scope */ }
```

- **Palette:** every command that is on offer appears in the Ctrl+K palette in the "Commands" group, with its shortcut
  as a hint; the search matches the label.
- **Toolbar:** `toolbar: true` adds a button (icon, else the label as text) next to the `toolbar-end` slot.
- **Shortcut:** follows the editor's `data-pb-scope` rules: it fires while the focus is in the canvas or in the editor
  chrome (toolbar, sidebars, modals), never while typing in a field, and never on the page body or in a widget of the host
  page. A host shortcut wins over a built-in key with the same combination (the host asked for it).
- `when` gates all three paths. A command that is not on offer is not listed, has no button and does not run.
- An invalid command (no `id`/`label`/`run`), a duplicate `id`, and a `run`/`when` that throws or rejects are reported
  through `error` (`code: 'invalid-command'` / `'command-error'`, `source: 'commands'`, `commandId`); the editor keeps
  working.

## Permissions

```ts
interface EditorPermissions {
  canInsert?: boolean       // false: nothing can be added
  canRemove?: boolean       // false: nothing can be removed
  canMove?: boolean         // false: nothing can be moved or dragged
  canEditStyles?: boolean   // false: no Additional / Custom tabs, their data is never written
  lockedIds?: string[]      // frozen blocks: no edit, move, remove, nor adding into them (also what is below them)
  readonly?: boolean        // true: no change to the page at all
}
```

Per editor instance, reactive (change the prop and it applies at once), everything allowed when omitted.

The rules are enforced **in the store actions and the editor actions**, so a hidden button is never the only
barrier: the API methods above (`permission-denied` + `error`), the insert modal, paste, duplicate, cut, delete, the
arrow-key move, bulk delete in the layers panel, import, drag and drop, and what the options sidebar writes
(`saveComponentData`). The UI reflects them: add-section dividers and the empty-canvas button, the insert, duplicate,
edit and delete controls (toolbar, chip, context menu, layers panel), the options of a locked block and the style tabs
are not shown.

- A locked id freezes the block **and everything below it**. Removing a block that holds a locked one is refused.
- Selection, copy and the read-only views (code, layers, preview) stay available.
- Dragging stops as a whole when `canMove` is false or the block is locked; dropping an unlocked block *into* a locked
  container by drag is not checked per target (the API and the insert paths are).

## Page checks

The editor's **Page checks** (toolbar menu, under the `a11y` feature) lists what the author cannot see on the canvas.
Each finding names its section and selects the element on click. The same check is a pure function, so a host can
run it where it publishes:

```ts
import { checkPage } from 'vue-block-builder/editor'   // also from 'vue-block-builder'

function checkPage(schema: PageDocument, options?: {
  brandColors?: readonly string[]   // settings.brand.colors: lets var(--pb-brand-color-N) be read for contrast
  brandRoles?: Partial<Record<BrandRole, string>>   // resolveBrandRoles(palette): lets var(--pb-role-surface) be read
  languages?: readonly string[]     // page languages: an alt text must then exist in each of them
}): Array<{
  code: PageCheckCode
  severity: 'error' | 'warning' | 'info'
  elementId: string | null          // the node the finding is about (null while a node has no id)
  sectionId: string | null          // its top-level section
  sectionName: string               // the section's layers-panel name, else its identifier
  message: string                   // English text
  params: Record<string, string | number>   // what the message was built from, for your own wording
}>
```

```ts
const blockers = checkPage(payload.schema, { brandColors: payload.settings.brand?.colors })
  .filter(issue => issue.severity === 'error')
if (blockers.length) throw new Error(blockers.map(i => i.message).join('\n'))
```

| `code` | Severity | When |
|---|---|---|
| `heading-multiple-h1` | warning | a second and later `h1` (a `header`'s tag, else `h` + its size) |
| `heading-missing-h1` | info | the page has sections and no `h1` |
| `heading-skipped-level` | warning | a heading more than one level below the previous one (`h1` then `h3`); `p` is not a heading |
| `image-missing-alt` | warning | an image with a picture, no alt text and not marked decorative |
| `link-empty-text` | warning | a button, or a link in a `text`, with no text (an image or `aria-label` is a name) |
| `link-empty-url` | warning | a button or a link with an empty address |
| `link-unsafe-url` | error | an address the renderer refuses (`javascript:`, `data:`, ...); `page:<slug>` is the host's scheme and passes |
| `required-empty` | warning | a field whose edit form says `required` is empty (image `src`, video `url`, header `text`, the title of a block, ...) |
| `contrast-low` | warning | text colour against background below WCAG AA (4.5:1; 3:1 for a header of size 1 to 3) |

Contrast is only measured where both colours are known: a hex or `rgb()` value, or a brand colour with
`brandColors` given (or a colour role, read through `brandRoles`, see [theming.md](theming.md)), on the element's own background or the nearest ancestor's. A theme token, a gradient or a
colour that cannot be read skips the pair, and so do the per-profile (dark) overrides. The rendered-page scanners
(Contrast Check, Focus Order Audit) stay for what only the DOM can tell.

## Global sections and page templates

### Global sections

A global (shared) section is stored once by the host and referenced by pages (`{ identifier: 'global-section', data: { main: { ref } } }`,
see [schema-reference.md](./schema-reference.md#global-section-references)). The renderer side is in
[backend-hooks.md](./backend-hooks.md#global-sections-global-sections). Editor props:

| Prop | Type | |
|---|---|---|
| `global-sections` | `Record<string, unknown[]>` | key -> the global's saved nodes, the same map the renderer gets. Without a key the reference shows a placeholder. |
| `global-section-list` | `Array<{ key: string; name: string }>` | The picker: the add-section modal gets a "Global sections" tab that inserts a reference to the chosen key (one undo step). The name is also the badge text. |
| `on-edit-global-section` | `(key: string) => void` | "Edit globally": the host opens the global for editing (a route, a dialog). Without it the action is hidden. |
| `on-save-global-section` | `({ name, nodes }) => Promise<string>` | "Save as global section" on a selected top-level section: the host stores `nodes` (an array holding the section) under a new key and resolves with it. The section is then replaced by a reference, as one undo step. A rejection keeps the section and is shown in the dialog. Without the hook the button is not offered. |

In the editor a reference shows the global's content **read-only** (its blocks cannot be selected), with a badge
"Global: <name>" and two actions: **Edit globally** (the hook above) and **Detach** (the reference is replaced by a deep
copy of the global's nodes with fresh ids, one undo step). A reference whose key is missing from `global-sections`
shows "Global section '<key>' not found" in the editor only. Detach follows the permissions (`canRemove` and `canInsert`,
locked blocks); `readonly` hides it.

```vue
<page-builder
  mode="edit"
  :schema="page.schema"
  :global-sections="page.globals"
  :global-section-list="globalList"
  :on-edit-global-section="key => router.push(`/admin/globals/${key}`)"
  :on-save-global-section="async ({ name, nodes }) => (await api.globals.create({ name, schema: nodes })).slug"
/>
```

### Page templates

| Prop | Type | |
|---|---|---|
| `page-templates` | `Array<{ id: string; name: string; thumbnail?: string; schema: unknown[] }>` | The host's own templates, listed after the built-in ones. `schema` is a page (an array of nodes). |

- On an **empty page** the canvas offers the template picker; it can be dismissed (the "Add section" button stays).
- The toolbar's "more" menu has **Start from template**; on a page that has content it asks before it replaces it.
- Applying a template writes a deep copy with **fresh ids** (the template is never touched) as one undo step. It is
  refused for an editor that cannot insert (and, on a page with content, cannot remove).
- Built-in templates: landing, pricing, about and contact pages, made of built-in sections with texts in English and
  Ukrainian. `getBuiltInTemplates()` (from `vue-block-builder/editor`, also `vue-block-builder`) returns them as
  `PageTemplate[]` (ids `builtin-landing`, `builtin-pricing`, `builtin-about`, `builtin-contacts`; a fresh copy each call),
  to read, extend or filter on your side. They are always offered; to offer only your own, a host command can open its
  own chooser and call `setPage()`.

## A complete example

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { PageBuilder } from 'vue-block-builder'
import type { HostCommand, EditorPermissions } from 'vue-block-builder'

const props = defineProps<{ page: { id: number; schema: any[]; settings: any; updated_at: string }; role: 'admin' | 'editor' | 'viewer' }>()

const pb = ref<any>(null)
const selectedId = ref<string | null>(null)
const sections = ref<any[]>(props.page.schema)
const unsaved = ref(false)
const problems = ref<string[]>([])

// 1. permissions by role: viewers look, editors cannot touch styles or the locked header
const permissions = computed<EditorPermissions>(() => ({
  readonly: props.role === 'viewer',
  canEditStyles: props.role === 'admin',
  canRemove: props.role !== 'editor',
  lockedIds: props.role === 'admin' ? [] : ['site-header'],
}))

// 2. your own actions: palette + toolbar button + shortcut
const commands: HostCommand[] = [
  {
    id: 'add-faq',
    label: 'Add FAQ block',
    icon: 'plus',
    shortcut: 'Mod+Shift+F',
    toolbar: true,
    when: ctx => ctx.canInsert as boolean,
    run: ctx => ctx.editor.insert('faq'),
  },
  {
    id: 'clone-to-end',
    label: 'Copy selected block to the end',
    when: ctx => !!ctx.selected,
    run: ctx => ctx.editor.insert({ identifier: ctx.selected!.identifier, data: ctx.selected!.data }),
  },
  {
    id: 'preview',
    label: 'Open public page',
    run: () => window.open(`/pages/${props.page.id}`, '_blank'),
  },
]

// 3. persistence: the editor waits for this promise
const savePage = (payload: unknown) => fetch(`/api/pages/${props.page.id}`, {
  method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
}).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`) })

// 4. drive the editor from outside
function jumpToSection(id: string) {
  const result = pb.value!.select(id)
  if (!result.ok) problems.value.push(result.message)
}

function onError(e: { code: string; message: string }) {
  problems.value.push(`${e.code}: ${e.message}`)
}
</script>

<template>
  <aside>
    <button v-for="node in sections" :key="node.id" @click="jumpToSection(node.id)">{{ node.identifier }}</button>
    <p v-if="unsaved">Unsaved changes</p>
    <ul><li v-for="p in problems" :key="p">{{ p }}</li></ul>
  </aside>

  <page-builder
    ref="pb"
    mode="edit"
    :schema="page.schema"
    :settings="page.settings"
    :page-key="page.id"
    :server-updated-at="page.updated_at"
    :save-handler="savePage"
    :permissions="permissions"
    :commands="commands"
    @select="selectedId = $event"
    @change="unsaved = $event.isDirty; sections = $event.page"
    @error="onError"
  >
    <template #toolbar-end="{ editor, isDirty }">
      <button :disabled="!isDirty || permissions.readonly" @click="editor.save()">Publish</button>
    </template>

    <template #sidebar-top="{ selectedId: id }">
      <small>Block id: {{ id }}</small>
    </template>

    <template #empty-canvas="{ editor, openInsert, canInsert }">
      <p>This page is empty.</p>
      <button v-if="canInsert" @click="editor.insert('hero')">Start with a hero</button>
      <button v-if="canInsert" @click="openInsert()">Choose a section</button>
    </template>
  </page-builder>
</template>
```

Related: [events.md](./events.md) (save contract, all events), [extending.md](./extending.md) (your own blocks, the insert
catalog), [backend-hooks.md](./backend-hooks.md) (upload, links, data sources, forms as host functions).
