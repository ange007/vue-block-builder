import Text from '../elements/Text';
import { getColorVariants } from '../schema/fieldOptions';
import { HEADING_TAGS } from '../utils/headingTag';

export default class Header extends Text {
  static _identifier = 'header';

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'type-h1';
  }

  static getTitle(): string | undefined {
    return 'Header';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      ...super.getEditOptionsMainTab(),

      {
        type: 'spin-number',
        key: 'size',
        label: this.$t('page-builder.inputs.header.size'),
        rules: 'required',
        options: {
          min: 1,
          max: 6
        }
      },
      {
        type: 'select',
        key: 'tag',
        label: this.$t('page-builder.elements.header.fields.tag.title'),
        items: {
          '': this.$t('page-builder.elements.header.fields.tag.items.auto'),
          ...Object.fromEntries(
            HEADING_TAGS.map(tag => [tag, this.$t('page-builder.elements.header.fields.tag.items.' + tag)])
          )
        },
        value: ''
      },
      {
        type: 'select',
        key: 'text-variant',
        label: this.$t('page-builder.elements.header.fields.text-variant'),
        items: getColorVariants({
          custom: this.$t('page-builder.elements.header.fields.custom-option'),
          none: this.$t('page-builder.items.none')
        }),
        value: 'none',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'color',
        label: this.$t('page-builder.elements.header.fields.color'),
        options: { useThemeColors: true, visible: { 'text-variant': 'custom' }, profileScoped: true }
      }
    ];
  }

  public getTextColorOverrideTarget(): { key: string; variantKey?: string } | null {
    return { key: 'color', variantKey: 'text-variant' };
  }
}
