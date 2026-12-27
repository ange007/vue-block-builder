import BaseSection from '../core/BaseSection';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/link-list.svg';
import type { IDataSourceConfig } from '../core/interfaces';
import { getGapOption } from '../schema/fieldOptions';

export default class LinkList extends BaseSection {
  static _identifier = 'link-list';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'link-45deg';
  }
  static getTitle(): string | undefined {
    return 'Link list';
  }
  static getDescription(): string | undefined {
    return 'A titled grid of links, each with an optional badge and icon';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['links', 'link list', 'sitemap', 'directory', 'popular', 'tags'];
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

  /** The links are a list in `main.items`, not child blocks, so the rows replace that list. */
  public getDataSourceConfig(): IDataSourceConfig {
    return {
      mode: 'custom',
      rowsKey: 'items',
      itemFields: ['label', 'url', 'badge', 'icon'],
      description:
        'Endpoint must return an array of link objects: label, url and optionally badge (a count or a hint) and icon ' +
        '(an icon name). Map other field names in the mapping below.',
      sample: [{ label: 'Kyiv', url: '/cities/kyiv', badge: '124', icon: 'geo-alt' }],
      apply: (element, data) => {
        if (!Array.isArray(data)) {
          console.warn('[PB][DataSource] LinkList: expected an array of link objects');

          return;
        }

        element.setData({ main: { items: data.filter(row => row && typeof row === 'object') } });
      }
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    const f = (key: string): string => this.$t(`page-builder.sections.link-list.fields.${key}`);

    return [
      { type: 'text', key: 'title', label: f('title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: f('subtitle'), multiLang: true },
      {
        type: 'select',
        key: 'columns',
        label: f('columns'),
        items: Object.fromEntries([2, 3, 4, 5, 6].map(n => [String(n), String(n)])),
        value: '3'
      },
      getGapOption(),
      {
        type: 'compact-list',
        key: 'items',
        label: f('items.title'),
        value: (this.getMainData() as any)['items'] ?? [],
        inputs: [
          { type: 'text', key: 'label', label: f('items.label'), multiLang: true },
          { type: 'text', key: 'url', label: f('items.url'), help: f('items.url-help') },
          { type: 'text', key: 'badge', label: f('items.badge'), help: f('items.badge-help'), multiLang: true },
          { type: 'icon-picker', key: 'icon', label: f('items.icon') }
        ],
        options: {
          allowSort: true,
          allowAdd: true,
          allowRemove: true,
          addButtonText: f('items.add-button')
        }
      },
      { type: 'text', key: 'show-all-label', label: f('show-all-label'), multiLang: true },
      { type: 'text', key: 'show-all-url', label: f('show-all-url'), help: f('show-all-url-help') }
    ];
  }

  /** Laid under every saved schema: no links, no label, nothing a page that left them out could show by accident. */
  public getDefaultSchema() {
    return { data: { main: { columns: 3 } } };
  }
}
