<template>
  <component
    :is="ui.modal"
    v-model="isShown"
    data-pb-scope="chrome"
    :title="title"
    :ok-title="okTitle"
    :cancel-title="cancelTitle"
    no-close-on-backdrop
    no-close-on-esc
    hide-header-close
    @ok="$emit('confirm')"
    @cancel="$emit('dismiss')"
  >
    <p>{{ body }}</p>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useUIAdapter } from '../composables/useUIAdapter';

export default defineComponent({
  name: 'PbHistoryRecoveryModal',

  props: {
    visible: {
      type: Boolean,
      default: false
    },
    type: {
      type: String as () => 'history' | 'draft' | null,
      default: null
    },
    ago: {
      type: String,
      default: ''
    },
    n: {
      type: Number,
      default: 0
    }
  },

  emits: ['update:visible', 'confirm', 'dismiss'],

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
        this.$emit('update:visible', value);
      }
    },
    title(): string {
      if (this.type === 'history') {
        return this.$t('page-builder.history.recovery-modal-history-title') as string;
      }

      if (this.type === 'draft') {
        return this.$t('page-builder.history.recovery-modal-draft-title') as string;
      }

      return '';
    },
    body(): string {
      if (this.type === 'history') {
        return this.$t('page-builder.history.recovery-modal-history-body', { n: this.n, ago: this.ago }) as string;
      }

      if (this.type === 'draft') {
        return this.$t('page-builder.history.recovery-modal-draft-body', { ago: this.ago }) as string;
      }

      return '';
    },
    okTitle(): string {
      if (this.type === 'history') {
        return this.$t('page-builder.history.recovery-modal-history-ok') as string;
      }

      if (this.type === 'draft') {
        return this.$t('page-builder.history.recovery-modal-draft-ok') as string;
      }

      return '';
    },
    cancelTitle(): string {
      if (this.type === 'history') {
        return this.$t('page-builder.history.recovery-modal-history-cancel') as string;
      }

      if (this.type === 'draft') {
        return this.$t('page-builder.history.recovery-modal-draft-cancel') as string;
      }

      return '';
    }
  }
});
</script>
