// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';

/**
 * Every component tag a template uses is registered where Vue looks for it.
 *
 * An unregistered tag is not an error on either line - Vue prints a warning and draws an unknown
 * element - so a template can lose its components and every suite stays green. That is how the
 * Vue 3 port shipped an editor whose toolbar, canvas, sidebar and modals were all
 * unknown elements: the `components` map of src/views/Editor.vue was cut to `{ PbDraggable }`.
 */

// The tags Vue itself provides, and the ones this package registers globally (useBlock registers
// PbElement and PbDataListState with the application) - nothing else may be used unregistered.
const BUILT_IN = new Set(['component', 'template', 'slot', 'transition', 'transition-group', 'keep-alive', 'teleport']);
const GLOBAL = new Set(['pb-element', 'pb-data-list-state']);

const sources = import.meta.glob('../../../**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;
const modules = import.meta.glob('../../../**/*.vue', { import: 'default', eager: true }) as Record<string, any>;

const norm = (name: string) => name.replace(/-/g, '').toLowerCase();

const tagsOf = (source: string): string[] => {
  const start = source.indexOf('<template');
  const end = source.lastIndexOf('</template>');
  // Comments name old components in prose; only real tags count.
  const template = (start >= 0 && end > start ? source.slice(start, end) : '').replace(/<!--[\s\S]*?-->/g, '');
  const tags = new Set<string>();

  for (const m of template.matchAll(/<([A-Z][A-Za-z0-9]*|[a-z][a-z0-9]*(?:-[a-z0-9]+)+)[\s/>]/g)) {
    tags.add(m[1]);
  }

  return [...tags];
};

describe('component tags in templates are registered', () => {
  const files = Object.keys(sources).filter(f => !f.includes('__tests__'));

  it('finds the templates', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it.each(files)('%s', file => {
    const component = modules[file] ?? {};
    const options = component.options ?? component;
    const registered = new Set(Object.keys(options.components ?? {}).map(norm));

    if (options.name) {
      // A component may use itself by its own name (the layer tree does).
      registered.add(norm(options.name));
    }

    const unregistered = tagsOf(sources[file]).filter(tag => {
      const kebab = tag.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

      return !BUILT_IN.has(kebab) && !GLOBAL.has(kebab) && !registered.has(norm(tag));
    });

    expect(unregistered).toEqual([]);
  });
});
