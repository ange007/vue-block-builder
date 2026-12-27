import BaseElement from '../core/BaseElement';

import type { IBaseSchemaElement } from '../core/interfaces';

export default class FaqItem extends BaseElement {
  static _identifier = 'faq-item';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'faq';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'question-circle';
  }

  static getTitle(): string | undefined {
    return 'FAQ Item';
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
        type: 'text',
        key: 'question',
        label: this.$t('page-builder.blocks.faq-item.fields.question'),
        rules: 'required',
        multiLang: true
      },
      {
        type: 'editor',
        key: 'answer',
        label: this.$t('page-builder.blocks.faq-item.fields.answer'),
        rules: 'required',
        multiLang: true
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          question: { en: 'Your question?', uk: 'Ваше запитання?' },
          answer: { en: '<p>Answer goes here.</p>', uk: '<p>Відповідь тут.</p>' }
        }
      }
    };
  }
}
