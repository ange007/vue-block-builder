import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/footer.svg';
import type { IStructuralChildrenConfig } from '../core/interfaces';

export default class Footer extends BaseSection {
  static _identifier = 'footer';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'layout-text-window-reverse';
  }
  static getTitle(): string | undefined {
    return 'Footer';
  }
  static getDescription(): string | undefined {
    return 'Page footer with columns and copyright';
  }
  static getKeywords(): string[] {
    return ['footer', 'bottom', 'links', 'copyright'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'footer';
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.footer.fields.children-label'),
      childIdentifier: 'footer-column',
      displayField: 'title'
    };
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['style', 'paddings', 'margins'];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'brand', label: this.$t('page-builder.sections.footer.fields.brand'), multiLang: true },
      { type: 'text', key: 'brand-logo', label: this.$t('page-builder.sections.footer.fields.brand-logo') },
      {
        type: 'text',
        key: 'copyright',
        label: this.$t('page-builder.sections.footer.fields.copyright'),
        multiLang: true
      },
      {
        type: 'compact-list',
        key: 'social',
        label: this.$t('page-builder.sections.footer.fields.social'),
        value: (this.getMainData() as any)['social'] ?? [],
        inputs: [
          {
            type: 'select',
            key: 'platform',
            label: this.$t('page-builder.sections.footer.fields.social-platform.title'),
            items: {
              facebook: this.$t('page-builder.sections.footer.fields.social-platform.items.facebook'),
              instagram: this.$t('page-builder.sections.footer.fields.social-platform.items.instagram'),
              twitter: this.$t('page-builder.sections.footer.fields.social-platform.items.twitter'),
              linkedin: this.$t('page-builder.sections.footer.fields.social-platform.items.linkedin'),
              youtube: this.$t('page-builder.sections.footer.fields.social-platform.items.youtube'),
              telegram: this.$t('page-builder.sections.footer.fields.social-platform.items.telegram'),
              other: this.$t('page-builder.sections.footer.fields.social-platform.items.other')
            },
            value: 'facebook'
          },
          { type: 'text', key: 'url', label: this.$t('page-builder.sections.footer.fields.social-url') }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 0,
          maxItems: 8,
          addButtonText: this.$t('page-builder.sections.footer.fields.social-add-button')
        }
      }
    ];
  }

  public getDefaultSchema() {
    const year = new Date().getFullYear();

    return {
      data: {
        main: {
          brand: { en: 'Your Brand', uk: 'Ваш бренд' },
          'brand-logo': '',
          copyright: {
            en: `© ${year} Your Brand. All rights reserved.`,
            uk: `© ${year} Ваш бренд. Всі права захищені.`
          },
          social: []
        }
      },
      items: [
        {
          identifier: 'footer-column',
          data: {
            main: {
              title: { en: 'Company', uk: 'Компанія' },
              links: [
                { label: { en: 'About', uk: 'Про нас' }, url: '/about' },
                { label: { en: 'Careers', uk: "Кар'єра" }, url: '/careers' }
              ]
            }
          }
        },
        {
          identifier: 'footer-column',
          data: {
            main: {
              title: { en: 'Product', uk: 'Продукт' },
              links: [
                { label: { en: 'Features', uk: 'Можливості' }, url: '/features' },
                { label: { en: 'Pricing', uk: 'Ціни' }, url: '/pricing' }
              ]
            }
          }
        },
        {
          identifier: 'footer-column',
          data: {
            main: {
              title: { en: 'Support', uk: 'Підтримка' },
              links: [
                { label: { en: 'Documentation', uk: 'Документація' }, url: '/docs' },
                { label: { en: 'Contact', uk: 'Контакти' }, url: '/contact' }
              ]
            }
          }
        }
      ]
    };
  }
}
