import BaseElement from '../core/BaseElement';

import { FieldBuilder as InputBuilder } from '../schema/FieldBuilder';
import { getColorVariants } from '../schema/fieldOptions';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class Button extends BaseElement {
  static _identifier = 'button';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    if (parent?.getIdentifier() === 'column') {
      return true;
    }

    // A composed section (Hero/Cta/Card…) locked to a fixed role layout can
    // still grow: its declared free content slot accepts leaf buttons, which
    // render after the fixed role children.
    return typeof parent?.hasFreeContentSlotFor === 'function' ? parent.hasFreeContentSlotFor('button') : false;
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'link';
  }

  static getTitle(): string | undefined {
    return 'Button';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      InputBuilder.text('text')
        .setLabel(this.$t('page-builder.inputs.text'))
        .setRules(['required'])
        .setOption('multiLang', true)
        .toObject(),
      { type: 'link', key: 'url', label: this.$t('page-builder.elements.button.fields.url') },
      {
        type: 'select',
        key: 'target',
        label: this.$t('page-builder.elements.button.fields.target.title'),
        items: {
          _self: this.$t('page-builder.elements.button.fields.target.items.self'),
          _blank: this.$t('page-builder.elements.button.fields.target.items.blank')
        },
        value: '_self'
      },
      {
        type: 'select',
        key: 'style',
        label: this.$t('page-builder.elements.button.fields.style.title'),
        items: {
          solid: this.$t('page-builder.elements.button.fields.style.items.solid'),
          outline: this.$t('page-builder.elements.button.fields.style.items.outline'),
          ghost: this.$t('page-builder.elements.button.fields.style.items.ghost')
        },
        value: 'solid'
      },
      {
        type: 'select',
        key: 'size',
        label: this.$t('page-builder.elements.button.fields.size.title'),
        items: {
          sm: this.$t('page-builder.elements.button.fields.size.items.sm'),
          md: this.$t('page-builder.elements.button.fields.size.items.md'),
          lg: this.$t('page-builder.elements.button.fields.size.items.lg')
        },
        value: 'md'
      },
      {
        type: 'select',
        key: 'variant',
        label: this.$t('page-builder.elements.button.fields.variant'),
        items: getColorVariants({
          custom: this.$t('page-builder.elements.button.fields.custom-option'),
          none: this.$t('page-builder.items.none')
        }),
        value: 'primary',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'bg-color',
        label: this.$t('page-builder.elements.button.fields.bg-color'),
        options: { useThemeColors: true, visible: { variant: 'custom' }, profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'text-color',
        label: this.$t('page-builder.elements.button.fields.text-color'),
        options: { useThemeColors: true, visible: { variant: 'custom' }, profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'bg-color-hover',
        label: this.$t('page-builder.elements.button.fields.bg-color-hover'),
        options: { useThemeColors: true, visible: { variant: 'custom' }, profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'text-color-hover',
        label: this.$t('page-builder.elements.button.fields.text-color-hover'),
        options: { useThemeColors: true, visible: { variant: 'custom' }, profileScoped: true }
      }
    ];
  }

  public getTextColorOverrideTarget(): { key: string; variantKey?: string } | null {
    return { key: 'text-color' };
  }
}
