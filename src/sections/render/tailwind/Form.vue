<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div class="tw-max-w-xl tw-mx-auto">
          <div
            v-if="submitted"
            class="tw-rounded-lg tw-bg-green-50 tw-border tw-border-green-200 tw-text-green-800 tw-p-4"
            role="status"
          >
            {{ successMessage }}
          </div>
          <form v-else novalidate @submit.prevent="onSubmit">
            <div v-for="(field, idx) in fields" :key="idx" class="tw-mb-4">
              <label
                v-if="field.type !== 'checkbox'"
                :for="fieldId(idx)"
                class="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1"
              >
                {{ field.label }}
                <span v-if="field.required" class="tw-text-[var(--pb-color-danger,#dc2626)]">*</span>
              </label>
              <textarea
                v-if="field.type === 'textarea'"
                :id="fieldId(idx)"
                v-model="formData[idx]"
                class="tw-w-full tw-px-3 tw-py-2 tw-border tw-border-gray-300 tw-rounded-lg tw-outline-none focus:tw-ring-2 focus:tw-ring-[var(--pb-color-primary,#2563eb)]"
                :placeholder="field.placeholder || ''"
                :required="!!field.required"
                rows="4"
              ></textarea>
              <select
                v-else-if="field.type === 'select'"
                :id="fieldId(idx)"
                v-model="formData[idx]"
                class="tw-w-full tw-px-3 tw-py-2 tw-border tw-border-gray-300 tw-rounded-lg tw-bg-white tw-outline-none"
                :required="!!field.required"
              >
                <option value="" disabled>{{ field.placeholder || 'Choose...' }}</option>
                <option v-for="opt in parseOptions(field.options)" :key="opt" :value="opt">{{ opt }}</option>
              </select>
              <div v-else-if="field.type === 'checkbox'" class="tw-flex tw-items-center tw-gap-2">
                <input
                  :id="fieldId(idx)"
                  v-model="formData[idx]"
                  type="checkbox"
                  :required="!!field.required"
                  class="tw-rounded tw-border-gray-300"
                />
                <label :for="fieldId(idx)" class="tw-text-sm tw-font-medium tw-text-gray-700">
                  {{ field.label }}
                  <span v-if="field.required" class="tw-text-[var(--pb-color-danger,#dc2626)]">*</span>
                </label>
              </div>
              <input
                v-else
                :id="fieldId(idx)"
                v-model="formData[idx]"
                :type="field.type"
                class="tw-w-full tw-px-3 tw-py-2 tw-border tw-border-gray-300 tw-rounded-lg tw-outline-none focus:tw-ring-2 focus:tw-ring-[var(--pb-color-primary,#2563eb)]"
                :placeholder="field.placeholder || ''"
                :required="!!field.required"
              />
            </div>
            <div
              v-if="error"
              class="tw-rounded-lg tw-bg-red-50 tw-border tw-border-red-200 tw-text-red-700 tw-p-3 tw-mb-4 tw-text-sm"
              role="alert"
            >
              {{ error }}
            </div>
            <button
              type="submit"
              class="tw-px-6 tw-py-2 tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white tw-rounded-lg hover:tw-opacity-90 tw-font-medium tw-transition-colors"
              :disabled="submitting"
            >
              {{ submitting ? '...' : submitLabel }}
            </button>
          </form>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { submitForm, buildFormPayload, useFormSubmitHandler } from '../../../composables/useFormSubmit';

export default defineComponent({
  name: 'PbFormTailwind',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const size = computed(() => block.getData('main.size', 'boxed'));
    const fields = computed<any[]>(() => block.getData('main.fields', []));
    const submitLabel = computed(() => block.getData('main.submit-label', 'Send'));
    const actionType = computed(() => block.getData('main.action-type', 'none'));
    const actionUrl = computed(() => block.getData('main.action-url', ''));
    const successMessage = computed(() => block.getData('main.success-message', "Thank you! We'll be in touch."));

    const formData = ref<any[]>([]);
    const submitted = ref(false);
    const submitting = ref(false);
    const error = ref('');
    const submitHandler = useFormSubmitHandler();

    function fieldId(idx: number): string {
      return `pb-form-${props.id ?? 'form'}-field-${idx}`;
    }

    function parseOptions(raw: string | undefined): string[] {
      if (!raw) {
        return [];
      }

      return raw
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);
    }

    async function onSubmit() {
      error.value = '';
      submitting.value = true;
      try {
        // The host's onFormSubmit when it gave one; else the builtin webhook / mailto.
        await submitForm(
          buildFormPayload({
            blockId: props.element.getId(),
            actionType: actionType.value,
            actionUrl: actionUrl.value,
            fields: fields.value,
            formData: formData.value,
            fileData: undefined
          }),
          submitHandler
        );

        submitted.value = true;
        formData.value = [];
      } catch (e: any) {
        error.value = e?.message ?? 'Submission failed. Please try again.';
      } finally {
        submitting.value = false;
      }
    }

    return {
      ...block,
      size,
      fields,
      submitLabel,
      successMessage,
      formData,
      submitted,
      submitting,
      error,
      fieldId,
      parseOptions,
      onSubmit
    };
  }
});
</script>
