import BaseElement from '../core/BaseElement';
import { getColorVariants } from '../schema/fieldOptions';
import { readColor } from '../composables/useThemeColor';
import type { IBaseSchemaElement, IChildSlot, IFreeContentSlot } from '../core/interfaces';

export default class Card extends BaseElement {
  static _identifier = 'card';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    const id = parent?.getIdentifier();

    return id === 'cards' || id === 'vertical-cards';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'card-heading';
  }
  static getTitle(): string | undefined {
    return 'Card';
  }
  static getDescription(): string | undefined {
    return '';
  }

  public canBeInserted(): boolean {
    return true;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getChildSlots(): IChildSlot[] {
    return [
      { role: 'header-bar', identifier: 'text' },
      { role: 'image', identifier: 'image' },
      { role: 'title', identifier: 'header', required: true, defaultData: { text: 'Card Title', size: 5 } },
      { role: 'content', identifier: 'text', required: true, defaultData: { text: 'Card content goes here.' } },
      { role: 'footer-bar', identifier: 'text' },
      { role: 'button', identifier: 'button' }
    ];
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [
      {
        identifier: 'content',
        position: 'last',
        items: [
          { identifier: 'button' },
          { identifier: 'text' },
          { identifier: 'video' },
          { identifier: 'image' },
          { identifier: 'raw' }
        ]
      }
    ];
  }

  public getFreeSlotChildren(children?: IBaseSchemaElement[]): IBaseSchemaElement[] {
    const list: IBaseSchemaElement[] = children ?? this.getItems().list();
    const fixedRoles = new Set<string>(this.getChildSlots().map(slot => slot.role));

    return list.filter(child => {
      if (!child) {
        return false;
      }

      const meta = (child as any)?.getMeta?.() ?? {};

      if (meta.freeSlot || meta.role === 'free-slot') {
        return true;
      }

      const role = child.getProp('role');

      if (!role || typeof role !== 'string' || role === '') {
        return true;
      }

      return !fixedRoles.has(role);
    });
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    const customOption = this.$t('page-builder.blocks.card.fields.custom-option');
    const noneOption = this.$t('page-builder.items.none');

    return [
      {
        type: 'select',
        key: 'image-position',
        label: this.$t('page-builder.blocks.card.fields.image-position.title'),
        items: { top: this.$t('page-builder.blocks.card.fields.image-position.items.top'), none: noneOption },
        value: 'top'
      },
      {
        type: 'select',
        key: 'shadow',
        label: this.$t('page-builder.blocks.card.fields.shadow.title'),
        items: {
          none: noneOption,
          sm: this.$t('page-builder.blocks.card.fields.shadow.items.sm'),
          md: this.$t('page-builder.blocks.card.fields.shadow.items.md'),
          lg: this.$t('page-builder.blocks.card.fields.shadow.items.lg')
        },
        value: 'none'
      },
      {
        type: 'spin-number',
        key: 'border-radius',
        label: this.$t('page-builder.blocks.card.fields.border-radius'),
        options: { min: 0, max: 30, step: 1 }
      },
      {
        type: 'select',
        key: 'hover-effect',
        label: this.$t('page-builder.blocks.card.fields.hover-effect.title'),
        items: {
          none: noneOption,
          lift: this.$t('page-builder.blocks.card.fields.hover-effect.items.lift'),
          scale: this.$t('page-builder.blocks.card.fields.hover-effect.items.scale'),
          glow: this.$t('page-builder.blocks.card.fields.hover-effect.items.glow')
        },
        value: 'none'
      },
      {
        type: 'select',
        key: 'border-variant',
        label: this.$t('page-builder.blocks.card.fields.border-variant'),
        items: getColorVariants({ custom: customOption, none: noneOption }),
        value: 'none',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'border-color',
        label: this.$t('page-builder.blocks.card.fields.border-variant'),
        options: { useThemeColors: true, visible: { 'border-variant': 'custom' }, profileScoped: true }
      },
      {
        type: 'select',
        key: 'bg-variant',
        label: this.$t('page-builder.blocks.card.fields.bg-variant'),
        items: getColorVariants({ custom: customOption, none: noneOption }),
        value: 'none',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'bg-color',
        label: this.$t('page-builder.blocks.card.fields.bg-variant'),
        options: { useThemeColors: true, visible: { 'bg-variant': 'custom' }, profileScoped: true }
      },
      {
        type: 'select',
        key: 'text-variant',
        label: this.$t('page-builder.blocks.card.fields.text-variant'),
        items: getColorVariants({ custom: customOption, none: noneOption }),
        value: 'none',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'text-color',
        label: this.$t('page-builder.blocks.card.fields.text-variant'),
        options: { useThemeColors: true, visible: { 'text-variant': 'custom' }, profileScoped: true }
      }
    ];
  }

  public getTextColorOverrideTarget(): { key: string; variantKey?: string } | null {
    return { key: 'text-color', variantKey: 'text-variant' };
  }

  public readClasses(): string[] {
    const main = this.getMainData() as any;
    const hover = main?.['hover-effect'];
    const list: string[] = [];

    if (hover && hover !== 'none') {
      list.push(`pb-card-hover-${hover}`);
    }

    return list;
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['paddings', 'margins'];
  }

  public readStyles(): Record<string, unknown> {
    const mainData = this.getMainData() as any;
    const shadowMap: Record<string, string> = {
      sm: '0 .125rem .25rem rgba(0,0,0,.075)',
      md: '0 .5rem 1rem rgba(0,0,0,.15)',
      lg: '0 1rem 3rem rgba(0,0,0,.175)'
    };
    const shadow = mainData['shadow'];
    const borderRadius = mainData['border-radius'];
    const bg = readColor(this as any, 'main.bg-color', 'main.bg-variant');
    const fg = readColor(this as any, 'main.text-color', 'main.text-variant');
    const border = readColor(this as any, 'main.border-color', 'main.border-variant');

    return {
      ...super.readStyles(),
      ...(shadow && shadow !== 'none' && shadowMap[shadow] ? { 'box-shadow': shadowMap[shadow] } : {}),
      ...(borderRadius ? { 'border-radius': `${borderRadius}px` } : {}),
      ...(bg ? { 'background-color': bg } : {}),
      ...(fg ? { color: fg } : {}),
      ...(border ? { 'border-color': border, 'border-width': '1px', 'border-style': 'solid' } : {})
    };
  }
}
