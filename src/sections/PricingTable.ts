import BaseSection from '../core/BaseSection';
import { getToggleOption } from '../schema/fieldOptions';
import { pbT } from '../composables/usePageBuilderI18n';

/**
 * Fixed 3 plan columns (plan1-3) and a `features` compact-list with a label + value-1..3 per row: the list
 * input supports only a statically declared set of fields per row, so a dynamic plan count is not modelled.
 * A cell renders a check/cross icon for "yes"/"no" (case-insensitive), plain text otherwise.
 */
function planFields(
  prefix: string,
  label: string,
  defaults: { name: string; price: string; period: string; popular?: boolean; ctaText: string }
): Record<string, unknown> {
  return {
    key: prefix,
    label,
    type: 'section',
    options: { collapsed: true, defaultCollapsed: false },
    inputs: [
      {
        type: 'text',
        key: 'name',
        label: pbT('page-builder.sections.pricing-table.fields.plan-name'),
        multiLang: true,
        value: defaults.name
      },
      {
        type: 'text',
        key: 'price',
        label: pbT('page-builder.sections.pricing-table.fields.plan-price'),
        value: defaults.price
      },
      {
        type: 'text',
        key: 'period',
        label: pbT('page-builder.sections.pricing-table.fields.plan-period'),
        placeholder: pbT('page-builder.sections.pricing-table.fields.plan-period-placeholder'),
        value: defaults.period
      },
      {
        type: 'switch',
        key: 'popular',
        label: pbT('page-builder.sections.pricing-table.fields.plan-popular'),
        value: !!defaults.popular
      },
      {
        type: 'text',
        key: 'cta-text',
        label: pbT('page-builder.sections.pricing-table.fields.plan-cta-text'),
        multiLang: true,
        value: defaults.ctaText
      },
      {
        type: 'link',
        key: 'cta-url',
        label: pbT('page-builder.sections.pricing-table.fields.plan-cta-url'),
        value: '#'
      }
    ]
  };
}

export default class PricingTable extends BaseSection {
  static _identifier = 'pricing-table';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'table';
  }
  static getTitle(): string | undefined {
    return 'Pricing Table';
  }
  static getDescription(): string | undefined {
    return 'Feature-comparison matrix across 3 plans — rows are features, columns are plans';
  }
  static getCategory(): string {
    return 'commerce';
  }
  static getKeywords(): string[] {
    return ['pricing table', 'comparison', 'plans', 'feature matrix', 'tiers'];
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.sections.pricing-table.fields.title'),
        multiLang: true
      },
      getToggleOption('billing-toggle', this.$t('page-builder.sections.pricing-table.fields.billing-toggle'), false),
      planFields('plan1', this.$t('page-builder.sections.pricing-table.fields.plan1-label'), {
        name: 'Plan A',
        price: '0',
        period: '',
        ctaText: 'Choose'
      }),
      planFields('plan2', this.$t('page-builder.sections.pricing-table.fields.plan2-label'), {
        name: 'Plan B',
        price: '49',
        period: '/ mo',
        popular: true,
        ctaText: 'Choose'
      }),
      planFields('plan3', this.$t('page-builder.sections.pricing-table.fields.plan3-label'), {
        name: 'Plan C',
        price: '',
        period: 'Contact us',
        ctaText: 'Contact us'
      }),
      {
        type: 'compact-list',
        key: 'features',
        label: this.$t('page-builder.sections.pricing-table.fields.features'),
        value: (this.getMainData() as any)['features'] ?? [],
        inputs: [
          {
            type: 'text',
            key: 'label',
            label: this.$t('page-builder.sections.pricing-table.fields.features-label'),
            multiLang: true
          },
          {
            type: 'text',
            key: 'value-1',
            label: this.$t('page-builder.sections.pricing-table.fields.features-value-1'),
            placeholder: this.$t('page-builder.sections.pricing-table.fields.features-value-placeholder')
          },
          {
            type: 'text',
            key: 'value-2',
            label: this.$t('page-builder.sections.pricing-table.fields.features-value-2'),
            placeholder: this.$t('page-builder.sections.pricing-table.fields.features-value-placeholder')
          },
          {
            type: 'text',
            key: 'value-3',
            label: this.$t('page-builder.sections.pricing-table.fields.features-value-3'),
            placeholder: this.$t('page-builder.sections.pricing-table.fields.features-value-placeholder')
          }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 1,
          maxItems: 20,
          addButtonText: this.$t('page-builder.sections.pricing-table.fields.features-add-button')
        }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          title: { en: 'Pricing', uk: 'Тарифи' },
          'billing-toggle': true,
          plan1: {
            name: { en: 'Plan A', uk: 'План A' },
            price: '0',
            period: '',
            popular: false,
            'cta-text': { en: 'Choose', uk: 'Обрати' },
            'cta-url': '#'
          },
          plan2: {
            name: { en: 'Plan B', uk: 'План B' },
            price: '49',
            period: '/ mo',
            popular: true,
            'cta-text': { en: 'Choose', uk: 'Обрати' },
            'cta-url': '#'
          },
          plan3: {
            name: { en: 'Plan C', uk: 'План C' },
            price: '',
            period: 'Contact us',
            popular: false,
            'cta-text': { en: 'Contact us', uk: 'Зв’язатись' },
            'cta-url': '#'
          },
          features: [
            { label: { en: 'Users', uk: 'Користувачі' }, 'value-1': '5', 'value-2': '50', 'value-3': '∞' },
            { label: { en: 'Feature A', uk: 'Можливість A' }, 'value-1': 'Basic', 'value-2': 'All', 'value-3': 'All' },
            { label: { en: 'Feature B', uk: 'Можливість B' }, 'value-1': 'no', 'value-2': 'yes', 'value-3': 'yes' },
            { label: { en: 'Feature C', uk: 'Можливість C' }, 'value-1': 'no', 'value-2': 'yes', 'value-3': 'yes' },
            { label: { en: 'Feature D', uk: 'Можливість D' }, 'value-1': 'no', 'value-2': 'no', 'value-3': 'yes' }
          ]
        }
      }
    };
  }
}
