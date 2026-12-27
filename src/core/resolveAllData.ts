import type { IBaseSchemaElement, TBaseElementStructure } from './interfaces';
import PageBuilder from './PageBuilder';

export interface ResolvedPageData {
  structure: IBaseSchemaElement[];
}

/**
 * Resolve all block data before SSR rendering.
 * Parses the schema and returns the resolved structure.
 * Safe to call in server-side context — no window/document access.
 */
export async function resolveAllData(
  schema: TBaseElementStructure[],
  resolvers?: Record<string, (schema: TBaseElementStructure) => Promise<Partial<TBaseElementStructure>>>
): Promise<ResolvedPageData> {
  const builder = new PageBuilder();

  let resolvedSchema = schema;

  if (resolvers) {
    resolvedSchema = await Promise.all(
      schema.map(async item => {
        const resolver = item.identifier && resolvers[item.identifier];

        if (resolver) {
          const extra = await resolver(item);

          return { ...item, ...extra };
        }

        return item;
      })
    );
  }

  builder.parse(resolvedSchema);

  return {
    structure: builder.list()
  };
}
