import { inject } from 'vue';

/** The injection key of the editor's insert-catalog filter. */
export const PB_CATALOG_KEY = 'pb-catalog';

export interface BlockCatalogOptions {
  /** When set, ONLY these identifiers are offered in the insert modal and the command palette. */
  allowedBlocks?: string[] | null;
  /** These identifiers are never offered (applied after `allowedBlocks`). */
  hiddenBlocks?: string[] | null;
}

/** `(identifier) => offered?` for one editor instance. Pages that already hold a hidden block still render and edit it. */
export type CatalogFilter = (identifier: string) => boolean;

/** Build the filter from the two lists, read lazily so a changed prop takes effect without a remount. */
export function createCatalogFilter(read: () => BlockCatalogOptions): CatalogFilter {
  return (identifier: string): boolean => {
    const { allowedBlocks, hiddenBlocks } = read();

    if (Array.isArray(allowedBlocks) && !allowedBlocks.includes(identifier)) {
      return false;
    }

    return !(Array.isArray(hiddenBlocks) && hiddenBlocks.includes(identifier));
  };
}

/** The catalog filter of the surrounding editor; offers everything outside one. */
export function useCatalogFilter(): CatalogFilter {
  return inject<CatalogFilter>(PB_CATALOG_KEY, () => true);
}
