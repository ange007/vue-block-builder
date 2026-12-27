import BaseSection from '../core/BaseSection';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/comparison.svg';

export default class Comparison extends BaseSection {
  static _identifier = 'comparison';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'layout-split';
  }
  static getTitle(): string | undefined {
    return 'Comparison';
  }
  static getDescription(): string | undefined {
    return 'Two or more options compared on rows of criteria';
  }
  static getCategory(): string {
    return 'content';
  }
  static getKeywords(): string[] {
    return ['comparison', 'compare', 'versus', 'vs', 'table', 'checklist', 'features'];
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

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    const f = (key: string): string => this.$t(`page-builder.sections.comparison.fields.${key}`);

    return [
      { type: 'text', key: 'title', label: f('title'), multiLang: true },
      { type: 'text', key: 'subtitle', label: f('subtitle'), multiLang: true },
      {
        type: 'compact-list',
        key: 'columns',
        label: f('columns.title'),
        value: (this.getMainData() as any)['columns'] ?? [],
        inputs: [
          { type: 'text', key: 'title', label: f('columns.name'), multiLang: true },
          { type: 'switch', key: 'highlight', label: f('columns.highlight'), value: false },
          { type: 'text', key: 'note', label: f('columns.note'), multiLang: true }
        ],
        options: { allowSort: true, allowAdd: true, allowRemove: true, addButtonText: f('columns.add-button') }
      },
      {
        type: 'compact-list',
        key: 'rows',
        label: f('rows.title'),
        value: (this.getMainData() as any)['rows'] ?? [],
        inputs: [
          { type: 'text', key: 'criterion', label: f('rows.criterion'), multiLang: true },
          { type: 'textarea', key: 'values', label: f('rows.values'), help: f('rows.values-help'), multiLang: true }
        ],
        options: { allowSort: true, allowAdd: true, allowRemove: true, addButtonText: f('rows.add-button') }
      },
      { type: 'text', key: 'criteria-header', label: f('criteria-header'), multiLang: true },
      { type: 'text', key: 'highlight-label', label: f('highlight-label'), multiLang: true },
      { type: 'text', key: 'yes-label', label: f('yes-label'), help: f('mark-label-help'), multiLang: true },
      { type: 'text', key: 'no-label', label: f('no-label'), multiLang: true },
      { type: 'text', key: 'none-label', label: f('none-label'), multiLang: true }
    ];
  }

  /** Laid under every saved schema: no columns and no rows, so a page that left them out shows nothing invented. */
  public getDefaultSchema() {
    return { data: { main: {} } };
  }
}
