import { defineComponent, h, defineAsyncComponent, getCurrentInstance } from 'vue';
import type { UIAdapter } from '../base/UIAdapter';
import { BOOTSTRAP_THEME_TOKENS } from '../base/theme-tokens';

/**
 * Resolves a globally registered component by name at render time: `h('BCol')` would create a plain
 * `<BCol>` element, so the host-registered components (`BRow`, `BContainer`, `BCol`, ...) are looked up.
 */
function resolveGlobalComponent(name: string): any {
  const instance = getCurrentInstance() as any;
  const registered = instance?.appContext?.components;

  return registered?.[name] ?? name;
}

// Wraps BCol with container-query-driven pb-col-* classes.
// Caller attrs (class, style) fall through onto the root; spreading them into the props would let a caller `class`
// replace the pb-col-* pair.
// `cols` prop is intentionally NOT forwarded to BCol: BV's .col-X class is
// viewport-based and would override our container-query classes.
const NativeCol = defineComponent({
  props: { cols: [String, Number] },
  setup(props: any, { slots }: any) {
    return () => {
      const cols = props.cols ?? 12;

      return h(
        resolveGlobalComponent('BCol'),
        {
          class: [`pb-col-md-${cols}`, 'pb-col-12']
        },
        { default: () => slots.default?.() } as any
      );
    };
  }
});

// Bootstrap Icons wrapper — BSV3 has no built-in icon component.
// Consumer must include Bootstrap Icons CSS (e.g. bootstrap-icons/font/bootstrap-icons.css).
const Bv3Icon = defineComponent({
  name: 'Bv3Icon',
  props: {
    icon: { type: String, default: '' },
    size: { type: [String, Number], default: undefined },
    scale: { type: [String, Number], default: undefined }
  },
  setup(props) {
    return () => {
      const style = props.size ? { fontSize: typeof props.size === 'number' ? `${props.size}px` : props.size } : {};

      // Attributes are flat props in h().
      return h('i', { class: ['bi', `bi-${props.icon}`], 'aria-hidden': 'true', style } as any);
    };
  }
});

