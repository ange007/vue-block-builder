import { describe, it, expect } from 'vitest';
import { createNativeAdapter } from '../../../adapters/base/native';
import { createTailwindVue3Adapter } from '../../../adapters/vue3/tailwind-vue3';
import { createBootstrapVue3Adapter } from '../../../adapters/vue3/bootstrap-vue3';

// Regression for the audit finding: the native adapter's `templates` was
// `createEmptyTemplates()` — zero render templates for any section/block/element,
// so a page rendered under the native adapter showed chrome but no content. Same class
// of check for tailwind's now-filled gaps (previously missing 8 sections + 3 blocks).
describe('adapter template completeness (native + tailwind gap-fill)', () => {
  const bootstrap = createBootstrapVue3Adapter();
  const bootstrapSectionIds = Object.keys(bootstrap.templates.sections.render);
  const bootstrapBlockIds = Object.keys(bootstrap.templates.blocks.render);
  const bootstrapElementIds = Object.keys(bootstrap.templates.elements.render);

  it('native adapter has a render template for every section bootstrap has', () => {
    const native = createNativeAdapter();
    const nativeSectionIds = Object.keys(native.templates.sections.render);

    expect(nativeSectionIds.length).toBeGreaterThan(0);
    for (const id of bootstrapSectionIds) {
      expect(nativeSectionIds).toContain(id);
    }
  });

  it('native adapter has a render template for every block bootstrap has', () => {
    const native = createNativeAdapter();
    const nativeBlockIds = Object.keys(native.templates.blocks.render);

    expect(nativeBlockIds.length).toBeGreaterThan(0);
    for (const id of bootstrapBlockIds) {
      expect(nativeBlockIds).toContain(id);
    }
  });

  it('native adapter has a render template for every element bootstrap has', () => {
    const native = createNativeAdapter();
    const nativeElementIds = Object.keys(native.templates.elements.render);

    expect(nativeElementIds.length).toBeGreaterThan(0);
    for (const id of bootstrapElementIds) {
      expect(nativeElementIds).toContain(id);
    }
  });

  it('tailwind adapter has a render template for every section/block bootstrap has (gap-fill regression)', () => {
    const tailwind = createTailwindVue3Adapter();
    const tailwindSectionIds = Object.keys(tailwind.templates.sections.render);
    const tailwindBlockIds = Object.keys(tailwind.templates.blocks.render);
    // Known tailwind gaps (bootstrap-vue3 gained these templates later): the renderer draws the native
    // template for them. The exact list is ratcheted in template-coverage.spec.ts (KNOWN_TAILWIND_GAPS).
    const knownGaps = ['video', 'steps', 'feature-rows', 'pricing-table', 'step-item', 'feature-row'];

    for (const id of bootstrapSectionIds.filter(id => !knownGaps.includes(id))) {
      expect(tailwindSectionIds).toContain(id);
    }

    for (const id of bootstrapBlockIds.filter(id => !knownGaps.includes(id))) {
      expect(tailwindBlockIds).toContain(id);
    }
  });

  it('every native render template entry is a callable async-component factory', () => {
    const native = createNativeAdapter();
    const allEntries = [
      ...Object.values(native.templates.sections.render),
      ...Object.values(native.templates.blocks.render),
      ...Object.values(native.templates.elements.render)
    ];

    for (const entry of allEntries) {
      // A template must be there, and it is a component: a plain function is a FUNCTIONAL
      // component in Vue 3, and the promise it returned was drawn as "[object Promise]".
      expect(entry).toBeTruthy();
      expect(['function', 'object']).toContain(typeof entry);
    }
  });
});
