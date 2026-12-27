<template>
  <div :class="['pb-search', `pb-search--${variant}`]">
    <div class="pb-search__panel">
      <h2 v-if="title" :id="headingId" class="pb-search__title">{{ title }}</h2>
      <p v-if="subtitle" class="pb-search__subtitle">{{ subtitle }}</p>
      <form
        class="pb-search__form"
        role="search"
        novalidate
        :aria-labelledby="title ? headingId : undefined"
        @submit="onSubmit"
      >
        <div class="pb-search__fields">
          <div v-for="field in fields" :key="field.key" class="pb-search__field">
            <label :for="inputId(field)" :class="['pb-search__label', kitClasses.label]">
              {{ field.label || field.key }}
              <span v-if="field.required" aria-hidden="true"> *</span>
            </label>
            <search-select
              v-if="field.type === 'select'"
              :element="element"
              :field="field"
              :input-id="inputId(field)"
              :describedby="describedby(field)"
              :invalid="!!errors[field.key]"
              :control-class="`pb-search-control ${kitClasses.select}`"
              @update="(value, label) => setValue(field, value, label)"
            />
            <search-autocomplete
              v-else-if="field.type === 'autocomplete'"
              :element="element"
              :field="field"
              :input-id="inputId(field)"
              :describedby="describedby(field)"
              :invalid="!!errors[field.key]"
              :control-class="`pb-search-control ${kitClasses.control}`"
              @update="(value, label) => setValue(field, value, label)"
            />
            <component
              :is="pluginFor(field)"
              v-else-if="pluginFor(field)"
              :id="inputId(field)"
              :model-value="values[field.key] ?? ''"
              :name="field.key"
              :label="field.label"
              :placeholder="field.placeholder"
              :required="field.required"
              :error-message="errors[field.key] ?? ''"
              :aria-describedby="describedby(field) || undefined"
              @update:model-value="value => setValue(field, value)"
            />
            <input
              v-else
              :id="inputId(field)"
              type="text"
              :name="field.key"
              :class="`pb-search-control ${kitClasses.control}`"
              :value="values[field.key] ?? ''"
              :placeholder="field.placeholder || undefined"
              :aria-required="field.required ? 'true' : undefined"
              :aria-invalid="errors[field.key] ? 'true' : undefined"
              :aria-describedby="describedby(field) || undefined"
              @input="onTextInput(field, $event)"
            />
            <p v-if="errors[field.key]" :id="errorId(field)" class="pb-search__error" role="alert">
              {{ errors[field.key] }}
            </p>
          </div>
        </div>
        <button type="submit" :class="['pb-search__submit', kitClasses.button]">{{ submitLabel }}</button>
        <p v-if="trust" class="pb-search__trust">{{ trust }}</p>
      </form>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { useSearchForm } from '../../composables/useSearchForm';
import SearchAutocomplete from './SearchAutocomplete.vue';
import SearchSelect from './SearchSelect.vue';
import type { IBaseElement } from '../../core/interfaces';
import type { ISearchField } from '../../utils/searchForm';

const KITS = {
  native: {
    control: 'pb-form-control',
    select: 'pb-form-control',
    label: 'pb-form-label',
    button: 'pb-btn pb-btn--primary'
  },
  bootstrap: { control: 'form-control', select: 'form-select', label: 'form-label', button: 'btn btn-primary' },
  tailwind: {
    control: 'tw-w-full tw-px-4 tw-py-2 tw-border tw-rounded-lg',
    select: 'tw-w-full tw-px-4 tw-py-2 tw-border tw-rounded-lg',
    label: 'tw-block tw-mb-1 tw-text-sm tw-font-medium',
    button: 'tw-px-6 tw-py-2 tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white tw-rounded-lg hover:tw-opacity-90'
  }
} as const;

/**
 * The form of the `search` section, shared by the native, bootstrap and tailwind templates (they differ in the
 * wrapper and the control classes, `kit`; the form, the combobox and the error announcements are written once).
 * Server-rendered statically; options are asked for on the client only.
 */
export default defineComponent({
  name: 'PbSearchForm',
  components: { SearchAutocomplete, SearchSelect },
  props: {
    element: { type: Object as PropType<IBaseElement>, required: true },
    kit: { type: String as PropType<keyof typeof KITS>, default: 'native' }
  },
  setup(props) {
    return { ...useSearchForm(() => props.element) };
  },
  computed: {
    headingId(): string {
      return `pb-search-${this.element.getId()}-title`;
    },
    kitClasses(): (typeof KITS)[keyof typeof KITS] {
      return KITS[this.kit] ?? KITS.native;
    }
  },
  methods: {
    onTextInput(field: ISearchField, event: Event): void {
      this.setValue(field, (event.target as HTMLInputElement).value);
    },
    describedby(field: ISearchField): string {
      return this.errors[field.key] ? this.errorId(field) : '';
    }
  }
});
</script>
