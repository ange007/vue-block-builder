<template>
  <div class="pb-search-combobox" @focusout="onFocusOut">
    <input
      :id="inputId"
      ref="input"
      :value="query"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :class="controlClass"
      :name="field.key"
      :placeholder="field.placeholder || undefined"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="listboxId"
      :aria-activedescendant="activeId"
      :aria-required="field.required ? 'true' : undefined"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="describedby || undefined"
      @input="onInput"
      @keydown="onKeydown"
    />
    <ul v-show="open" :id="listboxId" role="listbox" class="pb-search-listbox" :aria-label="field.label">
      <li
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="option.value"
        role="option"
        :aria-selected="index === active ? 'true' : 'false'"
        :class="['pb-search-option', index === active ? 'pb-search-option--active' : '']"
        @mousedown.prevent
        @click="choose(option)"
      >
        {{ option.label }}
      </li>
      <li v-if="!options.length && !loading && searched" role="presentation" class="pb-search-empty">
        {{ t('page-builder.sections.search.no-results') }}
      </li>
    </ul>
    <!-- Read out by a screen reader as it changes: the list itself is not a live region. -->
    <span class="pb-search-sr" role="status" aria-live="polite">{{ status }}</span>
  </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { useSearchOptions } from '../../composables/useSearchOptions';
import { usePageBuilderI18n } from '../../composables/usePageBuilderI18n';
import type { ISearchField, ISearchOption } from '../../utils/searchForm';
import type { IBaseElement } from '../../core/interfaces';

/**
 * The autocomplete field of the search section: an ARIA 1.2 combobox with a listbox popup. Arrow keys move through
 * the options, Enter takes the highlighted one, Escape closes the list; the focus stays in the input.
 */
export default defineComponent({
  name: 'PbSearchAutocomplete',
  props: {
    element: { type: Object as PropType<IBaseElement>, required: true },
    field: { type: Object as PropType<ISearchField>, required: true },
    inputId: { type: String, required: true },
    describedby: { type: String, default: '' },
    invalid: { type: Boolean, default: false },
    controlClass: { type: String, default: '' }
  },
  emits: ['update'],
  setup(props) {
    const { t } = usePageBuilderI18n();
    const source = useSearchOptions(
      () => props.element,
      () => props.field
    );

    return { t, ...source };
  },
  data() {
    return {
      query: '',
      open: false,
      active: -1,
      searched: false,
      selected: null as ISearchOption | null
    };
  },
  computed: {
    listboxId(): string {
      return `${this.inputId}-list`;
    },
    activeId(): string | undefined {
      return this.open && this.active >= 0 ? this.optionId(this.active) : undefined;
    },
    status(): string {
      if (this.loading) {
        return this.t('page-builder.sections.search.loading');
      }

      if (!this.open || !this.searched) {
        return '';
      }

      return this.options.length
        ? this.t('page-builder.sections.search.results').replace('{count}', String(this.options.length))
        : this.t('page-builder.sections.search.no-results');
    },
    // With a source of options, only a chosen option is a value; with none the field is free text.
    hasSource(): boolean {
      return !!this.field.optionsUrl || this.field.options.length > 0;
    }
  },
  methods: {
    optionId(index: number): string {
      return `${this.listboxId}-${index}`;
    },
    report(): void {
      const chosen = this.selected;

      this.$emit(
        'update',
        chosen ? chosen.value : this.hasSource ? '' : this.query,
        chosen ? chosen.label : this.query
      );
    },
    onInput(event: Event): void {
      this.query = (event.target as HTMLInputElement).value;
      this.selected = null;
      this.open = true;
      this.active = -1;
      this.searched = true;
      this.search(this.query);
      this.report();
    },
    choose(option: ISearchOption): void {
      this.selected = option;
      this.query = option.label;
      this.open = false;
      this.active = -1;
      this.report();
      (this.$refs.input as HTMLInputElement | undefined)?.focus();
    },
    move(step: number): void {
      if (!this.open) {
        this.open = true;
        this.searched = true;
        this.search(this.query);
      }

      const count = this.options.length;

      if (count) {
        // From nothing highlighted, Up goes to the last option and Down to the first.
        this.active = this.active === -1 ? (step > 0 ? 0 : count - 1) : (this.active + step + count) % count;
      }
    },
    onKeydown(event: KeyboardEvent): void {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.move(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.move(-1);
      } else if (event.key === 'Enter' && this.open && this.active >= 0 && this.options[this.active]) {
        // Taking an option is not submitting the form.
        event.preventDefault();
        this.choose(this.options[this.active]);
      } else if (event.key === 'Escape' && this.open) {
        event.preventDefault();
        this.open = false;
        this.active = -1;
      }
    },
    onFocusOut(event: FocusEvent): void {
      if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
        this.open = false;
        this.active = -1;
      }
    }
  }
});
</script>
