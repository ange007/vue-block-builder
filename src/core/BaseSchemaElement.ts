// @ts-nocheck — pre-existing type errors; fix them, then drop this line
// @ts-ignore
import * as _ from 'lodash-es';
import { reactive } from 'vue';
import { v4 as uuidv4 } from 'uuid';

import { TSchemaParserClass, ISchemaElementList, SchemaElementList } from '../core/SchemaParser';
import {
  TBaseElementStructure,
  IBaseSchemaElement,
  IFreeContentSlot,
  IStructuralChildrenConfig,
  TElementMeta,
  IElementData
} from './interfaces';
import { getAdapter } from '../adapters/registry';
import { currentAdapter, nativeFallbackTemplate } from '../adapters/render-adapter';
import { getCategory } from './PluginRegistry';

/**
 * `over` laid on `base`, key by key. A list is taken whole: lodash merges arrays by index, so a list could never
 * get shorter and a row would take the fields of whatever row stood at its place in `base`.
 */
function layerData<T>(base: T, over: unknown): T {
  return _.mergeWith({}, base, over, (_baseValue, overValue) => (Array.isArray(overValue) ? overValue : undefined));
}

export default abstract class BaseSchemaElement implements IBaseSchemaElement {
  static _identifier: string;
  static _canBeInserted = false;

  // Not `readonly`: a cross-container drag re-parents the element (see setParent()).
  private _parent: IBaseSchemaElement = null;
  private _id = '0';
  private _index = 0;
  private readonly _items: SchemaElementList = null;

  private _props: { [key: string]: any } = {};

  private _meta: TElementMeta = {};

  private _data: IElementData = {
    main: {},
    additional: {}
  };

  private _sampleRows = false;

  constructor(parent?: IBaseSchemaElement, schema?: TBaseElementStructure) {
    this._parent = parent;
    this._id = uuidv4();
    this._items = reactive(new SchemaElementList(this));

    // Layer the passed schema on getDefaultSchema() so callers can pass partial schemas (e.g. only `items`).
    const defaultSchema = this.getDefaultSchema();
    const finalSchema = schema
      ? {
          ...defaultSchema,
          ...schema,
          // Deep-merge `data` so defaults like `main.size` survive a partial `data`. Cloned: the element must not
          // share its lists with the schema object the host passed.
          data: layerData(defaultSchema?.data ?? {}, _.cloneDeep(schema.data ?? {}))
        }
      : defaultSchema;

    this._sampleRows = this.rowsComeFromDefaults(schema);

    // Always parseSchema: composed sections (Hero/Cta/Card) rely on it to auto-init items from getChildSlots()
    this.parseSchema(finalSchema ?? ({} as TBaseElementStructure));
  }

  public getDefaultSchema(): TBaseElementStructure | null {
    return null;
  }

  /** Whether the saved schema left the rows of a data-source section to the default schema (its sample rows). */
  private rowsComeFromDefaults(schema?: TBaseElementStructure): boolean {
    const config = (this as any).getDataSourceConfig?.();

    if (!schema || !config || config.mode === 'single') {
      return false;
    }

    return config.rowsKey ? (schema.data as any)?.main?.[config.rowsKey] === undefined : schema.items === undefined;
  }

  /** True while the element's rows are the sample rows of its default schema, not rows a page saved or fetched. */
  public hasSampleRows(): boolean {
    return this._sampleRows;
  }

  public forgetSampleRows(): void {
    this._sampleRows = false;
  }

  static getIdentifier(): string | undefined {
    return this._identifier;
  }

  public getIdentifier(): string | undefined {
    return this.constructor.getIdentifier();
  }

  static abstract getEditTemplate(): Promise<any> | undefined;
  static abstract getRenderTemplate(): Promise<any> | undefined;

  static abstract getIcon(): string | undefined;
  static abstract getTitle(): string | undefined;
  static abstract getDescription(): string | undefined;

  /** Optional sub-category for Insert modal grouping (e.g. 'marketing', 'content'). */
  static getCategory(): string | undefined {
    return undefined;
  }

  /** Optional thumbnail URL/data-URL for the Insert modal card. */
  static getPreview(): string | undefined {
    return undefined;
  }

  /** Search keywords matched by the Insert modal search. */
  static getKeywords(): string[] {
    return [];
  }

