// @ts-nocheck — pre-existing type errors; fix them, then drop this line
import { getAdapter } from '../adapters/registry';
import { pbT } from '../composables/usePageBuilderI18n';

/**
 * Theme variants for a select input. Items come from the active adapter's
 * `getThemeColorTokens()` (Bootstrap → primary/secondary/..., Tailwind →
 * same). Pass `extra` to append synthetic options like 'custom' or 'none'
 * which trigger conditional color pickers in the form.
 */
export const getColorVariants = (extra: Record<string, string> = {}) => {
  const adapter = getAdapter();
  const tokens = typeof adapter?.getThemeColorTokens === 'function' ? adapter.getThemeColorTokens() : [];
  const items: Record<string, string> = {};

  for (const t of tokens) {
    // `t.label` is an i18n KEY (see theme-tokens.ts), not resolved text — pbT()
    // resolves it fresh on every call, so this stays reactive to locale switches.
    items[t.name] = (t.label ? pbT(t.label) : '') || t.name.charAt(0).toUpperCase() + t.name.slice(1);
  }

  // Fallback when adapter doesn't expose tokens — keeps legacy schemas valid
  if (Object.keys(items).length === 0) {
    Object.assign(items, {
      primary: pbT('page-builder.utils.color-variants.primary'),
      secondary: pbT('page-builder.utils.color-variants.secondary'),
      success: pbT('page-builder.utils.color-variants.success'),
      info: pbT('page-builder.utils.color-variants.info'),
      warning: pbT('page-builder.utils.color-variants.warning'),
      danger: pbT('page-builder.utils.color-variants.danger'),
      light: pbT('page-builder.utils.color-variants.light'),
      dark: pbT('page-builder.utils.color-variants.dark')
    });
  }

  return { ...items, ...extra };
};

export const columnGroup = (inputs: any[][], values: any[] = []) => {
  const list = [];

  let columnCounts = 0;

  for (const index in inputs) {
    if (Array.isArray(inputs[index])) {
      columnCounts++;
    }
  }

  for (const index in inputs) {
    const item = inputs[index];
    const subItems = !Array.isArray(item) ? [item] : item;

    const column: {
      size: Record<string, unknown>;
      inputs: Record<string, unknown>[];
    } = {
      options: {
        size: 12 / (columnCounts || 1)
      },
      inputs: []
    };

    for (const subIndex in subItems) {
      const subItem = subItems[subIndex];

      column.inputs.push(subItem);
    }

    list.push(column);
  }

  return [
    {
      type: 'columns',
      items: list
    }
  ];
};

// Keys only, not resolved text: evaluated once at module load, so translated strings would freeze at the
// import-time locale. Resolved through pbT() in humanizeKey() at schema-build time.
const NUMBER_GROUP_KEYS: Record<string, string> = {
  top: 'page-builder.utils.number-group.top',
  bottom: 'page-builder.utils.number-group.bottom',
  left: 'page-builder.utils.number-group.left',
  right: 'page-builder.utils.number-group.right',
  size: 'page-builder.utils.number-group.size',
  width: 'page-builder.utils.number-group.width',
  height: 'page-builder.utils.number-group.height',
  'radius-tl': 'page-builder.utils.number-group.radius-tl',
  'radius-tr': 'page-builder.utils.number-group.radius-tr',
  'radius-bl': 'page-builder.utils.number-group.radius-bl',
  'radius-br': 'page-builder.utils.number-group.radius-br'
};

const humanizeKey = (k: string): string =>
  (NUMBER_GROUP_KEYS[k] ? pbT(NUMBER_GROUP_KEYS[k]) : null) ??
  k.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export const numberGroup = (keys: string[][], values: any[] = [], props: Record<string, unknown> = {}) => {
  const list = [];

  for (const item of keys) {
    const subItems = !Array.isArray(item) ? [item] : item;
    const column = [];

    const options = props;

    delete options.spin;

    for (const subKey of subItems) {
      column.push({
        key: subKey,
        label: humanizeKey(subKey),
        type: props.spin ? 'spin-number' : 'number',
        options: {
          ...options,
          min: 0
        },
        value: values[subKey] ?? null
      });
    }

    list.push(column);
  }

  return columnGroup(list);
};

