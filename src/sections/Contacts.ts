import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig } from '../core/interfaces';
import { getSelectOption, getToggleOption } from '../schema/fieldOptions';
import type { TStructuredDataKind } from '../composables/useStructuredData';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/contacts.svg';

export default class Contacts extends BaseSection {
  static _identifier = 'contacts';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'geo-alt-fill';
  }
  static getTitle(): string | undefined {
    return 'Contacts';
  }
  static getDescription(): string | undefined {
    return 'Address, phone, email, map';
  }
  static getCategory(): string {
    return 'footer';
  }
  static getKeywords(): string[] {
    return ['contact', 'contacts', 'form', 'address', 'phone'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  /** True when the author asked for Organization / LocalBusiness JSON-LD; the renderer then announces the section before it renders. */
  public hasStructuredData(): boolean {
    return !!this.getData('main.json-ld', false);
  }

  public structuredDataKind(): TStructuredDataKind {
    return 'organization';
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'single',
      description: 'Endpoint must return a contacts object with address, phone, email fields.',
      sample: { phone: '+1 555 0000', email: 'hi@example.com', address: '123 Main St', 'map-url': '' }
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'title',
        identifier: 'header',
        defaultData: { text: { en: 'Contact Us', uk: "Зв'яжіться з нами" }, size: 2 }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'text',
        key: 'address',
        label: this.$t('page-builder.sections.contacts.fields.address'),
        multiLang: true
      },
      { type: 'text', key: 'phone', label: this.$t('page-builder.sections.contacts.fields.phone') },
      { type: 'text', key: 'email', label: this.$t('page-builder.sections.contacts.fields.email') },
      { type: 'text', key: 'map-url', label: this.$t('page-builder.sections.contacts.fields.map-url') },
      {
        type: 'compact-list',
        key: 'social',
        label: this.$t('page-builder.sections.contacts.fields.social'),
        value: (this.getMainData() as any)['social'] ?? [],
        inputs: [
          {
            type: 'select',
            key: 'platform',
            label: this.$t('page-builder.sections.contacts.fields.social-platform.title'),
            items: {
              facebook: this.$t('page-builder.sections.contacts.fields.social-platform.items.facebook'),
              instagram: this.$t('page-builder.sections.contacts.fields.social-platform.items.instagram'),
              twitter: this.$t('page-builder.sections.contacts.fields.social-platform.items.twitter'),
              linkedin: this.$t('page-builder.sections.contacts.fields.social-platform.items.linkedin'),
              youtube: this.$t('page-builder.sections.contacts.fields.social-platform.items.youtube'),
              tiktok: this.$t('page-builder.sections.contacts.fields.social-platform.items.tiktok'),
              telegram: this.$t('page-builder.sections.contacts.fields.social-platform.items.telegram'),
              other: this.$t('page-builder.sections.contacts.fields.social-platform.items.other')
            },
            value: 'facebook'
          },
          { type: 'text', key: 'url', label: this.$t('page-builder.sections.contacts.fields.social-url') }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          minItems: 0,
          maxItems: 10,
          addButtonText: this.$t('page-builder.sections.contacts.fields.social-add-button')
        }
      },
      getToggleOption('json-ld', this.$t('page-builder.sections.contacts.fields.json-ld'), false),
      getSelectOption(
        'json-ld-type',
        this.$t('page-builder.sections.contacts.fields.json-ld-type.title'),
        {
          organization: this.$t('page-builder.sections.contacts.fields.json-ld-type.items.organization'),
          localbusiness: this.$t('page-builder.sections.contacts.fields.json-ld-type.items.localbusiness')
        },
        'organization'
      ),
      { type: 'text', key: 'json-ld-name', label: this.$t('page-builder.sections.contacts.fields.json-ld-name') },
      { type: 'text', key: 'json-ld-url', label: this.$t('page-builder.sections.contacts.fields.json-ld-url') }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          address: { en: '123 Main St, New York, NY 10001', uk: 'вул. Хрещатик 1, Київ, 01001' },
          phone: '+1 (555) 000-0000',
          email: 'hello@example.com',
          'map-url': '',
          social: []
        }
      }
    };
  }
}
