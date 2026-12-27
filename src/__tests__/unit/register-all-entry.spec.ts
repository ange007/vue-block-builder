import { describe, it, expect } from 'vitest';

// `vue-block-builder/register-all` alone fills the registry - with Vitest's per-file module
// isolation nothing else in this file registers anything.
import '../../entries/register-all';
import { getRegisteredBlock, getRegisteredBlocks } from '../../core/PluginRegistry';

describe('register-all entry', () => {
  it('registers the built-in elements, sections and blocks', () => {
    expect(getRegisteredBlocks().length).toBeGreaterThan(0);
    expect(getRegisteredBlock('header')).toBeDefined();
    expect(getRegisteredBlock('hero')).toBeDefined();
    expect(getRegisteredBlock('faq-item')).toBeDefined();
  });
});
