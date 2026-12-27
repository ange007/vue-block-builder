import BaseElement from '../core/BaseElement';

import type { IBaseSchemaElement } from '../core/interfaces';

export default class Column extends BaseElement {
  static _identifier = 'column';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'section';
  }

  public getDefaultSchema() {
    return {
      props: { size: 6 },
      data: {}
    };
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return;
  }

  static getTitle(): string | undefined {
    return 'Column';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      {
        type: 'switch',
        key: 'is-card',
        label: this.$t('page-builder.elements.column.fields.is-card')
      },
      {
        type: 'select',
        key: 'vertical-align',
        label: this.$t('page-builder.elements.column.fields.vertical-align.title'),
        items: {
          stretch: this.$t('page-builder.elements.column.fields.vertical-align.items.stretch'),
          start: this.$t('page-builder.elements.column.fields.vertical-align.items.start'),
          center: this.$t('page-builder.elements.column.fields.vertical-align.items.center'),
          end: this.$t('page-builder.elements.column.fields.vertical-align.items.end')
        }
      }
    ];
  }

  public readStyles(): Record<string, unknown> {
    const mainData = this.getMainData() as any;

    return {
      ...super.readStyles(),
      ...(mainData['vertical-align'] ? { 'align-self': mainData['vertical-align'] } : {})
    };
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['style', ...super.usedEditOptionsAdditionalSections()];
  }

  public canBeInserted(): boolean {
    return true;
  }

  public canBeSelected(): boolean {
    return true;
  }

  public canBeMoved(): boolean {
    return false;
  }
}
