# Backend hooks: your backend as functions

The builder does not know your backend. Where it needs one it calls a function you pass as a prop; the
REST-style config that came first (`image-upload.url`, a form's `action-url`) is the built-in default
implementation and keeps working when you pass nothing. The places:

| Need | Prop | Where it applies |
|------|------|------------------|
| Upload a picture, browse existing ones | `image-upload` with `upload` / `browse` functions | editor |
| Suggest pages to link to | `resolve-links` | editor |
| Load a section's data | `data-source-fetch`, `data-source-locale-param` | renderer (and `<page-builder mode="render">`) |
| Accept a form, newsletter or hero-form submission | `on-form-submit` | renderer (and `<page-builder mode="render">`) |
| Take the page's JSON-LD (FAQPage, Organization / LocalBusiness) | `on-structured-data` | renderer (and `<page-builder mode="render">`) |
| Navigate or react after the search section | `on-search-submit` | renderer (and `<page-builder mode="render">`) |
| Map every link (CMS references, a language prefix) and route clicks through your router | `resolve-url`, `router` | renderer (and `<page-builder mode="render">`) |
| Gate third-party embeds (video, map, embedded form) behind the visitor's consent | `consent`, `on-consent-request` | renderer (and `<page-builder mode="render">`) |
| Draw sections shared by many pages (a footer) in place of a reference | `global-sections` | renderer, and the editor to show them (`<page-builder>` in both modes) |
| Store a section as a global, open one for editing | `on-save-global-section`, `on-edit-global-section`, `global-section-list` | editor |

All of them are plain props of `<page-builder>`, `<page-builder-renderer>` (`vue-block-builder/renderer`) and
`<pb-editor>` (`vue-block-builder/editor`). Functions are read when the component is created.

## Images: `image-upload`

```ts
interface BuilderImageUploadConfig {
  upload?: (file: File, ctx: { kind: 'image'; signal: AbortSignal }) => Promise<string | { url: string; alt?: string; width?: number; height?: number }>
  browse?: BuilderImageBrowseFn | BuilderImageBrowseConfig
  // the REST way, unchanged: url, headers, fieldName, responseExtractor, urlPrefix, browse: { url, params, serverParams, extractor, mode, pageSize, ... }
}
type BuilderImageBrowseFn = (state: { page: number; pageSize: number; query: string; path: string }) =>
  Promise<{ items: { url: string; name?: string; thumb?: string }[]; directories?: { path: string; name?: string }[]; total?: number; hasMore?: boolean } | { url: string }[]>
```

```vue
<page-builder mode="edit" :schema="page" :image-upload="{
  upload: async (file, { signal }) => {
    const { url } = await api.media.upload(file, { signal })     // your client: refreshing token, CSRF cookie, presigned S3...
    return url
  },
  browse: async ({ page, pageSize, query, path }) => {
    const r = await api.media.list({ page, per_page: pageSize, q: query, folder: path })
    return { items: r.files.map(f => ({ url: f.url, name: f.name })), directories: r.folders, total: r.total }
  },
}" />
```

- `upload` wins over `url`; with it alone the upload button is shown (no `url` needed). The returned URL goes
  into the field; `urlPrefix` still applies to it. A rejection shows "upload failed" with its message.
  `signal` is aborted when the field goes away.
- Return `width` and `height` with the `url` (`{ url, width, height }`; the REST default reads `width` / `height` from
  the JSON answer, and a `browse` item may carry them too). The editor stores them as the image's natural size so the
  page reserves the right box before the picture loads; without them the editor measures the picture itself.
- A `browse` function is called with the current page, query and folder; **it** pages and searches (return
  `total` or `hasMore` for the page controls) and may return `directories` for folder navigation. A bare array
  is a single page. `browse: { fetch: fn, mode: 'modal', pageSize: 12 }` is the same function with the object options.
- The REST object form's default extractor understands `{ items, directories, total, hasMore }` and bare arrays;
  the older `{ data: { files, directories } }` shape is still read, so hosts that rely on it are not broken.

## Links: `resolve-links`

```ts
resolveLinks: (query: string) => Promise<{ label: string; url: string; description?: string }[]>
```

Every URL field of the built-in blocks (button, buttons of CTA/hero, image links, footer columns, blog post,
pricing-table plan button, logo links) is the `link` field type. Without `resolve-links` it is a plain text box
(same as before); with it, the user gets suggestions while typing (debounced, an empty query on focus asks for
the defaults) and the chosen `url` is stored. The saved value is the same string as before.

```vue
<page-builder mode="edit" :schema="page"
  :resolve-links="async q => (await api.pages.search(q)).map(p => ({ label: p.title, url: `/${p.slug}`, description: p.slug }))" />
```

Use `{ type: 'link', key: 'url', label: 'Link' }` in your own `defineBlock` fields to get the same field.

## Data sources: `data-source-fetch`, `data-source-locale-param`, `data-source-cache`

A section with a data source loads its URL on the server and in the browser. Three levels, each optional:

1. `data-source-headers` (static) and `data-source-request-fn(request) => request` (per request: auth refresh, SSR URL rewrite), as before.
2. `data-source-fetch: (request, { path, locale, ssr, element }) => Promise<body>` replaces `fetch` with your client
   (axios, GraphQL, a cache, a direct in-process call on the server). It receives the request after the request
   function ran and returns the parsed response body; the builder applies the section's JSON `path` and mapping.
   `globalThis.fetch` is not used.
3. `data-source-locale-param`: **the language is not added to URLs any more.** Pass `true` for `?lang=<locale>`,
   a string for another parameter name (`'locale'`), or leave it off. A host that needs the language elsewhere
   (a header, a path segment) puts it in `data-source-request-fn` or `data-source-fetch`, where `locale` is given.

### Sections with a data source

| Section | Rows are | Row fields |
|---------|----------|------------|
| `faq` | items (`faq-item`) | `question`, `answer` |
| `cards`, `team`, `price`, `timeline`, `blog-list`, `contacts`, `announcement-bar`, `gallery` | see the sample in each section's Data Source tab | |
| `steps` | items (`step-item`) | `title`, `text`, `icon`, `icon-color` |
| `testimonial` | items (`testimonial-item`) | `quote`, `author`, `role`, `avatar`, `rating` |
| `statistics` | the `main.stats` list | `value`, `label`, `icon`, `color` |

### Field mapping

A section with item rows (FAQ, cards, team, ...) has a "Field mapping" list in its Data Source tab: `from` (a path in
each response row, e.g. `q` or `meta.text`) to `to` (the item field, e.g. `question`). The rows then fit the section
without a host transform. Rules: a mapped field overwrites a same-named source field; fields not mentioned pass
through; a source field the row lacks writes nothing; no mapping leaves the rows as they are. The saved value is
`data-source.mapping: [{ from, to }]` (a `{ from: to }` object is accepted too). It is applied after the JSON `path` and
before the rows become items, on the server and in the browser alike (the `data-source-cache` keeps the raw response).
A section that takes one object (`mode: 'single'`: announcement-bar, contacts) has the same list, with the same saved
shape: `from` is a path in the response object, `to` is a key of the section's settings (`phone`, `email`, `map-url`,
...); the mapped object is then merged into the settings. Unmapped keys still pass through, so a mapping only has to
name the fields that differ. Server and browser agree because the mapping runs where the response is applied, on both
sides.

