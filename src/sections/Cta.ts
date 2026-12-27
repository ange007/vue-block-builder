import BaseSection from '../core/BaseSection';
import type { IBaseSchemaElement, IChildSlot, IFreeContentSlot, ISectionVariant } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/cta.svg';
import { getSelectOption } from '../schema/fieldOptions';
import ctaVariants from './variants/cta';

export default class Cta extends BaseSection {
  static _identifier = 'cta';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'megaphone';
  }
  static getTitle(): string | undefined {
    return 'Call to Action';
  }
  static getDescription(): string | undefined {
    return 'Centered call-to-action with title, subtitle and buttons';
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'marketing';
  }
  static getKeywords(): string[] {
    return ['cta', 'call to action', 'banner'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  static getVariants(): Record<string, ISectionVariant> {
    return ctaVariants;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getChildSlots(): IChildSlot[] {
    return [
      {
        role: 'title',
        identifier: 'header',
        required: true,
        defaultData: { text: { en: 'Ready to get started?', uk: 'Готові розпочати?' }, size: 2 }
      },
      {
        role: 'subtitle',
        identifier: 'text',
        defaultData: { text: { en: 'Join thousands using our platform.', uk: 'Приєднуйтесь.' } }
      },
      {
        role: 'button-primary',
        identifier: 'button',
        defaultData: { text: { en: 'Contact Us', uk: "Зв'язатись" }, url: '#', variant: 'primary' }
      },
      {
        role: 'button-secondary',
        identifier: 'button',
        defaultData: { text: { en: 'Learn More', uk: 'Дізнатись' }, url: '#', variant: 'secondary' }
      },
      // Only rendered by the 'split-image' variant; a no-op for 'band'/'boxed'.
      { role: 'image', identifier: 'image' }
    ];
  }

  /** Free `content` slot, last, leaf elements only (no nested sections); rendered after the fixed role children. */
  public getFreeContentSlots(): IFreeContentSlot[] {
    return [
      {
        identifier: 'content',
        position: 'last',
        items: [
          { identifier: 'button' },
          { identifier: 'text' },
          { identifier: 'video' },
          { identifier: 'image' },
          { identifier: 'raw' }
        ]
      }
    ];
  }

  /**
   * Free-slot children, in insertion order: marked by a `freeSlot` meta field (or `meta.role === 'free-slot'`,
   * which wins over a colliding fixed `role`), or with a missing/empty `role`, or a `role` outside
   * `getChildSlots()`. Defaults to the Cta's own items.
   */
  public getFreeSlotChildren(children?: IBaseSchemaElement[]): IBaseSchemaElement[] {
    const list: IBaseSchemaElement[] = children ?? this.getItems().list();
    const fixedRoles = new Set<string>(this.getChildSlots().map(slot => slot.role));

    return list.filter(child => {
      if (!child) {
        return false;
      }

      const meta = (child as any)?.getMeta?.() ?? {};

      if (meta.freeSlot || meta.role === 'free-slot') {
        return true;
      }

      const role = child.getProp('role');

      if (!role || typeof role !== 'string' || role === '') {
        return true;
      }

      return !fixedRoles.has(role);
    });
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getSelectOption(
        'variant',
        this.$t('page-builder.sections.cta.fields.variant.title'),
        {
          band: this.$t('page-builder.sections.cta.fields.variant.items.band'),
          boxed: this.$t('page-builder.sections.cta.fields.variant.items.boxed'),
          'split-image': this.$t('page-builder.sections.cta.fields.variant.items.split-image')
        },
        'band'
      )
    ];
  }

  /** `pb-cta--<variant>` CSS hook; band gets no class, so custom CSS targeting older markup keeps working. */
  public readClasses(): string[] {
    const classes = super.readClasses();
    const variant = (this.getMainData() as any)?.variant;

    if (variant && variant !== 'band') {
      classes.push(`pb-cta--${variant}`);
    }

    return classes;
  }

  public getDefaultSchema(): any {
    return {
      data: {
        // Neutral by default: colour comes from the project schema or the brand-kit, not from the library.
        main: { 'content-align': 'center', 'vertical-padding': 'lg', variant: 'band' }
      }
    };
  }
}
