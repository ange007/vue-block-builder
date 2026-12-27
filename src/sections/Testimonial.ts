import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/testimonial.svg';
import { getGridColumnsOption, getGapOption, getSelectOption } from '../schema/fieldOptions';
import type { IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';

export default class Testimonial extends BaseSection {
  static _identifier = 'testimonial';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'chat-quote-fill';
  }
  static getTitle(): string | undefined {
    return 'Testimonials';
  }
  static getDescription(): string | undefined {
    return 'Customer testimonials grid';
  }
  static getKeywords(): string[] {
    return ['testimonial', 'reviews', 'quotes', 'feedback'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'social-proof';
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'items',
      childIdentifier: 'testimonial-item',
      description:
        'Endpoint must return an array of testimonial objects: quote, author and optionally role, avatar and rating.',
      sample: [{ quote: '<p>Outstanding service.</p>', author: 'Alice Johnson', role: 'Marketing Director', rating: 5 }]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.testimonial.fields.testimonials'),
      childIdentifier: 'testimonial-item',
      displayField: 'author'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'title', label: this.$t('page-builder.sections.testimonial.fields.title'), multiLang: true },
      {
        type: 'text',
        key: 'subtitle',
        label: this.$t('page-builder.sections.testimonial.fields.subtitle'),
        multiLang: true
      },
      getSelectOption(
        'layout',
        this.$t('page-builder.sections.testimonial.fields.layout.title'),
        {
          grid: this.$t('page-builder.sections.testimonial.fields.layout.items.grid'),
          slider: this.$t('page-builder.sections.testimonial.fields.layout.items.slider')
        },
        'grid'
      ),
      getGridColumnsOption([2, 3, 4], 3),
      getGapOption()
    ];
  }

  /** `pb-testimonial--slider` CSS hook for the slider layout (see render.scss). */
  public readClasses(): string[] {
    const classes = super.readClasses();
    const layout = (this.getMainData() as any)?.layout;

    if (layout === 'slider') {
      classes.push('pb-testimonial--slider');
    }

    return classes;
  }

  public getDefaultSchema() {
    return {
      data: {
        main: { columns: '3', layout: 'grid' },
        additional: { style: { 'bg-color': '#f9fafb' } }
      },
      items: [
        {
          identifier: 'testimonial-item',
          data: {
            main: {
              quote: { en: '<p>Outstanding service and results!</p>', uk: '<p>Чудовий сервіс та результати!</p>' },
              author: { en: 'Alice Johnson', uk: 'Аліса Іваненко' },
              role: { en: 'Marketing Director', uk: 'Директор з маркетингу' },
              rating: 5
            }
          }
        },
        {
          identifier: 'testimonial-item',
          data: {
            main: {
              quote: { en: '<p>Highly recommend to any business.</p>', uk: '<p>Рекомендую будь-якому бізнесу.</p>' },
              author: { en: 'Bob Williams', uk: 'Богдан Коваленко' },
              role: { en: 'Startup Founder', uk: 'Засновник стартапу' },
              rating: 5
            }
          }
        },
        {
          identifier: 'testimonial-item',
          data: {
            main: {
              quote: {
                en: '<p>The best investment we ever made.</p>',
                uk: '<p>Найкраща інвестиція, яку ми зробили.</p>'
              },
              author: { en: 'Carol Davis', uk: 'Карина Петренко' },
              role: { en: 'CFO, TechCorp', uk: 'CFO, TechCorp' },
              rating: 4
            }
          }
        }
      ]
    };
  }
}
