// @ts-ignore
import * as _ from 'lodash-es';
import BaseElement from './BaseElement';
import type { IDataSourceConfig } from './interfaces';
import { safeCssUrl } from './sanitize';
import { getSelectOption } from '../schema/fieldOptions';
import { sanitizeClassTokens } from '../utils/classTokens';

/**
 * A named one-click look. Applied additively at render time (class via readClasses(), style via
 * readStyles()) and never saved into element data; explicit Style-tab fields win by cascade.
 */
export interface ISectionPreset {
  label: string;
  class?: string;
  style?: Record<string, unknown>;
}

export default abstract class BaseSection extends BaseElement {
  /** Opt in to dynamic-data fetch (render mode) by returning a non-null config; see `composables/useDataSource.ts`. Default: disabled. */
  public getDataSourceConfig(): IDataSourceConfig | null {
    return null;
  }
  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [...this.getSectionCommonOptions(), ...this.getSectionSpecificOptions()];
  }

  /** Named presets for the "Style Preset" select; override to add more, or return {} to hide the picker. */
  public getPresets(): Record<string, ISectionPreset> {
    return {
      gradient: { label: this.$t('page-builder.options.section.presets.gradient'), class: 'pb-preset-gradient' },
      dark: { label: this.$t('page-builder.options.section.presets.dark'), class: 'pb-preset-dark' },
      mesh: { label: this.$t('page-builder.options.section.presets.mesh'), class: 'pb-preset-mesh' },
      soft: { label: this.$t('page-builder.options.section.presets.soft'), class: 'pb-preset-soft' }
    };
  }

  protected getSectionCommonOptions(): Record<string, unknown>[] {
    const presets = this.getPresets();
    const presetItems: Record<string, unknown>[] =
      Object.keys(presets).length > 0
        ? [
            {
              type: 'select',
              key: 'preset',
              label: this.$t('page-builder.options.section.preset'),
              items: {
                '': this.$t('page-builder.items.none'),
                ...Object.fromEntries(Object.entries(presets).map(([k, v]) => [k, v.label]))
              },
              value: ''
            }
          ]
        : [];

    return [
      ...presetItems,
      // Plain label, not an i18n key: a missing key would render the raw key in the UI.
      {
        type: 'select',
        key: 'title-tag',
        label: 'Title Heading Level',
        items: {
          h1: 'H1',
          h2: 'H2',
          h3: 'H3',
          h4: 'H4',
          h5: 'H5',
          h6: 'H6'
        },
        value: 'h2'
      },
      {
        type: 'select',
        key: 'size',
        label: this.$t('page-builder.section.size'),
        items: {
          boxed: this.$t('page-builder.items.size.boxed'),
          full: this.$t('page-builder.items.size.full'),
          narrow: this.$t('page-builder.items.size.narrow'),
          wide: this.$t('page-builder.items.size.wide')
        },
        value: 'boxed'
      },
      {
        type: 'select',
        key: 'vertical-padding',
        label: this.$t('page-builder.options.section.vertical-padding'),
        items: {
          none: this.$t('page-builder.items.padding.none'),
          sm: this.$t('page-builder.items.padding.small'),
          md: this.$t('page-builder.items.padding.medium-default'),
          lg: this.$t('page-builder.items.padding.large'),
          xl: this.$t('page-builder.items.padding.extra-large')
        },
        value: 'md'
      },
      {
        type: 'select',
        key: 'content-align',
        label: this.$t('page-builder.options.section.content-align'),
        items: {
          start: this.$t('page-builder.items.align.start'),
          center: this.$t('page-builder.items.align.center'),
          end: this.$t('page-builder.items.align.end')
        },
        value: 'start'
      },
      {
        type: 'select',
        key: 'vertical-align',
        label: this.$t('page-builder.options.section.vertical-align'),
        items: {
          start: this.$t('page-builder.items.valign.start'),
          center: this.$t('page-builder.items.valign.center'),
          end: this.$t('page-builder.items.valign.end')
        },
        value: 'start'
      },
      {
        type: 'select',
        key: 'shadow',
        label: this.$t('page-builder.options.section.shadow'),
        items: {
          none: this.$t('page-builder.items.shadow.none'),
          sm: this.$t('page-builder.items.shadow.subtle'),
          md: this.$t('page-builder.items.shadow.medium'),
          lg: this.$t('page-builder.items.shadow.strong')
        },
        value: 'none'
      },
      {
        type: 'switch',
        key: 'full-height',
        label: this.$t('page-builder.options.section.full-height'),
        value: false
      },
      {
        type: 'spin-number',
        key: 'min-height',
        label: this.$t('page-builder.section.min-height'),
        options: { min: 0, max: 100, step: 5 }
      },
      {
        type: 'text',
        key: 'anchor',
        label: this.$t('page-builder.options.section.anchor'),
        placeholder: this.$t('page-builder.options.section.anchor-placeholder')
      },
      {
        type: 'checkbox-group',
        key: 'hide-on',
        label: this.$t('page-builder.options.section.hide-on'),
        items: [
          { value: 'mobile', text: this.$t('page-builder.device.mobile') },
          { value: 'tablet', text: this.$t('page-builder.device.tablet') },
          { value: 'desktop', text: this.$t('page-builder.device.desktop') }
        ],
        value: []
      }
    ];
  }

  /**
   * The author's `custom.class` as safe class tokens. PbElement puts them on the section's root element, so no
   * template has to. (Headings read their own `custom.class` in their own template; that is another element.)
   */
  public readCustomClasses(): string[] {
    return sanitizeClassTokens(this.getData('custom.class'));
  }

  public readClasses(): string[] {
    const m = (this.getMainData() as any) ?? {};
    // Layered on BaseElement's generic classes (hover preset).
    const classes: string[] = [...super.readClasses()];

    if (m.preset) {
      const preset = this.getPresets()[m.preset];

      if (preset?.class) {
        classes.push(preset.class);
      }
    }

    if (m['vertical-padding'] && m['vertical-padding'] !== 'md') {
      classes.push(`pb-section-pad--${m['vertical-padding']}`);
    }

    if (m['content-align']) {
      classes.push(`pb-section-align--${m['content-align']}`);
    }

    if (m['vertical-align'] && m['vertical-align'] !== 'start') {
      classes.push(`pb-section-valign--${m['vertical-align']}`);
    }

    if (m.shadow && m.shadow !== 'none') {
      classes.push(`pb-section-shadow--${m.shadow}`);
    }

    if (m['full-height']) {
      classes.push('pb-section--full-height');
    }

    const hide = Array.isArray(m['hide-on']) ? m['hide-on'] : [];

    for (const dev of hide) {
      classes.push(`pb-section-hide--${dev}`);
    }

    const additional = (this.getAdditionalData() as any) ?? {};
    const anim = additional?.animation ?? {};

    if (anim?.type) {
      classes.push(`pb-anim-${anim.type}`);
      classes.push(`pb-anim-trigger-${anim.trigger || 'load'}`);

      // Stagger only applies alongside a trigger; adds a per-child delay to `.row > col` children (style/render.scss).
      if (anim?.stagger) {
        classes.push('pb-anim-stagger');
      }
    }

    return classes;
  }

  public readAttrs(): Record<string, any> {
    const m = (this.getMainData() as any) ?? {};
    const additional = (this.getAdditionalData() as any) ?? {};
    const attrs: Record<string, any> = {};

    if (m.anchor) {
      attrs.id = String(m.anchor).trim();
    }

    if (m.size) {
      attrs['data-size'] = m.size;
    }

    if (additional?.style?.['bg-overlay-color']) {
      attrs['data-overlay'] = '1';
    }

    // Dividers are pure CSS driven by these data-attrs and the --pb-divider-* vars (style/dividers.scss);
    // any template binding readAttrs() gets them.
    const divider = additional?.divider ?? {};

    for (const side of ['top', 'bottom'] as const) {
      const shape = divider[`${side}-shape`];

      if (shape && shape !== 'none') {
        attrs[`data-divider-${side}`] = shape;

        if (divider[`${side}-flip`]) {
          attrs[`data-divider-${side}-flip`] = '1';
        }
      }
    }

    return attrs;
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [];
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['style', 'paddings', 'margins', 'border', 'font', 'transform', 'animation', 'hover', 'position'];
  }

  public getEditOptionsAdditionalTab(): any {
    const tabs = super.getEditOptionsAdditionalTab?.() ?? [];

    for (const section of tabs) {
      if ((section as any).key === 'style') {
        (section as any).inputs = [
          ...((section as any).inputs ?? []),
          { type: 'text', key: 'bg-image', label: this.$t('page-builder.options.section.bg-image') },
          {
            type: 'select',
            key: 'bg-size',
            label: this.$t('page-builder.options.section.bg-size'),
            items: {
              cover: this.$t('page-builder.items.bg-size.cover'),
              contain: this.$t('page-builder.items.bg-size.contain'),
              auto: this.$t('page-builder.items.bg-size.auto')
            },
            value: 'cover'
          },
          {
            type: 'select',
            key: 'bg-position',
            label: this.$t('page-builder.options.section.bg-position'),
            items: {
              center: this.$t('page-builder.items.bg-position.center'),
              top: this.$t('page-builder.items.bg-position.top'),
              bottom: this.$t('page-builder.items.bg-position.bottom'),
              left: this.$t('page-builder.items.bg-position.left'),
              right: this.$t('page-builder.items.bg-position.right')
            },
            value: 'center'
          },
          { type: 'color', key: 'bg-overlay-color', label: this.$t('page-builder.options.section.bg-overlay-color') },
          {
            type: 'spin-number',
            key: 'bg-overlay-opacity',
            label: this.$t('page-builder.options.section.bg-overlay-opacity'),
            options: { min: 0, max: 100, step: 5 },
            value: 50
          },
          {
            type: 'spin-number',
            key: 'bg-overlay-blur',
            label: this.$t('page-builder.options.section.bg-overlay-blur'),
            options: { min: 0, max: 30, step: 1 },
            value: 0
          }
        ];
        break;
      }
    }

    for (const section of tabs) {
      if ((section as any).key === 'position') {
        (section as any).inputs = [
          ...((section as any).inputs ?? []),
          {
            type: 'spin-number',
            key: 'pull-up',
            label: this.$t('page-builder.options.additional.position.pull-up'),
            options: { min: 0, max: 200, step: 1 },
            value: 0
          },
          {
            type: 'switch',
            key: 'sticky',
            label: this.$t('page-builder.options.additional.position.sticky'),
            value: false
          }
        ];
        break;
      }
    }

    // Section-only SVG shape dividers, rendered by style/dividers.scss.
    if (!this.isFeatureEnabled('dividers')) {
      return tabs;
    }

    const dividerShapeItems = {
      none: this.$t('page-builder.options.additional.divider.shapes.none'),
      wave: this.$t('page-builder.options.additional.divider.shapes.wave'),
      tilt: this.$t('page-builder.options.additional.divider.shapes.tilt'),
      curve: this.$t('page-builder.options.additional.divider.shapes.curve'),
      triangle: this.$t('page-builder.options.additional.divider.shapes.triangle')
    };

    tabs.push({
      key: 'divider',
      label: this.$t('page-builder.options.additional.divider.title'),
      type: 'section',
      options: { collapsed: true, defaultCollapsed: true },
      inputs: [
        {
          type: 'select',
          key: 'top-shape',
          label: this.$t('page-builder.options.additional.divider.top-shape'),
          items: dividerShapeItems,
          value: 'none'
        },
        {
          type: 'spin-number',
          key: 'top-height',
          label: this.$t('page-builder.options.additional.divider.height'),
          options: { min: 20, max: 200, step: 5 },
          value: 60
        },
        {
          type: 'color',
          key: 'top-color',
          label: this.$t('page-builder.options.additional.divider.color')
        },
        {
          type: 'switch',
          key: 'top-flip',
          label: this.$t('page-builder.options.additional.divider.flip'),
          value: false
        },
        {
          type: 'select',
          key: 'bottom-shape',
          label: this.$t('page-builder.options.additional.divider.bottom-shape'),
          items: dividerShapeItems,
          value: 'none'
        },
        {
          type: 'spin-number',
          key: 'bottom-height',
          label: this.$t('page-builder.options.additional.divider.height'),
          options: { min: 20, max: 200, step: 5 },
          value: 60
        },
        {
          type: 'color',
          key: 'bottom-color',
          label: this.$t('page-builder.options.additional.divider.color')
        },
        {
          type: 'switch',
          key: 'bottom-flip',
          label: this.$t('page-builder.options.additional.divider.flip'),
          value: false
        }
      ]
    });

    return tabs;
  }

  /** Inputs for the "Data Source" tab; [] unless the section opts in via getDataSourceConfig(). */
  public getEditOptionsDataSourceTab(): Record<string, unknown>[] {
    const dsConfig = this.getDataSourceConfig();

    if (!dsConfig) {
      return [];
    }

    return [
      {
        type: 'text',
        key: 'url',
        label: this.$t('page-builder.options.section.data-source.url'),
        placeholder: this.$t('page-builder.options.section.data-source.url-placeholder'),
        help: dsConfig.description
      },
      {
        type: 'text',
        key: 'path',
        label: this.$t('page-builder.options.section.data-source.path'),
        placeholder: this.$t('page-builder.options.section.data-source.path-placeholder'),
        help: this.$t('page-builder.options.section.data-source.path-help')
      },
      {
        type: 'textarea',
        key: '_sample',
        label: this.$t('page-builder.options.section.data-source.sample'),
        readonly: true,
        options: { rows: 8 },
        value: JSON.stringify(dsConfig.sample, null, 2)
      },
      ...this.getDataSourceMappingInputs(dsConfig),
      ...this.getDataSourceListInputs(dsConfig)
    ];
  }

  /** What a list section shows with no rows, and "Load more": only for sections that take rows. */
  private getDataSourceListInputs(dsConfig: IDataSourceConfig): Record<string, unknown>[] {
    if (dsConfig.mode === 'single') {
      return [];
    }

    const t = (key: string): string => this.$t(`page-builder.options.section.data-source.${key}`);

    return [
      { type: 'text', key: 'empty-text', label: t('empty-text'), help: t('empty-text-help'), multiLang: true },
      getSelectOption(
        'empty-mode',
        t('empty-mode'),
        { list: t('empty-mode-list'), section: t('empty-mode-section') },
        'list'
      ),
      { type: 'text', key: 'error-text', label: t('error-text'), help: t('error-text-help'), multiLang: true },
      { type: 'text', key: 'page-param', label: t('page-param'), help: t('page-param-help'), placeholder: 'page' },
      { type: 'text', key: 'limit-param', label: t('limit-param'), help: t('limit-param-help'), placeholder: 'limit' },
      { type: 'number', key: 'page-size', label: t('page-size'), help: t('page-size-help'), options: { min: 0 } },
      {
        type: 'text',
        key: 'total-path',
        label: t('total-path'),
        help: t('total-path-help'),
        placeholder: 'meta.total'
      },
      { type: 'text', key: 'load-more-text', label: t('load-more-text'), multiLang: true }
    ];
  }

  /**
   * The "source field -> item field" mapping, for a section whose rows are items, that takes one object (`single`) or that names its item fields:
   * rows from any API then fit the section without a host transform. Empty = the response is used as it is.
   */
  private getDataSourceMappingInputs(dsConfig: IDataSourceConfig): Record<string, unknown>[] {
    const sample = dsConfig.sample;
    // A list section names the fields of a row, a `single` one the keys of its object.
    const first = Array.isArray(sample) ? sample[0] : dsConfig.mode === 'single' ? sample : undefined;
    const fields =
      dsConfig.itemFields ??
      ((dsConfig.mode === 'items' || dsConfig.mode === 'single') && first && typeof first === 'object'
        ? Object.keys(first)
        : []);

    if (dsConfig.mode !== 'items' && dsConfig.mode !== 'single' && !dsConfig.itemFields) {
      return [];
    }

    return [
      {
        type: 'compact-list',
        key: 'mapping',
        label: this.$t('page-builder.options.section.data-source.mapping.title'),
        help: this.$t('page-builder.options.section.data-source.mapping.help', { fields: fields.join(', ') }),
        value: (this as any).getData('data-source.mapping') ?? [],
        inputs: [
          {
            type: 'text',
            key: 'from',
            label: this.$t('page-builder.options.section.data-source.mapping.from'),
            placeholder: 'q'
          },
          {
            type: 'text',
            key: 'to',
            label: this.$t('page-builder.options.section.data-source.mapping.to'),
            placeholder: fields[0] ?? ''
          }
        ],
        options: {
          allowSort: false,
          allowAdd: true,
          allowRemove: true,
          addButtonText: this.$t('page-builder.options.section.data-source.mapping.add')
        }
      }
    ];
  }

  public readStyles(): Record<string, unknown> {
    const m = this.getMainData() as any;
    const additional = this.getAdditionalData() as any;
    // From a plain text input: only an http(s)/relative/image-data address may reach url(...).
    const bgImageUrl = safeCssUrl(additional?.style?.['bg-image']);
    const overlayColor = additional?.style?.['bg-overlay-color'];
    const overlayOpacity = additional?.style?.['bg-overlay-opacity'];
    const overlayBlur = additional?.style?.['bg-overlay-blur'];
    const anim = additional?.animation ?? {};
    const preset = m.preset ? this.getPresets()[m.preset] : null;
    const pullUp = Number(additional?.position?.['pull-up'] ?? 0);
    const sticky = !!additional?.position?.sticky;
    const divider = additional?.divider ?? {};
    const dividerVars: Record<string, string> = {};

    for (const side of ['top', 'bottom'] as const) {
      if (divider[`${side}-shape`] && divider[`${side}-shape`] !== 'none') {
        if (divider[`${side}-color`]) {
          dividerVars[`--pb-divider-${side}-color`] = divider[`${side}-color`];
        }

        if (divider[`${side}-height`]) {
          dividerVars[`--pb-divider-${side}-height`] = `${divider[`${side}-height`]}px`;
        }
      }
    }

    const baseStyles = super.readStyles();

    // A non-identity `transform` can make `position: sticky` resolve inconsistently; drop it when sticky is on
    // (see BaseElement.readStyles() for the children case).
    if (sticky && 'transform' in baseStyles) {
      delete baseStyles.transform;
    }

    return {
      // Presets apply first (lowest precedence) so explicit style fields override them.
      ...(preset?.style ?? {}),
      ...baseStyles,
      ...(m['min-height'] ? { 'min-height': `${m['min-height']}vh` } : {}),
      ...(bgImageUrl
        ? {
            'background-image': `url(${bgImageUrl})`,
            'background-size': additional?.style?.['bg-size'] ?? 'cover',
            'background-position': additional?.style?.['bg-position'] ?? 'center',
            'background-repeat': 'no-repeat'
          }
        : {}),
      ...(overlayColor ? { '--pb-overlay-color': overlayColor } : {}),
      ...(overlayOpacity != null ? { '--pb-overlay-opacity': String(Number(overlayOpacity) / 100) } : {}),
      ...(overlayBlur ? { '--pb-overlay-blur': `${overlayBlur}px` } : {}),
      ...(pullUp ? { 'margin-top': `-${pullUp}px` } : {}),
      ...(sticky ? { position: 'sticky', top: '0' } : {}),
      ...dividerVars,
      ...(anim?.type && anim?.duration != null ? { '--pb-anim-duration': `${anim.duration}ms` } : {}),
      ...(anim?.type && anim?.delay != null ? { '--pb-anim-delay': `${anim.delay}ms` } : {})
    };
  }
}
