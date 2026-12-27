import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';
import { getColorVariants } from '../schema/fieldOptions';

export default class IconCard extends BaseElement {
  static _identifier = 'icon-card';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'features';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'box-fill';
  }
  static getTitle(): string | undefined {
    return 'Icon Card';
  }
  static getDescription(): string | undefined {
    return 'Feature card with icon, title and description';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'icon-picker', key: 'icon', label: this.$t('page-builder.blocks.icon-card.fields.icon') },
      {
        type: 'select',
        key: 'icon-variant',
        label: this.$t('page-builder.blocks.icon-card.fields.icon-variant'),
        items: getColorVariants({
          custom: this.$t('page-builder.blocks.icon-card.fields.custom-option'),
          none: this.$t('page-builder.items.none')
        }),
        value: 'primary'
      },
      {
        type: 'color-palette',
        key: 'icon-color',
        label: this.$t('page-builder.blocks.icon-card.fields.icon-variant'),
        options: { useThemeColors: true, visible: { 'icon-variant': 'custom' } }
      },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.blocks.icon-card.fields.title'),
        rules: 'required',
        multiLang: true
      },
      {
        type: 'editor',
        key: 'description',
        label: this.$t('page-builder.blocks.icon-card.fields.description'),
        multiLang: true
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          icon: 'lightning-fill',
          'icon-variant': 'primary',
          title: { en: 'Fast', uk: 'Швидко' },
          description: {
            en: '<p>Lightning-fast performance for your team.</p>',
            uk: '<p>Блискавична швидкість роботи для вашої команди.</p>'
          }
        }
      }
    };
  }
}
