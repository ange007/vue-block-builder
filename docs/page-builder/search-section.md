# The `search` section

A hero-style search form: a few fields (text, select, autocomplete, or a picker of your own) and a button that sends
the visitor to a results URL. Universal: it knows nothing about what is searched, the page author names the fields and
the URL.

```json
{
  "identifier": "search",
  "data": {
    "main": {
      "title": { "en": "Find a pro", "uk": "Знайдіть майстра" },
      "variant": "card",
      "fields": [
        { "key": "service", "label": "Service", "type": "select", "required": true,
          "required-message": "Pick a service", "options": "plumber|Plumber\nelectrician|Electrician" },
        { "key": "settlement", "label": "Settlement", "type": "autocomplete", "placeholder": "Start typing",
          "options-url": "/api/settlements", "query-param": "q", "result-path": "data",
          "value-key": "slug", "label-key": "name" }
      ],
      "submit-label": "Search",
      "submit-url": "/{locale}/{service}/{settlement}",
      "submit-fallbacks": "/{locale}/{service}",
      "trust-text": "Free, no sign-up"
    }
  }
}
```

## Settings (`data.main`)

| Key | Meaning |
|-----|---------|
| `title`, `subtitle` | Optional texts (plain text, `{ en, uk }` per language). |
| `variant` | `card` (default: a card over the section background, so a hero image behind it works) or `stacked` (no card, one field per row). |
| `fields` | The fields, in order (below). |
| `submit-label` | Button text; default "Search" / "Шукати". |
| `submit-url` | The URL template, `{key}` placeholders are field keys; `{locale}` is the page language (below). |
| `submit-fallbacks` | More templates, one per line, tried in order when a placeholder of the previous one has no value. |
| `trust-text` | An optional line under the button. |

The usual section settings (background image, paddings, anchors, ...) apply as for any section.

## Fields (`data.main.fields[]`)

| Key | Meaning |
|-----|---------|
| `key` | The name of the value (URL placeholder, hook value). A row without one is ignored. Do not name a field `locale`: that placeholder is reserved. |
| `label`, `placeholder` | Texts; `{ en, uk }` or plain. Every field gets a `<label for>`. |
| `type` | `text` (default), `select`, `autocomplete`, or the name of a registered input plugin (below). |
| `required`, `required-message` | An empty required field blocks the submit. The error is shown next to the field. |
| `options` | Static options for select/autocomplete: one per line, `value\|label` or just `value` (an array of `{ value, label }` or strings works in JSON). |
| `options-url` | Options from an endpoint instead. For an autocomplete the typed text is sent as `?<query-param>=<text>` (default `q`; or put `{q}` in the URL), after a 250 ms pause and once at least `min-chars` (default 2) are typed. A select asks once, on mount, without a query. |
| `result-path` | Path to the rows in the response (`data`, `data.items`); empty = the response is the list. |
| `value-key`, `label-key` | Which fields of a row are the value and the label (defaults `value`, `label`; a row that is a string is both). |

Requests go through the host's data-source hooks, exactly like a section data source: `data-source-fetch` (your
client), `data-source-request-fn`, `data-source-headers`, `data-source-locale-param`. **Options are asked for on the
client only**: never on the server, never in the editor. The server renders the form statically (static options
included).

An autocomplete's value is the **chosen option's value**; typed text that was not chosen is not a value (so a slug
URL never gets half-typed text and the fallback template applies). An autocomplete with no options source at all is a
free text box and its value is the text.

## The URL

1. The first template of `submit-url`, `submit-fallbacks` (in that order) whose placeholders all have a non-empty
   value is used; values are URL-encoded (`encodeURIComponent`). With `/{locale}/{service}/{settlement}` then
   `/{locale}/{service}` on a Ukrainian page: both set -> `/uk/plumber/kyiv`; only service -> `/uk/plumber`.
2. **`{locale}` is reserved.** It is always the page language: the locale of the host's vue-i18n (the same one that
   picks `{ en, uk }` texts), or `<html lang>` when the app has no i18n. It is written as the host has it (`uk`,
   `en-GB`), URL-encoded like any value. A field keyed `locale` never fills it: its value still reaches the
   `on-search-submit` hook in `values`, but the placeholder stays the page language. When the page has no language
   at all, a template with `{locale}` cannot be filled and the next one is tried.
3. The `on-search-submit` hook (a prop of the renderer, see backend-hooks.md) can override it:
   `(values, { url, labels, locale }) => string | false | void`. A string is the URL to go to instead; `false` means
   the host handled it; nothing means "use the templates". `url` is what the templates gave (or `null`), `labels` the
   shown text of each field, `locale` the page language as `{locale}` got it.
4. Navigation: `$router.push(url)` when the app has vue-router and the URL is internal, else `location.assign(url)`.
   Addresses are checked like every link of the page: a `javascript:` URL is never followed.

In the editor, submitting only validates; nothing navigates and no hook is called.

## Your own picker (an input plugin)

A field whose `type` is not `text`, `select` or `autocomplete` is drawn by the component the host registered under
that name. Register it in the registry of `vue-edit-form-inputs` and give the renderer that registry:

```ts
import { pluginRegistry } from 'vue-edit-form-inputs'
pluginRegistry.register({ name: 'region-picker', type: 'region-picker', component: RegionPicker })
```
```vue
<page-builder-renderer :schema="page" :input-registry="pluginRegistry" />
```

The section does not import vue-edit-form-inputs (the render-only entry stays free of it); `input-registry` is anything
with `get(type) => Component | null`. The component receives `id`, `name`, `label`, `placeholder`, `required`,
`error-message`, `aria-describedby` and `modelValue`, and reports with `update:modelValue`. The value may be a string
or an object with a `value` (`{ value, label }`), which is what the URL and the hook get. A type nobody registered is a
plain text box. Register it where the server also has it and the picker is in the server HTML too.

## Accessibility

A real `<form role="search">`; a `<label for>` on every control; the autocomplete is an ARIA 1.2 combobox
(`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, a `role="listbox"` of `role="option"`),
with Arrow Up/Down, Enter (takes the highlighted option without submitting), Escape and a polite live region that
reports the number of suggestions. A missing required value sets `aria-invalid="true"` and `aria-describedby` on the
control, shows the message in a `role="alert"` element and moves the focus to the first such field. Controls, the
button and the options are at least 44 px high.
