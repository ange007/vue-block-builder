import BaseSection from '../core/BaseSection';
import type { IChildSlot } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/about.svg';
import { getGapOption, getToggleOption } from '../schema/fieldOptions';

export default class About extends BaseSection {
  static _identifier = 'about';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'info-circle';
  }
  static getTitle(): string | undefined {
    return 'About';
  }
  static getDescription(): string | undefined {
    return 'Alternating image and text rows';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['about', 'intro', 'mission', 'company'];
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
      { role: 'title', identifier: 'header', defaultData: { text: { en: 'About Us', uk: 'Про нас' }, size: 2 } },
      {
        role: 'subtitle',
        identifier: 'text',
        defaultData: { text: { en: 'Tell your story below.', uk: 'Розкажіть вашу історію нижче.' } }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getGapOption(),
      getToggleOption(
        'image-position-alternate',
        this.$t('page-builder.sections.about.fields.image-position-alternate'),
        true
      ),
      {
        type: 'compact-list',
        key: 'items',
        label: this.$t('page-builder.sections.about.fields.items'),
        value: (this.getMainData() as any)['items'] ?? [],
        inputs: [
          { type: 'text', key: 'image', label: this.$t('page-builder.sections.about.fields.items-image') },
          {
            type: 'text',
            key: 'title',
            label: this.$t('page-builder.sections.about.fields.items-title'),
            multiLang: true
          },
          {
            type: 'editor',
            key: 'content',
            label: this.$t('page-builder.sections.about.fields.items-content'),
            multiLang: true
          }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 1,
          maxItems: 6,
          addButtonText: this.$t('page-builder.sections.about.fields.items-add-button')
        }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          items: [
            {
              image: '',
              title: { en: 'Our Story', uk: 'Наша історія' },
              content: { en: '<p>Tell your story here.</p>', uk: '<p>Розкажіть вашу історію.</p>' }
            },
            {
              image: '',
              title: { en: 'Our Mission', uk: 'Наша місія' },
              content: { en: '<p>What drives your team?</p>', uk: '<p>Що мотивує команду?</p>' }
            }
          ]
        }
      }
    };
  }
}
