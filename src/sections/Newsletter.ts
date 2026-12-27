import BaseSection from '../core/BaseSection';
import type { IChildSlot } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/newsletter.svg';

export default class Newsletter extends BaseSection {
  static _identifier = 'newsletter';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'envelope-fill';
  }
  static getTitle(): string | undefined {
    return 'Newsletter';
  }
  static getDescription(): string | undefined {
    return 'Email subscription form';
  }
  static getCategory(): string {
    return 'marketing';
  }
  static getKeywords(): string[] {
    return ['newsletter', 'subscribe', 'email', 'signup'];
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
        required: true,
        defaultData: { text: { en: 'Stay in the loop', uk: 'Будьте в курсі' }, size: 2 }
      },
      {
        role: 'subtitle',
        identifier: 'text',
        defaultData: {
          text: { en: 'Get the latest updates straight to your inbox.', uk: 'Отримуйте останні новини на пошту.' }
        }
      },
      {
        role: 'button-submit',
        identifier: 'button',
        defaultData: { text: { en: 'Subscribe', uk: 'Підписатись' }, variant: 'primary' }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'text',
        key: 'placeholder',
        label: this.$t('page-builder.sections.newsletter.fields.placeholder'),
        multiLang: true
      },
      {
        type: 'text',
        key: 'success-text',
        label: this.$t('page-builder.sections.newsletter.fields.success-text'),
        multiLang: true
      },
      { type: 'text', key: 'action', label: this.$t('page-builder.sections.newsletter.fields.action') }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          'content-align': 'center',
          placeholder: { en: 'Enter your email', uk: 'Введіть email' },
          'success-text': { en: 'Thank you! You are subscribed.', uk: 'Дякуємо! Ви підписані.' },
          action: ''
        }
        // Neutral by default: colour comes from the project schema or the brand-kit, not from the library.
      }
    };
  }
}
