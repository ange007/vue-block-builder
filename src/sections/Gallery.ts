import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/gallery.svg';
import { getGridColumnsOption, getGapOption, getSelectOption } from '../schema/fieldOptions';

export default class Gallery extends BaseSection {
  static _identifier = 'gallery';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'images';
  }
  static getTitle(): string | undefined {
    return 'Gallery';
  }
  static getDescription(): string | undefined {
    return 'Image grid with optional masonry layout';
  }
  static getCategory(): string {
    return 'media';
  }
  static getKeywords(): string[] {
    return ['gallery', 'photos', 'images', 'portfolio', 'masonry'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'custom',
      rowsKey: 'images',
      description: 'Endpoint must return an array of image objects with src, alt, and optional caption fields.',
      sample: [{ src: 'https://example.com/photo.jpg', alt: 'Photo description', caption: 'Optional caption' }],
      apply: (element, data) => {
        if (!Array.isArray(data)) {
          console.warn('[PB][DataSource] Gallery: expected array of image objects');

          return;
        }

        element.setData({ main: { images: data } });
      }
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [{ role: 'title', identifier: 'header', defaultData: { text: { en: 'Gallery', uk: 'Галерея' }, size: 2 } }];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getGridColumnsOption([2, 3, 4], 3),
      getGapOption(),
      getSelectOption(
        'layout',
        this.$t('page-builder.sections.gallery.fields.layout.title'),
        {
          grid: this.$t('page-builder.sections.gallery.fields.layout.items.grid'),
          masonry: this.$t('page-builder.sections.gallery.fields.layout.items.masonry')
        },
        'grid'
      ),
      {
        type: 'compact-list',
        key: 'images',
        label: this.$t('page-builder.sections.gallery.fields.images'),
        value: (this.getMainData() as any)['images'] ?? [],
        inputs: [
          { type: 'text', key: 'src', label: this.$t('page-builder.sections.gallery.fields.images-src') },
          { type: 'text', key: 'alt', label: this.$t('page-builder.sections.gallery.fields.images-alt') },
          {
            type: 'text',
            key: 'caption',
            label: this.$t('page-builder.sections.gallery.fields.images-caption'),
            multiLang: true
          }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 1,
          maxItems: 30,
          addButtonText: this.$t('page-builder.sections.gallery.fields.images-add-button')
        }
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          'content-align': 'center',
          columns: 3,
          layout: 'grid',
          images: [
            { src: '', alt: 'Image 1', caption: { en: '', uk: '' } },
            { src: '', alt: 'Image 2', caption: { en: '', uk: '' } },
            { src: '', alt: 'Image 3', caption: { en: '', uk: '' } },
            { src: '', alt: 'Image 4', caption: { en: '', uk: '' } },
            { src: '', alt: 'Image 5', caption: { en: '', uk: '' } },
            { src: '', alt: 'Image 6', caption: { en: '', uk: '' } }
          ]
        }
      }
    };
  }
}
