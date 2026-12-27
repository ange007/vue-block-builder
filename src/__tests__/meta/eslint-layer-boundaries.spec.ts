import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { ESLint } from 'eslint';

// Core and render code must not depend on the editor store, editor
// components or views, and `@ts-nocheck` is a lint error (existing uses are
// recorded in eslint-suppressions.json).
const ROOT = path.resolve(__dirname, '../../../');
const TIMEOUT = 30000;

async function lint(code: string, relPath: string, ruleId: string) {
  const eslint = new ESLint({ cwd: ROOT });
  const [result] = await eslint.lintText(code, { filePath: path.join(ROOT, relPath) });

  return result.messages.filter(m => m.ruleId === ruleId);
}

const STORE_IMPORT =
  "import { usePageBuilderStore } from '../store/usePageBuilderStore';\nexport const x = usePageBuilderStore;\n";

describe('layer boundaries (ARCH-11)', () => {
  it(
    'reports a store import in src/core',
    async () => {
      const hits = await lint(STORE_IMPORT, 'src/core/tmp-layer-probe.ts', 'no-restricted-imports');

      expect(hits).toHaveLength(1);
    },
    TIMEOUT
  );

  it.each([
    ["import { s } from '../store/data';", 'src/core/tmp-layer-probe.ts'],
    ["import E from '../../editor/ToolBar.vue';", 'src/elements/render/native/TmpProbe.ts'],
    ["import V from '../../views/Editor.vue';", 'src/sections/render/native/TmpProbe.ts']
  ])(
    'reports %s in %s',
    async (line, file) => {
      const hits = await lint(`${line}\nexport {};\n`, file, 'no-restricted-imports');

      expect(hits).toHaveLength(1);
    },
    TIMEOUT
  );

  it(
    'does not report the same import in src/store',
    async () => {
      const hits = await lint(STORE_IMPORT, 'src/store/tmp-layer-probe.ts', 'no-restricted-imports');

      expect(hits).toHaveLength(0);
    },
    TIMEOUT
  );

  it(
    'reports a new @ts-nocheck',
    async () => {
      const hits = await lint(
        '// @ts-nocheck\nexport const a = 1;\n',
        'src/core/tmp-layer-probe.ts',
        '@typescript-eslint/ban-ts-comment'
      );

      expect(hits).toHaveLength(1);
    },
    TIMEOUT
  );
});
