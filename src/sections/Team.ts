import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/team.svg';
import { getGridColumnsOption, getGapOption } from '../schema/fieldOptions';
import type { IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';

export default class Team extends BaseSection {
  static _identifier = 'team';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'people-fill';
  }
  static getTitle(): string | undefined {
    return 'Team';
  }
  static getDescription(): string | undefined {
    return 'Team members grid';
  }
  static getKeywords(): string[] {
    return ['team', 'members', 'people', 'staff', 'crew'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'social-proof';
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'items',
      childIdentifier: 'team-member',
      description: 'Endpoint must return an array of team member objects.',
      sample: [{ name: 'Alice Smith', role: 'CEO', photo: 'https://...', bio: 'Short bio' }]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.team.fields.team-members'),
      childIdentifier: 'team-member',
      displayField: 'name'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'title', label: this.$t('page-builder.sections.team.fields.title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: this.$t('page-builder.sections.team.fields.subtitle'), multiLang: true },
      getGridColumnsOption([2, 3, 4], 3),
      getGapOption()
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: { columns: '3' },
        additional: { style: { 'bg-color': '#f9fafb' } }
      },
      items: [
        {
          identifier: 'team-member',
          data: {
            main: {
              name: { en: 'Alex Brown', uk: 'Олексій Бондаренко' },
              role: { en: 'CEO & Co-Founder', uk: 'CEO та співзасновник' }
            }
          }
        },
        {
          identifier: 'team-member',
          data: {
            main: {
              name: { en: 'Sara Lee', uk: 'Сара Лі' },
              role: { en: 'Lead Designer', uk: 'Головний дизайнер' }
            }
          }
        },
        {
          identifier: 'team-member',
          data: {
            main: {
              name: { en: 'Mike Chen', uk: 'Майк Чен' },
              role: { en: 'Head of Engineering', uk: 'Керівник розробки' }
            }
          }
        }
      ]
    };
  }
}
