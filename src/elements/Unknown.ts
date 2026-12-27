import * as _ from 'lodash-es';
import { v4 as uuidv4 } from 'uuid';

import BaseElement from '../core/BaseElement';
import { asyncTemplate } from '../composables/asyncTemplate';
import type { TBaseElementStructure } from '../core/interfaces';

/**
 * A node the parser could not turn into a block: its identifier is not registered in this build
 * (a page saved with a newer block library, a host plugin that is not loaded here, a typo in an
 * imported schema) or it has no identifier at all.
 *
 * It is an inert placeholder, not an error: the rest of the page is parsed and shown, and on Save
 * the node is written back EXACTLY as it was read (`toObject()` returns a copy of the raw JSON,
 * nested `items` included), so opening and saving a page never destroys what this build does not
 * understand. It has no options and draws nothing in the public render.
 *
 * Not registered as an insertable block. SchemaElementList falls back to it (see
 * registerFallbackBlock in PluginRegistry, called from elements/index.ts).
 */
export default class UnknownElement extends BaseElement {
  static _identifier = '__unknown';

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'question-circle';
  }

  static getTitle(): string | undefined {
    return 'Unknown block';
  }

  static getDescription(): string | undefined {
    return '';
  }

  // The raw node is stored by parseSchema() with defineProperty and NOT as a class field: the
  // base constructor calls parseSchema() before a subclass's own field initialisers run, and a
  // field initialiser would reset the value to undefined.
  public parseSchema(schema: TBaseElementStructure): void {
    const raw = _.cloneDeep(schema ?? {});

    Object.defineProperty(this, '_raw', { value: raw, writable: true, enumerable: false, configurable: true });

    this.setId(typeof raw.id === 'string' && raw.id ? raw.id : uuidv4()).setIndex(
      typeof raw.index === 'number' ? raw.index : 0
    );
    // props / meta / data / items are deliberately NOT read: nothing in this build knows what
    // they mean, and nested items must not be re-created as (possibly different) blocks.
  }

  /** The identifier the node was saved with ('' when it had none). */
  public getOriginalIdentifier(): string {
    const id = (this as any)._raw?.identifier;

    return typeof id === 'string' ? id : '';
  }

  public getRaw(): Record<string, unknown> {
    return (this as any)._raw ?? {};
  }

  public toObject(_toArray = false): Record<string, unknown> {
    return _.cloneDeep(this.getRaw());
  }

  public getEditOptions(): Record<string, unknown>[] {
    return [];
  }

  public getRenderTemplate(): Promise<any> | undefined {
    return asyncTemplate(() => import('./render/native/Unknown.vue').then(m => m.default));
  }

  public getEditTemplate(): Promise<any> | undefined {
    return this.getRenderTemplate();
  }
}
