<template>
  <pb-element
    v-if="editorMode"
    :id="id"
    :element="element"
    class="pb-global-section"
    :data-pb-global-ref="refKey"
    :data-pb-global-missing="found ? undefined : 'true'"
  >
    <div class="pb-global-section__bar" data-pb-chrome>
      <span class="pb-global-section__badge" data-test="pb-global-badge">
        {{ t('page-builder.global-sections.badge', { name }) }}
      </span>
      <template v-if="found">
        <button
          v-if="canEdit"
          type="button"
          class="pb-global-section__action"
          data-test="pb-global-edit"
          @click.stop="editor.edit(refKey)"
        >
          {{ t('page-builder.global-sections.edit') }}
        </button>
        <button
          v-if="canDetach"
          type="button"
          class="pb-global-section__action"
          data-test="pb-global-detach"
          @click.stop="editor.detach(element)"
        >
          {{ t('page-builder.global-sections.detach') }}
        </button>
      </template>
    </div>
    <div v-if="found" class="pb-global-section__content">
      <global-section-content :elements="elements" />
    </div>
    <p v-else class="pb-global-section__missing" data-test="pb-global-missing">
      {{ t('page-builder.global-sections.missing', { key: refKey }) }}
    </p>
  </pb-element>
  <global-section-content v-else :elements="elements" />
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from 'vue';
import PbElement from '../../components/PbElement.vue';
import GlobalSectionContent from './GlobalSectionContent.vue';
import { useEditorMode } from '../../composables/useEditorMode';
import { usePageBuilderI18n } from '../../composables/usePageBuilderI18n';
import {
  PB_GLOBAL_EDITOR_KEY,
  globalElements,
  referenceKey,
  useGlobalSectionMap,
  type IGlobalEditor
} from '../../composables/useGlobalSections';
import { globalNodesOf } from '../../utils/globalSections';
import type { IBaseSchemaElement } from '../../core/interfaces';

// One template for every render set: the reference draws no markup of its own on a public page, only the global's nodes.
export default defineComponent({
  name: 'PbGlobalSection',
  components: { PbElement, GlobalSectionContent },
  props: {
    id: { type: [String, Number], default: undefined },
    element: { type: Object as PropType<IBaseSchemaElement>, required: true }
  },
  setup() {
    const { t } = usePageBuilderI18n();

    return {
      t,
      editorMode: useEditorMode(),
      map: useGlobalSectionMap(),
      editor: inject<IGlobalEditor | null>(PB_GLOBAL_EDITOR_KEY, null)
    };
  },
  computed: {
    refKey(): string {
      return referenceKey(this.element) ?? '';
    },
    nodes(): unknown[] | null {
      return globalNodesOf(this.map(), this.refKey);
    },
    found(): boolean {
      return this.nodes !== null;
    },
    elements(): IBaseSchemaElement[] {
      return globalElements(this.element, this.nodes);
    },
    name(): string {
      return this.editor ? this.editor.nameOf(this.refKey) : this.refKey;
    },
    canEdit(): boolean {
      return !!this.editor?.canEdit();
    },
    canDetach(): boolean {
      return !!this.editor?.canDetach(this.element);
    }
  }
});
</script>
