import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/statistics.svg';
import { getGridColumnsOption, getGapOption, getSelectOption, getToggleOption } from '../schema/fieldOptions';

export default class Statistics extends BaseSection {
  static _identifier = 'statistics';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'bar-chart';
  }
  static getTitle(): string | undefined {
    return 'Statistics';
  }
  static getDescription(): string | undefined {
    return 'Key stats grid with value, label and icon';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['stats', 'statistics', 'metrics', 'numbers', 'kpi'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  /** The stats are a list in `main.stats`, not child blocks, so the rows replace that list. */
  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'custom',
      rowsKey: 'stats',
      itemFields: ['value', 'label', 'icon', 'color'],
      description:
        'Endpoint must return an array of stat objects: value, label and optionally icon (an icon name) and color.',
      sample: [{ value: '100+', label: 'Happy Clients', icon: 'people', color: 'primary' }],
      apply: (element, data) => {
        if (!Array.isArray(data)) {
          console.warn('[PB][DataSource] Statistics: expected an array of stat objects');

          return;
        }

        element.setData({ main: { stats: data.filter(row => row && typeof row === 'object') } });
      }
    };
  }
  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'title',
        identifier: 'header',
        defaultData: { text: { en: 'Key Numbers', uk: 'Ключові цифри' }, size: 2 }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getGridColumnsOption([2, 3, 4], 4),
      getGapOption(),
      getSelectOption(
        'card-variant',
        this.$t('page-builder.sections.statistics.fields.card-variant.title'),
        {
          filled: this.$t('page-builder.sections.statistics.fields.card-variant.items.filled'),
          outline: this.$t('page-builder.sections.statistics.fields.card-variant.items.outline'),
          plain: this.$t('page-builder.sections.statistics.fields.card-variant.items.plain')
        },
        'filled'
      ),
      getToggleOption('count-up', this.$t('page-builder.sections.statistics.fields.count-up'), true),
      {
        type: 'compact-list',
        key: 'stats',
        label: this.$t('page-builder.sections.statistics.fields.stats.title'),
        value: (this.getMainData() as any)['stats'] ?? [],
        inputs: [
          { type: 'text', key: 'value', label: this.$t('page-builder.sections.statistics.fields.stats.value') },
          {
            type: 'text',
            key: 'label',
            label: this.$t('page-builder.sections.statistics.fields.stats.label'),
            multiLang: true
          },
          { type: 'icon-picker', key: 'icon', label: this.$t('page-builder.sections.statistics.fields.stats.icon') },
          {
            type: 'color-palette',
            key: 'color',
            label: this.$t('page-builder.sections.statistics.fields.stats.color'),
            options: { useThemeColors: true }
          }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 1,
          maxItems: 8,
          addButtonText: this.$t('page-builder.sections.statistics.fields.stats.add-button')
        }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          columns: 4,
          'card-variant': 'filled',
          'count-up': true,
          stats: [
            {
              value: '100+',
              label: { en: 'Happy Clients', uk: 'Задоволених клієнтів' },
              icon: 'people',
              color: 'primary'
            },
            { value: '5+', label: { en: 'Years Experience', uk: 'Років досвіду' }, icon: 'award', color: 'success' },
            {
              value: '99%',
              label: { en: 'Satisfaction Rate', uk: 'Рівень задоволення' },
              icon: 'star',
              color: 'warning'
            },
            { value: '24/7', label: { en: 'Support', uk: 'Підтримка' }, icon: 'headset', color: 'info' }
          ]
        }
        // Neutral by default: colour comes from the project schema or the brand-kit, not from the library.
      }
    };
  }
}
