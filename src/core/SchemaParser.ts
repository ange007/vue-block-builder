// @ts-nocheck — pre-existing type errors; fix them, then drop this line
import { getRegisteredBlock, getFallbackBlock } from './PluginRegistry';
import {
  IBaseElement,
  TBaseElementStructure,
  IBaseSchemaElement,
  TBaseElementClass,
  TBaseSchemaElementClass
} from './interfaces';
import { Component, ref, Ref, reactive, toRefs } from 'vue';
import type { IBaseEditFormInput as IEditFormInput } from 'vue-edit-form-inputs';

export interface ISchemaElementList {
  parse(schema: TBaseElementStructure[]): this;

  add(componentClass: TBaseSchemaElementClass, schema?: TBaseElementStructure): IBaseSchemaElement | undefined;
  addBySchema(schema: TBaseElementStructure): IBaseSchemaElement | undefined;
  addByName(identifier: string, schema?: TBaseElementStructure): IBaseSchemaElement | undefined;

  set(items: IBaseSchemaElement[]): this;
  list(): IBaseSchemaElement[];
  swap(indexFrom: number, indexTo: number): this;
  move(index: number, isDown: boolean, toRoulette: boolean): this;
  removeById(id: string): this;
  reorder(orderedIds: string[]): this;
  count(): number;

  toString(): string;
  toArray(): Record<string, unknown>[];
}

// Identifiers already reported by addUnknown() - one console line per identifier, not per node.
const _warnedUnknown = new Set<string>();

export class SchemaElementList implements ISchemaElementList {
  private readonly _parent: IBaseSchemaElement = null;
  private _items: IBaseSchemaElement[] = [];

  [Symbol.iterator]() {
    let index = -1;

    return {
      next: () => {
        index += 1;

        return {
          value: this._items[index],
          done: !(index in this._items)
        };
      }
    };
  }

  constructor(parent: IBaseSchemaElement, items: IBaseSchemaElement[] = []) {
    this._parent = parent;

    this.set(items);
  }

  public parse(schema: TBaseElementStructure[]): this {
    this._items.splice(0);
    this.parseErrors = [];

    if (!schema || !Array.isArray(schema)) {
      // A missing/non-array schema means the host never wired the prop — still worth a line.
      console.error(`[PB][Builder] Schema has empty!`, schema);

      return this;
    }

    if (schema.length <= 0) {
      // An empty page is legitimate (new page, undo to the initial state, replace-import that cleared it), not an error.
      return this;
    }

    // Never stop at a node this build cannot read: the editor saves whatever survives parse(), so returning
    // early would silently delete every later node (and the rest of a section's items).
    for (const itemObject of schema) {
      const item = this.addBySchema(itemObject);

      if (!item) {
        console.error(`[PB][Builder] Item '${itemObject?.identifier}' not added`, itemObject);
      }
    }

    return this;
  }

  /** The nodes of the last parse() of THIS list that were kept as unknown placeholders. */
  public parseErrors: { identifier: string; reason: 'unregistered' | 'no-identifier'; raw: unknown }[] = [];

  public count(): number {
    return this._items.length;
  }

  public delete(index: number): this {
    const realIndex = this._items.findIndex(item => item.getIndex() === index);

    if (realIndex !== -1) {
      this._items.splice(realIndex, 1);
      // Re-number so indexes stay contiguous 1-based; a gap makes index-based ops (move/swap) silently no-op.
      this._items.forEach((item, i) => item.setIndex(i + 1));
    }

    return this;
  }

  public clear(): this {
    for (const index in this._items) {
      delete this._items[index];
    }

    this._items.splice(0);

    return this;
  }

  public set(items: IBaseSchemaElement[]): this {
    this.clear();
    this._items.push(...items);
    // Re-number to the new visual order (else index-based ops target stale positions) and re-parent: a drag
    // can cross containers, so _parent must point at THIS list's owner.
    this._items.forEach((item, i) => {
      item.setIndex(i + 1);

      if (this._parent && item.getParent?.() !== this._parent) {
        item.setParent(this._parent);
      }
    });

    return this;
  }

  public getByIndex(index: number): IBaseSchemaElement | undefined {
    return this._items.find(item => item.getIndex() === index);
  }

  public move(index: number, isDown = false, toRoulette = false): this {
    const count = this._items.length;

    const indexFrom: number = index;
    let indexTo: number;

    if (isDown) {
      indexTo = indexFrom + 1;

      if (indexTo > count) {
        if (!toRoulette) {
          return this;
        }

        indexTo = 1;
      }
    } else {
      indexTo = indexFrom - 1;

      if (indexTo < 1) {
        if (!toRoulette) {
          return this;
        }

        indexTo = count;
      }
    }

    return this.swap(indexFrom, indexTo);
  }

  public swap(indexFrom: number, indexTo: number): this {
    if (indexFrom === indexTo) {
      return this;
    }

    const firstItem = this._items.find(item => item.getIndex() === indexFrom);
    const secondItem = this._items.find(item => item.getIndex() === indexTo);

    if (firstItem && secondItem) {
      firstItem.setIndex(indexTo);
      secondItem.setIndex(indexFrom);

      this._items.sort((item1, item2) => item1.getIndex() - item2.getIndex());
    }

    return this;
  }

  public add(componentClass: TBaseSchemaElementClass, schema?: TBaseElementStructure): IBaseSchemaElement | undefined {
    const item = new componentClass(this._parent, schema);

    const index = item.getIndex();

    item.setIndex(index > 0 ? index : this.count() + 1);

    this._items.push(item);

    return item;
  }

  public addBySchema(schema: TBaseElementStructure): IBaseSchemaElement | undefined {
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
      console.error(`[PB][Builder] Item is not an object, dropped`, schema);

      return;
    }