**What a visitor sees without rows.** A section inserted in the editor starts with sample rows ("Card 1", "100+ Happy
Clients"). On a public page a section that has a data source and no rows of its own in the saved JSON never shows
them: it is drawn empty until the endpoint answers, and stays empty when the request fails or the answer holds
nothing. Rows the author typed in and saved are not samples: they are shown until the endpoint answers and are then
replaced, so they work as a fallback. The section's own heading (a title or subtitle child) is kept when rows arrive.

**Cards.** A row of the `cards` section is `{ title, content, image?, note?, 'button-text'?, 'button-url'? }`: `note`
is a line under the card (a price, a count), the button is drawn only for a row that names one.

Under SSR, pass `data-source-cache`: an object `{ get(key), set(key, payload), delete(key) }` that travels from the
server to the browser with the page, such as a store your SSR setup serialises into the HTML. The server leaves
each section's data there; the browser renders that data on its first render and does not fetch it again (each
entry is taken once, so the next visit to the page fetches). Without it the browser renders the section empty,
fetches after mount, and Vue reports a hydration mismatch against the server's markup.

## Loading, empty, error and "Load more"

Every section that takes rows (`mode: 'items'` or `'custom'`: cards, faq, team, gallery, price, timeline, blog-list,
statistics, steps, testimonial) draws the state of its request. The settings live in the Data Source tab and are saved
under `data-source.*`:

