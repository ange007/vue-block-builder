import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';
import { getColorVariants } from '../schema/fieldOptions';

export default class StepItem extends BaseElement {
  static _identifier = 'step-item';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'steps';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'list-ol';
  }
  static getTitle(): string | undefined {
    return 'Step';
  }
  static getDescription(): string | undefined {
    return 'Single numbered step (icon, title, text)';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'icon-picker', key: 'icon', label: this.$t('page-builder.blocks.step-item.fields.icon') },
      {
        type: 'select',
        key: 'icon-variant',
        label: this.$t('page-builder.blocks.step-item.fields.icon-variant'),
        items: getColorVariants({ custom: this.$t('page-builder.blocks.step-item.fields.custom-option') }),
        value: 'primary'
      },
      {
        type: 'color-palette',
        key: 'icon-color',
        label: this.$t('page-builder.blocks.step-item.fields.icon-variant'),
        options: { useThemeColors: true, visible: { 'icon-variant': 'custom' } }
      },
      {
        type: 'text',
        key: 'number',
        label: this.$t('page-builder.blocks.step-item.fields.number'),
        placeholder: this.$t('page-builder.blocks.step-item.fields.number-placeholder')
      },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.blocks.step-item.fields.title'),
        rules: 'required',
        multiLang: true
      },
      { type: 'editor', key: 'text', label: this.$t('page-builder.blocks.step-item.fields.text'), multiLang: true }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          icon: 'check-circle-fill',
          'icon-variant': 'primary',
          number: '',
          title: { en: 'Step title', uk: 'Назва кроку' },
          text: {
            en: '<p>Describe what happens in this step.</p>',
            uk: '<p>Опишіть, що відбувається на цьому кроці.</p>'
          }
        }
      }
    };
  }
}