    if (schema.identifier && getRegisteredBlock(schema.identifier)) {
      return this.addByName(schema.identifier, schema);
    }

    return this.addUnknown(schema);
  }

  /**
   * Keep a node this build cannot instantiate as an inert placeholder that is saved back
   * unchanged. Logged once per identifier (a page can hold hundreds).
   */
  private addUnknown(schema: TBaseElementStructure): IBaseSchemaElement | undefined {
    const identifier = typeof schema.identifier === 'string' ? schema.identifier : '';
    const placeholder = getFallbackBlock();

    this.parseErrors.push({ identifier, reason: identifier ? 'unregistered' : 'no-identifier', raw: schema });

    if (!_warnedUnknown.has(identifier)) {
      _warnedUnknown.add(identifier);
      console.error(
        identifier
          ? `[PB][Builder] Unknown item identifier "${identifier}": kept as a placeholder and saved unchanged`
          : `[PB][Builder] Item without an identifier: kept as a placeholder and saved unchanged`,
        schema
      );
    }

    return placeholder ? this.add(placeholder, schema) : undefined;
  }

  public addByName(identifier: string, schema?: TBaseElementStructure): IBaseSchemaElement | undefined {
    const component = getRegisteredBlock(identifier);

    if (!component) {
      console.error(`[PB][Builder] Wrong item identifier: "${identifier}"!`);

      return;
    }

    return this.add(component, schema);
  }

  /** Inserts at a position (clamped to [0, count]) and re-indexes all items 1-based. */
  public addAt(
    index: number,
    componentClass: TBaseSchemaElementClass,
    schema?: TBaseElementStructure
  ): IBaseSchemaElement | undefined {
    const item = new componentClass(this._parent, schema);
    const at = Math.max(0, Math.min(index, this._items.length));

    this._items.splice(at, 0, item);
    this._items.forEach((it, i) => it.setIndex(i + 1));

    return item;
  }

  public addByNameAt(
    index: number,
    identifier: string,
    schema?: TBaseElementStructure
  ): IBaseSchemaElement | undefined {
    const component = getRegisteredBlock(identifier);

    if (!component) {
      console.error(`[PB][Builder] Wrong item identifier: "${identifier}"!`);

      return;
    }

    return this.addAt(index, component, schema);
  }

  public removeById(id: string): this {
    const idx = this._items.findIndex(item => item.getId() === id);

    if (idx === -1) {
      return this;
    }

    this._items.splice(idx, 1);

    this._items.forEach((item, i) => item.setIndex(i + 1));

    return this;
  }

  public reorder(orderedIds: string[]): this {
    const byId = new Map<string, IBaseSchemaElement>();

    for (const item of this._items) {
      byId.set(item.getId(), item);
    }

    const reordered: IBaseSchemaElement[] = [];

    orderedIds.forEach((id, i) => {
      const item = byId.get(id);

      if (item) {
        item.setIndex(i + 1);
        reordered.push(item);
        byId.delete(id);
      }
    });

    // Defensive: keep items missing from orderedIds
    let nextIndex = reordered.length + 1;

    for (const remaining of byId.values()) {
      remaining.setIndex(nextIndex++);
      reordered.push(remaining);
    }

    this._items.splice(0, this._items.length, ...reordered);

    return this;
  }

  public list(): IBaseSchemaElement[] {
    return this._items;
  }

  public map(callback): IBaseSchemaElement[] {
    return this._items.map(callback);
  }

  public toString(): string {
    return JSON.stringify(this.toArray());
  }

  public toArray(): Record<string, unknown>[] {
    const resultItems: Record<string, unknown>[] = [];

    for (const item of this as Iterable<IEditFormInput>) {
      const subItem = item.toObject(true);

      if (subItem) {
        resultItems.push(subItem);
      }
    }

    return resultItems;
  }
}

export class SchemaParser {
  private readonly _items: SchemaElementList;

  constructor(schema?: TBaseElementStructure[]) {
    this._items = reactive(new SchemaElementList());

    if (schema) {
      this.parse(schema);
    }
  }

  public parse(schema: TBaseElementStructure[]): this {
    this._items.parse(schema);

    return this;
  }

  public add(componentClass: TBaseSchemaElementClass, schema?: TBaseElementStructure): IBaseSchemaElement | undefined {
    return this._items.add(componentClass, schema);
  }

  public addBySchema(schema: TBaseElementStructure): IBaseSchemaElement | undefined {
    return this._items.addBySchema(schema);
  }

  public addByName(identifier: string, schema?: TBaseElementStructure): IBaseSchemaElement | undefined {
    return this._items.addByName(identifier, schema);
  }

  public addAt(
    index: number,
    componentClass: TBaseSchemaElementClass,
    schema?: TBaseElementStructure
  ): IBaseSchemaElement | undefined {
    return this._items.addAt(index, componentClass, schema);
  }

  public addByNameAt(
    index: number,
    identifier: string,
    schema?: TBaseElementStructure
  ): IBaseSchemaElement | undefined {
    return this._items.addByNameAt(index, identifier, schema);
  }

  public set(items: IBaseSchemaElement[]): this {
    this._items.set(items);

    return this;
  }

  public items(): SchemaElementList {
    return this._items;
  }

  public list(): IBaseSchemaElement[] {
    return this._items.list();
  }

  public count(): number {
    return this._items.count();
  }

  public toString(): string {
    return this._items.toString();
  }

  public toArray(): Record<string, unknown>[] {
    return this._items.toArray();
  }
}

export type TSchemaParserClass = new (schema?: TBaseElementStructure[]) => ISchemaElementList;
