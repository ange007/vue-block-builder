<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-form-section', 'pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <component :is="ui.container" :fluid="size === 'full'">
        <div class="pb-row pb-justify-center">
          <div class="pb-col-md-8 pb-col-lg-6 pb-col-12">
            <div v-if="submitted" class="pb-form-success pb-alert pb-alert--success" role="status">
              {{ successMessage }}
            </div>
            <form v-else novalidate @submit.prevent="onSubmit">
              <!-- The filter is a computed, not a `v-if` on the `v-for` element: Vue 3 runs `v-if` first, with the
                   loop variable undefined. The computed keeps the original index. -->

              <div v-for="[field, idx] in visibleFieldEntries" :key="idx" class="pb-form-group pb-mb-3">
                <label
                  v-if="field.type !== 'checkbox' && field.type !== 'hidden' && field.type !== 'iframe'"
                  class="pb-form-label"
                  :for="fieldId(idx)"
                >
                  {{ field.label }}
                  <span v-if="field.required" class="pb-text-danger">*</span>
                </label>

                <textarea
                  v-if="field.type === 'textarea'"
                  :id="fieldId(idx)"
                  v-model="formData[idx]"
                  class="pb-form-control"
                  :placeholder="field.placeholder || ''"
                  :required="!!field.required"
                  rows="4"
                ></textarea>

                <select
                  v-else-if="field.type === 'select'"
                  :id="fieldId(idx)"
                  v-model="formData[idx]"
                  class="pb-form-control"
                  :required="!!field.required"
                >
                  <option value="" disabled>{{ field.placeholder || 'Choose...' }}</option>
                  <option v-for="opt in parseOptions(field.options)" :key="opt" :value="opt">
                    {{ opt }}
                  </option>
                </select>

                <div v-else-if="field.type === 'checkbox'" class="pb-form-check">
                  <input
                    :id="fieldId(idx)"
                    v-model="formData[idx]"
                    type="checkbox"
                    class="pb-form-check-input"
                    :required="!!field.required"
                  />
                  <label class="pb-form-check-label" :for="fieldId(idx)">
                    {{ field.label }}
                    <span v-if="field.required" class="pb-text-danger">*</span>
                  </label>
                </div>

                <input
                  v-else-if="field.type === 'file' || field.type === 'image'"
                  :id="fieldId(idx)"
                  type="file"
                  class="pb-form-control"
                  :accept="field.accept || (field.type === 'image' ? 'image/*' : '*/*')"
                  :required="!!field.required"
                  @change="onFileChange(idx, $event)"
                />

                <input v-else-if="field.type === 'hidden'" v-model="formData[idx]" type="hidden" />

                <pb-gated-iframe
                  v-else-if="field.type === 'iframe'"
                  category="embeds"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                  :src="safeUrl(field.src)"
                  class="pb-form-iframe"
                  style="width: 100%; min-height: 280px; border: 0"
                ></pb-gated-iframe>

                <input
                  v-else
                  :id="fieldId(idx)"
                  v-model="formData[idx]"
                  :type="field.type"
                  class="pb-form-control"
                  :placeholder="field.placeholder || ''"
                  :required="!!field.required"
                />
              </div>

              <div v-if="error" class="pb-alert pb-alert--danger pb-mb-3" role="alert">{{ error }}</div>

              <div class="pb-form-actions">
                <button
                  v-if="multiStep && currentStep > 0"
                  type="button"
                  class="pb-btn pb-btn--secondary"
                  @click="currentStep--"
                >
                  Back
                </button>
                <button
                  v-if="multiStep && currentStep < lastStep"
                  type="button"
                  class="pb-btn pb-btn--primary"
                  @click="currentStep++"
                >
                  Next
                </button>
                <button v-else type="submit" class="pb-btn pb-btn--primary" :disabled="submitting">
                  {{ submitting ? '...' : submitLabel }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { submitForm, buildFormPayload, useFormSubmitHandler } from '../../../composables/useFormSubmit';
import PbGatedIframe from '../../../components/PbGatedIframe.vue';

export default defineComponent({
  name: 'PbFormNative',
  components: { PbGatedIframe },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const size = computed(() => block.getData('main.size', 'boxed'));
    const fields = computed<any[]>(() => block.getData('main.fields', []));
    const submitLabel = computed(() => block.getData('main.submit-label', 'Send'));
    const actionType = computed(() => block.getData('main.action-type', 'none'));
    const actionUrl = computed(() => block.getData('main.action-url', ''));
    const successMessage = computed(() => block.getData('main.success-message', "Thank you! We'll be in touch."));
    const multiStep = computed(() => !!block.getData('main.multi-step', false));

    const formData = ref<any[]>([]);
    const fileData = ref<Record<number, File | null>>({});
    const submitted = ref(false);
    const submitting = ref(false);
    const error = ref('');
    const submitHandler = useFormSubmitHandler();
    const currentStep = ref(0);

    // Conditional visibility: each field can declare `show-if-key` + `show-if-equals`.
    // Field hides when the referenced field's value !== expected.
    const visibleFields = computed<boolean[]>(() => {
      return fields.value.map((f: any) => {
        const ifKey = f['show-if-key'];
        const ifEquals = f['show-if-equals'];

        if (!ifKey) {
          return true;
        }

        const refIdx = fields.value.findIndex((other: any) => other.label === ifKey || other.key === ifKey);

        if (refIdx < 0) {
          return true;
        }

        const actual = formData.value[refIdx];

        return String(actual ?? '') === String(ifEquals ?? '');
      });
    });

    // The fields the loop draws, each with its ORIGINAL index: `formData` and `fileData` are
    // indexed by position in `fields`, so a hidden field must not shift the ones after it.
    const visibleFieldEntries = computed<[any, number][]>(() => {
      const entries: [any, number][] = [];

      fields.value.forEach((field: any, idx: number) => {
        if (visibleFields.value[idx] && (!multiStep.value || (field.step ?? 0) === currentStep.value)) {
          entries.push([field, idx]);
        }
      });

      return entries;
    });

    const lastStep = computed<number>(() => {
      let max = 0;

      for (const f of fields.value) {
        const s = Number(f.step ?? 0);

        if (s > max) {
          max = s;
        }
      }

      return max;
    });

    function onFileChange(idx: number, ev: Event): void {
      const target = ev.target as HTMLInputElement;
      const file = target.files?.[0] ?? null;

      fileData.value[idx] = file;
      formData.value[idx] = file?.name ?? '';
    }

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
            fileData: fileData.value
          }),
          submitHandler
        );

        submitted.value = true;
        formData.value = [];
        fileData.value = {};
        currentStep.value = 0;
      } catch (e: any) {
        error.value = e?.message ?? 'Submission failed. Please try again.';
      } finally {
        submitting.value = false;
      }
    }

    return {
      visibleFieldEntries,
      ui,
      size,
      fields,
      submitLabel,
      successMessage,
      formData,
      submitted,
      submitting,
      error,
      multiStep,
      currentStep,
      lastStep,
      visibleFields,
      fieldId,
      parseOptions,
      onSubmit,
      onFileChange,
      ...block
    };
  }
});
</script>
