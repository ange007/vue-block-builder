import type { UIAdapter } from './UIAdapter';
import { asyncTemplate } from '../../composables/asyncTemplate';
import { NATIVE_THEME_TOKENS } from './theme-tokens';
import { defineComponent, h, ref, defineAsyncComponent } from 'vue';

const NativeButton = defineComponent({
  inheritAttrs: true,
  setup(_, { slots, attrs }) {
    return () => h('button', { ...attrs, type: 'button', class: 'pb-btn' }, slots.default?.());
  }
});

const NativeButtonGroup = defineComponent({
  setup(_, { slots }) {
    return () => h('div', { class: 'pb-btn-group' }, slots.default?.());
  }
});

const NativeDropdown = defineComponent({
  props: { text: String, right: Boolean, split: Boolean },
  setup(props, { slots, emit }) {
    const open = ref(false);

    return () =>
      h('div', { class: 'pb-dropdown' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'pb-btn pb-dropdown-toggle',
            onClick: () => {
              open.value = !open.value;
              emit('click');
            }
          },
          props.text
        ),
        open.value ? h('div', { class: 'pb-dropdown-menu' }, slots.default?.()) : null
      ]);
  }
});

const NativeDropdownItem = defineComponent({
  setup(_, { slots, attrs }) {
    return () => h('button', { ...attrs, type: 'button', class: 'pb-dropdown-item' }, slots.default?.());
  }
});

const NativeCard = defineComponent({
  setup(_, { slots }) {
    return () => h('div', { class: 'pb-card' }, slots.default?.());
  }
});

/**
 * The open/close protocol both overlays share (see PbModalContract / PbSidebarContract in UIAdapter.ts):
 * the open flag may arrive as `modelValue`, `value` or `visible`; closing emits both `update:modelValue`
 * and `input`, so whichever binding the host used hears it.
 */
const overlayOpenProps = {
  modelValue: { type: Boolean, default: undefined },
  value: { type: Boolean, default: undefined },
  visible: { type: Boolean, default: undefined }
};
const isOverlayOpen = (props: any): boolean => !!(props.modelValue ?? props.value ?? props.visible);
const closeOverlay = (emit: any): void => {
  emit('update:modelValue', false);
  emit('input', false);
  emit('hidden');
};

const closeOnEscape = (emit: any) => (event: KeyboardEvent) => {
  if (event.key === 'Escape' || event.key === 'Esc') {
    event.stopPropagation();
    closeOverlay(emit);
  }
};

const NativeModal = defineComponent({
  props: { title: String, okTitle: String, cancelTitle: String, ...overlayOpenProps },
  emits: ['update:modelValue', 'input', 'ok', 'hidden'],
  setup(props, { slots, emit }) {
    return () =>
      isOverlayOpen(props)
        ? h(
            'div',
            {
              class: 'pb-modal',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': props.title,
              tabindex: -1,
              onKeydown: closeOnEscape(emit)
            },
            [
              h('div', { class: 'pb-modal-header' }, [
                h('h5', {}, props.title),
                h('button', { type: 'button', 'aria-label': 'Close', onClick: () => closeOverlay(emit) }, '×')
              ]),
              h('div', { class: 'pb-modal-body' }, slots.default?.()),
              h('div', { class: 'pb-modal-footer' }, [
                h(
                  'button',
                  { type: 'button', class: 'pb-btn pb-btn-primary', onClick: () => emit('ok') },
                  props.okTitle ?? 'OK'
                ),
                h(
                  'button',
                  { type: 'button', class: 'pb-btn', onClick: () => closeOverlay(emit) },
                  props.cancelTitle ?? 'Cancel'
                )
              ])
            ]
          )
        : null;
  }
});

const NativeTabs = defineComponent({
  setup(_, { slots }) {
    return () => h('div', { class: 'pb-tabs' }, slots.default?.());
  }
});

const NativeTab = defineComponent({
  props: { title: String, active: Boolean },
  setup(props, { slots }) {
    const visible = ref(props.active ?? true);

    return () =>
      h('div', { class: 'pb-tab' }, [
        h(
          'button',
          {
            type: 'button',
            class: ['pb-tab-btn', visible.value ? 'active' : ''],
            onClick: () => {
              visible.value = true;
            }
          },
          props.title
        ),
        visible.value ? h('div', { class: 'pb-tab-content' }, slots.default?.()) : null
      ]);
  }
});

const NativeIcon = defineComponent({
  props: { icon: String, size: [String, Number], scale: [String, Number] },
  setup(props) {
    return () => h('span', { class: ['pb-icon', `pb-icon-${props.icon}`], 'aria-hidden': 'true' });
  }
});

const NativeLink = defineComponent({
  setup(_, { slots, attrs }) {
    return () => h('a', { ...attrs, href: (attrs as any).href ?? '#' }, slots.default?.());
  }
});

