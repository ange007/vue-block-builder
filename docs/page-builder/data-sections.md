# Link list, comparison and table sections

Three universal sections for pages that list, compare and tabulate: `link-list`, `comparison` and `table`. They are
neutral (no domain wording, no sample content), render in every adapter (bootstrap, native, tailwind), draw
server-side, and are plain semantic HTML. Their settings live in `data.main` of the section, like every section.

Empty means invisible: a section with no links, no rows or no columns draws nothing for a visitor (the editor shows a
hint instead). The sample rows of a data source never reach a visitor.

All three read text in the page language: any text value may be a string or `{ "en": "...", "uk": "..." }`.

## `link-list`

A titled grid of links: popular cities, popular services, a sitemap block.

| Key (`data.main`) | Type | Meaning |
|---|---|---|
| `title`, `subtitle` | text (multi-language) | Heading and a line under it. A title also makes the list a `<nav>` named by it. |
| `columns` | `2`..`6`, default `3` | Columns from 768px; two columns below that. |
| `gap` | number (px) | Gap between links. |
| `items` | list | The links, below. |
| `show-all-label` | text | Text of the "show all" link; empty gives "Show all" / "Показати всі" by the page language. |
| `show-all-url` | address | The "show all" link; no address, no link. |

An item of `items`:

| Field | Meaning |
|---|---|
| `label` | The text. An item without one is dropped. |
| `url` | The address. It goes through the safe-address check; an unsafe or empty one (`javascript:`) leaves the item as plain text, not a link. |
| `badge` | Optional count or hint after the text, e.g. `124 firms`. |
| `icon` | Optional icon name. |

Data source: the endpoint answers an array of `{ label, url, badge?, icon? }`; the mapping (`from -> to`) fills those four
fields from any other names. The fetched rows replace `items`.

The address of every link is produced in one function, `resolveItemHref` (`src/utils/dataSections.ts`). Today it is
the safe-address check; the host-side link helper (`{locale}`, `resolve-url`) belongs there.

## `comparison`

Two or more options compared on rows of criteria: "paid placement" against "our rating".

| Key (`data.main`) | Type | Meaning |
|---|---|---|
| `title`, `subtitle` | text | Heading; the title also names the table for assistive technology. |
| `columns` | list | `{ title, highlight?, note? }`: the compared options. `highlight` marks the recommended side (tinted, with a visible badge). Columns without a title are dropped. |
| `rows` | list | `{ criterion, values }`. |
| `criteria-header` | text | Header of the first column (the criteria); empty by default. |
| `highlight-label` | text | The badge text; default "Recommended" / "Рекомендуємо". |
| `yes-label`, `no-label`, `none-label` | text | What a screen reader says for a check, a cross and a dash; default "Yes", "No", "Not specified" (and Ukrainian). |

`values` holds one value per column, in the order of the columns: one per line of the text area, or an array in a hand
written schema or an API row. A value is read as:

- a check: `check`, `yes`, `true`, `+`, `✓`, `✔` (or the boolean `true`);
- a cross: `cross`, `no`, `false`, `x`, `✗`, `✘`, `×` (or `false`);
- a dash: empty, `-`, `–`, `—`, `dash`, `none`;
- anything else is short text, shown as typed.

Markup: a `<table>`; column headers are `<th scope="col">`, each criterion is `<th scope="row">`. A check, a cross and a
dash are drawn as a symbol hidden from assistive technology (`aria-hidden`) followed by visually hidden text, so
a screen reader reads "Yes", "No" or "Not specified".

Small screens: the table scrolls sideways inside a keyboard-focusable region (`role="region"`, named by the title) with
a soft shadow at the edge that still has content to scroll to. It does not stack, because a comparison is read across
the columns.

There is no data source; the rows are authored.

## `table`

A generic data table: city prices, tariff limits, a spec sheet.

| Key (`data.main`) | Type | Meaning |
|---|---|---|
| `title`, `subtitle` | text | Heading. |
| `caption` | text | A visible `<caption>`. Without it the title is the caption, visually hidden. |
| `columns` | list | The column definitions, below. |
| `rows` | text, or array | Static rows, or the rows a data source delivered, below. |
| `row-header` | switch, default on | The first column is the header of its row (`<th scope="row">`). |
| `striped` | switch | Zebra striping. |
| `sticky-header` | switch | The header sticks while the table scrolls in its wrapper (the wrapper then has a maximum height, `--pb-table-max-height`, 32rem by default). |

A column:

| Field | Meaning |
|---|---|
| `key` | The field of a row this column shows (and the name a data-source mapping writes to). A column without a key is dropped. |
| `header` | The header text; the key when empty. |
| `align` | `left`, `center`, `right`; by default `left` for text and `right` for numbers and currency. |
| `format` | `text` (default), `number`, `currency` or `link`. |
| `currency` | ISO code (`EUR`, `UAH`) for `currency`. An unknown code shows the number followed by the code. |
| `decimals` | Fraction digits. Empty: a whole amount has none, any other keeps what `Intl` gives for the number or currency. |
| `link-text` | For `link`: the text of every link in the column; the address itself when empty. |

Numbers and currency are formatted with `Intl.NumberFormat` in the page locale (`$i18n.locale`; English if the
locale is unknown): `1200` in `uk` with `UAH` is `1 200 ₴`, in `de` with `EUR` `1.200 €`. A value that is not a number
(`on request`) is shown as typed. A `link` value is an address, or an object `{ label, url }`; an unsafe address is
shown as text.

Static rows, typed as text: one row per line, cells separated by `|`, in the order of the columns:

```
Kyiv | 1200 | /en/okhorona/kyiv
Lviv | 900 | /en/okhorona/lviv
```

Rows may also be an array of objects keyed by column key (or of arrays in column order) in a hand-written schema.

Data source: the endpoint answers an array of row objects; the mapping writes the endpoint's field names to the column
keys (`from: name, to: city`). The fetched rows replace `rows`. When the endpoint answers nothing, or fails, the table
is not drawn.

Small screens: the table sits in a scrollable, keyboard-focusable region with the same edge-shadow cue as the comparison.

## In a schema

```json
[
  { "identifier": "link-list", "data": { "main": { "title": "Popular cities", "columns": 4,
      "show-all-url": "/en/okhorona" },
    "data-source": { "url": "/api/cities", "path": "data",
      "mapping": [ { "from": "name", "to": "label" }, { "from": "path", "to": "url" }, { "from": "firms", "to": "badge" } ] } } },
  { "identifier": "comparison", "data": { "main": { "title": "Ads or rating",
      "columns": [ { "title": "Paid placement" }, { "title": "Our rating", "highlight": true } ],
      "rows": [ { "criterion": "Based on reviews", "values": "cross\ncheck" } ] } } },
  { "identifier": "table", "data": { "main": { "title": "City prices",
      "columns": [ { "key": "city", "header": "City" },
                   { "key": "price", "header": "Price from", "format": "currency", "currency": "EUR" },
                   { "key": "firms", "header": "Firms", "format": "number" } ] },
    "data-source": { "url": "/api/prices", "path": "data" } } }
]
```
