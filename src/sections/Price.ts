import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/price.svg';
import { getGridColumnsOption, getGapOption, getToggleOption } from '../schema/fieldOptions';

import type { IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';

export default class Price extends BaseSection {
  static _identifier = 'price';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'currency-dollar';
  }
  static getTitle(): string | undefined {
    return 'Pricing';
  }
  static getDescription(): string | undefined {
    return 'Pricing plans grid';
  }
  static getKeywords(): string[] {
    return ['price', 'pricing', 'plans', 'tiers', 'subscription'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'commerce';
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'items',
      childIdentifier: 'price-card',
      description: 'Endpoint must return an array of pricing plan objects.',
      sample: [{ title: 'Pro', price: '29', period: '/mo', features: ['Feature 1', 'Feature 2'], popular: true }]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.price.fields.children-label'),
      childIdentifier: 'price-card',
      displayField: 'title',
      flags: [
        { key: 'popular', label: this.$t('page-builder.sections.price.fields.children-flag-popular'), type: 'checkbox' }
      ]
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'title', label: this.$t('page-builder.sections.price.fields.title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: this.$t('page-builder.sections.price.fields.subtitle'), multiLang: true },
      getGridColumnsOption([3, 4], 3),
      getGapOption(),
      getToggleOption('highlight-popular', this.$t('page-builder.sections.price.fields.highlight-popular'), true),
      getToggleOption('billing-toggle', this.$t('page-builder.sections.price.fields.billing-toggle'), false)
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          title: { en: 'Pricing', uk: 'Ціни' },
          columns: 3,
          'highlight-popular': true,
          'billing-toggle': false
        }
      },
      items: [
        { identifier: 'price-card', data: { main: { title: 'Basic', price: '9', 'price-yearly': '90' } } },
        {
          identifier: 'price-card',
          data: { main: { title: 'Pro', price: '29', 'price-yearly': '290', popular: true } }
        },
        { identifier: 'price-card', data: { main: { title: 'Enterprise', price: '99', 'price-yearly': '990' } } }
      ]
    };
  }
}
