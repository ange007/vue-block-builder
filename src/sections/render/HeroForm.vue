<template>
  <form
    class="pb-hero-form-card"
    novalidate
    :aria-busy="busy ? 'true' : undefined"
    :aria-label="t('page-builder.sections.hero.form.title')"
    @submit="onSubmit"
  >
    <div v-for="field in fields" :key="field.name" class="pb-hero-form-field">
      <input
        :id="inputId(field)"
        v-model="values[field.name]"
        :type="field.type"
        :name="field.name"
        :placeholder="label(field)"
        :aria-label="label(field)"
        :class="kitClasses.control"
        :autocomplete="field.name === 'name' ? 'name' : field.name === 'company' ? 'organization' : field.name"
        :aria-required="field.required ? 'true' : undefined"
        :aria-invalid="errors[field.name] ? 'true' : undefined"
        :aria-describedby="errors[field.name] ? errorId(field) : undefined"
      />
      <p v-if="errors[field.name]" :id="errorId(field)" class="pb-hero-form-error" role="alert">
        {{ errors[field.name] }}
      </p>
    </div>
    <button type="submit" :class="kitClasses.button" :disabled="busy">
      {{ busy ? t('page-builder.sections.hero.form.sending') : submitLabel }}
    </button>
    <p
      v-if="message"
      :class="['pb-hero-form-message', `pb-hero-form-message--${status}`]"
      :role="status === 'error' ? 'alert' : 'status'"
    >
      {{ message }}
    </p>
  </form>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { useHeroForm } from '../../composables/useHeroForm';
import type { IBaseElement } from '../../core/interfaces';

const KITS = {
  native: { control: 'pb-hero-form-input', button: 'pb-btn pb-btn--solid' },
  bootstrap: { control: 'form-control mb-2', button: 'btn btn-primary w-100' },
  tailwind: {
    control: 'tw-w-full tw-border tw-rounded-lg tw-px-4 tw-py-2 tw-mb-3',
    button:
      'tw-w-full tw-px-6 tw-py-2 tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white tw-rounded-lg hover:tw-opacity-90'
  }
} as const;

/**
 * The lead card of the "with form" hero, shared by the native, bootstrap and tailwind templates (they differ in the
 * control classes, `kit`). Submits through the host's `onFormSubmit`; see useHeroForm.
 */
export default defineComponent({
  name: 'PbHeroForm',
  props: {
    element: { type: Object as PropType<IBaseElement>, required: true },
    kit: { type: String as PropType<keyof typeof KITS>, default: 'native' }
  },
  setup(props) {
    return { ...useHeroForm(() => props.element) };
  },
  computed: {
    kitClasses(): (typeof KITS)[keyof typeof KITS] {
      return KITS[this.kit] ?? KITS.native;
    }
  }
});
</script>
