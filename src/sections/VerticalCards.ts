import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/vertical-cards.svg';
import { getGapOption, getToggleOption } from '../schema/fieldOptions';

import type { IStructuralChildrenConfig } from '../core/interfaces';

export default class VerticalCards extends BaseSection {
  static _identifier = 'vertical-cards';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'list-task';
  }
  static getTitle(): string | undefined {
    return 'Vertical Cards';
  }
  static getDescription(): string | undefined {
    return 'Vertical list of cards with optional dividers';
  }
  static getKeywords(): string[] {
    return ['cards', 'vertical', 'services', 'list'];
  }
  static getPreview(): string {
    return previewSvg;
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

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.vertical-cards.fields.cards'),
      childIdentifier: 'card',
      displayField: 'title'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.sections.vertical-cards.fields.title'),
        multiLang: true
      },
      getGapOption(),
      getToggleOption('divider', this.$t('page-builder.sections.vertical-cards.fields.divider'), false)
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { title: { en: 'Features', uk: 'Можливості' } } },
      items: [
        { identifier: 'card', data: { main: { title: 'Item 1' } } },
        { identifier: 'card', data: { main: { title: 'Item 2' } } }
      ]
    };
  }
}
