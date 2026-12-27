import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/cards.svg';
import { getGridColumnsOption, getGapOption } from '../schema/fieldOptions';

import { replaceRows } from '../core/dataSourceRows';
import type { IDataSourceConfig, IStructuralChildrenConfig } from '../core/interfaces';

/**
 * A row of an endpoint in the card's own terms: the flat `button-text` / `button-url` become the card's button, and
 * `note` its bottom line. `description` is read as `content` (what the sample named it before).
 */
function cardRow(row: Record<string, any>): Record<string, unknown> {
  const { 'button-text': buttonText, 'button-url': buttonUrl, note, description, ...rest } = row;
  const card: Record<string, unknown> = { ...rest };

  if (card.content === undefined && description !== undefined) {
    card.content = description;
  }

  if (card['footer-bar'] === undefined && note !== undefined && note !== '') {
    card['footer-bar'] = note;
  }

  if (card.button === undefined && (buttonText || buttonUrl)) {
    card.button = { text: buttonText || buttonUrl, url: buttonUrl || '' };
  }

  return card;
}

export default class Cards extends BaseSection {
  static _identifier = 'cards';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'grid';
  }
  static getTitle(): string | undefined {
    return 'Cards Grid';
  }
  static getDescription(): string | undefined {
    return 'Grid of card blocks';
  }
  static getKeywords(): string[] {
    return ['cards', 'features', 'grid', 'tiles'];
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

  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'items',
      childIdentifier: 'card',
      itemFields: ['title', 'content', 'image', 'note', 'button-text', 'button-url'],
      description:
        'Endpoint must return an array of card objects: title, content and optionally image (a URL), note (an extra ' +
        'line under the card, e.g. a price), button-text and button-url.',
      sample: [
        {
          title: 'Card title',
          content: 'Card text',
          image: 'https://example.com/picture.jpg',
          note: 'from $10',
          'button-text': 'Details',
          'button-url': '/page'
        }
      ],
      apply: (element, data) => {
        if (!Array.isArray(data)) {
          console.warn('[PB][DataSource] Cards: expected an array of card objects');

          return;
        }

        const rows = data.filter(row => row && typeof row === 'object').map(cardRow);

        for (const { child, row } of replaceRows(element, 'card', rows)) {
          // A card is created with every slot it can have; a row that names no button gets none.
          if (!row.button) {
            const button = child
              .getItems()
              .list()
              .find(item => item.getProp('role') === 'button');

            if (button) {
              child.getItems().removeById(String(button.getId()));
            }
          }
        }
      }
    };
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.cards.fields.cards'),
      childIdentifier: 'card',
      displayField: 'title'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'title', label: this.$t('page-builder.sections.cards.fields.title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: this.$t('page-builder.sections.cards.fields.subtitle'), multiLang: true },
      getGridColumnsOption([1, 2, 3, 4], 3),
      getGapOption()
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { title: { en: 'Our Features', uk: 'Наші переваги' }, columns: 3 } },
      items: [
        { identifier: 'card', data: { main: { title: 'Card 1' } } },
        { identifier: 'card', data: { main: { title: 'Card 2' } } },
        { identifier: 'card', data: { main: { title: 'Card 3' } } }
      ]
    };
  }
}
