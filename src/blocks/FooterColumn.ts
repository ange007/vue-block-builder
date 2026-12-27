import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class FooterColumn extends BaseElement {
  static _identifier = 'footer-column';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'footer';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'layout-three-columns';
  }
  static getTitle(): string | undefined {
    return 'Footer Column';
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
      { type: 'text', key: 'title', label: this.$t('page-builder.blocks.footer-column.fields.title'), multiLang: true },
      {
        type: 'compact-list',
        key: 'links',
        label: this.$t('page-builder.blocks.footer-column.fields.links'),
        value: (this.getMainData() as any)['links'] ?? [],
        inputs: [
          {
            type: 'text',
            key: 'label',
            label: this.$t('page-builder.blocks.footer-column.fields.links-label'),
            multiLang: true
          },
          { type: 'link', key: 'url', label: this.$t('page-builder.blocks.footer-column.fields.links-url') }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 0,
          maxItems: 20,
          addButtonText: this.$t('page-builder.blocks.footer-column.fields.links-add-button')
        }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          title: { en: 'Column', uk: 'Колонка' },
          links: [
            { label: { en: 'Home', uk: 'Головна' }, url: '/' },
            { label: { en: 'About', uk: 'Про нас' }, url: '/about' }
          ]
        }
      }
    };
  }
}
