import { currentAdapter } from '../adapters/render-adapter';

/**
 * Resolves a logical icon name to the active adapter's icon class string ('' for empty input); falls back to
 * `bi bi-<name>` when the adapter has no iconClass.
 */
export function iconClass(name?: string | null): string {
  if (!name) {
    return '';
  }

  const adapter = currentAdapter();

  if (typeof adapter?.iconClass === 'function') {
    return adapter.iconClass(name);
  }

  return `bi bi-${name}`;
}