| Key | Meaning |
|---|---|
| `empty-text` | Per-language text drawn when the section holds no rows once the request is settled ("Поки що немає відгуків"). Empty = nothing is drawn. |
| `empty-mode` | `list` (default): hide the list, keep the title and the rest. `section`: hide the whole section. |
| `error-text` | Per-language text for a failed request with no rows. Empty = the empty text. |
| `page-param` | Opt-in switch for paging: the query parameter that carries the page number (`page`). The first request asks for page 1. |
| `limit-param`, `page-size` | The query parameter that carries the page size, and the rows per page. `page-size` also tells a short (last) page from a full one. |
| `total-path` | lodash path of the total row count in the response (`meta.total`). When set it decides whether more rows exist. |
| `load-more-text` | Per-language label of the button. Empty = the built-in "Load more". |

- **Loading.** While the client fetches and the section holds no rows, a skeleton (`.pb-data-skeleton`, the section's
  `columns` wide, `--pb-skeleton-height` tall, shimmer off under `prefers-reduced-motion`) takes the room of the rows,
  and the list has `aria-busy="true"`. Author rows saved with the page are shown instead of the skeleton, as before.
  Under SSR the server renders after the fetch, so the markup never holds a skeleton when the data came.
- **Empty.** By default nothing is drawn, never sample rows. Statistics with no rows draw no numbers.
- **Error.** A failed request never throws; it logs one `console.warn` and shows the error or empty text. Saved author
  rows stay as the fallback: with rows present the section keeps them and draws no state.
- **Load more.** With `page-param` set, a button appends the next page (`?page=2&limit=...`; every section mode appends,
  because the whole run of rows is applied again). It has `aria-disabled` while loading, a polite live region says
  "N items added", and when the last page is reached (a short page, a page that holds nothing, or the total from
  `total-path`) the button goes and focus moves to that status line. Without `page-size` and `total-path` the end is
  the first empty page. A failed "Load more" keeps the button for another try. `data-source-cache` also carries the
  total (`<key>#total`) so the browser knows after hydration whether more rows exist.

Custom render templates can use the same pieces: `const { list } = useDataSource(...)`, `v-if="list.showList"` and
`v-bind="list.listAttrs"` on the list, `v-if="!list.hideSection"` on the section, and `<pb-data-list-state :list="list" />`
after the list.

## Structured data: `on-structured-data`

Two sections opt in with a switch "Structured data" (`main.json-ld`, off by default), through the one collector:

| Section | Block | Fields |
|---|---|---|
| `faq` | `FAQPage` | each `Question` with its `acceptedAnswer.text` |
| `contacts` | `Organization` (default) or `LocalBusiness` (`main.json-ld-type`: `organization` / `localbusiness`) | `name` (`main.json-ld-name`, required: without a name no block), `url` (`main.json-ld-url`), `telephone`, `email`, `address` (as `PostalAddress.streetAddress`) from the section's own fields, `sameAs` from the social links that start with `http(s)://` |

Not done: `BreadcrumbList` (the builder has no breadcrumb section or element; the host knows the route and can add it
through `on-structured-data`), opening hours (the contacts section has no such field) and `Product` / `Offer`
(a pricing card holds a free-text `price` such as `"29"` or `"Custom"` and no currency, so a valid `Offer` cannot be
made without inventing data).

The page carries at most one block of each type: with several sections the FAQ questions are merged in page order, and
the organisation is the first opted-in contacts section that has a name. Several blocks share the single script (a
JSON array).

- **One per page.** However many FAQ sections opt in, the renderer draws a single `<script type="application/ld+json">`
  with all their questions in page order (several `FAQPage` on one page is what search engines warn about). It is
  drawn by the renderer itself, after the sections, so it is in the **server-rendered HTML**. The renderer announces
  the opted-in sections before anything renders, because section templates load lazily; on the server the script then
  waits until each of them has its rows (a data-source FAQ included) and gives up with a warning after 5 s.
