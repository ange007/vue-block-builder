import { describe, it, expect } from 'vitest';

import { getRegisteredBlocks, getCategory } from '../../../core/PluginRegistry';
import { createNativeAdapter } from '../../../adapters/base/native';
import { createBootstrapVue3Adapter } from '../../../adapters/vue3/bootstrap-vue3';
import { createTailwindVue3Adapter } from '../../../adapters/vue3/tailwind-vue3';
import '../../../elements';
import '../../../sections';
import '../../../blocks';

/**
 * Every built-in block has a render template in the adapters a page can be drawn with.
 *
 * The native adapter is the renderer's default and MUST be complete: it is also what any other
 * adapter falls back to for a block it lacks (the fallback itself is covered by
 * component/renderer-native-default.spec.ts). The Bootstrap adapter is complete too (it lost 14
 * entries on the Vue 3 line once, and pages drew nothing where they stood). So is Tailwind (it lagged by six
 * entries once).
 */
const SCOPE = { section: 'sections', block: 'blocks', element: 'elements' } as const;

/** Elements with no drawn output by design. */
const NO_TEMPLATE = new Set(['__unknown']);

function missing(adapter: ReturnType<typeof createNativeAdapter>): string[] {
  const out: string[] = [];

  for (const Cls of getRegisteredBlocks() as any[]) {
    const id: string = Cls._identifier;
    const category = getCategory(id);
    const scope = category ? SCOPE[category] : undefined;

    if (NO_TEMPLATE.has(id)) {
      continue;
    }

    const scopes = scope ? [scope] : ['sections', 'blocks', 'elements'];

    if (!scopes.some(s => (adapter.templates as any)[s].render[id])) {
      out.push(id);
    }
  }

  return out;
}

describe('adapter template coverage', () => {
  it('there are blocks to check', () => {
    expect(getRegisteredBlocks().length).toBeGreaterThanOrEqual(45);
  });

  it('native: no built-in block without a render template', () => {
    expect(missing(createNativeAdapter())).toEqual([]);
  });

  it('bootstrap-vue3: no built-in block without a render template', () => {
    expect(missing(createBootstrapVue3Adapter())).toEqual([]);
  });

  it('tailwind-vue3: no built-in block without a render template', () => {
    expect(missing(createTailwindVue3Adapter())).toEqual([]);
  });
});
