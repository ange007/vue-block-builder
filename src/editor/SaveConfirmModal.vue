<template>
  <component
    :is="ui.modal"
    v-model="isShown"
    data-pb-scope="chrome"
    :title="$t('page-builder.editor.unreadable-blocks-confirm-title')"
    :ok-title="$t('page-builder.editor.unreadable-blocks-confirm-ok')"
    :cancel-title="$t('page-builder.editor.unreadable-blocks-confirm-cancel')"
    no-close-on-backdrop
    no-close-on-esc
    hide-header-close
    @ok="$emit('confirm')"
    @cancel="$emit('dismiss')"
  >
    <p data-test="pb-save-confirm-message">{{ message }}</p>
  </component>
</template>

<script lang="ts">
// The question the save flow asks before saving a page with blocks this build cannot read
// (src/views/editor/save.ts). The adapter's modal replaces `window.confirm`: it can be styled and
// it does not block the page. A save waits for the answer, so every way of closing the modal
// answers: OK confirms, Cancel or any other close dismisses (the parent ignores a second answer).
import { defineComponent } from 'vue';
import { useUIAdapter } from '../composables/useUIAdapter';

export default defineComponent({
  name: 'PbSaveConfirmModal',

  props: {
    visible: {
      type: Boolean,
      default: false
    },
    message: {
      type: String,
      default: ''
    }
  },

  emits: ['confirm', 'dismiss'],

  setup() {
    const ui = useUIAdapter().components;

    return { ui };
  },

  computed: {
    isShown: {
      get(): boolean {
        return this.visible;
      },
      set(value: boolean) {
        if (!value && this.visible) {
          this.$emit('dismiss');
        }
      }
    }
  }
});
</script>