- **Not duplicated after hydration.** The browser renders the same `<script>` vnode, so hydration adopts the server's
  node; later changes (rows that arrive after mount) rewrite its content, they never add a second script.
- **Text.** An answer (and a question) is the sanitised rich text (same allow-list as the page itself) with its tags
  dropped, block ends turned into spaces and entities decoded. Questions or answers that end up empty are left out.
- **Safe encoding.** `JSON.stringify`, then every `<` becomes `\u003c` (so neither `</script` nor `<!--` can occur) and
  U+2028/2029 are escaped.
- **Only inside the renderer.** A FAQ section drawn without `<page-builder-renderer>` has no collector and emits nothing;
  nothing is emitted in the editor.

A host that builds its own `<head>` (a head manager, `useHead`) takes the blocks with the `on-structured-data` prop:

```ts
onStructuredData: (blocks: Record<string, unknown>[]) => void | false
```

`blocks` are the schema.org objects (`@context` included): a `FAQPage` and / or an `Organization` / `LocalBusiness`. On the server it is called once, after
every section has its data; in the browser on mount and again when rows arrive later (use the last call). Return
`false` and the builder draws no script (it is yours to place); return nothing and it draws it as above. For both the
server and the browser the same decision has to be made, which it is as long as the hook is deterministic.

```vue
<page-builder-renderer :schema="page" :on-structured-data="blocks => { head.ld = blocks; return false }" />
```

**Into `<head>` on the server.** The server call happens inside the render (in the renderer's last
`onServerPrefetch`), so it is over before `renderToString` resolves. A host with its own SSR entry therefore needs no
second pass: the hook writes the blocks into the SSR context and returns `false`, and the entry prints them into the
head of the document after the render.

```ts
// in the page component (setup)
const ssr = import.meta.env.SSR ? useSSRContext() : null;
const onStructuredData = (blocks: Record<string, unknown>[]) => {
  if (ssr) {
    ssr.jsonLd = blocks;            // server: read by the entry after renderToString
  } else {
    setHeadJsonLd(blocks);          // browser: rewrite the one <script> the server printed into <head>
  }

  return false;                     // the builder draws no script of its own, on both sides
};

// in the server entry
const html = await renderToString(app, ctx);
const head = ctx.jsonLd?.length ? `<script type="application/ld+json">${serializeJsonLd(ctx.jsonLd)}</script>` : '';
```

`serializeJsonLd` (exported from `vue-block-builder` and from `vue-block-builder/renderer`) is the builder's own safe encoder; a server entry that only imports the renderer needs no copy of it. In the browser the hook is called on mount and again
whenever rows arrive later, so the head script follows a data-source FAQ on a client-side navigation too.

## Links: `resolve-url`, `router`

Every address a rendered page draws as a link (buttons, cards and hero/CTA buttons, footer and social links, logo
links, pricing plans, blog posts, team members) goes through one pipeline, on the server and in the browser:

1. `{locale}` is replaced by the page language (the host i18n's `locale`, else `<html lang>`), URL-encoded:
   `/{locale}/pricing` becomes `/uk/pricing`. It is reserved, as in the search templates. A page without a language
   drops the `/{locale}` segment (`/pricing`) instead of leaving `//pricing`.
2. `resolve-url(url, { locale, element }) => string` runs, when given. Map a CMS reference (`page:pricing`) to a path,
   add a language prefix, rewrite a domain. Return the address; the hook is called for every link, so return what you
   do not know unchanged.
3. The sanitiser runs last: `javascript:`, `vbscript:`, `data:` and unknown schemes are never drawn as an `href`, even
   when the hook returned them. A link with no safe address is drawn without `href`.

```vue
<page-builder-renderer :schema="page" :router="$router"
  :resolve-url="(url, { locale }) => url.startsWith('page:') ? `/${locale}/${url.slice(5)}` : url" />
```

Plain clicks on an internal address (no scheme, not `//host`, not `#anchor`) go through `router.push(href)` instead of
reloading the app. `router` is any object with `push(path)`; without the prop the app's `$router` is used (as the search
section does), and without either the browser follows the link. A click with a modifier key (ctrl, meta, shift, alt), a
middle click, a link with `target="_blank"` or a `download` attribute keeps its native behaviour. The real `href` is
always on the `<a>`, so server markup, crawlers and middle-click work. A link that opens a new tab gets
`rel="noopener"`, and `rel="noopener noreferrer"` when the address is external.

