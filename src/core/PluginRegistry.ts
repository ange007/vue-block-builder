import type { TBaseSchemaElementClass, ISectionVariant } from './interfaces';

export type TBlockCategory = 'element' | 'section' | 'block';

export type TRegistrableBlock = TBaseSchemaElementClass & {
  _identifier: string;
  _canBeInserted?: boolean;
  getIdentifier?(): string;
};

export interface PBPlugin {
  name: string;
  version?: string;
  /** Element-category blocks */
  elements?: TRegistrableBlock[];
  /** Section-category blocks */
  sections?: TRegistrableBlock[];
  /** Compound blocks */
  blocks?: TRegistrableBlock[];
  /**
   * Host-app design presets, keyed by block identifier then variant key
   * (e.g. `{ hero: { 'brand-launch': { label, schema } } }`). Merged on top
   * of the class's own static getVariants() — same key overrides.
   */
  variants?: Record<string, Record<string, ISectionVariant>>;
  /** Called once when the plugin is registered. */
  install?: () => void;
}

const _blockRegistry = new Map<string, TRegistrableBlock>();
const _categoryRegistry = new Map<string, TBlockCategory>();
const _pluginRegistry = new Map<string, PBPlugin>();
const _variantRegistry = new Map<string, Record<string, ISectionVariant>>();

function _registerArray(items: TRegistrableBlock[] | undefined, category: TBlockCategory): void {
  items?.forEach(block => {
    const id = block._identifier ?? block.getIdentifier?.();

    if (id) {
      _blockRegistry.set(id, block);
      _categoryRegistry.set(id, category);
    }
  });
}

export function registerPlugin(plugin: PBPlugin): void {
  _pluginRegistry.set(plugin.name, plugin);

  _registerArray(plugin.elements, 'element');
  _registerArray(plugin.sections, 'section');
  _registerArray(plugin.blocks, 'block');

  if (plugin.variants) {
    for (const [identifier, map] of Object.entries(plugin.variants)) {
      registerVariants(identifier, map);
    }
  }

  plugin.install?.();
}

/** Add/override design variants for a registered block identifier. */
export function registerVariants(identifier: string, variants: Record<string, ISectionVariant>): void {
  _variantRegistry.set(identifier, {
    ...(_variantRegistry.get(identifier) ?? {}),
    ...variants
  });
}

/**
 * All variants for an identifier: the class's own static getVariants()
 * merged with (and overridable by) host-app-registered ones.
 */
export function getVariantsFor(identifier: string): Record<string, ISectionVariant> {
  const block = _blockRegistry.get(identifier) as any;
  const classLevel = typeof block?.getVariants === 'function' ? (block.getVariants() ?? {}) : {};

  return { ...classLevel, ...(_variantRegistry.get(identifier) ?? {}) };
}

export function getRegisteredBlock(identifier: string): TRegistrableBlock | undefined {
  return _blockRegistry.get(identifier);
}

let _fallbackBlock: TRegistrableBlock | undefined;

/**
 * The class the parser uses for a node whose identifier is not registered (UnknownElement: an
 * inert placeholder that saves the node back unchanged). Registered from elements/index.ts rather
 * than imported by the parser, because the class extends BaseElement, which imports the parser.
 * Survives clearRegistry(): it is not a plugin.
 */
export function registerFallbackBlock(block: TRegistrableBlock): void {
  _fallbackBlock = block;
}

export function getFallbackBlock(): TRegistrableBlock | undefined {
  return _fallbackBlock;
}

export function getRegisteredBlocks(): TRegistrableBlock[] {
  return [..._blockRegistry.values()];
}

export function listByCategory(category: TBlockCategory): TRegistrableBlock[] {
  return [..._blockRegistry.entries()]
    .filter(([id]) => _categoryRegistry.get(id) === category)
    .map(([, block]) => block);
}

export function getRegisteredPlugin(name: string): PBPlugin | undefined {
  return _pluginRegistry.get(name);
}

export function listPlugins(): PBPlugin[] {
  return [..._pluginRegistry.values()];
}

export function getCategory(identifier: string): TBlockCategory | undefined {
  return _categoryRegistry.get(identifier);
}

/** Clears all registrations (tests). */
export function clearRegistry(): void {
  _blockRegistry.clear();
  _categoryRegistry.clear();
  _pluginRegistry.clear();
  _variantRegistry.clear();
}
