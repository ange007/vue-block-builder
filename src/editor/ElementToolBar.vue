<template>
  <div v-if="pageBuilderStore.isSelected" class="pb-toolbar-content">
    <component :is="ui.buttonGroup" size="sm">
      <component
        :is="ui.button"
        :title="$t('Select Parent')"
        :aria-label="$t('Select Parent')"
        @click.stop="actions.selectParent()"
      >
        <component :is="ui.icon" icon="arrow-bar-up" size="6" />
      </component>
      <component
        :is="ui.button"
        v-if="actions.canInsert()"
        :title="$t('Insert new Element')"
        :aria-label="$t('Insert new Element')"
        @click.stop="actions.insert()"
      >
        <component :is="ui.icon" icon="plus" size="6" />
      </component>
      <component
        :is="ui.button"
        :title="$t('Show Schema/Code')"
        :aria-label="$t('Show Schema/Code')"
        @click.stop="actions.showCode()"
      >
        <component :is="ui.icon" icon="code" size="6" />
      </component>
      <component
        :is="ui.button"
        v-if="canSaveAsGlobal"
        :title="$t('page-builder.global-sections.save-action')"
        :aria-label="$t('page-builder.global-sections.save-action')"
        data-test="pb-save-as-global"
        @click.stop="globals.requestSave(pageBuilderStore.selected.element)"
      >
        <component :is="ui.icon" icon="globe2" size="6" />
      </component>
    </component>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useElementActions } from '../composables/useElementActions';
import { SchemaElementList } from '../core/SchemaParser';
import { useGlobalSectionsEditor } from './useGlobalSectionsEditor';

export default defineComponent({
  name: 'PbElementToolbar',

  props: {
    pageStructure: {
      type: SchemaElementList
    }
  },

  emits: ['update:page-structure'],

  setup(props) {
    const ui = useUIAdapter().components;
    const actions = useElementActions(
      (k: string) => k,
      () => props.pageStructure
    );

    return { ui, actions, globals: useGlobalSectionsEditor() };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    /** "Save as global section": a top-level section, and the host stores globals. */
    canSaveAsGlobal(): boolean {
      return !!this.globals && this.globals.canSave(this.pageBuilderStore.selected?.element);
    }
  }
});
</script>

<style scoped lang="scss">
.pb-toolbar-content {
  display: inline-flex;
  align-items: center;
  gap: var(--pb-spacing-xs, 0.25rem);
}
</style>
