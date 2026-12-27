import BaseSection from '../core/BaseSection';

/**
 * A reference to a global (shared) section: `{ identifier: 'global-section', data: { main: { ref: '<key>' } } }`.
 * It carries no content of its own: the renderer draws the nodes the host saved under `ref`
 * (`global-sections` prop), the editor shows them read-only with a badge. It is not offered in the insert
 * catalog's sections tab; the "Global sections" group (from the host's `global-section-list`) inserts it.
 */
export default class GlobalSection extends BaseSection {
  static _identifier = 'global-section';
  static _canBeInserted = false;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'globe2';
  }
  static getTitle(): string | undefined {
    return 'Global section';
  }
  static getDescription(): string | undefined {
    return 'A section shared by many pages, edited in one place';
  }
  static getCategory(): string {
    return 'content';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  /** Nothing to set here: the content and its look are the global's own. The key changes by detaching or re-inserting. */
  public getEditOptions(): Record<string, unknown>[] {
    return [];
  }
}
