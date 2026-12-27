import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';
import { getGridColumnsOption, getGapOption, getToggleOption, getSelectOption } from '../schema/fieldOptions';

export default class Steps extends BaseSection {
  static _identifier = 'steps';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'list-ol';
  }
  static getTitle(): string | undefined {
    return 'Steps';
  }
  static getDescription(): string | undefined {
    return 'Numbered how-it-works steps, horizontal or vertical, with an optional connector';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['steps', 'how-it-works', 'process', 'numbered', 'onboarding'];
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
      childIdentifier: 'step-item',
      description: 'Endpoint must return an array of step objects: title, text and optionally icon and icon-color.',
      sample: [{ icon: '1-circle', 'icon-color': 'primary', title: 'Sign up', text: '<p>Create an account.</p>' }]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.steps.fields.steps'),
      childIdentifier: 'step-item',
      displayField: 'title'
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'title',
        identifier: 'header',
        defaultData: { text: { en: 'How it works', uk: 'Як це працює' }, size: 2 }
      },
      {
        role: 'subtitle',
        identifier: 'text',
        defaultData: { text: { en: 'Three steps to get started.', uk: 'Три кроки для початку.' } }
      }
    ];
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getSelectOption(
        'layout',
        this.$t('page-builder.sections.steps.fields.layout.title'),
        {
          horizontal: this.$t('page-builder.sections.steps.fields.layout.items.horizontal'),
          vertical: this.$t('page-builder.sections.steps.fields.layout.items.vertical')
        },
        'horizontal'
      ),
      getToggleOption('connector', this.$t('page-builder.sections.steps.fields.connector'), true),
      getToggleOption('numbered', this.$t('page-builder.sections.steps.fields.numbered'), true),
      getGridColumnsOption([2, 3, 4], 3),
      getGapOption()
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { layout: 'horizontal', connector: true, numbered: true, columns: 3, 'content-align': 'center' } },
      items: [
        {
          identifier: 'step-item',
          data: {
            main: {
              icon: '1-circle',
              'icon-color': 'primary',
              title: { en: 'Step one', uk: 'Крок перший' },
              text: {
                en: '<p>Describe what happens first, in a sentence or two.</p>',
                uk: '<p>Опишіть, що відбувається спочатку, одним-двома реченнями.</p>'
              }
            }
          }
        },
        {
          identifier: 'step-item',
          data: {
            main: {
              icon: '2-circle',
              'icon-color': 'primary',
              title: { en: 'Step two', uk: 'Крок другий' },
              text: { en: '<p>Describe what comes next.</p>', uk: '<p>Опишіть, що відбувається далі.</p>' }
            }
          }
        },
        {
          identifier: 'step-item',
          data: {
            main: {
              icon: '3-circle',
              'icon-color': 'primary',
              title: { en: 'Step three', uk: 'Крок третій' },
              text: { en: '<p>Describe the result.</p>', uk: '<p>Опишіть результат.</p>' }
            }
          }
        }
      ]
    };
  }
}
