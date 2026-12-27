# Schema Migration & Versioning

Schemas evolve. This document tracks breaking changes and migration paths.

## Versioning

Every history entry in the page-builder store is stamped with `HISTORY_SCHEMA_VERSION` (constant in `usePageBuilderStore.ts`). On load, the store consults this to decide whether to apply migrations.

**Current version**: see `HISTORY_SCHEMA_VERSION` in `usePageBuilderStore.ts`.

## Compatibility guarantees

### Non-breaking
- **Adding a new field** to `data.main`, `data.additional`, `data.custom`, or `meta`. Older schemas omit the field; renderer applies defaults from the section class's `getDefaultSchema()`.
- **Adding a new section / block / element identifier** registered via `registerSection`/`registerBlock`/`registerElement`. Old schemas remain valid; new identifier just becomes available.
- **Adding a new optional adapter slot** (e.g. a new `formInput` slot). Adapters that don't implement it skip it.
- **Adding a new locale key**. Missing keys fall back to the i18n default (or the raw key string).

### Breaking
- **Renaming a field** in `data.main` / `data.additional` / `meta`. Old schemas reference the old name.
- **Removing a section identifier**. Old schemas that use it become unrenderable for that section.
- **Changing a field type** (e.g. number → string). Renderer and edit forms diverge.
- **Restructuring the schema tree** (e.g. moving `meta.name` to `data.main.label`).

Every breaking change MUST:
1. Bump `HISTORY_SCHEMA_VERSION`
2. Document the change in [Changelog](#changelog) below with a migration recipe
3. Add a migration step in `core/SchemaParser.ts` (or a dedicated `migrations/` folder) that detects old version and rewrites in place

## Changelog

### v1 (current)

Initial schema shape. No migrations needed.

Schema fields:
- `identifier`, `data.main`, `data.additional.{style,paddings,margins,border,animation,responsive}`, `data.custom.{style,class}`, `data.responsive`, `meta.name`, `items`, `id`

---

<!-- Future entries follow the template below -->

<!--

### vN — YYYY-MM-DD

**Breaking changes**

- _What_: brief description of the change
- _Why_: rationale (refactor, naming consistency, new feature requirement, etc.)
- _Affected paths_: list of file paths / schema locations

**Migration**

```ts
// In core/SchemaParser.ts or migrations/vN.ts
function migrateToVN(node: any): any {
    if (node.identifier === 'old-name') {
        node.identifier = 'new-name';
    }
    // …
    return node;
}
```

```jsonc
// Before
{ "identifier": "old-name", "data": { "main": { "oldField": "x" } } }

// After
{ "identifier": "new-name", "data": { "main": { "newField": "x" } } }
```

**For host apps**

- Run a one-time migration script over persisted schemas in your database before upgrading the package.
- OR: rely on the package's load-time migration (transparent if `HISTORY_SCHEMA_VERSION` is read on every load — currently is).

-->

## Adding a migration

When you make a breaking schema change:

1. **Bump the constant**:
   ```ts
   // src/store/usePageBuilderStore.ts
   export const HISTORY_SCHEMA_VERSION = 2; // was 1
   ```

2. **Write the migration function** at `src/migrations/v2.ts`:
   ```ts
   export function migrateV1toV2(schema: any[]): any[] {
       return schema.map(node => {
           if (node.identifier === 'old-name') {
               node.identifier = 'new-name';
           }
           if (node.items?.length) {
               node.items = migrateV1toV2(node.items);
           }
           return node;
       });
   }
   ```

3. **Hook it in** at the schema-load boundary (currently `usePageBuilderRoot.ts > readStructure()`):
   ```ts
   if (props.schema && fromVersion < HISTORY_SCHEMA_VERSION) {
       props.schema = migrateV1toV2(props.schema);
   }
   ```

4. **Update this changelog** with the entry.

5. **Add a test** at `__tests__/unit/migrations/v2.spec.ts`:
   ```ts
   import { migrateV1toV2 } from '../../../migrations/v2';

   test('renames old-name to new-name', () => {
       const before = [{ identifier: 'old-name' }];
       const after = migrateV1toV2(before);
       expect(after[0].identifier).toBe('new-name');
   });
   ```

## Strategies for host apps

### Strategy A — load-time migration (recommended)
Let the package's load-time migration handle it. Old schemas in your database transparently upgrade as users open pages. No infrastructure work required, but old schemas physically remain old in the DB until the user resaves.

### Strategy B — bulk migration script
Run a one-time script that loads every persisted schema, applies the migration, and writes back. Suitable when:
- You want consistent schema versions in the DB for analytics / search
- The migration is expensive enough that you don't want to do it on every page load
- You have many schemas and want to migrate during a maintenance window

```ts
// scripts/migrate-schemas.ts
import { migrateV1toV2 } from 'vue-block-builder/migrations/v2';
import { db } from './db';

const pages = await db.pages.findAll();
for (const page of pages) {
    page.schema = migrateV1toV2(page.schema);
    await db.pages.update(page);
}
```

### Strategy C — reject old schemas
For strict apps. Detect old version on load, reject + show migration prompt to admin. Most invasive; rarely needed.

## Testing schema compatibility

A useful regression test pattern: keep a folder of "fixture" schemas representing prior versions, run them through current load+render, assert no errors.

```ts
// __tests__/integration/legacy-schemas.spec.ts
import legacyV1 from './fixtures/v1-hero.json';

test('v1 hero schema renders without errors', () => {
    const builder = new PageBuilder();
    expect(() => builder.parse(legacyV1)).not.toThrow();
    expect(builder.list()).toHaveLength(1);
});
```

Add a fixture every time a schema saves in production gets reported as broken.
