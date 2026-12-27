import BaseSection from '../core/BaseSection';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/search.svg';
import { getSelectOption } from '../schema/fieldOptions';

export default class Search extends BaseSection {
  static _identifier = 'search';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'search';
  }
  static getTitle(): string | undefined {
    return 'Search';
  }
  static getDescription(): string | undefined {
    return 'A hero-style search form that sends the visitor to a results page';
  }
  static getCategory(): string {
    return 'marketing';
  }
  static getKeywords(): string[] {
    return ['search', 'find', 'filter', 'autocomplete', 'form', 'hero'];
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

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    const f = (key: string): string => this.$t(`page-builder.sections.search.fields.${key}`);

    return [
      { type: 'text', key: 'title', label: f('title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: f('subtitle'), multiLang: true },
      getSelectOption(
        'variant',
        f('variant.title'),
        { card: f('variant.items.card'), stacked: f('variant.items.stacked') },
        'card'
      ),
      {
        type: 'compact-list',
        key: 'fields',
        label: f('fields'),
        value: (this.getMainData() as any)['fields'] ?? [],
        inputs: [
          { type: 'text', key: 'key', label: f('field-key'), help: f('field-key-help') },
          { type: 'text', key: 'label', label: f('field-label'), multiLang: true },
          { type: 'text', key: 'placeholder', label: f('field-placeholder'), multiLang: true },
          { type: 'text', key: 'type', label: f('field-type'), help: f('field-type-help'), value: 'text' },
          { type: 'switch', key: 'required', label: f('field-required'), value: false },
          { type: 'text', key: 'required-message', label: f('field-required-message'), multiLang: true },
          { type: 'textarea', key: 'options', label: f('field-options'), help: f('field-options-help') },
          { type: 'text', key: 'options-url', label: f('field-options-url'), help: f('field-options-url-help') },
          { type: 'text', key: 'query-param', label: f('field-query-param'), placeholder: 'q' },
          { type: 'text', key: 'result-path', label: f('field-result-path'), placeholder: 'data' },
          { type: 'text', key: 'value-key', label: f('field-value-key'), placeholder: 'value' },
          { type: 'text', key: 'label-key', label: f('field-label-key'), placeholder: 'label' },
          {
            type: 'spin-number',
            key: 'min-chars',
            label: f('field-min-chars'),
            options: { min: 0, max: 10, step: 1 },
            value: 2
          }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          addButtonText: f('add-field')
        }
      },
      { type: 'text', key: 'submit-label', label: f('submit-label'), multiLang: true },
      { type: 'text', key: 'submit-url', label: f('submit-url'), help: f('submit-url-help') },
      { type: 'textarea', key: 'submit-fallbacks', label: f('submit-fallbacks'), help: f('submit-fallbacks-help') },
      { type: 'text', key: 'trust-text', label: f('trust-text'), multiLang: true }
    ];
  }

  /**
   * Laid under every saved schema, so it is kept to what a page cannot suffer from: a default message, URL or
   * placeholder would leak into a page that left it out on purpose.
   */
  public getDefaultSchema() {
    return {
      data: {
        main: {
          variant: 'card',
          fields: [{ key: 'q', label: { en: 'What are you looking for?', uk: 'Що шукаєте?' }, type: 'text' }]
        }
      }
    };
  }
}