export const buttonGroup = (
  key: string,
  label: string,
  opts: { defaultCollapsed?: boolean; multilang?: boolean; withVariant?: boolean; withTarget?: boolean } = {}
) => ({
  key,
  label,
  type: 'section',
  options: { collapsed: true, defaultCollapsed: opts.defaultCollapsed ?? false },
  inputs: [
    {
      type: 'text',
      key: 'text',
      label: pbT('page-builder.utils.button-group.text'),
      ...(opts.multilang ? { multiLang: true } : {})
    },
    { type: 'link', key: 'url', label: pbT('page-builder.utils.button-group.url') },
    ...(opts.withVariant !== false
      ? [
          {
            type: 'select',
            key: 'variant',
            label: pbT('page-builder.utils.button-group.variant'),
            items: getColorVariants()
          }
        ]
      : []),
    ...(opts.withTarget
      ? [
          {
            type: 'select',
            key: 'target',
            label: pbT('page-builder.utils.button-group.target'),
            items: {
              _self: pbT('page-builder.utils.button-group.target-self'),
              _blank: pbT('page-builder.utils.button-group.target-blank')
            }
          }
        ]
      : [])
  ]
});

export const imageGroup = (
  key = 'image',
  label?: string,
  opts: { defaultCollapsed?: boolean; withPosition?: boolean; withSize?: boolean } = {}
) => ({
  key,
  label: label ?? pbT('page-builder.utils.image-group.label'),
  type: 'section',
  options: { collapsed: true, defaultCollapsed: opts.defaultCollapsed ?? false },
  inputs: [
    { type: 'link', key: 'url', label: pbT('page-builder.utils.image-group.url') },
    ...(opts.withPosition !== false
      ? [
          {
            type: 'select',
            key: 'position',
            label: pbT('page-builder.utils.image-group.position'),
            items: {
              top: pbT('page-builder.items.bg-position.top'),
              bottom: pbT('page-builder.items.bg-position.bottom'),
              left: pbT('page-builder.items.bg-position.left'),
              right: pbT('page-builder.items.bg-position.right')
            }
          }
        ]
      : []),
    ...(opts.withSize !== false ? numberGroup([['height'], ['width']]) : [])
  ]
});

export const alignmentSelect = (key = 'align', label?: string) => ({
  type: 'select',
  key,
  label: label ?? pbT('page-builder.utils.alignment-select.label'),
  items: {
    left: pbT('page-builder.items.bg-position.left'),
    center: pbT('page-builder.items.align.center'),
    right: pbT('page-builder.items.bg-position.right'),
    justify: pbT('page-builder.utils.alignment-select.justify')
  }
});

export const getGridColumnsOption = (values: number[] = [1, 2, 3, 4], defaultValue = 3) => ({
  type: 'select',
  key: 'columns',
  label: pbT('page-builder.utils.grid-columns.label'),
  items: Object.fromEntries(values.map(v => [String(v), String(v)])),
  value: String(defaultValue)
});

export const getGapOption = (max = 80) => ({
  type: 'spin-number',
  key: 'gap',
  label: pbT('page-builder.utils.gap.label'),
  options: { min: 0, max, step: 4 }
});

export const getContentAlignOption = (defaultValue = 'start') => ({
  type: 'select',
  key: 'content-align',
  label: pbT('page-builder.options.section.content-align'),
  items: {
    start: pbT('page-builder.items.align.start'),
    center: pbT('page-builder.items.align.center'),
    end: pbT('page-builder.items.align.end')
  },
  value: defaultValue
});

export const getToggleOption = (key: string, label: string, defaultValue = false) => ({
  type: 'switch',
  key,
  label,
  value: defaultValue
});

export const getSelectOption = (key: string, label: string, items: Record<string, string>, defaultValue?: any) => ({
  type: 'select',
  key,
  label,
  items,
  ...(defaultValue !== undefined ? { value: defaultValue } : {})
});
