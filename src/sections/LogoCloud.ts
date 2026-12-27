import BaseSection from '../core/BaseSection';
import type { IChildSlot } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/logo-cloud.svg';
import { getGridColumnsOption, getGapOption, getToggleOption } from '../schema/fieldOptions';

export default class LogoCloud extends BaseSection {
  static _identifier = 'logo-cloud';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'grid-3x3-gap-fill';
  }
  static getTitle(): string | undefined {
    return 'Logo Cloud';
  }
  static getDescription(): string | undefined {
    return 'Partner / client logo grid';
  }
  static getCategory(): string {
    return 'social-proof';
  }
  static getKeywords(): string[] {
    return ['logos', 'clients', 'brands', 'partners', 'trusted'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }
  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'title',
        identifier: 'header',
        defaultData: { text: { en: 'Trusted by leading brands', uk: 'Нам довіряють' }, size: 3 }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getGridColumnsOption([3, 4, 5, 6], 4),
      getGapOption(60),
      getToggleOption('grayscale-hover', this.$t('page-builder.sections.logo-cloud.fields.grayscale-hover'), true),
      {
        type: 'compact-list',
        key: 'logos',
        label: this.$t('page-builder.sections.logo-cloud.fields.logos'),
        value: (this.getMainData() as any)['logos'] ?? [],
        inputs: [
          { type: 'text', key: 'image', label: this.$t('page-builder.sections.logo-cloud.fields.logos-image') },
          { type: 'text', key: 'alt', label: this.$t('page-builder.sections.logo-cloud.fields.logos-alt') },
          { type: 'link', key: 'link', label: this.$t('page-builder.sections.logo-cloud.fields.logos-link') }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 1,
          maxItems: 20,
          addButtonText: this.$t('page-builder.sections.logo-cloud.fields.logos-add-button')
        }
      }
    ];
  }

  /** `pb-logocloud--grayscale` (main['grayscale-hover'], default true): grayscale until hover; CSS lives in style/render.scss. */
  public readClasses(): string[] {
    const classes = super.readClasses();
    const main = (this.getMainData() as any) ?? {};

    if (main['grayscale-hover'] !== false) {
      classes.push('pb-logocloud--grayscale');
    }

    return classes;
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          'content-align': 'center',
          columns: '4',
          'grayscale-hover': true,
          logos: [
            { image: '', alt: 'Partner 1', link: '' },
            { image: '', alt: 'Partner 2', link: '' },
            { image: '', alt: 'Partner 3', link: '' },
            { image: '', alt: 'Partner 4', link: '' }
          ]
        }
      }
    };
  }
}
