import { Component } from 'vue';
import { ISchemaElementList, SchemaElementList } from '../core/SchemaParser';

export type TElementMeta = {
  /** User-supplied display name (e.g. "Hero — Homepage"); falls back to type label when empty. */
  name?: string;
  /** Reserved for future layers UI (currently unused). */
  locked?: boolean;
  /** Reserved for future layers UI (currently unused). */
  hidden?: boolean;
};

/**
 * Shape of an element's `data` bag. All buckets optional — sections / blocks
 * use what they need. Declared here (not as a class property) so consumers
 * get IntelliSense on `element.getAllData().main.title` etc. without wide
 * `Record<string, unknown>` index access.
 */
export interface IElementData {
  /** Primary fields exposed in the Settings tab (title, subtitle, urls, etc.). */
  main?: Record<string, unknown>;
  /** Universal style/spacing/animation buckets — see schema-reference.md. */
  additional?: Record<string, unknown>;
  /** Free-form CSS / class injection — see Custom tab. */
  custom?: Record<string, unknown>;
  /** Section-level responsive overrides — see schema-reference.md cascade. */
  responsive?: Record<string, unknown>;
  /** Per-section dataSource binding (Builder.io-style). */
  dataSource?: Record<string, unknown>;
  /** Catch-all for sections that store arbitrary buckets. */
  [bucket: string]: Record<string, unknown> | undefined;
}

export type TBaseElementStructure = {
  identifier?: string;

  id?: string;
  index?: number;
  items?: TBaseElementStructure[];
  props?: Record<string, unknown>;
  options?: Record<string, unknown>;
  data?: Record<string, unknown>;
  meta?: TElementMeta;

  attributes?: Record<string, unknown>;
};

export interface IFreeContentSlot {
  identifier: string;
  position: number | 'first' | 'last';
  data?: Record<string, unknown>;
  items?: Record<string, unknown>[];
}

/**
 * A pre-designed schema preset for a section/block, selectable in the
 * Insert modal alongside the plain component card. The design lives entirely
 * in `schema` (data + items payload, layered over getDefaultSchema() by the
 * element constructor) — never in library CSS — keeping the library
 * de-opinionated: a host app ships its own branded variants via
 * registerPlugin({ variants }). Schemas must NOT carry `id` fields so every
 * insertion generates fresh uuids.
 */
export interface ISectionVariant {
  label: string;
  description?: string;
  /** Preview image URL (SVG import); falls back to the class's getPreview(). */
  preview?: string;
  schema: TBaseElementStructure;
}

export interface IChildSlot {
  role: string;
  identifier: string;
  required?: boolean;
  defaultData?: Record<string, unknown>;
  defaultProps?: Record<string, unknown>;
}

export interface IStructuralFlag {
  key: string;
  label: string;
  type: 'checkbox';
}

export interface IStructuralChildrenConfig {
  label: string;
  childIdentifier: string;
  displayField: string;
  flags?: IStructuralFlag[];
}

export interface IDataSourceConfig {
  /**
   * `items`  — response is array; each row becomes a composed child via addByName()
   * `single` — response is object; fields are spread into element.data.main
   * `custom` — call `apply(element, data)` callback (Gallery, etc.)
   */
  mode: 'items' | 'single' | 'custom';
  /** For mode='items': identifier of child block to create per row */
  childIdentifier?: string;
  /** Example response shape, displayed in editor as JSON sample */
  sample: Record<string, unknown> | Record<string, unknown>[];
  /** Help text describing what the endpoint should return */
  description: string;
  /**
   * The item fields a `from -> to` mapping can fill (shown as a hint in the data-source tab). For mode='items'
   * they default to the keys of the first `sample` row. A mode='custom' section sets them to offer the mapping too.
   */
  itemFields?: string[];
  /**
   * For a section that keeps its rows in its own data instead of children: the key of that list in `data.main`
   * (`stats`, `images`). It tells the builder whether a saved page brought rows of its own or still holds the
   * sample rows of the default schema, which a visitor must never see next to a data source.
   */
  rowsKey?: string;
  /** Override default apply logic (required for mode='custom') */
  apply?: (element: IBaseElement, data: any) => void;
}

export interface IDataSourceRequest {
  url: string;
  headers: Record<string, string>;
  method: 'GET';
}

export type TDataSourceRequestFn = (request: IDataSourceRequest) => IDataSourceRequest | Promise<IDataSourceRequest>;

/** What the host's `dataSourceFetch` hook is told besides the request. */
export interface IDataSourceFetchContext {
  /** The section's JSON path (`data-source.path`); the builder applies it to what the hook returns. */
  path: string;
  /** The page language (`$i18n.locale`) when the host has vue-i18n. */
  locale?: string;
  /** True while rendering on the server. */
  ssr: boolean;
  element: IBaseElement;
}

/**
 * The host's own transport: gets the (request-fn-adjusted) request and resolves with the RESPONSE BODY,
 * already parsed (what `res.json()` would give). The builder then applies `path` and the section's mapping.
 */
export type TDataSourceFetchFn = (
  request: IDataSourceRequest,
  context: IDataSourceFetchContext
) => unknown | Promise<unknown>;

export interface IBaseSchemaElement {
  getIdentifier(): string | undefined;

  getEditTemplate(): Promise<any> | undefined;
  getRenderTemplate(): Promise<any> | undefined;

  getParent(): IBaseSchemaElement | undefined;
  setParent(parent: IBaseSchemaElement): void;

  getIcon(): string | undefined;
  getTitle(): string | undefined;
  getDescription(): string | undefined;

  setId(id: string): this;
  getId(): string;

  setIndex(index: number): this;
  getIndex(): number;

  setProps(props: Record<string, unknown>): this;
  getProps(): Record<string, unknown>;

  setProp(key: string, value: any): this;
  getProp(key: string): any;

  setMeta(meta: TElementMeta): this;
  getMeta(): TElementMeta;
  setMetaField(key: keyof TElementMeta, value: any): this;
  getMetaField<K extends keyof TElementMeta>(key: K): TElementMeta[K];

  getAllData(): IElementData;
  getData(keyPath: string, defaultValue?: any): any;
  setData(data?: Record<string, unknown>): this | Record<string, unknown>;

  canBeInserted(): boolean;
  canBeSelected(): boolean;
  canBeMoved(): boolean;

  canBeInsertedInto(parent: IBaseSchemaElement): boolean;
  allowsManualChildInsertion(): boolean;
  getFreeContentSlots(): IFreeContentSlot[];
  hasFreeContentSlotFor(tag: string): boolean;
  getStructuralChildrenConfig(): IStructuralChildrenConfig | null;

  parseSchema(schema: Record<string, unknown>): void;
  getItems(): SchemaElementList;
  getItemsCount(): number;

  toString(): string;
  toObject(): Record<string, unknown> | Record<string, unknown>[] | undefined;
}

export type TBaseSchemaElementClass = new (schema?: TBaseElementStructure) => IBaseSchemaElement;

export interface IBaseElement extends IBaseSchemaElement {
  getEditOptionsMainTab(): Record<string, unknown>[];
  usedEditOptionsAdditionalSections(): string[];
  readStyles(): Record<string, unknown>;

  getChildSlots(): IChildSlot[];
  findChildByRole(role: string): IBaseSchemaElement | undefined;
  hasRole(role: string): boolean;

  initForView(view: Component): this;
}

export type TBaseElementClass = new (view?: Component, schema?: Record<string, unknown>) => IBaseElement;
