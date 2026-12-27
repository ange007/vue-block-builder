import BaseSection from '../core/BaseSection';
import type { IStructuralChildrenConfig } from '../core/interfaces';
import { getGapOption } from '../schema/fieldOptions';

export default class FeatureRows extends BaseSection {
  static _identifier = 'feature-rows';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'view-stacked';
  }
  static getTitle(): string | undefined {
    return 'Feature Rows';
  }
  static getDescription(): string | undefined {
    return 'Alternating media + text rows (zig-zag) — classic SaaS landing pattern';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['feature rows', 'zig-zag', 'media', 'alternating', 'showcase'];
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.feature-rows.fields.rows'),
      childIdentifier: 'feature-row',
      displayField: 'title'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [getGapOption(160)];
  }

  public getDefaultSchema() {
    return {
      data: { main: { gap: 64 } },
      items: [
        {
          identifier: 'feature-row',
          data: {
            main: {
              media: 'https://placehold.co/560x360/eef2ff/6366f1?text=Image',
              badge: { en: 'Highlight', uk: 'Акцент' },
              title: { en: 'First feature', uk: 'Перша можливість' },
              text: {
                en: '<p>Describe the first feature: what it does and why it matters.</p>',
                uk: '<p>Опишіть першу можливість: що вона робить і чому це важливо.</p>'
              },
              bullets: [
                { text: { en: 'A short supporting point', uk: 'Короткий допоміжний пункт' } },
                { text: { en: 'Another supporting point', uk: 'Ще один допоміжний пункт' } }
              ],
              cta: { text: { en: 'Learn more', uk: 'Детальніше' }, url: '#' },
              'image-side': 'auto'
            }
          }
        },
        {
          identifier: 'feature-row',
          data: {
            main: {
              media: 'https://placehold.co/560x360/ecfdf5/10b981?text=Image',
              badge: { en: 'Another', uk: 'Ще одна' },
              title: { en: 'Second feature', uk: 'Друга можливість' },
              text: {
                en: '<p>Describe the second feature in the same way.</p>',
                uk: '<p>Опишіть другу можливість так само.</p>'
              },
              cta: { text: { en: 'Learn more', uk: 'Детальніше' }, url: '#' },
              'image-side': 'auto'
            }
          }
        }
      ]
    };
  }
}
