// Additional-tab section descriptors and the custom tab. Each builder takes the
// element instance (for `$t` and the computed-CSS readers) and returns the
// section descriptor; BaseElement delegates to these, so subclasses can still
// override the protected methods.
import { numberGroup } from '../../schema/fieldOptions';

type Section = Record<string, unknown>;

export function buildStyleSection(el: any): Section {
  return {
    key: 'style',
    label: el.$t('page-builder.elements.labels.Style'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: false },
    inputs: [
      {
        type: 'color-palette',
        key: 'bg-color',
        label: el.$t('page-builder.options.additional.style.bg-color'),
        options: { useThemeColors: true },
        value: el.getValueFromCSS('background-color', '#FFFFFF')
      },
      {
        type: 'color-palette',
        key: 'text-color',
        label: el.$t('page-builder.options.additional.style.text-color'),
        options: { useThemeColors: true },
        value: el.getValueFromCSS('color')
      },
      {
        type: 'gradient',
        key: 'bg-gradient',
        label: el.$t('page-builder.options.additional.style.bg-gradient')
      }
    ]
  };
}

export function buildPaddingsSection(el: any): Section {
  return {
    key: 'paddings',
    label: el.$t('page-builder.elements.labels.Padding'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: numberGroup(
      [
        ['top', 'bottom'],
        ['left', 'right']
      ],
      el.getValueListFromCSS({
        top: 'padding-top',
        bottom: 'padding-bottom',
        left: 'padding-left',
        right: 'padding-right'
      }),
      { spin: true, min: 0, max: 50, step: 1 }
    )
  };
}

export function buildMarginsSection(el: any): Section {
  return {
    key: 'margins',
    label: el.$t('page-builder.elements.labels.Margins'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: numberGroup(
      [
        ['top', 'bottom'],
        ['left', 'right']
      ],
      el.getValueListFromCSS({
        top: 'margin-top',
        bottom: 'margin-bottom',
        left: 'margin-left',
        right: 'margin-right'
      }),
      { spin: true, min: 0, max: 50 }
    )
  };
}

// Text.ts keeps its own main-tab line-height/letter-spacing (its explicit read wins when set); these
// additional-tab fields are the general path for every other element.
export function buildFontSection(el: any): Section {
  return {
    key: 'font',
    label: el.$t('page-builder.options.additional.font.title'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: [
      {
        key: 'size',
        label: el.$t('page-builder.options.additional.font.size'),
        type: 'number',
        value: el.getValueFromCSS('font-size', 12),
        options: { spin: true, min: 3, max: 50 }
      },
      {
        key: 'line-height',
        label: el.$t('page-builder.options.additional.font.line-height'),
        type: 'number',
        options: { spin: true, min: 0.8, max: 4, step: 0.1 }
      },
      {
        key: 'letter-spacing',
        label: el.$t('page-builder.options.additional.font.letter-spacing'),
        type: 'number',
        options: { spin: true, min: -2, max: 10, step: 0.5 }
      },
      {
        key: 'weight',
        label: el.$t('page-builder.options.additional.font.weight'),
        type: 'select',
        items: {
          '': el.$t('page-builder.options.additional.font.weight-default'),
          '300': '300',
          '400': '400',
          '500': '500',
          '600': '600',
          '700': '700',
          '800': '800'
        },
        value: ''
      },
      {
        key: 'family',
        label: el.$t('page-builder.options.additional.font.family'),
        type: 'select',
        items: {
          '': el.$t('page-builder.options.additional.font.family-default'),
          'var(--pb-brand-font-heading)': el.$t('page-builder.options.additional.font.family-heading'),
          'var(--pb-brand-font-body)': el.$t('page-builder.options.additional.font.family-body'),
          'system-ui, sans-serif': el.$t('page-builder.options.additional.font.family-sans'),
          'Georgia, serif': el.$t('page-builder.options.additional.font.family-serif'),
          'ui-monospace, monospace': el.$t('page-builder.options.additional.font.family-mono')
        },
        value: ''
      }
    ]
  };
}

export function buildTransformSection(el: any): Section {
  return {
    key: 'transform',
    label: el.$t('page-builder.options.additional.transform.title'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: [
      {
        key: 'rotate',
        label: el.$t('page-builder.options.additional.transform.rotate'),
        type: 'spin-number',
        options: { min: -360, max: 360, step: 1 },
        value: 0
      },
      {
        key: 'scale-x',
        label: el.$t('page-builder.options.additional.transform.scale-x'),
        type: 'number',
        options: { min: 0, max: 3, step: 0.05 },
        value: 1
      },
      {
        key: 'scale-y',
        label: el.$t('page-builder.options.additional.transform.scale-y'),
        type: 'number',
        options: { min: 0, max: 3, step: 0.05 },
        value: 1
      },
      {
        key: 'skew-x',
        label: el.$t('page-builder.options.additional.transform.skew-x'),
        type: 'spin-number',
        options: { min: -45, max: 45, step: 1 },
        value: 0
      },
      {
        key: 'skew-y',
        label: el.$t('page-builder.options.additional.transform.skew-y'),
        type: 'spin-number',
        options: { min: -45, max: 45, step: 1 },
        value: 0
      },
      {
        key: 'translate-x',
        label: el.$t('page-builder.options.additional.transform.translate-x'),
        type: 'spin-number',
        options: { min: -500, max: 500, step: 1 },
        value: 0
      },
      {
        key: 'translate-y',
        label: el.$t('page-builder.options.additional.transform.translate-y'),
        type: 'spin-number',
        options: { min: -500, max: 500, step: 1 },
        value: 0
      }
    ]
  };
}

export function buildAnimationSection(el: any): Section {
  return {
    key: 'animation',
    label: el.$t('page-builder.options.additional.animation.title'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: [
      {
        key: 'type',
        label: el.$t('page-builder.options.additional.animation.type'),
        type: 'select',
        items: {
          '': el.$t('page-builder.options.additional.animation.types.none'),
          fade: el.$t('page-builder.options.additional.animation.types.fade'),
          'fade-left': el.$t('page-builder.options.additional.animation.types.fade-left'),
          'fade-right': el.$t('page-builder.options.additional.animation.types.fade-right'),
          'slide-up': el.$t('page-builder.options.additional.animation.types.slide-up'),
          'slide-down': el.$t('page-builder.options.additional.animation.types.slide-down'),
          'slide-left': el.$t('page-builder.options.additional.animation.types.slide-left'),
          'slide-right': el.$t('page-builder.options.additional.animation.types.slide-right'),
          zoom: el.$t('page-builder.options.additional.animation.types.zoom'),
          flip: el.$t('page-builder.options.additional.animation.types.flip')
        },
        value: ''
      },
      {
        key: 'trigger',
        label: el.$t('page-builder.options.additional.animation.trigger'),
        type: 'select',
        items: {
          load: el.$t('page-builder.options.additional.animation.triggers.load'),
          scroll: el.$t('page-builder.options.additional.animation.triggers.scroll')
        },
        value: 'load'
      },
      {
        key: 'duration',
        label: el.$t('page-builder.options.additional.animation.duration'),
        type: 'spin-number',
        options: { min: 0, max: 5000, step: 50 },
        value: 600
      },
      {
        key: 'delay',
        label: el.$t('page-builder.options.additional.animation.delay'),
        type: 'spin-number',
        options: { min: 0, max: 5000, step: 50 },
        value: 0
      },
      {
        key: 'stagger',
        label: el.$t('page-builder.options.additional.animation.stagger'),
        helpText: el.$t('page-builder.options.additional.animation.stagger-help'),
        type: 'switch',
        value: false
      }
    ]
  };
}

export function buildHoverSection(el: any): Section {
  return {
    key: 'hover',
    label: el.$t('page-builder.options.additional.hover.title'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: [
      {
        key: 'preset',
        label: el.$t('page-builder.options.additional.hover.preset'),
        type: 'select',
        items: {
          '': el.$t('page-builder.options.additional.hover.presets.none'),
          lift: el.$t('page-builder.options.additional.hover.presets.lift'),
          grow: el.$t('page-builder.options.additional.hover.presets.grow'),
          glow: el.$t('page-builder.options.additional.hover.presets.glow')
        },
        value: ''
      }
    ]
  };
}

export function buildBorderSection(el: any): Section {
  return {
    key: 'border',
    label: el.$t('page-builder.options.additional.border.title'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: [
      {
        key: 'style',
        label: el.$t('page-builder.options.additional.border.style'),
        type: 'select',
        items: {
          none: el.$t('page-builder.options.additional.border.styles.none'),
          hidden: el.$t('page-builder.options.additional.border.styles.hidden'),
          dotted: el.$t('page-builder.options.additional.border.styles.dotted'),
          dashed: el.$t('page-builder.options.additional.border.styles.dashed'),
          solid: el.$t('page-builder.options.additional.border.styles.solid'),
          double: el.$t('page-builder.options.additional.border.styles.double'),
          groove: el.$t('page-builder.options.additional.border.styles.groove'),
          ridge: el.$t('page-builder.options.additional.border.styles.ridge'),
          inset: el.$t('page-builder.options.additional.border.styles.inset'),
          outset: el.$t('page-builder.options.additional.border.styles.outset')
        },
        value: el.getValueFromCSS('border-style', 'none')
      },
      {
        key: 'color',
        label: el.$t('page-builder.options.additional.border.color'),
        type: 'color',
        value: el.getValueFromCSS('border-top-color')
      },
      ...numberGroup(['size'] as any, el.getValueListFromCSS({ size: 'border-top-width' }), { spin: true }),
      ...numberGroup(
        [
          ['radius-tl', 'radius-tr'],
          ['radius-bl', 'radius-br']
        ],
        el.getValueListFromCSS({
          'radius-tl': 'border-top-left-radius',
          'radius-tr': 'border-top-right-radius',
          'radius-bl': 'border-bottom-left-radius',
          'radius-br': 'border-bottom-right-radius'
        }),
        { spin: true }
      )
    ]
  };
}

// 'pull-up'/'sticky' are section-only and injected here by BaseSection.getEditOptionsAdditionalTab().
export function buildPositionSection(el: any): Section {
  return {
    key: 'position',
    label: el.$t('page-builder.options.additional.position.title'),
    type: 'section',
    options: { collapsed: true, defaultCollapsed: true },
    inputs: [
      {
        key: 'z-index',
        label: el.$t('page-builder.options.additional.position.z-index'),
        type: 'spin-number',
        options: { min: -1, max: 100, step: 1 }
      }
    ]
  };
}

export function buildCustomTab(el: any): Section[] {
  return [
    {
      key: 'class',
      label: el.$t('page-builder.options.custom.classes'),
      type: 'text'
    },
    {
      key: 'style',
      label: el.$t('page-builder.options.custom.style-css'),
      type: 'code',
      options: {
        canSelectLanguage: false,
        language: 'css'
      }
    },
    {
      key: 'js',
      label: el.$t('page-builder.options.custom.javascript'),
      type: 'code',
      helpText: el.$t('page-builder.options.custom.javascript-help'),
      options: {
        canSelectLanguage: false,
        language: 'javascript',
        hints: {
          identifiers: ['el', 'data', 'pb', 'document', 'window', 'console', 'fetch', 'setTimeout', 'setInterval'],
          snippets: {
            'el.addEventListener': "el.addEventListener('click', (e) => {  })",
            'pb.fetch': "pb.fetch('/api/...').then(r => r.json())",
            'pb.emit': "pb.emit('eventName', { payload: 'x' })"
          }
        }
      }
    }
  ];
}
