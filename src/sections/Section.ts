// @ts-nocheck — type errors that have nothing to do with the Vue version remain here (see `tsc` with this line removed); fix them, then drop this line
import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/section.svg';

import { IBaseSchemaElement, TBaseElementStructure } from '../core/interfaces';

export default class Section extends BaseSection {
  static _identifier = 'section';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'layout-three-columns';
  }
  static getTitle(): string | undefined {
    return 'Empty Section';
  }
  static getDescription(): string | undefined {
    return 'Blank section with custom columns';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['empty', 'blank', 'section', 'columns', 'layout', 'row'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      {
        type: 'select',
        key: 'vertical-align',
        label: this.$t('page-builder.options.section.vertical-align'),
        items: {
          start: this.$t('page-builder.items.align.start'),
          center: this.$t('page-builder.items.align.center'),
          end: this.$t('page-builder.items.align.end'),
          stretch: this.$t('page-builder.sections.section.fields.vertical-align.items.stretch')
        }
      },
      {
        type: 'spin-number',
        key: 'gap',
        label: this.$t('page-builder.utils.gap.label'),
        options: { min: 0, max: 80, step: 4 }
      },
      this.readColumnOptions()
    ];
  }

  public canBeInserted(): boolean {
    return true;
  }

  /** Syncs child columns with the `main.columns` list: each `{ size }` updates an existing column or creates one. */
  public setData(data: any): this {
    super.setData(data);
    const columns = data?.main?.columns;

    if (Array.isArray(columns)) {
      this.syncColumns(columns);
    }

    return this;
  }

  private syncColumns(columnsData: any[]): void {
    const items = this.getItems();

    for (let i = 0; i < columnsData.length; i++) {
      const columnSize = parseInt((columnsData[i] as any)?.size) || 6;
      const existing = items.list()[i];

      if (existing) {
        existing.setProp('size', columnSize);
      } else {
        items.addBySchema({
          identifier: 'column',
          index: i + 1,
          items: [],
          props: { size: columnSize }
        });
      }
    }

    while (items.count() > columnsData.length) {
      const last = items.list()[items.count() - 1];

      if (!last) {
        break;
      }

      items.removeById(last.getId());
    }
  }

  public getAllData(): Record<string, unknown> {
    const base = super.getAllData() as any;
    const columns = this.getItems()
      .list()
      .map(item => ({
        size: item.getProp('size') ?? 6
      }));

    return {
      ...base,
      main: { ...(base?.main ?? {}), columns }
    };
  }

  public getDefaultSchema() {
    return {
      data: {
        main: { size: 'boxed' }
      },
      items: [
        { identifier: 'column', props: { size: 6 }, data: {} },
        { identifier: 'column', props: { size: 6 }, data: {} }
      ]
    };
  }

  private parseColumnItems(items: IBaseSchemaElement[]): Record<string, unknown>[] {
    let defaultSize = Math.round(12 / Math.max(items.length, 1));

    if (defaultSize < 3) {
      defaultSize = 3;
    }

    return items.map(item => ({
      size: item.getProp('size') || defaultSize
    }));
  }

  private readColumnOptions(): Record<string, unknown> {
    const columns = this.parseColumnItems(this.getItems().list());

    return {
      type: 'compact-list',
      key: 'columns',
      label: this.$t('page-builder.section.columns'),
      value: columns,
      inputs: [
        {
          type: 'spin-number',
          key: 'size',
          label: '',
          value: 6,
          options: { min: 1, max: 12, step: 1 }
        }
      ],
      options: {
        allowSort: true,
        allowRemove: true,
        allowAdd: true,
        minItems: 1,
        maxItems: 12,
        addButtonText: this.$t('page-builder.section.add-column')
      }
    };
  }
}
