<template>
  <div
    v-if="visible && pageBuilderStore.isSelected"
    ref="menu"
    class="pb-ctx-menu"
    :style="menuStyle"
    @click.stop
    @mousedown.stop
  >
    <button v-if="actions.canInsert()" class="pb-ctx-menu__item" type="button" @click="run(actions.insert)">
      <component :is="ui.icon" icon="plus" size="6" />
      {{ $t('page-builder.editor.insert-element') }}
    </button>
    <button v-if="actions.canEdit()" class="pb-ctx-menu__item" type="button" @click="run(actions.edit)">
      <component :is="ui.icon" icon="pen" size="6" />
      {{ $t('page-builder.editor.edit') }}
    </button>
    <button v-if="actions.canDuplicate()" class="pb-ctx-menu__item" type="button" @click="run(actions.duplicate)">
      <component :is="ui.icon" icon="copy" size="6" />
      {{ $t('page-builder.editor.duplicate') }}
    </button>
    <div class="pb-ctx-menu__sep"></div>
    <button class="pb-ctx-menu__item" type="button" @click="run(clipboard.copyElement)">
      <component :is="ui.icon" icon="clipboard" size="6" />
      {{ $t('page-builder.editor.copy') }}
    </button>
    <button v-if="actions.canRemove()" class="pb-ctx-menu__item" type="button" @click="run(clipboard.cutElement)">
      <component :is="ui.icon" icon="scissors" size="6" />
      {{ $t('page-builder.editor.cut') }}
    </button>
    <button
      v-if="clipboard.hasClipboard() && actions.canDuplicate()"
      class="pb-ctx-menu__item"
      type="button"
      @click="run(clipboard.pasteElement)"
    >
      <component :is="ui.icon" icon="clipboard-check" size="6" />
      {{ $t('page-builder.editor.paste') }}
    </button>
    <template v-if="actions.isMovable()">
      <div class="pb-ctx-menu__sep"></div>
      <button class="pb-ctx-menu__item" type="button" @click="run(actions.moveUp)">
        <component :is="ui.icon" icon="chevron-double-up" size="6" />
        {{ $t('page-builder.editor.move-up') }}
      </button>
      <button class="pb-ctx-menu__item" type="button" @click="run(actions.moveDown)">
        <component :is="ui.icon" icon="chevron-double-down" size="6" />
        {{ $t('page-builder.editor.move-down') }}
      </button>
    </template>
    <div class="pb-ctx-menu__sep"></div>
    <button class="pb-ctx-menu__item" type="button" @click="run(actions.showCode)">
      <component :is="ui.icon" icon="code" size="6" />
      {{ $t('page-builder.editor.show-code') }}
    </button>
    <template v-if="actions.canRemove()">
      <div class="pb-ctx-menu__sep"></div>
      <button class="pb-ctx-menu__item pb-ctx-menu__item--danger" type="button" @click="run(actions.remove)">
        <component :is="ui.icon" icon="trash" size="6" />
        {{ $t('page-builder.editor.delete') }}
      </button>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent, getCurrentInstance, onBeforeUnmount } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useElementActions } from '../composables/useElementActions';
import { useClipboard } from '../composables/useClipboard';
import { SchemaElementList } from '../core/SchemaParser';

export default defineComponent({
  name: 'PbElementContextMenu',

  props: {
    visible: {
      type: Boolean,
      default: false
    },
    x: {
      type: Number,
      default: 0
    },
    y: {
      type: Number,
      default: 0
    },
    pageStructure: {
      type: SchemaElementList,
      default: null
    }
  },

  emits: ['close'],

  setup(props) {
    const ui = useUIAdapter().components;
    const actions = useElementActions(
      (k: string) => k,
      () => props.pageStructure
    );
    const clipboard = useClipboard(() => props.pageStructure);

    const instance = getCurrentInstance();

    onBeforeUnmount(() => (instance!.proxy as any)._removeListeners());

    return { ui, actions, clipboard };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    menuStyle(): Record<string, string> {
      return { top: `${this.y}px`, left: `${this.x}px` };
    }
  },

  watch: {
    visible(val: boolean) {
      if (val) {
        this.$nextTick(() => this._clampPosition());
        document.addEventListener('mousedown', this._onOutside, true);
        document.addEventListener('keydown', this._onKey, true);
      } else {
        this._removeListeners();
      }
    }
  },

  methods: {
    run(fn: () => void) {
      fn();
      this.$emit('close');
    },

    _removeListeners() {
      document.removeEventListener('mousedown', (this as any)._onOutside, true);
      document.removeEventListener('keydown', (this as any)._onKey, true);
    },

    _onOutside(e: MouseEvent) {
      const menu = this.$refs.menu as HTMLElement | undefined;

      if (menu && !menu.contains(e.target as Node)) {
        this.$emit('close');
      }
    },

    _onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        this.$emit('close');
      }
    },

    _clampPosition() {
      const menu = this.$refs.menu as HTMLElement | undefined;

      if (!menu) {
        return;
      }

      const { offsetWidth: w, offsetHeight: h } = menu;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let x = this.x;
      let y = this.y;

      if (x + w > vw) {
        x = vw - w - 8;
      }

      if (y + h > vh) {
        y = vh - h - 8;
      }

      if (x !== this.x || y !== this.y) {
        menu.style.left = `${Math.max(0, x)}px`;
        menu.style.top = `${Math.max(0, y)}px`;
      }
    }
  }
});
</script>