  /** Pre-designed schema presets ("variants") shown in the Insert modal; merged with host variants from registerPlugin({ variants }). */
  static getVariants(): Record<string, import('./interfaces').ISectionVariant> {
    return {};
  }

  public getRenderTemplate(): Promise<any> | undefined {
    const adapter = currentAdapter(); // the renderer's own, else the global one (render-adapter.ts)
    const id = this.getIdentifier() ?? '';
    const scope = this._getAdapterScope();
    const fn = adapter?.templates?.[scope]?.render?.[id];

    if (fn) {
      return fn as any;
    }

    // No template in the adapter: the class's own, else the native one rather than nothing.
    return (this.constructor as any).getRenderTemplate?.() ?? (nativeFallbackTemplate(adapter, scope, id) as any);
  }

  public getEditTemplate(): Promise<any> | undefined {
    const adapter = getAdapter();

    if (adapter && adapter.templates) {
      const scope = this._getAdapterScope();
      const id = this.getIdentifier() ?? '';
      const editFn = adapter.templates[scope]?.edit?.[id];

      if (editFn) {
        return editFn as any;
      }

      // Fallback: edit re-uses render template (mode-aware via pb-element)
      const renderFn = adapter.templates[scope]?.render?.[id];

      if (renderFn) {
        return renderFn as any;
      }
    }

    return (
      (this.constructor as any).getEditTemplate?.() ??
      (this.constructor as any).getRenderTemplate?.() ??
      (nativeFallbackTemplate(adapter, this._getAdapterScope(), this.getIdentifier() ?? '') as any)
    );
  }

  private _getAdapterScope(): 'sections' | 'blocks' | 'elements' {
    const id = this.getIdentifier() ?? '';
    const cat = getCategory(id);

    if (cat === 'section') {
      return 'sections';
    }

    if (cat === 'block') {
      return 'blocks';
    }

    if (cat === 'element') {
      return 'elements';
    }

    // Identifier not registered with PluginRegistry — silent fallback to elements
    if (id) {
      const adapter = getAdapter();

      if (adapter) {
        console.warn(
          `[page-builder] _getAdapterScope: identifier "${id}" not registered in PluginRegistry; defaulting to 'elements'.`
        );
      }
    }

    return 'elements';
  }

  public getParent(): IBaseSchemaElement {
    return this._parent;
  }

  /** Re-assigns the parent after a cross-container drag so parent-relative operations use the new container. */
  public setParent(parent: IBaseSchemaElement): void {
    this._parent = parent;
  }

  public getIcon(): string | undefined {
    return this.constructor.getIcon();
  }

  public getTitle(): string | undefined {
    return this.constructor.getTitle();
  }

  public getDescription(): string | undefined {
    return this.constructor.getDescription();
  }

  public setId(id: string): this {
    this._id = id;

    return this;
  }

  public getId(): string {
    return this._id;
  }

  public setIndex(index: number): this {
    this._index = index;

    return this;
  }

  public getIndex(): number {
    return this._index;
  }

  public canBeInserted(): boolean {
    return false;
  }

  public canBeSelected(): boolean {
    return true;
  }

  public canBeMoved(): boolean {
    const parent = this.getParent();

    // Children of a locked parent have a fixed structure, unless the parent explicitly accepts them as free-slot children.
    if (parent) {
      if (typeof parent.allowsManualChildInsertion === 'function' && !parent.allowsManualChildInsertion()) {
        if (!this.isFreeSlotChild()) {
          return false;
        }

        if (!parent.hasFreeContentSlotFor(this.getIdentifier())) {
          return false;
        }
      }
    }

    return true;
  }

  /** Whether this element has a free content slot (getFreeContentSlots()) that accepts the child tag. */
  public hasFreeContentSlotFor(tag: string): boolean {
    const slots = this.getFreeContentSlots();

    if (!slots || !Array.isArray(slots) || slots.length === 0) {
      return false;
    }

    return slots.some(slot => {
      if (!slot || typeof slot !== 'object') {
        return false;
      }

      const items = (slot as any).items;

      if (!items || !Array.isArray(items)) {
        return false;
      }

      return items.some((item: any) => {
        if (!item || typeof item !== 'object') {
          return false;
        }

        return item.identifier === tag || item.tag === tag || item.id === tag;
      });
    });
  }

