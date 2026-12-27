import { defineAsyncComponent } from 'vue';

/** Wraps a promise-returning loader: Vue 3 would call a plain function as a functional component. */
export function asyncTemplate(loader: () => Promise<any>): any {
  return defineAsyncComponent(loader);
}

export default asyncTemplate;
