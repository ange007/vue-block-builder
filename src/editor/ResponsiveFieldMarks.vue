<!--
    The page builder's own marks on an option field, drawn through the form library's host slots
    (#label-append and #after-field of <edit-form-inputs>; the library no longer draws them itself):

    - part="label": a dot after the label when the value is overridden on a smaller breakpoint;
    - part="after": an "Inherit" button under a field that overrides the larger breakpoint's value.

    The input objects carry `hasOverridesBelow` / `responsiveOverride` / `onInherit` (see
    src/core/element/overrides.ts).
-->
<template>
  <span
    v-if="part === 'label' && overriddenOn.length > 0"
    class="pb-override-badge"
    :title="`${$t('page-builder.responsive.override-tooltip')}: ${overriddenOn.join(', ')}`"
    >●</span
  >
  <button v-else-if="part === 'after' && canInherit" type="button" class="pb-inherit-btn" @click="input.onInherit()">
    ↺ {{ $t('page-builder.responsive.inherit') }}
  </button>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

export default defineComponent({
  name: 'PbResponsiveFieldMarks',

  props: {
    input: { type: Object as PropType<Record<string, any> | null>, default: null },
    part: { type: String as PropType<'label' | 'after'>, required: true }
  },

  computed: {
    overriddenOn(): string[] {
      const below = this.input?.hasOverridesBelow;

      return Array.isArray(below) ? below : [];
    },

    canInherit(): boolean {
      return !!this.input?.responsiveOverride && typeof this.input?.onInherit === 'function';
    }
  }
});
</script>

<style>
.pb-override-badge {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-left: 6px;
  border-radius: 50%;
  background: #f59e0b;
  font-size: 0;
  vertical-align: middle;
}

.pb-inherit-btn {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-top: 4px;
  padding: 1px 6px;
  border: 1px solid currentColor;
  border-radius: 4px;
  background: transparent;
  color: #3b82f6;
  font-size: 11px;
  cursor: pointer;
}
</style>
