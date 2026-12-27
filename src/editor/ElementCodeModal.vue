<template>
  <component
    :is="ui.modal"
    v-if="isShow"
    ref="code-modal"
    v-model="isShow"
    data-pb-scope="chrome"
    :title="t('page-builder.editor.code-modal-title')"
    :cancel-title="t('page-builder.editor.cancel')"
  >
    <component :is="ui.tabs">
      <component :is="ui.tab" key="schema" :title="t('page-builder.editor.code-modal-tab-schema')" :active="true">
        <code-mirror :read_only="true" :value="getElementSchema()" />
      </component>
      <component :is="ui.tab" key="html" :title="t('page-builder.editor.code-modal-tab-html')">
        <code-mirror :read_only="true" value="" />
      </component>
    </component>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { Codemirror as codemirror } from 'vue-codemirror';

import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';

export default defineComponent({
  name: 'PbElementCodeModal',

  components: { CodeMirror: codemirror },

  setup() {
    const ui = useUIAdapter().components;
    const { t } = usePageBuilderI18n();

    return { ui, t };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    currentElement() {
      return this.pageBuilderStore.selected?.element;
    },

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.codeModal.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showCodeModal();
        } else {
          this.pageBuilderStore.hideCodeModal();
        }
      }
    }
  },

  methods: {
    getElementSchema() {
      return this.currentElement?.toString() ?? '';
    }
  }
});
</script>

<style scoped></style>