const NativeSidebar = defineComponent({
  props: { title: String, right: Boolean, ...overlayOpenProps },
  emits: ['update:modelValue', 'input', 'hidden', 'shown'],
  setup(props, { slots, emit }) {
    return () =>
      isOverlayOpen(props)
        ? h(
            'div',
            {
              class: ['pb-sidebar', props.right ? 'right' : 'left'],
              role: 'complementary',
              'aria-label': props.title,
              onKeydown: closeOnEscape(emit)
            },
            [
              h('div', { class: 'pb-sidebar-header' }, [
                h('h5', {}, props.title),
                h('button', { type: 'button', 'aria-label': 'Close', onClick: () => closeOverlay(emit) }, '×')
              ]),
              h('div', { class: 'pb-sidebar-body' }, slots.default?.())
            ]
          )
        : null;
  }
});

const NativeRow = defineComponent({
  setup(_, { slots }) {
    return () => h('div', { class: 'pb-row' }, slots.default?.());
  }
});

const NativeCol = defineComponent({
  props: { cols: [String, Number] },
  setup(props, { slots }) {
    return () => {
      const cols = props.cols ?? 12;

      return h('div', { class: [`pb-col-md-${cols}`, 'pb-col-12'] }, slots.default?.());
    };
  }
});

const NativeContainer = defineComponent({
  props: { fluid: Boolean },
  setup(props, { slots }) {
    return () => h('div', { class: props.fluid ? 'pb-container-fluid' : 'pb-container' }, slots.default?.());
  }
});

const NativeFormCheckbox = defineComponent({
  inheritAttrs: true,
  setup(_, { attrs }) {
    return () => h('input', { ...attrs, type: 'checkbox' });
  }
});

const NativeFormInput = defineComponent({
  inheritAttrs: true,
  setup(_, { attrs }) {
    return () => h('input', { ...attrs, type: 'text' });
  }
});

const NativeCollapse = defineComponent({
  props: { visible: { type: Boolean, default: false } },
  setup(props, { slots }) {
    return () => (props.visible ? h('div', slots.default?.()) : null);
  }
});

