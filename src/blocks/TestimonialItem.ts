import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class TestimonialItem extends BaseElement {
  static _identifier = 'testimonial-item';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'testimonial';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'chat-quote';
  }
  static getTitle(): string | undefined {
    return 'Testimonial';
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
        type: 'editor',
        key: 'quote',
        label: this.$t('page-builder.blocks.testimonial-item.fields.quote'),
        rules: 'required',
        multiLang: true
      },
      {
        type: 'text',
        key: 'author',
        label: this.$t('page-builder.blocks.testimonial-item.fields.author'),
        rules: 'required',
        multiLang: true
      },
      {
        type: 'text',
        key: 'role',
        label: this.$t('page-builder.blocks.testimonial-item.fields.role'),
        multiLang: true
      },
      { type: 'text', key: 'avatar', label: this.$t('page-builder.blocks.testimonial-item.fields.avatar') },
      {
        type: 'spin-number',
        key: 'rating',
        label: this.$t('page-builder.blocks.testimonial-item.fields.rating'),
        options: { min: 0, max: 5, step: 1 }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          quote: { en: '<p>This product changed our business.</p>', uk: '<p>Цей продукт змінив наш бізнес.</p>' },
          author: { en: 'John Smith', uk: 'Іван Іваненко' },
          role: { en: 'CEO, Acme Corp', uk: 'CEO, Acme Corp' },
          avatar: '',
          rating: 5
        }
      }
    };
  }
}
