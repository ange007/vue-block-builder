import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('docs page-builder factual accuracy', () => {
  const creatingSectionsDoc = fs.readFileSync(
    path.resolve(__dirname, '../../../docs/page-builder/creating-sections.md'),
    'utf8'
  );

  it('creating-sections.md imports the Composition API from "vue" not "vue-demi"', () => {
    expect(creatingSectionsDoc).not.toContain("from 'vue-demi'");
    expect(creatingSectionsDoc).toContain("from 'vue'");
  });
});
