import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';
import { getColorVariants } from '../schema/fieldOptions';

export default class TimelineItem extends BaseElement {
  static _identifier = 'timeline-item';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'timeline';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'clock-history';
  }
  static getTitle(): string | undefined {
    return 'Timeline Item';
  }
  static getDescription(): string | undefined {
    return 'Single event on the timeline';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'date', label: this.$t('page-builder.blocks.timeline-item.fields.date'), multiLang: true },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.blocks.timeline-item.fields.title'),
        rules: 'required',
        multiLang: true
      },
      {
        type: 'editor',
        key: 'content',
        label: this.$t('page-builder.blocks.timeline-item.fields.content'),
        multiLang: true
      },
      { type: 'icon-picker', key: 'icon', label: this.$t('page-builder.blocks.timeline-item.fields.icon') },
      {
        type: 'select',
        key: 'variant',
        label: this.$t('page-builder.blocks.timeline-item.fields.variant'),
        items: getColorVariants({
          custom: this.$t('page-builder.blocks.timeline-item.fields.custom-option'),
          none: this.$t('page-builder.items.none')
        }),
        value: 'primary'
      },
      {
        type: 'color-palette',
        key: 'color',
        label: this.$t('page-builder.blocks.timeline-item.fields.variant'),
        options: { useThemeColors: true, visible: { variant: 'custom' } }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          date: { en: '2024', uk: '2024' },
          title: { en: 'Milestone', uk: 'Етап' },
          content: { en: '<p>What happened on this date.</p>', uk: '<p>Що сталось у цей період.</p>' },
          icon: '',
          variant: 'primary'
        }
      }
    };
  }
}
