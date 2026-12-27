// The saved page format as a contract: TypeScript types, a pure validator and the JSON Schema that
// describes the same thing for backends written in any language.
//
// No Vue and no other src/core import, so it also runs in a host's batch script or on the server.
// docs/page-builder/schema-reference.md explains the fields; this file is what the tests hold it to.
//
// The payload is a bare array of nodes (no envelope): a node that needs a version carries it as `v`
// (absent = 1, never written while the version is 1).

/** A text that is either one string or one string per language: `{ "en": "...", "uk": "..." }`. */
export type PageLocalizedText = string | Record<string, string>;

/** The data bucket of a node. Only the buckets are fixed; what is inside depends on the block. */
export interface PageNodeData {
  /** The block's own fields. */
  main?: Record<string, unknown>;
  /** Style, paddings, margins, border, animation, per-device overrides. */
  additional?: Record<string, unknown>;
  /** Free-form `style` (CSS) and `class`. */
  custom?: Record<string, unknown>;
  /** Per-device overrides at node level: `{ tablet: {}, mobile: {} }`. */
  responsive?: Record<string, unknown>;
  [bucket: string]: unknown;
}

/** Editor-only annotations of a node. */
export interface PageNodeMeta {
  /** The label of the node in the layers panel. */
  name?: string;
  [key: string]: unknown;
}

/** One node of the page tree: a section, a block or an element. */
export interface PageNode {
  /** The registered type of the node (`hero`, `text`, ...). The only required field. */
  identifier: string;
  /** Stable id; generated on import when missing, kept on save. */
  id?: string;
  /** Position among the siblings, 1-based. Renumbered by the builder, so optional. */
  index?: number;
  /** Schema version of this node. Absent = 1; written only when a migration of its type exists. */
  v?: number;
  props?: Record<string, unknown>;
  data?: PageNodeData;
  meta?: PageNodeMeta;
  /** The children. */
  items?: PageNode[];
  /** Unknown keys are kept as they are (a newer library may add fields). */
  [key: string]: unknown;
}

/** The saved page: the array of its top-level nodes. */
export type PageDocument = PageNode[];

/** SEO settings of a page (the `seo` key of the page settings). */
export interface PageSeoSettings {
  title?: PageLocalizedText;
  description?: PageLocalizedText;
  'og-image'?: string;
  canonical?: string;
  robots?: string;
  [key: string]: unknown;
}

/** The brand kit of a page (the `brand` key of the page settings). */
export interface PageBrandSettings {
  colors?: string[];
  fonts?: { heading?: string; body?: string };
  radius?: string;
  profiles?: Array<Record<string, unknown>>;
  activeProfileId?: string | null;
  [key: string]: unknown;
}

/** Page settings: what the page options modal edits and the host stores next to the schema. */
export interface PageSettings {
  /** Title, languages and whatever the host's `pageSettingsSchema` adds (slug, status, ...). */
  main?: Record<string, unknown>;
  /** Page size, `style` (CSS), `class`. */
  custom?: Record<string, unknown>;
  seo?: PageSeoSettings;
  brand?: PageBrandSettings;
  [key: string]: unknown;
}

/** What the editor hands the host on save (`saveHandler`, `save`): the schema and the settings. */
export interface PageSavePayload {
  schema: PageDocument;
  settings: PageSettings;
  /** Alias of `settings.seo`. */
  seo: PageSeoSettings;
}

/** One finding: where (a JSON Pointer into the document, '' = the document itself) and what. */
export interface PageValidationIssue {
  path: string;
  message: string;
}

export interface PageValidationResult {
  /** No errors. Warnings do not make a page invalid. */
  valid: boolean;
  errors: PageValidationIssue[];
  /** Things a build can live with: unknown identifiers (kept as placeholders), duplicate ids. */
  warnings: PageValidationIssue[];
}

/** The identifiers a page may use: a list, a Set or a predicate. */
export type PageRegistry = readonly string[] | ReadonlySet<string> | ((identifier: string) => boolean);

