/** Cache a throwaway probe instance per class for `canBeInsertedInto` checks. */
const probeCache = new WeakMap<any, any>();

/**
 * Return a cached throwaway instance of `componentClass` used to probe
 * `canBeInsertedInto`. One probe per class; a class whose constructor throws
 * is reported via console.error and not cached (retried on every lookup).
 */
export function probeFor(componentClass: any): any {
  let probe = probeCache.get(componentClass);

  if (probe === undefined) {
    try {
      probe = new componentClass();
    } catch (e) {
      console.error('[PB] Cannot instantiate for check:', e);

      return null;
    }

    probeCache.set(componentClass, probe);
  }

  return probe;
}
