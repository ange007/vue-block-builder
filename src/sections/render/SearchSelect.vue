<template>
  <select
    :id="inputId"
    :name="field.key"
    :class="controlClass"
    :aria-required="field.required ? 'true' : undefined"
    :aria-invalid="invalid ? 'true' : undefined"
    :aria-describedby="describedby || undefined"
    @change="onChange"
  >
    <option value="" :selected="!chosen">{{ field.placeholder }}</option>
    <option v-for="option in options" :key="option.value" :value="option.value" :selected="option.value === chosen">
      {{ option.label }}
    </option>
  </select>
</template>

<script lang="ts">
import { defineComponent, onMounted, type PropType } from 'vue';
import { useSearchOptions } from '../../composables/useSearchOptions';
import type { ISearchField } from '../../utils/searchForm';
import type { IBaseElement } from '../../core/interfaces';

/** The select field of the search section: static options, or the options an endpoint gives (asked for on the client, once). */
export default defineComponent({
  name: 'PbSearchSelect',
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
    const source = useSearchOptions(
      () => props.element,
      () => props.field
    );

    onMounted(() => source.load());

    return { ...source };
  },
  data() {
    return { chosen: '' };
  },
  methods: {
    onChange(event: Event): void {
      const value = (event.target as HTMLSelectElement).value;

      this.chosen = value;
      this.$emit('update', value, this.options.find(option => option.value === value)?.label ?? value);
    }
  }
});
</script>
