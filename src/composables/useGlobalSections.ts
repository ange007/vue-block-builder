/**
 * Global sections on the page: the renderer (and the editor, to show them) gets the saved nodes of every global
 * it references as the sync prop `global-sections`; a `global-section` node draws those nodes in place.
 * See docs/page-builder/backend-hooks.md.
 */
import { inject, provide, toRaw, type PropType } from 'vue';
import PageBuilder from '../core/PageBuilder';
import type { IBaseSchemaElement } from '../core/interfaces';
import { announceStructuredData, type IStructuredDataCollector } from './useStructuredData';
import {
  GLOBAL_SECTION,
  PB_GLOBAL_SECTIONS_KEY,
  globalNodesOf,
  globalRefOf,
  withoutGlobalRefs,
  type GlobalSectionMap
} from '../utils/globalSections';

export { PB_GLOBAL_SECTIONS_KEY, PB_IN_GLOBAL_KEY, PB_GLOBAL_EDITOR_KEY } from '../utils/globalSections';
export type { IGlobalEditor } from '../utils/globalSections';

export const globalSectionsProps = {
  /** `{ slug: nodes[] }`: the saved nodes of the globals the page references. A sync prop: the builder fetches nothing. */
  globalSections: {
    type: Object as PropType<GlobalSectionMap | null>,
    default: null
  }
};

export function provideGlobalSections(props: { globalSections?: GlobalSectionMap | null }): void {
  provide(PB_GLOBAL_SECTIONS_KEY, () => props.globalSections ?? {});
}

export function useGlobalSectionMap(): () => GlobalSectionMap {
  return inject<() => GlobalSectionMap>(PB_GLOBAL_SECTIONS_KEY, () => ({}));
}

const expanded = new WeakMap<Record<string, unknown>, { nodes: unknown[]; elements: IBaseSchemaElement[] }>();

/**
 * The elements a reference stands for, parsed from a copy of the global's nodes (the host's map is never
 * touched; a data source writes into its own element). Nested references are dropped. Cached per reference, so the
 * renderer's announce step and the template see the same elements.
 */
export function globalElements(reference: IBaseSchemaElement, nodes: unknown[] | null): IBaseSchemaElement[] {
  if (!nodes) {
    return [];
  }

  const key = toRaw(reference) as unknown as Record<string, unknown>;
  const cached = expanded.get(key);

  if (cached && cached.nodes === nodes) {
    return cached.elements;
  }

  const elements = new PageBuilder(withoutGlobalRefs(nodes) as never).list();

  expanded.set(key, { nodes, elements });

  return elements;
}

/** The key a reference element points at. */
export function referenceKey(element: IBaseSchemaElement): string | null {
  return globalRefOf({ identifier: element.getIdentifier(), data: { main: (element as any).getMainData?.() ?? {} } });
}

/** The renderer's page-level collector must know the opted-in sections inside globals too, before anything renders. */
export function announceGlobalStructuredData(
  collector: IStructuredDataCollector,
  sections: IBaseSchemaElement[],
  map: GlobalSectionMap
): void {
  for (const section of sections) {
    if (section.getIdentifier() === GLOBAL_SECTION) {
      announceStructuredData(collector, globalElements(section, globalNodesOf(map, referenceKey(section))));
    }
  }
}
