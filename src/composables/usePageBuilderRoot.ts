import { computed, watch, onMounted, ref, PropType } from 'vue';
import PageBuilder from '../core/PageBuilder';
import type { IBaseSchemaElement, TBaseElementStructure } from '../core/interfaces';
// Side-effect imports: built-in element/section/block classes self-register with the PluginRegistry at module
// load. The standalone `/editor` and `/renderer` entries reach registration only through this composable; without
// these imports Rollup tree-shakes it away (the `.ts` index files are not in package.json `sideEffects`),
// leaving an empty registry ("Wrong item identifier" + blank render).
import '../elements';
import '../sections';
import '../blocks';
import { ensureDefaultAdapter } from '../adapters/registry';

/** Props shared by Editor + Renderer root components */
export const pageBuilderRootProps = {
  schema: {
    type: Array as PropType<TBaseElementStructure[]>,
    required: false as const
  },
  structure: {
    type: Array as PropType<IBaseSchemaElement[]>,
    required: false as const
  }
};

/** Manages the PageBuilder instance and parses schema/structure props into a reactive element tree. */
export function usePageBuilderRoot(props: { schema?: TBaseElementStructure[]; structure?: IBaseSchemaElement[] }) {
  // Guarantee a default UI adapter is registered+selected so getRenderTemplate()
  // resolves in the standalone editor/renderer entries (idempotent; host can override).
  ensureDefaultAdapter();

  const builder = new PageBuilder();

  // builder._items is already reactive (SchemaParser wraps it in reactive())
  const currentStructure = computed<IBaseSchemaElement[]>(() => builder.list());

  // True once the host has provided schema data: a sync array on first call (even []), or an array replacing
  // undefined later. An empty array IS provided data (a brand-new page): it must fire immediately, or Editor.vue
  // never runs initHistory() and the first inserted section becomes history entry 0 (nothing to undo to).
  // Only undefined/null/non-array mean "not provided yet" and keep the placeholder path below. Editor.vue waits
  // for this before initHistory() so an empty placeholder is not captured as the initial entry.
  const schemaProvided = ref(false);
  let _isFirstWatchCall = true;

  function readStructure(): boolean {
    const hasSchema = Array.isArray(props.schema);
    const hasStructure = Array.isArray(props.structure);

    if (!hasSchema && !hasStructure) {
      return false;
    }

    if (!props.structure) {
      builder.parse(props.schema ?? []);
    } else {
      builder.set(props.structure);
    }

    if (!schemaProvided.value) {
      schemaProvided.value = true;
    }

    return true;
  }

  // Single combined watcher: avoids a double readStructure() call when both props are set
  watch(
    [() => props.schema, () => props.structure],
    () => {
      const wasFirst = _isFirstWatchCall;

      _isFirstWatchCall = false;
      const parsed = readStructure();

      if (!parsed && !wasFirst && !schemaProvided.value) {
        // Subsequent change with no data (host signaled empty page from API)
        schemaProvided.value = true;
      }
    },
    { immediate: true }
  );

  // The immediate watcher above already parsed whatever the host provided. Parsing it again here would replace
  // every element after the children mounted (children mount before this hook), orphaning anything a child
  // filled in from its mount (a data-source section's fetched rows): the page would show the fresh, empty
  // elements. Only read when nothing has been parsed yet.
  onMounted(() => {
    if (!schemaProvided.value) {
      readStructure();
    }
  });

  return {
    builder,
    currentStructure,
    readStructure,
    schemaProvided
  };
}
