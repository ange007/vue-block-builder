import { onMounted, onBeforeUnmount, inject } from 'vue';
import type { IBaseSchemaElement } from '../core/interfaces';

/**
 * Runs the user JS stored in `data.custom.js` per element, scoped to its mounted DOM node, only when the host
 * opts in via `:allow-custom-js="true"`. The editor never executes it (it passes allowCustomJs=false).
 * Scope: `el`, `data`, `pb` (host helpers via `provide('pb-custom-js-helpers', { fetch, emit })`); wrapped in an
 * IIFE so globals are only touched explicitly. Destructors are called on unmount.
 */

export interface PbCustomJsHelpers {
  fetch?: typeof fetch;
  emit?: (event: string, payload?: any) => void;
  [key: string]: any;
}

export function useCustomJsRunner(getStructure: () => IBaseSchemaElement[]) {
  const allow = inject<boolean>('pb-allow-custom-js', false);
  const helpers = inject<PbCustomJsHelpers>('pb-custom-js-helpers', {});

  const cleanups: Array<() => void> = [];

  function walk(elements: IBaseSchemaElement[]): void {
    for (const el of elements) {
      const data: any = (el as any).getAllData?.() ?? {};
      const js = data?.custom?.js;

      if (typeof js === 'string' && js.trim()) {
        runForElement(el, js);
      }

      const children = (el as any).getItems?.()?.list?.() ?? [];

      if (children.length) {
        walk(children);
      }
    }
  }

  function runForElement(element: IBaseSchemaElement, js: string): void {
    if (typeof document === 'undefined') {
      return;
    }

    const id = (element as any).getId?.();

    if (!id) {
      return;
    }

    const dom = document.querySelector(`[id="${id}"]`) as HTMLElement | null;

    if (!dom) {
      return;
    }

    try {
      const fn = new Function('el', 'data', 'pb', `"use strict";\n(function(){${js}\n}).call(el);`);
      const result = fn(dom, (element as any).getAllData?.() ?? {}, helpers);

      if (typeof result === 'function') {
        cleanups.push(result);
      }
    } catch (e) {
      console.error('[PB] Custom JS error in element', id, e);
    }
  }

  onMounted(() => {
    if (!allow) {
      return;
    }

    const structure = getStructure();

    if (Array.isArray(structure)) {
      walk(structure);
    }
  });

  onBeforeUnmount(() => {
    for (const c of cleanups) {
      try {
        c();
      } catch {
        // ignore cleanup errors
      }
    }
  });
}