export function createBootstrapVue3Adapter(): UIAdapter {
  return {
    name: 'bootstrap-vue3',
    vueVersion: 3,
    components: {
      button: 'BButton',
      buttonGroup: 'BButtonGroup',
      card: 'BCard',
      cardBody: 'BCardBody',
      cardText: 'BCardText',
      dropdown: 'BDropdown',
      dropdownItem: 'BDropdownItem',
      dropdownDivider: 'BDropdownDivider',
      icon: Bv3Icon,
      modal: 'BModal',
      sidebar: 'BOffcanvas',
      tabs: 'BTabs',
      tab: 'BTab',
      link: 'BLink',
      tooltip: 'BTooltip',
      row: 'BRow',
      col: NativeCol,
      container: 'BContainer',
      avatar: 'BAvatar',
      badge: 'BBadge',
      listGroup: 'BListGroup',
      listGroupItem: 'BListGroupItem',
      formCheckbox: 'BFormCheckbox',
      formInput: 'BFormInput',
      collapse: 'BCollapse'
    },
    // Each entry unwraps `.default` itself: a dynamic import() resolves to a frozen module namespace without
    // the `__esModule` flag, which not every async-component resolver (SSR) sees past.
    templates: {
      sections: {
        render: {
          about: defineAsyncComponent(() => import('../../sections/render/bootstrap/About.vue').then(m => m.default)),
          cards: defineAsyncComponent(() => import('../../sections/render/bootstrap/Cards.vue').then(m => m.default)),
          'cards-row': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/CardsRow.vue').then(m => m.default)
          ),
          cta: defineAsyncComponent(() => import('../../sections/render/bootstrap/Cta.vue').then(m => m.default)),
          faq: defineAsyncComponent(() => import('../../sections/render/bootstrap/Faq.vue').then(m => m.default)),
          hero: defineAsyncComponent(() => import('../../sections/render/bootstrap/Hero.vue').then(m => m.default)),
          price: defineAsyncComponent(() => import('../../sections/render/bootstrap/Price.vue').then(m => m.default)),
          section: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Section.vue').then(m => m.default)
          ),
          'section-card': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/SectionCard.vue').then(m => m.default)
          ),
          slider: defineAsyncComponent(() => import('../../sections/render/bootstrap/Slider.vue').then(m => m.default)),
          statistics: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Statistics.vue').then(m => m.default)
          ),
          'vertical-cards': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/VerticalCards.vue').then(m => m.default)
          ),
          testimonial: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Testimonial.vue').then(m => m.default)
          ),
          team: defineAsyncComponent(() => import('../../sections/render/bootstrap/Team.vue').then(m => m.default)),
          newsletter: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Newsletter.vue').then(m => m.default)
          ),
          search: defineAsyncComponent(() => import('../../sections/render/bootstrap/Search.vue').then(m => m.default)),
          'link-list': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/LinkList.vue').then(m => m.default)
          ),
          comparison: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Comparison.vue').then(m => m.default)
          ),
          table: defineAsyncComponent(() => import('../../sections/render/bootstrap/Table.vue').then(m => m.default)),
          'global-section': defineAsyncComponent(() =>
            import('../../sections/render/GlobalSection.vue').then(m => m.default)
          ),
          contacts: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Contacts.vue').then(m => m.default)
          ),
          'logo-cloud': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/LogoCloud.vue').then(m => m.default)
          ),
          footer: defineAsyncComponent(() => import('../../sections/render/bootstrap/Footer.vue').then(m => m.default)),
          form: defineAsyncComponent(() => import('../../sections/render/bootstrap/Form.vue').then(m => m.default)),
          'announcement-bar': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/AnnouncementBar.vue').then(m => m.default)
          ),
          'blog-list': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/BlogList.vue').then(m => m.default)
          ),
          features: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Features.vue').then(m => m.default)
          ),
          'feature-rows': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/FeatureRows.vue').then(m => m.default)
          ),
          gallery: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Gallery.vue').then(m => m.default)
          ),
          'pricing-table': defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/PricingTable.vue').then(m => m.default)
          ),
          steps: defineAsyncComponent(() => import('../../sections/render/bootstrap/Steps.vue').then(m => m.default)),
          timeline: defineAsyncComponent(() =>
            import('../../sections/render/bootstrap/Timeline.vue').then(m => m.default)
          )
        },
        edit: {}
      },
      blocks: {
        render: {
          card: defineAsyncComponent(() => import('../../blocks/render/bootstrap/Card.vue').then(m => m.default)),
          'faq-item': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/FaqItem.vue').then(m => m.default)
          ),
          'price-card': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/PriceCard.vue').then(m => m.default)
          ),
          'slide-item': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/SlideItem.vue').then(m => m.default)
          ),
          'testimonial-item': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/TestimonialItem.vue').then(m => m.default)
          ),
          'team-member': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/TeamMember.vue').then(m => m.default)
          ),
          'footer-column': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/FooterColumn.vue').then(m => m.default)
          ),
          'blog-post': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/BlogPost.vue').then(m => m.default)
          ),
          'feature-row': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/FeatureRow.vue').then(m => m.default)
          ),
          'icon-card': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/IconCard.vue').then(m => m.default)
          ),
          'step-item': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/StepItem.vue').then(m => m.default)
          ),
          'timeline-item': defineAsyncComponent(() =>
            import('../../blocks/render/bootstrap/TimelineItem.vue').then(m => m.default)
          )
        },
        edit: {}
      },
      elements: {
        render: {
          badge: defineAsyncComponent(() => import('../../elements/render/bootstrap/Badge.vue').then(m => m.default)),
          button: defineAsyncComponent(() => import('../../elements/render/bootstrap/Button.vue').then(m => m.default)),
          column: defineAsyncComponent(() => import('../../elements/render/bootstrap/Column.vue').then(m => m.default)),
          header: defineAsyncComponent(() => import('../../elements/render/bootstrap/Header.vue').then(m => m.default)),
          image: defineAsyncComponent(() => import('../../elements/render/bootstrap/Image.vue').then(m => m.default)),
          raw: defineAsyncComponent(() => import('../../elements/render/bootstrap/Raw.vue').then(m => m.default)),
          text: defineAsyncComponent(() => import('../../elements/render/bootstrap/Text.vue').then(m => m.default)),
          video: defineAsyncComponent(() => import('../../elements/render/bootstrap/Video.vue').then(m => m.default))
        },
        edit: {}
      }
    },
    getThemeColorTokens: () => BOOTSTRAP_THEME_TOKENS,
    iconClass: (name: string) => (name ? `bi bi-${name}` : '')
  };
}
