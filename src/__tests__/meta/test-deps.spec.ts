import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * The published package contract: which dependencies a consumer must provide and which are optional.
 * Reads package.json only; installed versions are the lockfile's business, not a test's.
 */
const root = resolve(__dirname, '../../..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf-8'));

const OPTIONAL_PEERS = ['bootstrap-vue-next', 'vue-codemirror', 'vue-edit-form-inputs', 'vue-i18n', 'vuedraggable'];

describe('package dependency contract', () => {
  it('requires vue as a non-optional peer', () => {
    expect(pkg.peerDependencies.vue).toBeDefined();
    expect(pkg.peerDependenciesMeta?.vue?.optional).not.toBe(true);
  });

  it.each(OPTIONAL_PEERS)('declares %s as an optional peer, so a render-only consumer does not install it', name => {
    expect(pkg.peerDependencies[name], `${name} must be a peer`).toBeDefined();
    expect(pkg.peerDependenciesMeta[name]?.optional, `${name} must stay optional`).toBe(true);
  });

  it('carries no Vue 2 line: no vue-demi in any dependency group', () => {
    for (const group of ['dependencies', 'peerDependencies', 'devDependencies']) {
      expect(pkg[group]?.['vue-demi'], `${group}.vue-demi`).toBeUndefined();
    }
  });
});
