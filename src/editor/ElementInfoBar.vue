<template>
  <!-- Anchored to the selected element only, so the chip's footprint stays stable; hover is shown by
       the element's dashed outline. -->
  <teleport
    v-if="anchorElement && isSelectedHere && !pageBuilderStore.isDragging"
    :key="anchorElement.id"
    :to="anchorSelector"
  >
    <div ref="toolbar" :class="['pb-element-tools', toolbarPositionClass]" :style="positionStyle" dir="ltr">
      <div v-if="anchorComponent" class="pb-element-tools-header">
        {{ anchorComponent.getTitle() }}
      </div>
      <component :is="ui.buttonGroup" class="pb-base-element-tools-buttons" size="sm">
        <component
          :is="ui.button"
          v-if="actions.isMovable()"
          class="pb-move-element"
          :title="$t('page-builder.editor.drag')"
          :aria-label="$t('page-builder.editor.drag')"
        >
          <component :is="ui.icon" icon="arrows-move" size="6" />
        </component>
        <component
          :is="ui.button"
          v-if="actions.canInsert()"
          :title="$t('page-builder.editor.insert-element')"
          :aria-label="$t('page-builder.editor.insert-element')"
          @click.stop="actions.insert()"
        >
          <component :is="ui.icon" icon="plus" size="6" />
        </component>
        <component
          :is="ui.button"
          v-if="actions.canEdit()"
          :title="$t('page-builder.editor.edit')"
          :aria-label="$t('page-builder.editor.edit')"
          @click.stop="actions.edit()"
        >
          <component :is="ui.icon" icon="pen" size="6" />
        </component>
        <component
          :is="ui.button"
          v-if="actions.canRemove()"
          :title="$t('page-builder.editor.delete')"
          :aria-label="$t('page-builder.editor.delete')"
          @click.stop="actions.remove()"
        >
          <component :is="ui.icon" icon="trash" size="6" />
        </component>
      </component>
    </div>
  </teleport>
</template>

<script lang="ts">
import { defineComponent, getCurrentInstance, onBeforeUnmount } from 'vue';

// Records the last cursor X for the initial toolbar placement. `mouseover` is tracked too so the
// very first hover (no prior mousemove) has a position; otherwise the toolbar snaps to left:0.
let _cursorX = -1;

if (typeof window !== 'undefined') {
  const track = (e: MouseEvent) => {
    _cursorX = e.clientX;
  };

  window.addEventListener('mousemove', track, { passive: true });
  window.addEventListener('mouseover', track, { passive: true });
}

import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useElementActions } from '../composables/useElementActions';
import { SchemaElementList } from '../core/SchemaParser';
import { isBrowser } from '../core/ssr';

export default defineComponent({
  name: 'PbElementInfoBar',

  props: {
    pageStructure: {
      type: SchemaElementList,
      default: null
    }
  },

  setup(props) {
    const ui = useUIAdapter().components;
    const actions = useElementActions(
      (k: string) => k,
      () => props.pageStructure
    );

    const instance = getCurrentInstance();

    onBeforeUnmount(() => (instance!.proxy as any)._detachMouseMove());

    return { ui, actions };
  },

  data() {
    return {
      positionStyle: {} as Record<string, string>,
      freeSpaces: [] as string[],
      toolbarPositionClass: 'none'
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    // The element to anchor on: hovered (when single-target) or selected.
    anchorComponent(): any {
      return this.pageBuilderStore.hovered?.element || this.pageBuilderStore.selected?.element;
    },

    anchorElement(): any {
      if (this.pageBuilderStore.hovered) {
        return this.pageBuilderStore.hovered;
      }

      const sel = this.pageBuilderStore.selected;

      if (sel?.vue) {
        return sel.vue;
      }

      if (sel?.id && isBrowser) {
        const domEl = document.getElementById(String(sel.id));

        if (domEl) {
          return { id: sel.id, $el: domEl };
        }
      }

      return null;
    },

    anchorSelector(): string {
      if (this.anchorElement?.id) {
        return `[id='${this.anchorElement.id}']`;
      }

      return 'body';
    },

    // A hover-only chip shows the label only; buttons need the selected element.
    isSelectedHere(): boolean {
      const sel = this.pageBuilderStore.selected;

      return !!(sel?.id && this.anchorElement?.id === sel.id);
    }
  },

  watch: {
    anchorElement(el) {
      this._detachMouseMove();
      if (!el) {
        this.toolbarPositionClass = 'none';
        this.positionStyle = {};

        return;
      }

      this.$nextTick(() => this._updatePosition());
    }
  },

  methods: {
    _detachMouseMove() {
      if ((this as any)._mmTarget && (this as any)._mmHandler) {
        (this as any)._mmTarget.removeEventListener('mousemove', (this as any)._mmHandler);
        (this as any)._mmTarget = null;
        (this as any)._mmHandler = null;
      }
    },

    _calcLeft(targetEl: HTMLElement): number {
      const toolbar = this.$refs.toolbar as HTMLElement | undefined;

      if (!toolbar) {
        return 0;
      }

      const rect = targetEl.getBoundingClientRect();
      const toolbarWidth = toolbar.offsetWidth;
      const elWidth = targetEl.offsetWidth;

      // Programmatic select before any mouse event: center instead of snapping left.
      if (_cursorX < 0) {
        return Math.max(0, Math.round((elWidth - toolbarWidth) / 2));
      }

      const relX = _cursorX - rect.left;
      const left = Math.round(relX - toolbarWidth / 2);

      return Math.max(0, Math.min(left, elWidth - toolbarWidth));
    },

    _attachMouseMove(targetEl: HTMLElement) {
      this._detachMouseMove();
      (this as any)._mmTarget = targetEl;
      (this as any)._mmHandler = (e: MouseEvent) => {
        const toolbar = this.$refs.toolbar as HTMLElement | undefined;

        if (!toolbar) {
          return;
        }

        // Stop following cursor once it enters the toolbar itself.
        if (toolbar.contains(e.target as Node)) {
          return;
        }

        const left = this._calcLeft(targetEl);

        this.positionStyle = { ...this.positionStyle, left: `${left}px` };
      };

      targetEl.addEventListener('mousemove', (this as any)._mmHandler);
    },

    _updatePosition() {
      if (!isBrowser) {
        return;
      }

      const el = this.anchorElement;

      if (!el?.$el) {
        return;
      }

      const elementRect = el.$el.getBoundingClientRect();

      const spaces: string[] = [];

      if (elementRect.top > 50) {
        spaces.push('top');
      }

      if (window.innerHeight - (elementRect.top + elementRect.height) > 50) {
        spaces.push('bottom');
      }

      if (elementRect.left > 50 && elementRect.bottom > 20) {
        spaces.push(spaces.indexOf('top') < 0 ? 'left-fixed' : 'left');
      }

      spaces.push('none');

      this.freeSpaces = spaces;
      const posClass = spaces[0];

      this.toolbarPositionClass = posClass;

      if (posClass === 'top' || posClass === 'bottom') {
        this.positionStyle = {};
        this._attachMouseMove(el.$el as HTMLElement);
        // Toolbar ref is inside Teleport — available only after second flush.
        this.$nextTick(() => {
          const left = this._calcLeft(el.$el as HTMLElement);

          if (left > 0) {
            this.positionStyle = { left: `${left}px` };
          }
        });
      } else {
        this.positionStyle = {};
      }
    }
  }
});
</script>

<style scoped></style>
