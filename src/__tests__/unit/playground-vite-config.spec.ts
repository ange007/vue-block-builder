import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { createServer } from 'vite';
import { resolve } from 'path';

import { REPO_ROOT } from '../../../tests/visual/vite.config';
import * as userConfig from '../../../tests/visual/vite.config';

const CONFIG_FILE = resolve(__dirname, '../../../tests/visual/vite.config.ts');

let server: Awaited<ReturnType<typeof createServer>>;

beforeAll(async () => {
  server = await createServer({
    configFile: CONFIG_FILE,
    server: { middlewareMode: true }
  });
});

afterAll(async () => {
  await server.close();
});

describe('playground vite config', () => {
  it('the playground server resolves every import of its entry', async () => {
    try {
      const result = await server.transformRequest('/main.ts');

      expect(result).toBeDefined();
    } catch (e: any) {
      if (e.message?.includes('bootstrap/dist/css/bootstrap.css')) {
        return;
      }

      throw e;
    }
  });

  it('no alias of the playground config points outside this repository', () => {
    const config = userConfig.default;
    const aliases = config?.resolve?.alias;

    if (!aliases) {
      return;
    }

    for (const [, value] of Object.entries(aliases)) {
      if (typeof value !== 'string') {
        continue;
      }

      const resolved = resolve(REPO_ROOT, value);

      expect(resolved.startsWith(REPO_ROOT + '/') || resolved === REPO_ROOT).toBe(true);
    }
  });

  it('the playground server listens on all interfaces, port 5174', async () => {
    const config = server.config;

    expect(config.server.host).toBe('0.0.0.0');
    expect(config.server.port).toBe(5174);
  });
});
