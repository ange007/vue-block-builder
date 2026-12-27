import BaseSection from '../core/BaseSection';

export default class Form extends BaseSection {
  static _identifier = 'form';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'ui-checks-grid';
  }
  static getTitle(): string | undefined {
    return 'Form';
  }
  static getDescription(): string | undefined {
    return 'Contact / lead generation form';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['form', 'contact', 'email', 'input', 'submit', 'lead'];
  }
  static getPreview(): string {
    return '';
  }

  public canBeInserted(): boolean {
    return true;
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'compact-list',
        key: 'fields',
        label: this.$t('page-builder.sections.form.fields.fields'),
        value: [],
        inputs: [
          {
            type: 'select',
            key: 'type',
            label: this.$t('page-builder.sections.form.fields.fields-type.title'),
            items: {
              text: this.$t('page-builder.sections.form.fields.fields-type.items.text'),
              email: this.$t('page-builder.sections.form.fields.fields-type.items.email'),
              tel: this.$t('page-builder.sections.form.fields.fields-type.items.tel'),
              url: this.$t('page-builder.sections.form.fields.fields-type.items.url'),
              number: this.$t('page-builder.sections.form.fields.fields-type.items.number'),
              date: this.$t('page-builder.sections.form.fields.fields-type.items.date'),
              select: this.$t('page-builder.sections.form.fields.fields-type.items.select'),
              checkbox: this.$t('page-builder.sections.form.fields.fields-type.items.checkbox'),
              textarea: this.$t('page-builder.sections.form.fields.fields-type.items.textarea'),
              file: this.$t('page-builder.sections.form.fields.fields-type.items.file'),
              image: this.$t('page-builder.sections.form.fields.fields-type.items.image'),
              hidden: this.$t('page-builder.sections.form.fields.fields-type.items.hidden'),
              iframe: this.$t('page-builder.sections.form.fields.fields-type.items.iframe')
            },
            value: 'text'
          },
          { type: 'text', key: 'label', label: this.$t('page-builder.sections.form.fields.fields-label') },
          { type: 'text', key: 'placeholder', label: this.$t('page-builder.sections.form.fields.fields-placeholder') },
          {
            type: 'switch',
            key: 'required',
            label: this.$t('page-builder.sections.form.fields.fields-required'),
            value: false
          },
          { type: 'text', key: 'options', label: this.$t('page-builder.sections.form.fields.fields-options') },
          { type: 'text', key: 'accept', label: this.$t('page-builder.sections.form.fields.fields-accept') },
          { type: 'text', key: 'src', label: this.$t('page-builder.sections.form.fields.fields-src') },
          {
            type: 'spin-number',
            key: 'step',
            label: this.$t('page-builder.sections.form.fields.fields-step'),
            options: { min: 0, max: 20, step: 1 },
            value: 0
          },
          { type: 'text', key: 'show-if-key', label: this.$t('page-builder.sections.form.fields.fields-show-if-key') },
          {
            type: 'text',
            key: 'show-if-equals',
            label: this.$t('page-builder.sections.form.fields.fields-show-if-equals')
          }
        ],
        options: {
          allowSort: true,
          allowRemove: true,
          allowAdd: true,
          addButtonText: this.$t('page-builder.sections.form.fields.fields-add-button')
        }
      },
      { type: 'text', key: 'submit-label', label: this.$t('page-builder.sections.form.fields.submit-label') },
      {
        type: 'select',
        key: 'action-type',
        label: this.$t('page-builder.sections.form.fields.action-type.title'),
        items: {
          none: this.$t('page-builder.sections.form.fields.action-type.items.none'),
          webhook: this.$t('page-builder.sections.form.fields.action-type.items.webhook'),
          email: this.$t('page-builder.sections.form.fields.action-type.items.email')
        },
        value: 'none'
      },
      { type: 'text', key: 'action-url', label: this.$t('page-builder.sections.form.fields.action-url') },
      { type: 'text', key: 'success-message', label: this.$t('page-builder.sections.form.fields.success-message') },
      {
        type: 'switch',
        key: 'multi-step',
        label: this.$t('page-builder.sections.form.fields.multi-step'),
        value: false
      }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          size: 'boxed',
          'submit-label': 'Send',
          'action-type': 'none',
          'action-url': '',
          'success-message': "Thank you! We'll be in touch.",
          fields: [
            { type: 'text', label: 'Name', placeholder: 'Your name', required: true },
            { type: 'email', label: 'Email', placeholder: 'your@email.com', required: true },
            { type: 'textarea', label: 'Message', placeholder: 'Your message', required: false }
          ]
        }
      }
    };
  }
}
