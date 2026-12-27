import BaseSection from '../core/BaseSection';
import type { IChildSlot, IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/timeline.svg';

export default class Timeline extends BaseSection {
  static _identifier = 'timeline';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'clock-history';
  }
  static getTitle(): string | undefined {
    return 'Timeline';
  }
  static getDescription(): string | undefined {
    return 'Vertical timeline of events / milestones';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['timeline', 'history', 'process', 'steps', 'milestones', 'events'];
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
      mode: 'items',
      childIdentifier: 'timeline-item',
      description: 'Endpoint must return an array of timeline event objects.',
      sample: [
        { date: '2024', title: 'Event title', content: '<p>Description</p>', icon: 'rocket-takeoff', color: 'primary' }
      ]
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.timeline.fields.events'),
      childIdentifier: 'timeline-item',
      displayField: 'title'
    };
  }

  public getChildSlots(): IChildSlot[] {
    return [
      { role: 'title', identifier: 'header', defaultData: { text: { en: 'Our Journey', uk: 'Наш шлях' }, size: 2 } }
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { 'content-align': 'center' } },
      items: [
        {
          identifier: 'timeline-item',
          data: {
            main: {
              date: { en: '2020', uk: '2020' },
              title: { en: 'Founded', uk: 'Заснування' },
              content: { en: '<p>Started with a small team.</p>', uk: '<p>Почали з невеликої команди.</p>' },
              icon: 'rocket-takeoff',
              color: 'primary'
            }
          }
        },
        {
          identifier: 'timeline-item',
          data: {
            main: {
              date: { en: '2022', uk: '2022' },
              title: { en: 'First 1K customers', uk: 'Перша тисяча клієнтів' },
              content: { en: '<p>We hit our first major milestone.</p>', uk: '<p>Перший великий етап позаду.</p>' },
              icon: 'people-fill',
              color: 'success'
            }
          }
        },
        {
          identifier: 'timeline-item',
          data: {
            main: {
              date: { en: '2024', uk: '2024' },
              title: { en: 'Going global', uk: 'Вихід на глобальний ринок' },
              content: { en: '<p>Launched in 12 new countries.</p>', uk: '<p>Запущено в 12 нових країнах.</p>' },
              icon: 'globe',
              color: 'warning'
            }
          }
        }
      ]
    };
  }
}
