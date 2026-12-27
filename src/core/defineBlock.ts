/**
 * `defineBlock()` - the public way to add your own section, block or element.
 *
 * One declarative object instead of a subclass of `BaseSection`/`BaseElement` plus template
 * registrations in several adapter maps. It builds the class the registry expects, registers it
 * (unless told not to) and wires the render template(s) in. See docs/page-builder/extending.md.
 */
import type { Component } from 'vue';
import { cloneDeep } from 'lodash-es';

import BaseElement from './BaseElement';
import BaseSection from './BaseSection';
import type {
  IBaseElement,
  IBaseSchemaElement,
  IChildSlot,
  IDataSourceConfig,
  ISectionVariant,
  TBaseElementStructure
} from './interfaces';
import { registerPlugin, type TBlockCategory, type TRegistrableBlock } from './PluginRegistry';
import { getBuiltInAdapter, currentAdapter } from '../adapters/render-adapter';
import { pbT, type TTranslateFn } from '../composables/usePageBuilderI18n';

/**
 * One option field of the edit sidebar, in the format of the form engine (vue-edit-form-inputs):
 * `{ type: 'text' | 'editor' | 'select' | 'switch' | 'spin-number' | 'color-palette' | 'image' |
 * 'icon-picker' | 'compact-list' | ..., key, label, value?, items?, options?, rules?, multiLang? }`.
 * `key` is the name inside `data.main`; the editor writes the edited value there and the render
 * template reads it back with `getData('main.<key>')` / `getMultiLangData('main.<key>')`.
 */
export type BlockField = Record<string, unknown> & { type: string; key?: string };

/** What a `fields` function receives: the translator and the element being edited. */
export interface BlockFieldsContext {
  t: TTranslateFn;
  element: IBaseElement;
}

/**
 * A render (or edit) template. Either one Vue component for every adapter, or a map by adapter
 * name: `native` is REQUIRED in a map (it is the fallback), the others (`bootstrap-vue3`,
 * `tailwind-vue3`, or the name of your own adapter) are optional.
 */
export type BlockTemplates = Component | ({ native: Component } & Record<string, Component>);

export interface BlockDefinition<D extends Record<string, unknown> = Record<string, unknown>> {
  /** Unique id, also the `identifier` of the node in the saved page JSON. */
  identifier: string;
  /** `section` (full-width, in the Sections tab), `block` (child of a composed section) or `element` (leaf). Default `section`. */
  category?: TBlockCategory;
  /** Card title in the insert modal: text, or a function of the translator. */
  title: string | ((t: TTranslateFn) => string);
  description?: string;
  /** Bootstrap-icons name for the card without a preview. */
  icon?: string;
  /** Thumbnail URL or data URL for the insert modal. */
  preview?: string;
  keywords?: string[];
  /** Sub-category in the insert modal (`marketing`, `content`, `social-proof`, `commerce`, `media`, `footer`, or your own). */
  group?: string;
  /** Option fields of the Settings tab (EFI schema objects), or a function that builds them. */
  fields?: BlockField[] | ((ctx: BlockFieldsContext) => BlockField[]);
  /** Initial `data.main` of a new instance. */
  defaultData?: Partial<D>;
  /** Fixed child slots created with the block (composed sections). */
  childSlots?: IChildSlot[];
  /** Whether the user can insert children into it. Default false. */
  acceptsChildren?: boolean;
  /**
   * Whether it is offered in the insert catalog at all. Default true for sections and elements,
   * and ignored for blocks (a block is offered when its parent accepts it).
   */
  insertable?: boolean;
  /** Restrict where it can be dropped (default: anywhere). */
  canBeInsertedInto?: (parent: IBaseSchemaElement) => boolean;
  /** Design presets shown as extra cards in the insert modal. */
  variants?: Record<string, ISectionVariant>;
  /**
   * Sections only: the rows (or fields) come from an endpoint the page author names in the Data Source tab, which
   * this turns on, with the same JSON path and field mapping as the built-in sections. The render template calls
   * `useDataSource(() => props.element)` after `useBlock(props)`. `mode: 'items'` makes one `childIdentifier` child
   * per row, `'single'` merges the answer into `data.main`, `'custom'` hands it to `apply(element, data)`.
   */
  dataSource?: IDataSourceConfig;
  /** Render template(s): see BlockTemplates. */
  render: BlockTemplates;
  /** Optional template used inside the editor canvas instead of `render`. */
  edit?: BlockTemplates;
  /** Register it with the plugin registry right away. Default true. */
  register?: boolean;
}

/** A Vue component (options object with setup/render/template, or a function), as opposed to a map by adapter name. */
const isComponentLike = (o: any): boolean =>
  typeof o === 'function' ||
  (!!o &&
    typeof o === 'object' &&
    ('setup' in o || 'render' in o || 'template' in o || 'props' in o || '__name' in o || '__file' in o));

