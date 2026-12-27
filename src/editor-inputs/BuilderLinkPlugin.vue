<template>
  <div class="pb-link-plugin">
    <input
      :value="current"
      type="text"
      class="form-control pb-link-plugin__input"
      :placeholder="placeholder"
      :disabled="disabled"
      :aria-expanded="open && suggestions.length > 0"
      aria-autocomplete="list"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
    />
    <ul v-if="open && suggestions.length" class="pb-link-plugin__list" role="listbox">
      <li
        v-for="item in suggestions"
        :key="item.url + item.label"
        class="pb-link-plugin__item"
        role="option"
        @mousedown.prevent="select(item.url)"
      >
        <span class="pb-link-plugin__label">{{ item.label }}</span>
        <span class="pb-link-plugin__url">{{ item.description || item.url }}</span>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import { defineComponent, inject, ref, onBeforeUnmount } from 'vue';
import { PB_RESOLVE_LINKS_KEY, type PbLink, type ResolveLinksFn } from '../composables/useIntegrations';

const DEBOUNCE_MS = 250;

/**
 * Builder-scoped `link` field. With the host's `resolveLinks(query)` function it suggests pages as the
 * user types (what is stored is the chosen `url`); without it it is a plain text box, exactly as the
 * `text` field it replaces. The stored value is always a string, so saved pages do not change shape.
 */
export default defineComponent({
  name: 'PbBuilderLinkPlugin',
  props: {
    modelValue: { type: String, default: '' },
    value: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    disabled: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'input', 'change'],
  setup(props, { emit }) {
    const resolve = inject<ResolveLinksFn | null>(PB_RESOLVE_LINKS_KEY, null);
    const open = ref(false);
    const suggestions = ref<PbLink[]>([]);
    let timer: ReturnType<typeof setTimeout> | null = null;
    let seq = 0;

    const current = (): string => (props.modelValue ?? props.value ?? '') as string;

    function set(value: string): void {
      emit('update:modelValue', value);
      emit('input', value);
    }

    async function search(query: string): Promise<void> {
      if (typeof resolve !== 'function') {
        return;
      }

      const mine = ++seq;

      try {
        const found = await resolve(query);

        // A slower, older answer must not overwrite a newer one.
        if (mine === seq) {
          suggestions.value = Array.isArray(found) ? found : [];
        }
      } catch (e) {
        if (mine === seq) {
          suggestions.value = [];
        }
      }
    }

    function schedule(query: string): void {
      if (timer) {
        clearTimeout(timer);
      }

      timer = setTimeout(() => search(query), DEBOUNCE_MS);
    }

    function onInput(e: Event): void {
      const value = (e.target as HTMLInputElement).value;

      set(value);
      open.value = true;
      schedule(value);
    }

    function onFocus(): void {
      open.value = true;

      if (typeof resolve === 'function' && suggestions.value.length === 0) {
        search(current());
      }
    }

    function onBlur(): void {
      open.value = false;
      emit('change', current());
    }

    function select(url: string): void {
      set(url);
      emit('change', url);
      open.value = false;
    }

    onBeforeUnmount(() => {
      if (timer) {
        clearTimeout(timer);
      }
    });

    return { current, open, suggestions, onInput, onFocus, onBlur, select };
  }
});
</script>

<style scoped lang="scss">
.pb-link-plugin {
  position: relative;
}
.pb-link-plugin__list {
  position: absolute;
  z-index: 10;
  left: 0;
  right: 0;
  margin: 2px 0 0;
  padding: 0;
  list-style: none;
  max-height: 14rem;
  overflow: auto;
  background: var(--pb-color-bg, #fff);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}
.pb-link-plugin__item {
  display: flex;
  flex-direction: column;
  padding: 0.35rem 0.6rem;
  cursor: pointer;

  &:hover {
    background: var(--pb-color-surface-2, #f8f9fa);
  }
}
.pb-link-plugin__label {
  font-size: var(--pb-font-size-sm, 0.875rem);
}
.pb-link-plugin__url {
  font-size: 0.75rem;
  color: var(--pb-color-muted, #6c757d);
}
</style>
