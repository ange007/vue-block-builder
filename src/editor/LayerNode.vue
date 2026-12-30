<template>
  <li class="pb-layer-node">
    <div
      tabindex="0"
      :class="['pb-layer-node__row', { 'is-selected': isSelected, 'is-multi-selected': isMultiSelected }]"
      :style="{ paddingLeft: depth * 12 + 8 + 'px' }"
      @click.stop="onSelect($event)"
      @keydown.enter.self.stop="onSelect($event)"
      @keydown.space.self.prevent.stop="onSelect($event)"
    >
      <button
        v-if="hasChildren"
        type="button"
        class="pb-layer-node__toggle"
        :aria-expanded="expanded"
        :aria-label="`${$t(expanded ? 'page-builder.editor.collapse' : 'page-builder.editor.expand')} ${displayName}`"
        @click.stop="toggleExpanded"
      >
        <component :is="ui.icon" :icon="expanded ? 'chevron-down' : 'chevron-right'" />
      </button>
      <span v-else class="pb-layer-node__toggle pb-layer-node__toggle--placeholder"></span>
      <component :is="ui.icon" :icon="node.icon" class="pb-layer-node__icon" />
      <input
        v-if="renaming"
        ref="renameInput"
        v-model="renameDraft"
        type="text"
        class="pb-layer-node__rename-input"
        maxlength="64"
        :placeholder="node.title"
        @click.stop
        @keydown.enter.prevent="commitRename"
        @keydown.esc.prevent="cancelRename"
        @blur="commitRename"
      />
      <span
        v-else
        class="pb-layer-node__label"
        :class="{ 'pb-layer-node__label--custom': hasCustomName }"
        :title="$t('page-builder.layers.rename.tooltip') || 'Double-click to rename'"
        @dblclick.stop="startRename"
      >
        {{ displayName }}<span v-if="node.role" class="pb-layer-node__role">[{{ node.role }}]</span>
      </span>
      <div class="pb-layer-node__actions" @click.stop>
        <button
          v-if="canOpenInsertModal"
          type="button"
          class="pb-layer-node__action pb-layer-node__action--add"
          :title="$t('page-builder.editor.insert-element')"
          :aria-label="$t('page-builder.editor.insert-element')"
          @click.stop="onAddChild"
        >
          <component :is="ui.icon" icon="plus" />
        </button>
        <button
          v-if="canDuplicate"
          type="button"
          class="pb-layer-node__action"
          :title="$t('page-builder.editor.duplicate') || 'Duplicate'"
          :aria-label="$t('page-builder.editor.duplicate') || 'Duplicate'"
          @click.stop="onDuplicate"
        >
          <component :is="ui.icon" icon="files" />
        </button>
        <button
          v-if="canRemove"
          type="button"
          class="pb-layer-node__action pb-layer-node__action--danger"
          :title="$t('page-builder.editor.delete') || 'Delete'"
          :aria-label="$t('page-builder.editor.delete') || 'Delete'"
          @click.stop="onRemove"
        >
          <component :is="ui.icon" icon="trash" />
        </button>
      </div>
    </div>
    <pb-draggable
      v-if="hasChildren && expanded"
      :model-value="node.children"
      item-key="id"
      tag="ul"
      class="pb-layer-node__children"
      handle=".pb-layer-node__row"
      filter=".pb-layer-node__rename-input,.pb-layer-node__action,.pb-layer-node__toggle"
      :prevent-on-filter="false"
      ghost-class="pb-layer-drag-ghost"
      chosen-class="pb-layer-drag-chosen"
      :animation="160"
      @start="pageBuilderStore.setDragging(true)"
      @end="onChildrenEnd"
    >
      <template #default="{ element: child }">
        <pb-layer-node :key="child.id" :node="child" :depth="depth + 1" />
      </template>
    </pb-draggable>
  </li>
</template>

<script lang="ts">
import { defineComponent, ref, computed, markRaw, inject, nextTick } from 'vue';
import { mapStores } from 'pinia';
import PbDraggable from '../components/PbDraggable.vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useElementActions } from '../composables/useElementActions';

const EXPANDED_STORAGE_KEY = 'pb-layers-expanded';

function readExpandedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(EXPANDED_STORAGE_KEY);

    if (!raw) {
      return new Set();
    }

    const arr = JSON.parse(raw);

    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function writeExpandedSet(set: Set<string>): void {
  try {
    window.localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

export default defineComponent({
  name: 'PbLayerNode',
  components: { PbDraggable },
  props: {
    node: { type: Object, required: true },
    depth: { type: Number, default: 0 }
  },
  setup(props) {
    const ui = useUIAdapter().components;
    const stored = typeof window !== 'undefined' ? readExpandedSet() : new Set<string>();
    // Persisted state overrides the default (depth < 1 expanded).
    const initial = stored.has(props.node.id) ? true : stored.has(`!${props.node.id}`) ? false : props.depth < 1;
    const expanded = ref(initial);
    const hasChildren = computed(() => Array.isArray(props.node.children) && props.node.children.length > 0);
    // Fallback root structure for elements without a parent (root sections).
    const getRootStructure = inject<() => any>('pbPageStructure', () => null);
    const renaming = ref(false);
    const renameDraft = ref('');

    return { ui, expanded, hasChildren, getRootStructure, renaming, renameDraft };
  },
  computed: {
    ...mapStores(usePageBuilderStore),
    isSelected(): boolean {
      return (this as any).pageBuilderStore.selected?.id === (this as any).node.id;
    },
    isMultiSelected(): boolean {
      const multi = (this as any).pageBuilderStore.multiSelected as Array<{ id: any }>;

      return multi.some(e => e.id === (this as any).node.id);
    },
    customName(): string {
      const el = (this as any).node?.element;

      return el?.getMetaField?.('name') ?? '';
    },
    hasCustomName(): boolean {
      return ((this as any).customName as string).trim().length > 0;
    },
    displayName(): string {
      const custom = ((this as any).customName as string).trim();

      return custom || (this as any).node.title;
    },
    canRemove(): boolean {
      const el = (this as any).node?.element;
      const parent = el?.getParent?.();

      if (el && !(this as any).pageBuilderStore.can('remove', el)) {
        return false;
      }

      if (!parent) {
        return true;
      }

      if (typeof parent.allowsManualChildInsertion === 'function' && parent.allowsManualChildInsertion() === false) {
        // Locked composed parent (Hero/Cta/Card): fixed role children stay
        // locked, free-slot children (no fixed section role) stay mutable.
        return typeof el?.isFreeSlotChild === 'function' ? el.isFreeSlotChild() : false;
      }

      return true;
    },
    canDuplicate(): boolean {
      const el = (this as any).node?.element;

      return (this as any).canRemove && (this as any).pageBuilderStore.can('insert', el?.getParent?.() ?? null);
    },
    canOpenInsertModal(): boolean {
      const el = (this as any).node?.element;

      if (!el || !(this as any).pageBuilderStore.can('insert', el)) {
        return false;
      }

      if (typeof el.getFreeContentSlots === 'function' && el.getFreeContentSlots().length > 0) {
        return true;
      }

      return typeof el.allowsManualChildInsertion !== 'function' || el.allowsManualChildInsertion() !== false;
    }
  },
  methods: {
    toggleExpanded() {
      (this as any).expanded = !(this as any).expanded;
      if (typeof window === 'undefined') {
        return;
      }

      const set = readExpandedSet();
      const id = (this as any).node.id;

      // A leading "!" marks an explicitly collapsed node, so the default-expand of shallow nodes can be overridden.
      set.delete(id);
      set.delete(`!${id}`);
      const isShallowDefaultExpand = (this as any).depth < 1;

      if ((this as any).expanded && !isShallowDefaultExpand) {
        set.add(id);
      }

      if (!(this as any).expanded && isShallowDefaultExpand) {
        set.add(`!${id}`);
      }

      writeExpandedSet(set);
    },
    selectThis() {
      const el = (this as any).node.element;

      (this as any).pageBuilderStore.$patch({
        isSelected: true,
        selected: {
          id: (this as any).node.id,
          element: markRaw(el),
          vue: null
        }
      });
    },
    onSelect(event?: MouseEvent | KeyboardEvent) {
      const self = this as any;

      if (event && (event.ctrlKey || event.metaKey)) {
        self.pageBuilderStore.toggleMultiSelected({ id: self.node.id, element: self.node.element });
        // Keep `selected` on the last-clicked node so single-target actions still have a target
        // during a multi-selection.
        self.selectThis();

        return;
      }

      self.pageBuilderStore.clearMultiSelected();
      self.selectThis();
    },
    onAddChild() {
      const self = this as any;

      self.selectThis();
      self.pageBuilderStore.showAddModal(['elements'], { atRoot: false });
    },
    onRemove() {
      (this as any).selectThis();
      const actions = useElementActions((this as any).$t.bind(this), (this as any).getRootStructure);

      actions.remove();
    },
    onDuplicate() {
      (this as any).selectThis();
      const actions = useElementActions((this as any).$t.bind(this), (this as any).getRootStructure);

      actions.duplicate();
    },
    startRename() {
      const self = this as any;

      if (!self.pageBuilderStore.can('update', self.node?.element)) {
        return;
      }

      self.renameDraft = self.customName ?? '';
      self.renaming = true;
      nextTick(() => {
        const input = self.$refs.renameInput as HTMLInputElement | undefined;

        input?.focus();
        input?.select();
      });
    },
    commitRename() {
      const self = this as any;

      if (!self.renaming) {
        return;
      }

      const next = (self.renameDraft || '').trim().slice(0, 64);
      const el = self.node?.element;
      const prev = el?.getMetaField?.('name') ?? '';

      self.renaming = false;
      self.renameDraft = '';
      if (!el || prev === next) {
        return;
      }

      el.setMetaField('name', next || undefined);
      self.pageBuilderStore.commitHistory('content');
    },
    cancelRename() {
      const self = this as any;

      self.renaming = false;
      self.renameDraft = '';
    },
    onChildrenEnd(evt: { oldIndex: number; newIndex: number; from: HTMLElement; to: HTMLElement }) {
      (this as any).pageBuilderStore.setDragging(false);

      // Only same-parent reorder.
      if (evt.from !== evt.to) {
        return;
      }

      if (evt.oldIndex === evt.newIndex || evt.oldIndex == null || evt.newIndex == null) {
        return;
      }

      const self = this as any;
      const items = self.node?.element?.getItems?.();

      if (!items || typeof items.list !== 'function' || typeof items.reorder !== 'function') {
        return;
      }

      const list = items.list();

      if (!list.length || evt.oldIndex >= list.length || evt.newIndex >= list.length) {
        return;
      }

      const ids = list.map((el: any) => el.getId());
      const [moved] = ids.splice(evt.oldIndex, 1);

      ids.splice(evt.newIndex, 0, moved);
      items.reorder(ids);
      self.pageBuilderStore.commitHistory('structural');
    }
  }
});
</script>

<style scoped lang="scss">
.pb-layer-node {
  list-style: none;
}
.pb-layer-node__row {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-xs, 0.25rem);
  padding: 4px 8px;
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.75rem);
  user-select: none;

  &:hover {
    background: rgba(13, 110, 253, 0.08);
  }
  &.is-selected {
    background: rgba(13, 110, 253, 0.16);
    color: var(--pb-color-primary, #0d6efd);
  }
  &.is-multi-selected {
    background: rgba(13, 110, 253, 0.1);
    box-shadow: inset 2px 0 0 var(--pb-color-primary, #0d6efd);
  }

  &:focus-visible {
    outline: 2px solid var(--pb-color-primary, #0d6efd);
    outline-offset: -2px;
  }

  &:hover .pb-layer-node__actions,
  &:focus-within .pb-layer-node__actions,
  &.is-selected .pb-layer-node__actions {
    opacity: 1;
  }
}
.pb-layer-node__toggle {
  background: none;
  border: 0;
  cursor: pointer;
  color: var(--pb-color-muted, #6c757d);
  padding: 0;
  display: inline-flex;
  align-items: center;
  width: 14px;
}
.pb-layer-node__toggle--placeholder {
  width: 14px;
}
.pb-layer-node__icon {
  color: var(--pb-color-muted, #6c757d);
}
.pb-layer-node__label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &--custom {
    font-weight: 500;
  }
}
.pb-layer-node__rename-input {
  flex: 1;
  min-width: 0;
  padding: 1px 4px;
  border: 1px solid var(--pb-color-primary, #0d6efd);
  border-radius: 3px;
  background: var(--pb-color-bg, #fff);
  color: var(--pb-color-fg, #212529);
  font: inherit;
  outline: none;
}
.pb-layer-node__role {
  font-size: 0.7rem;
  color: var(--pb-color-muted, #6c757d);
  margin-left: 4px;
}
.pb-layer-node__actions {
  display: inline-flex;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.12s ease;
  flex-shrink: 0;
  margin-left: auto;
}
.pb-layer-node__action {
  background: none;
  border: 0;
  cursor: pointer;
  color: var(--pb-color-muted, #6c757d);
  padding: 2px 4px;
  border-radius: 3px;
  display: inline-flex;
  align-items: center;
  font-size: 0.7rem;

  &:hover {
    background: rgba(0, 0, 0, 0.06);
    color: var(--pb-color-fg, #212529);
  }
  &--danger:hover {
    background: rgba(220, 53, 69, 0.12);
    color: #dc3545;
  }
}
.pb-layer-node__children {
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
