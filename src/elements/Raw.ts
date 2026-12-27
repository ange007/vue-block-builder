import BaseElement from '../core/BaseElement';

import { FieldBuilder as InputBuilder } from '../schema/FieldBuilder';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class Raw extends BaseElement {
  static _identifier = 'raw';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    if (parent?.getIdentifier() === 'column') {
      return true;
    }

    // A composed section (Hero/Cta/Card…) locked to a fixed role layout can
    // still grow: its declared free content slot accepts leaf raw elements,
    // which render after the fixed role children.
    return typeof parent?.hasFreeContentSlotFor === 'function' ? parent.hasFreeContentSlotFor('raw') : false;
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'card-text';
  }

  static getTitle(): string | undefined {
    return 'Raw';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      new InputBuilder('editor')
        .setKey('content')
        .setLabel(this.$t('page-builder.inputs.text'))
        .setOption('multiLang', true)
        .toObject()
    ];
  }
}
