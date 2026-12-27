import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/announcement-bar.svg';
import { getColorVariants, getToggleOption } from '../schema/fieldOptions';

export default class AnnouncementBar extends BaseSection {
  static _identifier = 'announcement-bar';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'megaphone';
  }
  static getTitle(): string | undefined {
    return 'Announcement Bar';
  }
  static getDescription(): string | undefined {
    return 'Top promo strip with optional CTA and close button';
  }
  static getCategory(): string {
    return 'marketing';
  }
  static getKeywords(): string[] {
    return ['announcement', 'banner', 'promo', 'top', 'bar', 'notification', 'ribbon'];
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
      mode: 'single',
      description: 'Endpoint must return a promo object with text, link, and link-text fields.',
      sample: { text: 'Limited offer — 50% off!', link: '/shop', 'link-text': 'Shop now' }
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'text',
        identifier: 'text',
        defaultData: {
          text: { en: '🎉 Limited offer — 50% off all plans this week!', uk: '🎉 Акція тижня — 50% на всі тарифи!' }
        }
      },
      {
        role: 'cta-link',
        identifier: 'button',
        defaultData: { text: { en: 'Shop now', uk: 'Купити' }, url: '#', variant: 'light' }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'select',
        key: 'bg-variant',
        label: this.$t('page-builder.sections.announcement-bar.fields.bg-variant.title'),
        items: getColorVariants({
          custom: this.$t('page-builder.sections.announcement-bar.fields.bg-variant.items.custom'),
          none: this.$t('page-builder.items.none')
        }),
        value: 'primary',
        options: { profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'bg-color',
        label: this.$t('page-builder.sections.announcement-bar.fields.bg-color'),
        options: { useThemeColors: true, visible: { 'bg-variant': 'custom' }, profileScoped: true }
      },
      {
        type: 'color-palette',
        key: 'text-color',
        label: this.$t('page-builder.sections.announcement-bar.fields.text-color'),
        options: { useThemeColors: true, visible: { 'bg-variant': 'custom' }, profileScoped: true }
      },
      getToggleOption('dismissible', this.$t('page-builder.sections.announcement-bar.fields.dismissible'), true),
      { type: 'text', key: 'storage-key', label: this.$t('page-builder.sections.announcement-bar.fields.storage-key') }
    ];
  }

  public getTextColorOverrideTarget(): { key: string; variantKey?: string } | null {
    return { key: 'text-color' };
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          'bg-variant': 'primary',
          dismissible: true,
          'storage-key': 'pb-announcement-1'
        }
      }
    };
  }
}
