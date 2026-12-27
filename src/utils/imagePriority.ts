import { provide } from 'vue';
import type { IBaseSchemaElement } from '../core/interfaces';

/** Provided by the renderer: the ids of the sections whose first image is the page's likely LCP element. */
export const PB_PRIORITY_SECTIONS_KEY = 'pb-priority-sections';

/** The first section of the page and the first hero (a hero below a navigation bar is the page's lead too). */
export function prioritySectionIds(sections: IBaseSchemaElement[]): string[] {
  const ids: string[] = [];
  const first = sections[0];
  const hero = sections.find(s => s.getIdentifier() === 'hero');

  for (const section of [first, hero]) {
    if (section && !ids.includes(section.getId())) {
      ids.push(section.getId());
    }
  }

  return ids;
}

function firstImageId(node: IBaseSchemaElement): string | undefined {
  if (node.getIdentifier() === 'image') {
    return node.getId();
  }

  for (const child of node.getItems().list()) {
    const found = firstImageId(child);

    if (found) {
      return found;
    }
  }

  return undefined;
}

/**
 * Renderer setup: tells the images which sections lead the page. Read when an image renders, so a schema swapped
 * under a mounted renderer is seen as it is then.
 */
export function providePriorityImages(sections: () => IBaseSchemaElement[]): void {
  provide(PB_PRIORITY_SECTIONS_KEY, () => prioritySectionIds(sections()));
}

/** Is `element` inside one of the priority sections (the first section, the first hero)? */
export function inPrioritySection(
  element: IBaseSchemaElement,
  sectionIds: readonly string[] | null | undefined
): boolean {
  if (!sectionIds || sectionIds.length === 0) {
    return false;
  }

  let top: IBaseSchemaElement = element;

  while (top.getParent()) {
    top = top.getParent();
  }

  return sectionIds.includes(top.getId());
}

/** Is `element` the first image (document order) of one of the priority sections? */
export function isPriorityImage(
  element: IBaseSchemaElement,
  sectionIds: readonly string[] | null | undefined
): boolean {
  if (!sectionIds || sectionIds.length === 0) {
    return false;
  }

  let top: IBaseSchemaElement = element;

  while (top.getParent()) {
    top = top.getParent();
  }

  return sectionIds.includes(top.getId()) && firstImageId(top) === element.getId();
}
