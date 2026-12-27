import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class BlogPost extends BaseElement {
  static _identifier = 'blog-post';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'blog-list';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'file-earmark-text';
  }
  static getTitle(): string | undefined {
    return 'Blog Post';
  }
  static getDescription(): string | undefined {
    return 'Single blog post card with image, title and excerpt';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'image', key: 'image', label: this.$t('page-builder.blocks.blog-post.fields.image') },
      {
        type: 'text',
        key: 'category',
        label: this.$t('page-builder.blocks.blog-post.fields.category'),
        multiLang: true
      },
      { type: 'text', key: 'date', label: this.$t('page-builder.blocks.blog-post.fields.date') },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.blocks.blog-post.fields.title'),
        rules: 'required',
        multiLang: true
      },
      {
        type: 'editor',
        key: 'excerpt',
        label: this.$t('page-builder.blocks.blog-post.fields.excerpt'),
        multiLang: true
      },
      { type: 'link', key: 'url', label: this.$t('page-builder.blocks.blog-post.fields.url') },
      { type: 'text', key: 'author', label: this.$t('page-builder.blocks.blog-post.fields.author') }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          image: '',
          category: { en: 'News', uk: 'Новини' },
          date: '2024-01-15',
          title: { en: 'Post title goes here', uk: 'Назва статті' },
          excerpt: { en: '<p>Brief summary of the post content.</p>', uk: '<p>Короткий зміст статті.</p>' },
          url: '#',
          author: 'Jane Doe'
        }
      }
    };
  }
}
