import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';
import { buttonGroup, getSelectOption } from '../schema/fieldOptions';

export default class FeatureRow extends BaseElement {
  static _identifier = 'feature-row';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'feature-rows';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'layout-split';
  }
  static getTitle(): string | undefined {
    return 'Feature Row';
  }
  static getDescription(): string | undefined {
    return 'Media + text row (one entry in a Feature Rows zig-zag section)';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'image', key: 'media', label: this.$t('page-builder.blocks.feature-row.fields.media') },
      { type: 'text', key: 'badge', label: this.$t('page-builder.blocks.feature-row.fields.badge'), multiLang: true },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.blocks.feature-row.fields.title'),
        rules: 'required',
        multiLang: true
      },
      { type: 'editor', key: 'text', label: this.$t('page-builder.blocks.feature-row.fields.text'), multiLang: true },
      {
        type: 'compact-list',
        key: 'bullets',
        label: this.$t('page-builder.blocks.feature-row.fields.bullets'),
        value: (this.getMainData() as any)['bullets'] ?? [],
        inputs: [{ type: 'text', key: 'text', label: '', multiLang: true }],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 0,
          maxItems: 6,
          addButtonText: this.$t('page-builder.blocks.feature-row.fields.bullets-add-button')
        }
      },
      buttonGroup('cta', this.$t('page-builder.blocks.feature-row.fields.cta'), { multilang: true }),
      getSelectOption(
        'image-side',
        this.$t('page-builder.blocks.feature-row.fields.image-side.title'),
        {
          auto: this.$t('page-builder.blocks.feature-row.fields.image-side.items.auto'),
          left: this.$t('page-builder.blocks.feature-row.fields.image-side.items.left'),
          right: this.$t('page-builder.blocks.feature-row.fields.image-side.items.right')
        },
        'auto'
      )
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          media: 'https://placehold.co/560x360/eef2ff/6366f1?text=Feature',
          badge: { en: '', uk: '' },
          title: { en: 'Feature title', uk: 'Назва можливості' },
          text: { en: '<p>Describe the benefit for the customer.</p>', uk: '<p>Опишіть перевагу для клієнта.</p>' },
          bullets: [],
          cta: { text: { en: '', uk: '' }, url: '' },
          'image-side': 'auto'
        }
      }
    };
  }
}
