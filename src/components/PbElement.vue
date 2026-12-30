<script lang="ts">
import { cloneVNode, defineComponent, h, inject } from 'vue';
import { getActivePinia } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { PB_IN_GLOBAL_KEY } from '../utils/globalSections';

export default defineComponent({
  name: 'PbElement',

  props: {
    id: {
      type: [String, Number]
    },
    element: {
      type: Object,
      required: false
    },
    tag: {
      type: String,
      default: 'div'
    }
  },

  setup() {
    // The pure renderer runs without Pinia installed (a consumer rendering content only), and
    // PbElement is used by every render template: no active pinia means render mode.
    // The blocks of a global section are a read-only view in the editor: no selection, hover or toolbar of their own.
    const readonly = inject<boolean>(PB_IN_GLOBAL_KEY, false);
    const store = !readonly && getActivePinia() ? usePageBuilderStore() : null;
    const ui = useUIAdapter().components;

    return { ui, store };
  },

  data() {
    return {
      isPageBuilderElement: true,
      isSelected: false,
      isHovered: false
    };
  },

  computed: {
    canBeInserted(): boolean {
      if (!this.store || !this.isSelected || !this.store.isSelected) {
        return false;
      }

      return this.store.selected.element.canBeInserted();
    },

    hiddenClasses(): string[] {
      const data = (this.element?.getData?.('main') as any) ?? {};
      const out: string[] = [];

      if (data?.responsive?.tablet?.hidden) {
        out.push('pb-hidden-tablet');
      }

      if (data?.responsive?.mobile?.hidden) {
        out.push('pb-hidden-mobile');
      }

      if (data?.hidden) {
        out.push('pb-hidden-desktop');
      }

      return out;
    },

    /** The author's custom class on a section: added here once, for every template of every render set. */
    customClasses(): string[] {
      return typeof this.element?.readCustomClasses === 'function' ? this.element.readCustomClasses() : [];
    }
  },

  watch: {
    'store.selected.id': {
      handler(id: any) {
        this.isSelected = id === this.id;
      }
    },
    'store.hovered': {
      handler(value: any) {
        this.isHovered = !!(value && value.id === this.id);
      }
    }
  },

  mounted() {
    if (this.store && this.store.isEditorMode && this.store.isSelected && this.store.selected?.id === this.id) {
      this.isSelected = true;
      this.store.updateSelectedVue(this);
    }
  },

  methods: {
    onClick(event: Event): void {
      event.stopPropagation();
      event.preventDefault();
      this.store.selectElement(this);
    },

    onDblClick(event: Event): void {
      event.stopPropagation();
      event.preventDefault();
      if (this.isSelected) {
        this.store.showOptionsPanel();
      }
    },

    onKeyDown(event: KeyboardEvent): void {
      if (event.target !== event.currentTarget) {
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        this.store.selectElement(this);
      }
    },

    onMouseOver(event: Event): void {
      event.stopPropagation();
      this.store.doHover(this);
    },

    onMouseLeave(event: Event): void {
      event.stopPropagation();
      // Skip clearing hover when cursor moved into a descendant element
      // (parent fires `mouseleave` on entering a child, but the toolbar
      // should remain visible until cursor truly exits the parent).
      const related = (event as MouseEvent).relatedTarget as Node | null;
      const root = (this as any).$el as Element | null;

      if (related && root && root.contains(related)) {
        return;
      }

      this.store.doHover(null);
    }
  },

  render() {
    const rawSlot: any = this.$slots.default;
    const slot = typeof rawSlot === 'function' ? rawSlot() : rawSlot || [];

    if (!this.store || !this.store.isEditorMode) {
      if (slot.length === 0) {
        return null as any;
      }

      // A lone Fragment (a `v-for` in the slot; its `type` is a symbol) is not one element:
      // returning it would drop the attributes (class, style) that fall through to this
      // component's root.
      if (slot.length === 1 && typeof slot[0]?.type !== 'symbol') {
        return this.customClasses.length ? cloneVNode(slot[0], { class: this.customClasses }) : slot[0];
      }

      return h('div', { class: this.customClasses }, slot);
    }

    const classes = [
      'pb-base-element',
      { 'pb-selected': this.isSelected, hover: this.isHovered },
      ...this.hiddenClasses,
      ...this.customClasses
    ];

    return h(
      this.tag,
      {
        id: this.id,
        class: classes,
        tabindex: this.store.isPreviewMode ? undefined : 0,
        onClick: this.onClick,
        onDblclick: this.onDblClick,
        onKeydown: this.onKeyDown,
        onMouseover: this.onMouseOver,
        onMouseleave: this.onMouseLeave
      },
      slot
    );
  }
});
</script>
