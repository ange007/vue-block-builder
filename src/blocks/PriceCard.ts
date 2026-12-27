import BaseElement from '../core/BaseElement';

import type { IBaseSchemaElement } from '../core/interfaces';

export default class PriceCard extends BaseElement {
  static _identifier = 'price-card';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'price';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'credit-card';
  }

  static getTitle(): string | undefined {
    return 'Pricing Card';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public canBeInserted(): boolean {
    return false;
  }

  public canBeSelected(): boolean {
    return true;
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          title: { en: 'Plan Name', uk: 'Назва плану' },
          price: '0',
          'price-yearly': '0',
          currency: '$',
          period: '/mo',
          'period-yearly': '/yr',
          popular: false,
          badge: '',
          benefits: [{ text: 'Feature One' }, { text: 'Feature Two' }],
          button: { text: { en: 'Get Started', uk: 'Розпочати' }, url: '#', variant: 'primary' }
        }
      }
    };
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    // price-yearly/period-yearly are only relevant when the parent Price
    // section's billing-toggle is on — hidden otherwise so a plan editor
    // isn't cluttered with fields that have no effect (same conditional-
    // field pattern Hero uses for its overlay-opacity field).
    const billingToggleOn = !!this.getParent()?.getData?.('main.billing-toggle', false);

    return [
      {
        type: 'accordion',
        key: '_price_card_main',
        options: { multiple: true, openFirst: true, flush: false },
        inputs: [
          {
            key: 'content',
            label: this.$t('page-builder.price-card.group.content'),
            defaultOpen: true,
            inputs: [
              {
                type: 'text',
                key: 'title',
                label: this.$t('page-builder.blocks.price-card.fields.title'),
                rules: 'required',
                multiLang: true
              },
              {
                type: 'text',
                key: 'subtitle',
                label: this.$t('page-builder.blocks.price-card.fields.subtitle'),
                multiLang: true
              }
            ]
          },
          {
            key: 'pricing',
            label: this.$t('page-builder.price-card.group.pricing'),
            inputs: [
              { type: 'text', key: 'price', label: this.$t('page-builder.blocks.price-card.fields.price') },
              { type: 'text', key: 'currency', label: this.$t('page-builder.blocks.price-card.fields.currency') },
              { type: 'text', key: 'period', label: this.$t('page-builder.blocks.price-card.fields.period') },
              ...(billingToggleOn
                ? [
                    {
                      type: 'text',
                      key: 'price-yearly',
                      label: this.$t('page-builder.blocks.price-card.fields.price-yearly')
                    },
                    {
                      type: 'text',
                      key: 'period-yearly',
                      label: this.$t('page-builder.blocks.price-card.fields.period-yearly')
                    }
                  ]
                : [])
            ]
          },
          {
            key: 'status',
            label: this.$t('page-builder.price-card.group.status'),
            inputs: [
              {
                type: 'checkbox',
                key: 'popular',
                label: this.$t('page-builder.blocks.price-card.fields.popular'),
                isSwitch: true
              },
              {
                type: 'text',
                key: 'badge',
                label: this.$t('page-builder.blocks.price-card.fields.badge'),
                multiLang: true,
                placeholder: this.$t('page-builder.blocks.price-card.fields.badge-placeholder')
              }
            ]
          },
          {
            key: 'benefits',
            label: this.$t('page-builder.price-card.group.benefits'),
            inputs: [
              {
                type: 'compact-list',
                key: 'benefits',
                label: this.$t('page-builder.blocks.price-card.fields.benefits'),
                value: (this.getMainData() as any)['benefits'] ?? [],
                inputs: [{ type: 'text', key: 'text', label: '' }],
                options: {
                  allowSort: true,
                  allowAdd: true,
                  allowRemove: true,
                  minItems: 0,
                  maxItems: 10,
                  addButtonText: this.$t('page-builder.blocks.price-card.fields.benefits-add-button')
                }
              }
            ]
          },
          {
            key: 'button',
            label: this.$t('page-builder.blocks.price-card.fields.button'),
            inputs: [
              {
                type: 'text',
                key: 'button.text',
                label: this.$t('page-builder.blocks.price-card.fields.button-text'),
                multiLang: true
              },
              { type: 'text', key: 'button.url', label: this.$t('page-builder.blocks.price-card.fields.button-url') },
              {
                type: 'select',
                key: 'button.variant',
                label: this.$t('page-builder.blocks.price-card.fields.button-variant.title'),
                items: [
                  { value: 'primary', text: this.$t('page-builder.utils.color-variants.primary') },
                  {
                    value: 'outline-primary',
                    text: this.$t('page-builder.blocks.price-card.fields.button-variant.items.outline-primary')
                  },
                  { value: 'secondary', text: this.$t('page-builder.utils.color-variants.secondary') }
                ]
              }
            ]
          }
        ]
      }
    ];
  }
}
