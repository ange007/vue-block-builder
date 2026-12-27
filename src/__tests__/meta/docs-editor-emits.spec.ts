import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Docs-drift guard for the `update:structure` emit: README.md and docs/page-builder/events.md
// must document the event the editor emits together with its payload, builder.toArray().
// The event itself is covered by component/editor/editor-emits.spec.ts and structure-emitter.spec.ts.

const rootDir = path.resolve(__dirname, '../../../');
const readme = readFileSync(path.join(rootDir, 'README.md'), 'utf8');
const eventsDoc = readFileSync(path.join(rootDir, 'docs/page-builder/events.md'), 'utf8');
const editorSource = readFileSync(path.join(rootDir, 'src/views/Editor.vue'), 'utf8');

const readmeEventsSection = readme.match(/## Events & Hooks\n([\s\S]*?)(?=\n## |\n*$)/)?.[1] ?? '';

function updateStructureSection(): string {
  const match = eventsDoc.match(/### `<pb-editor>` — `@update:structure`\n([\s\S]*?)(?=\n## |\n### |\n*$)/);

  return match ? match[1] : '';
}

describe('documentation of the @update:structure emit', () => {
  describe('README.md', () => {
    test('Events & Hooks lists the @update:structure event', () => {
      expect(readmeEventsSection).toContain('@update:structure');
    });

    test('Events & Hooks mentions the v-model:structure binding', () => {
      expect(readmeEventsSection).toContain('v-model:structure');
    });

    test('names builder.toArray() as the emit payload', () => {
      expect(readmeEventsSection).toMatch(/builder\.toArray\(\)/);
    });
  });

  describe('docs/page-builder/events.md', () => {
    const section = updateStructureSection();
    const debounceMs = editorSource.match(/STRUCTURE_EMIT_DEBOUNCE_MS\s*=\s*(\d+)/)?.[1];

    test('has an @update:structure section', () => {
      expect(eventsDoc).toContain('@update:structure');
      expect(section.length).toBeGreaterThan(0);
    });

    test('names builder.toArray() as the emit payload', () => {
      expect(section).toMatch(/builder\.toArray\(\)/);
    });

    test('states the payload type TBaseElementStructure[]', () => {
      expect(section).toContain('TBaseElementStructure[]');
    });

    test('describes the debounce (a burst of edits collapses into one emit)', () => {
      expect(debounceMs).toBeTruthy();
      expect(section).toMatch(/debounced/i);
      expect(section).toMatch(new RegExp(`~?${debounceMs}\\s*ms`, 'i'));
      expect(section).toMatch(/burst of edits/);
      expect(section).toMatch(/single emit/);
    });

    test('states the emit is editor-only and <page-builder> does not re-emit it', () => {
      expect(section).toContain('<page-builder>');
      expect(section).toMatch(/not.*re-emit/i);
    });
  });
});
