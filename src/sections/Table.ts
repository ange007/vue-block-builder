import BaseSection from '../core/BaseSection';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/table.svg';
import type { IDataSourceConfig } from '../core/interfaces';
import { getSelectOption, getToggleOption } from '../schema/fieldOptions';

export default class Table extends BaseSection {
  static _identifier = 'table';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'table';
  }
  static getTitle(): string | undefined {
    return 'Table';
  }
  static getDescription(): string | undefined {
    return 'A data table with formatted numbers, prices and links';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['table', 'data', 'prices', 'spec', 'grid', 'rows'];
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

  /** The rows are a list in `main.rows`, not child blocks. Row fields are the column keys. */
  public getDataSourceConfig(): IDataSourceConfig {
    const columns = (this.getMainData() as any)['columns'];
    const keys: string[] = Array.isArray(columns)
      ? columns.map(col => String(col?.key ?? '').trim()).filter(key => key !== '')
      : [];

    return {
      mode: 'custom',
      rowsKey: 'rows',
      itemFields: keys,
      description:
        'Endpoint must return an array of row objects whose fields are the column keys set above. Map other field ' +
        'names to a column key in the mapping below. A link column takes a URL, or an object with label and url.',
      sample: [Object.fromEntries((keys.length ? keys : ['key']).map(key => [key, '...']))],
      apply: (element, data) => {
        if (!Array.isArray(data)) {
          console.warn('[PB][DataSource] Table: expected an array of row objects');

          return;
        }

        element.setData({ main: { rows: data.filter(row => row && typeof row === 'object') } });
      }
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    const f = (key: string): string => this.$t(`page-builder.sections.table.fields.${key}`);

    return [
      { type: 'text', key: 'title', label: f('title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: f('subtitle'), multiLang: true },
      { type: 'text', key: 'caption', label: f('caption'), help: f('caption-help'), multiLang: true },
      {
        type: 'compact-list',
        key: 'columns',
        label: f('columns.title'),
        value: (this.getMainData() as any)['columns'] ?? [],
        inputs: [
          { type: 'text', key: 'key', label: f('columns.key'), help: f('columns.key-help') },
          { type: 'text', key: 'header', label: f('columns.header'), multiLang: true },
          getSelectOption(
            'format',
            f('columns.format.title'),
            {
              text: f('columns.format.items.text'),
              number: f('columns.format.items.number'),
              currency: f('columns.format.items.currency'),
              link: f('columns.format.items.link')
            },
            'text'
          ),
          getSelectOption(
            'align',
            f('columns.align.title'),
            {
              left: f('columns.align.items.left'),
              center: f('columns.align.items.center'),
              right: f('columns.align.items.right')
            },
            'left'
          ),
          { type: 'text', key: 'currency', label: f('columns.currency'), help: f('columns.currency-help') },
          {
            type: 'spin-number',
            key: 'decimals',
            label: f('columns.decimals'),
            help: f('columns.decimals-help'),
            options: { min: 0, max: 6, step: 1 }
          },
          { type: 'text', key: 'link-text', label: f('columns.link-text'), multiLang: true }
        ],
        options: { allowSort: true, allowAdd: true, allowRemove: true, addButtonText: f('columns.add-button') }
      },
      { type: 'textarea', key: 'rows', label: f('rows'), help: f('rows-help'), value: this.rowsAsText() },
      getToggleOption('row-header', f('row-header'), true),
      getToggleOption('striped', f('striped'), false),
      getToggleOption('sticky-header', f('sticky-header'), false)
    ];
  }

  /** Static rows are typed as lines; rows that came from a data source (objects) are not edited here. */
  private rowsAsText(): string {
    const rows = (this.getMainData() as any)['rows'];

    return typeof rows === 'string' ? rows : '';
  }

  /** Laid under every saved schema: no columns and no rows, so a page that left them out shows nothing invented. */
  public getDefaultSchema() {
    return { data: { main: {} } };
  }
}
