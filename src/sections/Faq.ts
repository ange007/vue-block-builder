import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/faq.svg';
import { getSelectOption, getToggleOption } from '../schema/fieldOptions';

import type { IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';

export default class Faq extends BaseSection {
  static _identifier = 'faq';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'question-circle';
  }
  static getTitle(): string | undefined {
    return 'FAQ';
  }
  static getDescription(): string | undefined {
    return 'Frequently asked questions';
  }
  static getKeywords(): string[] {
    return ['faq', 'questions', 'accordion', 'help'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  /** True when the author asked for FAQPage JSON-LD; the renderer then announces the section before it renders. */
  public hasStructuredData(): boolean {
    return !!this.getData('main.json-ld', false);
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'content';
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'items',
      childIdentifier: 'faq-item',
      description: 'Endpoint must return an array of FAQ objects.',
      sample: [{ question: 'How does it work?', answer: '<p>It works by...</p>' }]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.faq.fields.questions'),
      childIdentifier: 'faq-item',
      displayField: 'question'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'title', label: this.$t('page-builder.sections.faq.fields.title'), multiLang: true },
      getSelectOption(
        'accordion-mode',
        this.$t('page-builder.sections.faq.fields.accordion-mode.title'),
        {
          single: this.$t('page-builder.sections.faq.fields.accordion-mode.items.single'),
          multi: this.$t('page-builder.sections.faq.fields.accordion-mode.items.multi')
        },
        'single'
      ),
      getSelectOption(
        'variant',
        this.$t('page-builder.sections.faq.fields.variant.title'),
        {
          boxed: this.$t('page-builder.sections.faq.fields.variant.items.boxed'),
          flush: this.$t('page-builder.sections.faq.fields.variant.items.flush')
        },
        'boxed'
      ),
      getToggleOption('json-ld', this.$t('page-builder.sections.faq.fields.json-ld'), false)
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { title: { en: 'FAQ', uk: 'Питання' }, 'accordion-mode': 'single', variant: 'boxed' } },
      items: [
        {
          identifier: 'faq-item',
          data: {
            main: {
              question: { en: 'Question 1', uk: 'Питання 1' },
              answer: { en: '<p>Answer.</p>', uk: '<p>Відповідь.</p>' }
            }
          }
        },
        {
          identifier: 'faq-item',
          data: {
            main: {
              question: { en: 'Question 2', uk: 'Питання 2' },
              answer: { en: '<p>Answer.</p>', uk: '<p>Відповідь.</p>' }
            }
          }
        },
        {
          identifier: 'faq-item',
          data: {
            main: {
              question: { en: 'Question 3', uk: 'Питання 3' },
              answer: { en: '<p>Answer.</p>', uk: '<p>Відповідь.</p>' }
            }
          }
        }
      ]
    };
  }
}
