import BaseElement from '../core/BaseElement';

import { getColorVariants, numberGroup } from '../schema/fieldOptions';

import { FieldBuilder as InputBuilder } from '../schema/FieldBuilder';

export default class SectionCard extends BaseElement {
  static _identifier = 'section-card';

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'card-heading';
  }

  static getTitle(): string | undefined {
    return 'Section Card';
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

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      InputBuilder.text('header')
        .setLabel(this.$t('page-builder.section-card.header'))
        .setOption('multiLang', true)
        .toObject(),
      new InputBuilder('editor')
        .setKey('content')
        .setLabel(this.$t('page-builder.section-card.content'))
        .setRules(['required'])
        .setOption('multiLang', true)
        .toObject(),
      InputBuilder.checkbox('with-bg')
        .setLabel(this.$t('page-builder.section-card.with-bg'))
        .setOption('switch', true)
        .toObject()
    ];
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['paddings', 'margins'];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          header: { en: 'Card Header', uk: 'Заголовок картки' },
          content: { en: '<p>Card content goes here.</p>', uk: '<p>Вміст картки.</p>' },
          'with-bg': false
        }
      }
    };
  }
}