export interface ValidatePageOptions {
  /**
   * The identifiers this build knows. Given, a node of any other identifier is a warning (the
   * builder keeps it as an inert placeholder and saves it back unchanged); omitted, identifiers
   * are not checked beyond being non-empty strings.
   */
  registry?: PageRegistry;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const escapePointer = (segment: string | number): string => String(segment).replace(/~/g, '~0').replace(/\//g, '~1');

function knows(registry: PageRegistry, identifier: string): boolean {
  if (typeof registry === 'function') {
    return registry(identifier);
  }

  return Array.isArray(registry) ? registry.includes(identifier) : (registry as ReadonlySet<string>).has(identifier);
}

interface Walk {
  errors: PageValidationIssue[];
  warnings: PageValidationIssue[];
  registry: PageRegistry | undefined;
  ids: Map<string, string>;
}

/** An optional member that, when present, must be a plain object. */
function checkObjectMember(node: Record<string, unknown>, key: string, path: string, walk: Walk): void {
  if (node[key] !== undefined && !isObject(node[key])) {
    walk.errors.push({ path: `${path}/${key}`, message: `"${key}" must be an object` });
  }
}

function checkScalars(node: Record<string, unknown>, path: string, walk: Walk): void {
  const { identifier, id, index, v } = node;

  if (typeof identifier !== 'string' || identifier === '') {
    walk.errors.push({
      path: `${path}/identifier`,
      message: '"identifier" is required and must be a non-empty string'
    });
  } else if (walk.registry && !knows(walk.registry, identifier)) {
    walk.warnings.push({
      path: `${path}/identifier`,
      message: `unknown identifier "${identifier}": kept as a placeholder`
    });
  }

  if (id !== undefined) {
    if (typeof id !== 'string') {
      walk.errors.push({ path: `${path}/id`, message: '"id" must be a string' });
    } else if (walk.ids.has(id)) {
      walk.warnings.push({
        path: `${path}/id`,
        message: `duplicate id "${id}" (first seen at ${walk.ids.get(id) || '/'})`
      });
    } else {
      walk.ids.set(id, path);
    }
  }

  if (index !== undefined && !(Number.isInteger(index) && (index as number) >= 0)) {
    walk.errors.push({ path: `${path}/index`, message: '"index" must be a non-negative integer' });
  }

  if (v !== undefined && !(Number.isInteger(v) && (v as number) >= 1)) {
    walk.errors.push({ path: `${path}/v`, message: '"v" must be an integer, 1 or more' });
  }
}

function checkNode(node: unknown, path: string, walk: Walk): void {
  if (!isObject(node)) {
    walk.errors.push({ path, message: 'a node must be an object' });

    return;
  }

  checkScalars(node, path, walk);

  for (const key of ['props', 'data', 'meta']) {
    checkObjectMember(node, key, path, walk);
  }

  if (isObject(node.data)) {
    for (const bucket of ['main', 'additional', 'custom', 'responsive']) {
      checkObjectMember(node.data, bucket, `${path}/data`, walk);
    }
  }

  if (isObject(node.meta) && node.meta.name !== undefined && typeof node.meta.name !== 'string') {
    walk.errors.push({ path: `${path}/meta/name`, message: '"meta.name" must be a string' });
  }

  if (node.items === undefined) {
    return;
  }

  if (!Array.isArray(node.items)) {
    walk.errors.push({ path: `${path}/items`, message: '"items" must be an array' });

    return;
  }

  node.items.forEach((child, i) => checkNode(child, `${path}/items/${escapePointer(i)}`, walk));
}

/**
 * Check a saved page (the array of nodes the editor saves and the renderer reads). Pure: no DOM,
 * no Vue, nothing registered is needed. Structure problems are errors; a node this build does not
 * know (only when a `registry` is given) and a repeated id are warnings, because the builder keeps
 * unknown nodes as placeholders and renumbers ids on import.
 */
export function validatePage(doc: unknown, options: ValidatePageOptions = {}): PageValidationResult {
  const walk: Walk = { errors: [], warnings: [], registry: options.registry, ids: new Map() };

  if (!Array.isArray(doc)) {
    walk.errors.push({ path: '', message: 'a page must be an array of nodes' });
  } else {
    doc.forEach((node, i) => checkNode(node, `/${escapePointer(i)}`, walk));
  }

  return { valid: walk.errors.length === 0, errors: walk.errors, warnings: walk.warnings };
}

// --- JSON Schema ------------------------------------------------------------------------------

const objectOrAbsent = (description: string) => ({ type: 'object', description });

const SCHEMA_NODE = {
  type: 'object',
  description: 'A section, a block or an element.',
  required: ['identifier'],
  properties: {
    identifier: { type: 'string', minLength: 1, description: 'The registered type of the node.' },
    id: { type: 'string', description: 'Stable id; generated on import when missing.' },
    index: { type: 'integer', minimum: 0, description: 'Position among the siblings, 1-based.' },
    v: {
      type: 'integer',
      minimum: 1,
      description: 'Schema version of this node. Absent = 1; written only when a migration of its type exists.'
    },
    props: objectOrAbsent('Structural properties (role, ...).'),
    data: { $ref: '#/$defs/nodeData' },
    meta: {
      type: 'object',
      description: 'Editor-only annotations.',
      properties: { name: { type: 'string', description: 'The label of the node in the layers panel.' } }
    },
    items: { type: 'array', items: { $ref: '#/$defs/node' }, description: 'The children.' }
  },
  additionalProperties: true
};

const SCHEMA_NODE_DATA = {
  type: 'object',
  description: 'The data buckets of a node; the content of main depends on the block.',
  properties: {
    main: objectOrAbsent("The block's own fields."),
    additional: objectOrAbsent('Style, paddings, margins, border, animation, per-device overrides.'),
    custom: objectOrAbsent('Free-form style (CSS) and class.'),
    responsive: objectOrAbsent('Per-device overrides at node level.')
  },
  additionalProperties: true
};

const SCHEMA_SETTINGS = {
  type: 'object',
  description: 'Page settings, stored next to the schema.',
  properties: {
    main: objectOrAbsent('Title, languages and the fields the host adds.'),
    custom: objectOrAbsent('Page size, style (CSS), class.'),
    seo: { $ref: '#/$defs/seo' },
    brand: { $ref: '#/$defs/brand' }
  },
  additionalProperties: true
};

const SCHEMA_SEO = {
  type: 'object',
  properties: {
    title: { $ref: '#/$defs/localizedText' },
    description: { $ref: '#/$defs/localizedText' },
    'og-image': { type: 'string' },
    canonical: { type: 'string' },
    robots: { type: 'string' }
  },
  additionalProperties: true
};

const SCHEMA_BRAND = {
  type: 'object',
  properties: {
    colors: { type: 'array', items: { type: 'string' } },
    fonts: {
      type: 'object',
      properties: { heading: { type: 'string' }, body: { type: 'string' } },
      additionalProperties: true
    },
    radius: { type: 'string' },
    profiles: { type: 'array', items: { type: 'object' } },
    activeProfileId: { type: ['string', 'null'] }
  },
  additionalProperties: true
};

const SCHEMA_SAVE_PAYLOAD = {
  type: 'object',
  description: 'What the editor hands the host on save.',
  required: ['schema', 'settings'],
  properties: {
    schema: { $ref: '#' },
    settings: { $ref: '#/$defs/settings' },
    seo: { $ref: '#/$defs/seo' }
  },
  additionalProperties: true
};

const SCHEMA_LOCALIZED_TEXT = {
  description: 'One string or one string per language.',
  oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }]
};

/**
 * The JSON Schema (draft 2020-12) of a page and of the objects around it. The root describes the
 * page (an array of nodes); `$defs.settings` and `$defs.savePayload` describe the rest, for use as
 * `page.schema.json#/$defs/settings`. Unknown keys are allowed everywhere: a newer library may add
 * fields and an older reader must not reject them. `page.schema.json` in the package root is this
 * object written to disk (npm run schema:emit; a spec fails when the two differ).
 */
export function buildPageJsonSchema(): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: 'vue-block-builder page',
      description:
        'A saved page: the array of its top-level nodes. Unknown identifiers are kept as placeholders by the builder, so the schema does not enumerate identifiers.',
      type: 'array',
      items: { $ref: '#/$defs/node' },
      $defs: {
        node: SCHEMA_NODE,
        nodeData: SCHEMA_NODE_DATA,
        localizedText: SCHEMA_LOCALIZED_TEXT,
        settings: SCHEMA_SETTINGS,
        seo: SCHEMA_SEO,
        brand: SCHEMA_BRAND,
        savePayload: SCHEMA_SAVE_PAYLOAD
      }
    })
  );
}
