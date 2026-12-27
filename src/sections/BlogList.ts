import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/blog-list.svg';
import { getGridColumnsOption, getGapOption } from '../schema/fieldOptions';

export default class BlogList extends BaseSection {
  static _identifier = 'blog-list';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'newspaper';
  }
  static getTitle(): string | undefined {
    return 'Blog';
  }
  static getDescription(): string | undefined {
    return 'Grid of blog posts with cover image and excerpt';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['blog', 'posts', 'articles', 'news', 'cards'];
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

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'items',
      childIdentifier: 'blog-post',
      description: 'Endpoint must return an array of blog post objects.',
      sample: [
        {
          title: 'Post title',
          excerpt: 'Summary',
          image: 'https://...',
          date: '2024-01-01',
          category: 'News',
          url: '/post/1',
          author: 'Alice'
        }
      ]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.blog-list.fields.posts'),
      childIdentifier: 'blog-post',
      displayField: 'title'
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'title',
        identifier: 'header',
        defaultData: { text: { en: 'Latest from the blog', uk: 'Останнє з блогу' }, size: 2 }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [getGridColumnsOption([2, 3, 4], 3), getGapOption()];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: { columns: 3 },
        additional: { style: { 'bg-color': '#f9fafb' } }
      },
      items: [
        {
          identifier: 'blog-post',
          data: {
            main: {
              image: '',
              category: { en: 'News', uk: 'Новини' },
              date: '2024-01-15',
              title: { en: 'How we built it', uk: 'Як ми це створили' },
              excerpt: {
                en: '<p>The story behind our latest product launch.</p>',
                uk: '<p>Історія останнього запуску продукту.</p>'
              },
              url: '#',
              author: 'Alex Brown'
            }
          }
        },
        {
          identifier: 'blog-post',
          data: {
            main: {
              image: '',
              category: { en: 'Tutorial', uk: 'Інструкції' },
              date: '2024-02-02',
              title: { en: 'Getting started in 5 steps', uk: 'Старт за 5 кроків' },
              excerpt: {
                en: '<p>A quick guide for new users.</p>',
                uk: '<p>Короткий гайд для нових користувачів.</p>'
              },
              url: '#',
              author: 'Sara Lee'
            }
          }
        },
        {
          identifier: 'blog-post',
          data: {
            main: {
              image: '',
              category: { en: 'Insights', uk: 'Аналіз' },
              date: '2024-02-20',
              title: { en: 'Trends we are watching', uk: 'Тренди, які ми відстежуємо' },
              excerpt: {
                en: '<p>What is shaping the industry this year.</p>',
                uk: '<p>Що формує індустрію цьогоріч.</p>'
              },
              url: '#',
              author: 'Mike Chen'
            }
          }
        }
      ]
    };
  }
}
