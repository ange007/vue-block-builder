/**
 * Writes `page.schema.json` (the JSON Schema of a saved page) from `buildPageJsonSchema()`.
 * Run with `npm run schema:emit`; src/__tests__/unit/core/page-schema-fresh.spec.ts fails when the
 * committed file differs from what this writes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPageJsonSchema } from '../src/core/pageSchema';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

fs.writeFileSync(path.join(root, 'page.schema.json'), `${JSON.stringify(buildPageJsonSchema(), null, 2)}\n`);
console.log('[emit-page-schema] wrote page.schema.json');
