import BaseElement from '../core/BaseElement';

import type { IBaseSchemaElement } from '../core/interfaces';

export default class SlideItem extends BaseElement {
  static _identifier = 'slide-item';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'slider';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'image';
  }

  static getTitle(): string | undefined {
    return 'Slide';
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
      {
        type: 'image',
        key: 'image',
        label: this.$t('page-builder.blocks.slide-item.fields.image'),
        rules: 'required'
      },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.blocks.slide-item.fields.title'),
        multiLang: true
      },
      {
        type: 'text',
        key: 'caption',
        label: this.$t('page-builder.blocks.slide-item.fields.caption'),
        multiLang: true
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          image: 'https://via.placeholder.com/1200x400',
          title: { en: 'Slide Title', uk: 'Назва слайду' },
          caption: { en: 'Slide caption', uk: 'Підпис слайду' }
        }
      }
    };
  }
}
