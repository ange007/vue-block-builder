import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/cards-row.svg';
import { getGapOption } from '../schema/fieldOptions';

export default class CardsRow extends BaseSection {
  static _identifier = 'cards-row';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return undefined;
  }
  static getTitle(): string | undefined {
    return 'Cards Row';
  }
  static getDescription(): string | undefined {
    return 'Row of card blocks in columns';
  }
  static getKeywords(): string[] {
    return ['cards', 'row', 'two-up', 'duo'];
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
  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [getGapOption()];
  }

  public getDefaultSchema() {
    return {
      data: { main: {} },
      items: [
        {
          identifier: 'column',
          props: { size: 6 },
          items: [{ identifier: 'card', data: { main: { title: 'Card 1' } } }]
        },
        {
          identifier: 'column',
          props: { size: 6 },
          items: [{ identifier: 'card', data: { main: { title: 'Card 2' } } }]
        }
      ]
    };
  }
}