const isTemplateMap = (t: BlockTemplates | undefined): t is Record<string, Component> =>
  !!t && typeof t === 'object' && !isComponentLike(t);

/** The template for the adapter in force, or undefined (then the native fallback of render-adapter.ts takes over). */
function pickTemplate(templates: BlockTemplates | undefined): any {
  if (!templates) {
    return undefined;
  }

  if (!isTemplateMap(templates)) {
    return templates;
  }

  const name = currentAdapter()?.name;

  if (name && name !== 'native' && templates[name]) {
    return templates[name];
  }

  // The native adapter (and "no adapter at all") draws the native one. Any other adapter without
  // its own entry returns nothing here: the registry then falls back to the native template
  // registered below, with a development warning (nativeFallbackTemplate).
  return !name || name === 'native' ? templates.native : undefined;
}

const SCOPE_OF: Record<TBlockCategory, 'sections' | 'blocks' | 'elements'> = {
  section: 'sections',
  block: 'blocks',
  element: 'elements'
};

/** The class a declaration describes: a subclass of BaseSection (sections) or BaseElement (blocks, elements). */
function buildClass(def: BlockDefinition<any>, category: TBlockCategory): TRegistrableBlock {
  const Base: typeof BaseElement = category === 'section' ? (BaseSection as any) : BaseElement;
  const insertable = category === 'block' ? false : def.insertable !== false;
  const title = typeof def.title === 'function' ? def.title : () => def.title as string;
  const buildFields = (self: any): BlockField[] => {
    if (typeof def.fields === 'function') {
      return def.fields({ t: self.$t ?? pbT, element: self });
    }

    return def.fields ?? [];
  };

  abstract class Defined extends (Base as any) {
    static _identifier = def.identifier;
    static _canBeInserted = insertable;

    static getIcon(): string | undefined {
      return def.icon ?? 'puzzle';
    }
    static getTitle(): string | undefined {
      return title(pbT);
    }
    static getDescription(): string | undefined {
      return def.description ?? '';
    }
    static getCategory(): string | undefined {
      return def.group;
    }
    static getKeywords(): string[] {
      return def.keywords ?? [];
    }
    static getPreview(): string | undefined {
      return def.preview;
    }
    static getVariants(): Record<string, ISectionVariant> {
      return def.variants ?? {};
    }
    static getRenderTemplate(): any {
      return pickTemplate(def.render);
    }
    static getEditTemplate(): any {
      return pickTemplate(def.edit);
    }

    public canBeInserted(): boolean {
      return !!def.acceptsChildren;
    }
    public allowsManualChildInsertion(): boolean {
      return !!def.acceptsChildren;
    }
    public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
      return def.canBeInsertedInto ? def.canBeInsertedInto(parent) : true;
    }
    public getChildSlots(): IChildSlot[] {
      return cloneDeep(def.childSlots ?? []);
    }
    public getDataSourceConfig(): IDataSourceConfig | null {
      return category === 'section' ? (def.dataSource ?? null) : null;
    }
    public getDefaultSchema(): TBaseElementStructure {
      // No `this`: the base constructor calls this before the subclass is initialised.
      return { data: { main: cloneDeep(def.defaultData ?? {}) } };
    }

    public getEditOptionsMainTab(): Record<string, unknown>[] {
      return category === 'section' ? (super.getEditOptionsMainTab() as Record<string, unknown>[]) : buildFields(this);
    }

    protected getSectionSpecificOptions(): Record<string, unknown>[] {
      return buildFields(this);
    }
  }

  return Defined as unknown as TRegistrableBlock;
}

/**
 * Build (and, by default, register) a block class from a declaration. Returns the class, which can
 * also be passed to `registerPlugin({ sections: [Banner] })` when `register: false`.
 */
export function defineBlock<D extends Record<string, unknown> = Record<string, unknown>>(
  def: BlockDefinition<D>
): TRegistrableBlock {
  if (!def?.identifier) {
    throw new Error('[page-builder] defineBlock: "identifier" is required.');
  }

  if (!def.render) {
    throw new Error(`[page-builder] defineBlock("${def.identifier}"): "render" is required.`);
  }

  if (isTemplateMap(def.render) && !def.render.native) {
    throw new Error(`[page-builder] defineBlock("${def.identifier}"): a render map needs a "native" template.`);
  }

  const category: TBlockCategory = def.category ?? 'section';
  const Cls = buildClass(def, category);

  // The native template goes into the shared native adapter too, so that any adapter without its
  // own template for this block gets it through the one fallback every built-in block uses.
  const native = isTemplateMap(def.render) ? def.render.native : def.render;
  const nativeAdapter = getBuiltInAdapter('native');

  if (nativeAdapter.templates) {
    (nativeAdapter.templates[SCOPE_OF[category]].render as Record<string, unknown>)[def.identifier] = native;
  }

  if (def.register !== false) {
    registerPlugin({ name: `custom:${def.identifier}`, [SCOPE_OF[category]]: [Cls] });
  }

  return Cls;
}
