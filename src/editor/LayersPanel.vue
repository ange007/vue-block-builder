<template>
  <aside v-if="store.layersPanel.isShow" class="pb-layers-panel">
    <header class="pb-layers-panel__header">
      <strong>{{ t('page-builder.toolbar.layers') }}</strong>
      <button
        type="button"
        class="pb-layers-panel__close"
        :title="t('page-builder.editor.close')"
        :aria-label="t('page-builder.editor.close')"
        @click.stop="store.toggleLayersPanel()"
      >
        <component :is="ui.icon" icon="x" />
      </button>
    </header>
    <div v-if="store.multiSelected.length > 0" class="pb-layers-panel__bulk-bar">
      <span>{{ store.multiSelected.length }} {{ t('page-builder.layers.multi-select.selected') }}</span>
      <button
        type="button"
        class="pb-layers-panel__bulk-action pb-layers-panel__bulk-action--danger"
        @click.stop="deleteMultiSelected"
      >
        <component :is="ui.icon" icon="trash" />
        {{ t('page-builder.layers.multi-select.delete') }}
      </button>
      <button type="button" class="pb-layers-panel__bulk-action" @click.stop="store.clearMultiSelected()">
        {{ t('page-builder.layers.multi-select.clear') }}
      </button>
    </div>
    <pb-draggable
      :model-value="nodes"
      item-key="id"
      tag="ul"
      class="pb-layers-panel__tree"
      handle=".pb-layer-node__row"
      filter=".pb-layer-node__rename-input,.pb-layer-node__action,.pb-layer-node__toggle"
      :prevent-on-filter="false"
      ghost-class="pb-layer-drag-ghost"
      chosen-class="pb-layer-drag-chosen"
      :animation="160"
      @start="store.setDragging(true)"
      @end="onRootEnd"
    >
      <template #default="{ element: node }">
        <pb-layer-node :key="node.id" :node="node" :depth="0" />
      </template>
    </pb-draggable>
  </aside>
</template>

<script lang="ts">
import { defineComponent, computed, provide } from 'vue';
import PbDraggable from '../components/PbDraggable.vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { walkTree } from '../core/treeUtils';
import { isBrowser } from '../core/ssr';
import LayerNode from './LayerNode.vue';

export default defineComponent({
  name: 'PbLayersPanel',
  components: { 'pb-layer-node': LayerNode, PbDraggable },
  props: {
    pageStructure: { type: Object, default: null }
  },
  setup(props) {
    const ui = useUIAdapter().components;
    const store = usePageBuilderStore();
    const { t } = usePageBuilderI18n();

    // Lets descendant LayerNodes resolve parentless (root section) operations.
    provide('pbPageStructure', () => props.pageStructure);

    const nodes = computed(() => {
      const out: any[] = [];
      const list = props.pageStructure?.list?.() ?? [];

      for (const item of list) {
        out.push(buildNode(item));
      }

      return out;
    });

    function buildNode(el: any): any {
      const children: any[] = [];
      const items = el.getItems?.();
      const arr = items?.list?.() ?? [];

      for (const c of arr) {
        children.push(buildNode(c));
      }

      return {
        id: el.getId(),
        title: (el.constructor as any).getTitle?.() ?? el.getIdentifier(),
        identifier: el.getIdentifier(),
        icon: (el.constructor as any).getIcon?.() ?? 'box',
        role: el.getProp?.('role'),
        element: el,
        children
      };
    }

    function onRootEnd(evt: { oldIndex: number; newIndex: number; from: HTMLElement; to: HTMLElement }) {
      store.setDragging(false);

      // Only same-list reorder: schemas differ across section types, so cross-list moves are skipped.
      if (evt.from !== evt.to) {
        return;
      }

      if (evt.oldIndex === evt.newIndex || evt.oldIndex == null || evt.newIndex == null) {
        return;
      }

      const list = props.pageStructure?.list?.() ?? [];

      if (!list.length) {
        return;
      }

      if (!store.can('move', list[evt.oldIndex])) {
        return;
      }

      const ids = list.map((el: any) => el.getId());

      if (evt.oldIndex >= ids.length || evt.newIndex >= ids.length) {
        return;
      }

      const [moved] = ids.splice(evt.oldIndex, 1);

      ids.splice(evt.newIndex, 0, moved);
      props.pageStructure.reorder(ids);
      store.commitHistory('structural');
    }

    function deleteMultiSelected(): void {
      if (!isBrowser || store.multiSelected.length === 0) {
        return;
      }

      const removable = store.multiSelected.filter((entry: any) => store.can('remove', entry.element));
      const count = removable.length;

      if (count === 0) {
        return;
      }

      for (const entry of removable) {
        const el = entry.element;
        const parentStructure = el?.getParent?.()?.getItems?.() ?? props.pageStructure;

        parentStructure?.removeById?.(entry.id);
      }

      store.unselectedElement();
      store.commitHistory('structural');

      const removedItems = String(t('page-builder.notice.removed-items', { count }));

      // The bundled fallback translator (and a host without a `page-builder.*` namespace) drops the
      // arguments, so the template comes back with `{count}` still in it: patch the token in place.
      store.showNotice({
        message: removedItems.includes('{count}') ? removedItems.replace('{count}', String(count)) : removedItems,
        undoAction: () => store.undo(),
        duration: 6000
      });
    }

    return { ui, store, t, nodes, onRootEnd, deleteMultiSelected };
  }
});
</script>

<style scoped lang="scss">
.pb-layers-panel {
  width: 260px;
  flex-shrink: 0;
  background: var(--pb-color-bg, #fff);
  border-right: 1px solid var(--pb-color-border, #e5e7eb);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
}
.pb-layers-panel__header {
  display: flex;
  align-items: center;
  padding: var(--pb-spacing-md, 0.5rem) var(--pb-spacing-lg, 1rem);
  border-bottom: 1px solid var(--pb-color-border, #e5e7eb);

  strong {
    flex: 1;
    font-size: var(--pb-font-size-md, 0.875rem);
  }
}
.pb-layers-panel__close {
  background: none;
  border: 0;
  cursor: pointer;
  color: var(--pb-color-muted, #6c757d);
  padding: var(--pb-spacing-xs, 0.25rem);
  &:hover {
    color: var(--pb-color-fg, #212529);
  }
}
.pb-layers-panel__bulk-bar {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-sm, 0.375rem);
  padding: var(--pb-spacing-sm, 0.375rem) var(--pb-spacing-lg, 1rem);
  background: rgba(13, 110, 253, 0.08);
  border-bottom: 1px solid var(--pb-color-border, #e5e7eb);
  font-size: var(--pb-font-size-sm, 0.75rem);

  span {
    flex: 1;
  }
}
.pb-layers-panel__bulk-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: 1px solid var(--pb-color-border, #e5e7eb);
  border-radius: 4px;
  cursor: pointer;
  padding: 2px 8px;
  color: var(--pb-color-fg, #212529);
  font-size: var(--pb-font-size-sm, 0.75rem);

  &:hover {
    background: rgba(0, 0, 0, 0.06);
  }
  &--danger {
    color: #dc3545;
    border-color: rgba(220, 53, 69, 0.4);
  }
  &--danger:hover {
    background: rgba(220, 53, 69, 0.12);
  }
}
.pb-layers-panel__tree {
  list-style: none;
  margin: 0;
  padding: var(--pb-spacing-sm, 0.375rem) 0;
  overflow-y: auto;
  flex: 1;
}
</style>
