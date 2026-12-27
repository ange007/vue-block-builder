import BaseElement from '../core/BaseElement';
import { getColorVariants } from '../schema/fieldOptions';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class Badge extends BaseElement {
  static _identifier = 'badge';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    const id = parent?.getIdentifier();

    return id === 'column' || id === 'hero' || id === 'cta';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'tag';
  }
  static getTitle(): string | undefined {
    return 'Badge';
  }
  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'text', label: this.$t('page-builder.inputs.text'), multiLang: true },
      {
        type: 'select',
        key: 'variant',
        label: this.$t('page-builder.elements.badge.fields.variant'),
        items: getColorVariants({
          custom: this.$t('page-builder.elements.badge.fields.custom-option'),
          none: this.$t('page-builder.items.none')
        }),
        value: 'primary',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'bg-color',
        label: this.$t('page-builder.elements.badge.fields.bg-color'),
        options: { useThemeColors: true, visible: { variant: 'custom' }, profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'text-color',
        label: this.$t('page-builder.elements.badge.fields.text-color'),
        options: { useThemeColors: true, visible: { variant: 'custom' }, profileScoped: true }
      },
      { type: 'switch', key: 'pill', label: this.$t('page-builder.elements.badge.fields.pill'), value: true }
    ];
  }

  public getTextColorOverrideTarget(): { key: string; variantKey?: string } | null {
    return { key: 'text-color' };
  }
}