  /** A free-slot child has no fixed section `role` (optionally a free-slot meta role); a child with a fixed `role` stays locked. */
  public isFreeSlotChild(): boolean {
    const role = this.getProp('role');

    if (role && typeof role === 'string' && role !== '') {
      return false;
    }

    const metaRole = this.getMetaField('freeSlot');

    if (metaRole && typeof metaRole === 'string' && metaRole !== '') {
      return true;
    }

    return true;
  }

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return true;
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [];
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig | null {
    return null;
  }

  public setProps(props: Record<string, unknown>): this {
    this._props = props;

    return this;
  }

  public getProps(): Record<string, unknown> {
    return this._props;
  }

  public setProp(key: string, value: any): this {
    this._props[key] = value;

    return this;
  }

  public getProp(key: string): any {
    return this._props[key];
  }

  public setMeta(meta: TElementMeta): this {
    this._meta = { ...(meta || {}) };

    return this;
  }

  public getMeta(): TElementMeta {
    return this._meta;
  }

  public setMetaField(key: keyof TElementMeta, value: any): this {
    if (value === undefined || value === null || value === '') {
      delete (this._meta as any)[key];
    } else {
      (this._meta as any)[key] = value;
    }

    return this;
  }

  public getMetaField<K extends keyof TElementMeta>(key: K): TElementMeta[K] {
    return this._meta[key];
  }

  public setData(data: Record<string, unknown>): this {
    // Deep-merge so partial updates (e.g. the List input emitting only `main.columns`) keep untouched fields.
    this._data = layerData(this._data, data);

    return this;
  }

  public getAllData(): IElementData {
    return this._data;
  }

  public getData(keyPath: string, defaultValue?: any): any {
    return _.get(this._data, keyPath) ?? defaultValue;
  }

  public parseSchema(schema: TBaseElementStructure): void {
    this.setId(schema.id ?? uuidv4())
      .setIndex(schema.index ?? 0)
      .setProps(schema.props ?? {})
      .setMeta(schema.meta ?? {})
      .setData(schema.data ?? {});

    const hasExplicitItems = Array.isArray(schema.items) && schema.items.length > 0;

    if (hasExplicitItems) {
      this._items.parse(schema.items as TBaseElementStructure[]);

      return;
    }

    // Auto-init from getChildSlots() when no items are supplied. Legacy flat `data.main.<role>` values are
    // folded into the matching child's defaultData so saved legacy schemas keep working.
    const slots = (this as any).getChildSlots?.() ?? [];

    if (slots.length > 0 && this._items.count() === 0) {
      const main: any = (schema.data as any)?.main ?? {};

      for (const slot of slots) {
        const legacy = main?.[slot.role];
        let mergedData: any = { ...(slot.defaultData ?? {}) };

        if (legacy !== undefined) {
          if (
            typeof legacy === 'string' ||
            (legacy &&
              typeof legacy === 'object' &&
              !Array.isArray(legacy) &&
              (Object.prototype.hasOwnProperty.call(legacy, 'en') ||
                Object.prototype.hasOwnProperty.call(legacy, 'uk')))
          ) {
            // multi-lang or string → child's primary text field
            const targetKey = slot.identifier === 'image' ? 'src' : slot.identifier === 'button' ? 'text' : 'text';

            mergedData[targetKey] = legacy;
          } else if (legacy && typeof legacy === 'object') {
            // already structured object — deep-merge into defaultData
            mergedData = _.merge({}, slot.defaultData ?? {}, legacy);
          }
        }

        this._items.addBySchema({
          identifier: slot.identifier,
          props: { role: slot.role, ...(slot.defaultProps ?? {}) },
          data: { main: mergedData }
        });
      }
    }
  }

  public getItems(): SchemaElementList {
    return this._items;
  }

  public getItemsCount(): number {
    return this._items.count();
  }

  public toString(): string {
    return JSON.stringify(this.toObject(true), undefined, 2);
  }

  public toObject(toArray = false): Record<string, unknown> {
    const resultObj: any = {
      identifier: this.getIdentifier(),

      id: this.getId(),
      index: this.getIndex(),

      props: this.getProps(),
      data: this.getAllData()
    };
    // Only serialize meta when non-empty to keep saved JSON tidy.
    const meta = this.getMeta();

    if (meta && Object.keys(meta).length > 0) {
      resultObj.meta = { ...meta };
    }

    if (toArray) {
      resultObj.items = this.getItems().toArray();
    } else {
      resultObj.items = this.getItems();
    }

    return resultObj;
  }
}