export function createNativeAdapter(): UIAdapter {
  return {
    name: 'native',
    vueVersion: 2,
    components: {
      button: NativeButton,
      buttonGroup: NativeButtonGroup,
      dropdown: NativeDropdown,
      dropdownItem: NativeDropdownItem,
      dropdownDivider: 'hr',
      card: NativeCard,
      cardBody: 'div',
      cardText: 'p',
      modal: NativeModal,
      tabs: NativeTabs,
      tab: NativeTab,
      icon: NativeIcon,
      link: NativeLink,
      tooltip: 'span',
      sidebar: NativeSidebar,
      row: NativeRow,
      col: NativeCol,
      container: NativeContainer,
      avatar: 'div',
      badge: 'span',
      listGroup: 'ul',
      listGroupItem: 'li',
      formCheckbox: NativeFormCheckbox,
      formInput: NativeFormInput,
      collapse: NativeCollapse
    },
    // Each entry unwraps `.default` itself: a dynamic import() resolves to a frozen module namespace without
    // the `__esModule` flag, which not every async-component resolver (SSR) sees past.
    templates: {
      sections: {
        render: {
          about: asyncTemplate(() => import('../../sections/render/native/About.vue').then(m => m.default)),
          'announcement-bar': asyncTemplate(() =>
            import('../../sections/render/native/AnnouncementBar.vue').then(m => m.default)
          ),
          'blog-list': asyncTemplate(() => import('../../sections/render/native/BlogList.vue').then(m => m.default)),
          cards: asyncTemplate(() => import('../../sections/render/native/Cards.vue').then(m => m.default)),
          'cards-row': asyncTemplate(() => import('../../sections/render/native/CardsRow.vue').then(m => m.default)),
          contacts: asyncTemplate(() => import('../../sections/render/native/Contacts.vue').then(m => m.default)),
          cta: asyncTemplate(() => import('../../sections/render/native/Cta.vue').then(m => m.default)),
          faq: asyncTemplate(() => import('../../sections/render/native/Faq.vue').then(m => m.default)),
          features: asyncTemplate(() => import('../../sections/render/native/Features.vue').then(m => m.default)),
          footer: asyncTemplate(() => import('../../sections/render/native/Footer.vue').then(m => m.default)),
          form: asyncTemplate(() => import('../../sections/render/native/Form.vue').then(m => m.default)),
          gallery: asyncTemplate(() => import('../../sections/render/native/Gallery.vue').then(m => m.default)),
          hero: asyncTemplate(() => import('../../sections/render/native/Hero.vue').then(m => m.default)),
          'logo-cloud': asyncTemplate(() => import('../../sections/render/native/LogoCloud.vue').then(m => m.default)),
          newsletter: asyncTemplate(() => import('../../sections/render/native/Newsletter.vue').then(m => m.default)),
          price: asyncTemplate(() => import('../../sections/render/native/Price.vue').then(m => m.default)),
          search: asyncTemplate(() => import('../../sections/render/native/Search.vue').then(m => m.default)),
          'link-list': asyncTemplate(() => import('../../sections/render/native/LinkList.vue').then(m => m.default)),
          comparison: asyncTemplate(() => import('../../sections/render/native/Comparison.vue').then(m => m.default)),
          table: asyncTemplate(() => import('../../sections/render/native/Table.vue').then(m => m.default)),
          'global-section': asyncTemplate(() => import('../../sections/render/GlobalSection.vue').then(m => m.default)),
          section: asyncTemplate(() => import('../../sections/render/native/Section.vue').then(m => m.default)),
          'section-card': asyncTemplate(() =>
            import('../../sections/render/native/SectionCard.vue').then(m => m.default)
          ),
          slider: asyncTemplate(() => import('../../sections/render/native/Slider.vue').then(m => m.default)),
          statistics: asyncTemplate(() => import('../../sections/render/native/Statistics.vue').then(m => m.default)),
          team: asyncTemplate(() => import('../../sections/render/native/Team.vue').then(m => m.default)),
          testimonial: asyncTemplate(() => import('../../sections/render/native/Testimonial.vue').then(m => m.default)),
          timeline: asyncTemplate(() => import('../../sections/render/native/Timeline.vue').then(m => m.default)),
          'vertical-cards': asyncTemplate(() =>
            import('../../sections/render/native/VerticalCards.vue').then(m => m.default)
          ),
          steps: asyncTemplate(() => import('../../sections/render/native/Steps.vue').then(m => m.default)),
          'feature-rows': asyncTemplate(() =>
            import('../../sections/render/native/FeatureRows.vue').then(m => m.default)
          ),
          'pricing-table': asyncTemplate(() =>
            import('../../sections/render/native/PricingTable.vue').then(m => m.default)
          )
        },
        edit: {}
      },
      blocks: {
        render: {
          'blog-post': asyncTemplate(() => import('../../blocks/render/native/BlogPost.vue').then(m => m.default)),
          card: asyncTemplate(() => import('../../blocks/render/native/Card.vue').then(m => m.default)),
          'faq-item': asyncTemplate(() => import('../../blocks/render/native/FaqItem.vue').then(m => m.default)),
          'footer-column': asyncTemplate(() =>
            import('../../blocks/render/native/FooterColumn.vue').then(m => m.default)
          ),
          'icon-card': asyncTemplate(() => import('../../blocks/render/native/IconCard.vue').then(m => m.default)),
          'price-card': asyncTemplate(() => import('../../blocks/render/native/PriceCard.vue').then(m => m.default)),
          'slide-item': asyncTemplate(() => import('../../blocks/render/native/SlideItem.vue').then(m => m.default)),
          'team-member': asyncTemplate(() => import('../../blocks/render/native/TeamMember.vue').then(m => m.default)),
          'testimonial-item': asyncTemplate(() =>
            import('../../blocks/render/native/TestimonialItem.vue').then(m => m.default)
          ),
          'timeline-item': asyncTemplate(() =>
            import('../../blocks/render/native/TimelineItem.vue').then(m => m.default)
          ),
          'step-item': asyncTemplate(() => import('../../blocks/render/native/StepItem.vue').then(m => m.default)),
          'feature-row': asyncTemplate(() => import('../../blocks/render/native/FeatureRow.vue').then(m => m.default))
        },
        edit: {}
      },
      elements: {
        render: {
          badge: asyncTemplate(() => import('../../elements/render/native/Badge.vue').then(m => m.default)),
          button: asyncTemplate(() => import('../../elements/render/native/Button.vue').then(m => m.default)),
          column: asyncTemplate(() => import('../../elements/render/native/Column.vue').then(m => m.default)),
          header: asyncTemplate(() => import('../../elements/render/native/Header.vue').then(m => m.default)),
          image: asyncTemplate(() => import('../../elements/render/native/Image.vue').then(m => m.default)),
          raw: asyncTemplate(() => import('../../elements/render/native/Raw.vue').then(m => m.default)),
          text: asyncTemplate(() => import('../../elements/render/native/Text.vue').then(m => m.default)),
          video: asyncTemplate(() => import('../../elements/render/native/Video.vue').then(m => m.default))
        },
        edit: {}
      }
    },
    // `var(--pb-color-<name>)`: the built-in stylesheet defines them (editor/style/tokens.scss), a host re-points them.
    getThemeColorTokens: () => NATIVE_THEME_TOKENS,
    // Page icon names are Bootstrap Icons names: `bi bi-<name>` draws the glyph when the host loads that icon font;
    // without it the `.pb-icon` box is simply empty.
    iconClass: (name: string) => (name ? `pb-icon pb-icon-${name} bi bi-${name}` : '')
  };
}