Not covered: links the author types inside rich text (`v-html`); they are sanitised but not resolved or routed.

## Consent for embeds: `consent`, `on-consent-request`

A `video` element never loads a player with the page: YouTube and Vimeo videos are a poster and a real `<button>`
("Play video: <title>", in the page language) and the iframe is created on click (YouTube from
`youtube-nocookie.com`, `autoplay=1`). The poster is the author's `poster`, else YouTube's thumbnail
(`i.ytimg.com`); Vimeo has no thumbnail without a request, so it is a plain dark box unless the author sets a poster.
An mp4 is a native `<video preload="metadata">`. The box keeps its aspect ratio throughout, and the server renders the
facade.

Two optional props add the host's consent on top:

```ts
consent: (category: 'media' | 'maps' | 'embeds') => boolean
onConsentRequest: (category: 'media' | 'maps' | 'embeds') => void
```

- Categories: `media` is video players, `maps` the contacts section's map, `embeds` the `iframe` field of the form
  section.
- Without `consent` nothing is gated: videos load on click, maps and form iframes as before (lazy and sandboxed).
- When `consent(category)` returns `false`, a click on a video facade shows an inline notice ("This video is hosted by
  YouTube. Loading it shares data with them.") with a **Load** button instead of the player; pressing Load loads that
  one embed. A map or form iframe is the same notice from the start. While `media` is refused the YouTube thumbnail is
  not requested either (an author `poster` still is).
- `on-consent-request(category)` is called once per click on a video that `consent` refused, so the host can open its
  banner. `consent` is read during render: when it reads reactive state and the banner grants the category, a video the
  visitor already clicked starts without another click. It is not called for maps and form iframes, whose notice is
  already the prompt.
- On the server `consent` runs during the render; return the same answer on both sides (a cookie the server can read),
  or the first browser render will not match the server markup.
- Not covered: HTML an author types into the `raw` element. The builder does not rewrite it (with `allow-raw-html` an
  iframe in it loads as written; without it the sanitiser drops iframes).

```vue
<page-builder-renderer :schema="page"
  :consent="category => cookies.allowed(category)"
  :on-consent-request="category => banner.open(category)" />
```

## Search section: `on-search-submit`, `input-registry`

The `search` section (docs/page-builder/search-section.md) sends the visitor to a URL built from its template.
`on-search-submit(values, { url, labels, locale }) => string | false | void` is called with a valid form: a string is the URL
to go to instead of the template's, `false` means you handled it, nothing keeps the template's URL. The builder goes
through `$router.push` when the app has vue-router (internal URLs), else `location.assign`. `input-registry` is where a
field of a custom `type` finds its component (anything with `get(type)`, e.g. the `pluginRegistry` of
vue-edit-form-inputs). The options of select and autocomplete fields are requested through `data-source-fetch` and
friends, on the client only.

## Forms: `on-form-submit`

```ts
onFormSubmit: (payload: {
  blockId: string; formKey: 'form' | 'newsletter' | 'hero'
  actionType: string; actionUrl: string          // the section's own settings, as the author set them
  values: Record<string, unknown>                // by field LABEL (what the webhook gets today)
  fields: { name: string; label: string; type: string; value: unknown }[]   // same fields, stable machine names
  files: Record<string, File>
}) => Promise<unknown>
```

Resolve: the section shows its success message (the newsletter shows its `success-text`). Reject or throw: the
form stays and shows the error message. With it, nothing is posted to `action-url`; the host decides what to do
with the submission (add a CSRF token, verify a captcha, store a lead, call a queue). Without it the built-in
behaviour is unchanged: `action-type: webhook` POSTs the values to `action-url` (JSON, or multipart when a file
was chosen) and `email` opens a `mailto:`; the newsletter posts its HTML form to `action`.

### The "with form" hero

The hero variant "With Form" submits through the same hook, with `formKey: 'hero'` (`actionType: 'none'`, `actionUrl: ''`,
`blockId` is the section's id). Its fields are fixed: `name` (required), `email` (required, checked for a plausible
address) and `company`; `values` is keyed by the translated labels ("Name", "Email", "Company"), `fields` has the stable names.

- **On submit** the builder prevents the native submit and validates. A missing or malformed field is not sent: it gets
  `aria-invalid="true"`, `aria-describedby` pointing at its message (a `role="alert"` paragraph, announced as it appears)
  and the first one takes the focus. Then the hook is called; while it runs the form has `aria-busy="true"` and the
  button is disabled (a second submit is ignored).
- **Answer.** Resolve with nothing, or with `{ ok: true, message? }`: the success message is shown (`role="status"`).
  Reject, throw, or resolve with `{ ok: false, message? }`: the error message is shown (`role="alert"`). A `message` from
  the hook wins over the section's own text. The section's texts are the settings `form-success-message` and
  `form-error-message` (translatable per locale: `{ en: '...', uk: '...' }`), with translated defaults when empty.
  (`{ ok }` is only read by the hero; for the form and newsletter sections resolve and reject keep their meaning.)
- **No hook passed.** The form is drawn and validated, but nothing can be sent. In the editor a notice says the form is not
  connected. On the live site the visitor is shown the error message, never a success that did not happen; nothing is
  posted anywhere and nothing throws. Pages saved before the hook existed therefore keep rendering as they did, and start
  working as soon as the host passes `on-form-submit`.
- The `form` and `newsletter` sections already had this hook; no other section renders a form (the `search` section has
  `on-search-submit`, the `contacts` section only shows contact details).

```ts
// send the lead to the app's own endpoint
const onFormSubmit = async ({ formKey, fields, blockId }) => {
  const lead = Object.fromEntries(fields.map(f => [f.name, f.value]));
  const res = await api.post('/leads', { ...lead, source: formKey, section: blockId });   // the app's client: token, CSRF, captcha
  return res.status === 422 ? { ok: false, message: res.data.message } : undefined;
};
```

The built-in pieces are exported: `buildFormPayload`, `webhookSubmit`, `submitForm`
(from `vue-block-builder`), so a host function can fall back to the default after its own checks.

## Global sections: `global-sections`

A page holds a reference, `{ identifier: 'global-section', data: { main: { ref: 'footer' } } }`. The renderer draws the
nodes of that global in place of the reference. The builder fetches nothing: **the host supplies the nodes as a plain
prop**, so the server render and the browser's first render see the same data and hydration agrees.

```ts
globalSections: Record<string, unknown[]>   // key -> the saved nodes of that global (what the editor saved as its schema)
```

```vue
<page-builder-renderer :schema="page.schema" :global-sections="page.globals" />
```

- Each value is the array of section nodes the global holds (usually one section). They are rendered like page
  sections in every way: data sources, links, structured data (FAQ and Organization JSON-LD reach the page's one
  script), consent, forms. The builder works on a copy, so the map is never written to.
- **What the backend must supply:** with the page, one entry per distinct `ref` found at the top level of its schema
  (walk the schema, collect `data.main.ref` of every `global-section` node, load those globals, pass them as
  `{ [ref]: nodes }`). Send the nodes as saved (ids included). A key it leaves out draws nothing on the public page,
  without a hint.
- **One level.** A `global-section` node inside a global is dropped, never expanded, so a global that refers to itself
  or to another global cannot loop. A backend need not resolve references of references.
- **Page checks.** `checkPage` skips the content of a reference and reports an info finding
  (`global-section-skipped`, `params.ref`); the missing-h1 note is not raised on a page that has a reference, as the
  global may hold the heading. Run `checkPage` on the global's own schema where you save it.
- Not run for nodes inside a global: `allow-custom-js` scripts of its elements (they are drawn, their custom JS is not
  started) and the page's first-image priority hint.

The editor takes the same `global-sections` map, to show each reference read-only, and three more props, see
[host-api.md](./host-api.md#global-sections-and-page-templates).

## Migration

Nothing is required: every REST config keeps working. The one behaviour that changed by default is the data-source
language parameter (off by default now); a host that relied on the builder adding `?lang=` passes
`data-source-locale-param`, or adds it in its `data-source-request-fn`, as a host app typically does.
