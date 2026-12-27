import BaseSection from '../core/BaseSection';
import type { IChildSlot, IStructuralChildrenConfig, ISectionVariant } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/features.svg';
import { getGridColumnsOption, getGapOption } from '../schema/fieldOptions';
import featuresVariants from './variants/features';

export default class Features extends BaseSection {
  static _identifier = 'features';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'lightning-charge-fill';
  }
  static getTitle(): string | undefined {
    return 'Features';
  }
  static getDescription(): string | undefined {
    return 'Icon-driven feature grid with title and description';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['features', 'icon', 'grid', 'benefits', 'advantages'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  static getVariants(): Record<string, ISectionVariant> {
    return featuresVariants;
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.features.fields.children-label'),
      childIdentifier: 'icon-card',
      displayField: 'title'
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [
      { role: 'title', identifier: 'header', defaultData: { text: { en: 'Why choose us', uk: 'Чому ми' }, size: 2 } },
      {
        role: 'subtitle',
        identifier: 'text',
        defaultData: { text: { en: "Everything you need, nothing you don't.", uk: 'Усе необхідне і нічого зайвого.' } }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getGridColumnsOption([2, 3, 4], 3),
      getGapOption(),
      {
        type: 'select',
        key: 'card-style',
        label: this.$t('page-builder.sections.features.fields.card-style.title'),
        items: {
          none: this.$t('page-builder.sections.features.fields.card-style.items.none'),
          bordered: this.$t('page-builder.sections.features.fields.card-style.items.bordered'),
          elevated: this.$t('page-builder.sections.features.fields.card-style.items.elevated')
        },
        value: 'none'
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { 'content-align': 'center', columns: 3 } },
      items: [
        {
          identifier: 'icon-card',
          data: {
            main: {
              icon: 'lightning-charge-fill',
              'icon-color': 'primary',
              title: { en: 'Fast', uk: 'Швидко' },
              description: { en: '<p>Blazing speed across the board.</p>', uk: '<p>Висока продуктивність.</p>' }
            }
          }
        },
        {
          identifier: 'icon-card',
          data: {
            main: {
              icon: 'shield-check',
              'icon-color': 'success',
              title: { en: 'Secure', uk: 'Безпечно' },
              description: {
                en: '<p>Your data is encrypted at rest and in transit.</p>',
                uk: '<p>Дані шифруються при зберіганні та передачі.</p>'
              }
            }
          }
        },
        {
          identifier: 'icon-card',
          data: {
            main: {
              icon: 'people-fill',
              'icon-color': 'warning',
              title: { en: 'Friendly', uk: 'Дружньо' },
              description: {
                en: '<p>Real humans ready to help 24/7.</p>',
                uk: '<p>Підтримка від реальних людей 24/7.</p>'
              }
            }
          }
        }
      ]
    };
  }
}
