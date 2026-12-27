import BaseSection from '../core/BaseSection';
import type { IBaseSchemaElement, IChildSlot, IFreeContentSlot, ISectionVariant } from '../core/interfaces';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/hero.svg';
import { getSelectOption } from '../schema/fieldOptions';
import heroVariants from './variants/hero';

// @ts-ignore
import * as _ from 'lodash-es';

export default class Hero extends BaseSection {
  static _identifier = 'hero';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'layout-text-sidebar-reverse';
  }
  static getTitle(): string | undefined {
    return 'Hero';
  }
  static getDescription(): string | undefined {
    return 'Landing hero section with title, subtitle and CTA buttons';
  }
  static getCategory(): string {
    return 'marketing';
  }
  static getKeywords(): string[] {
    return ['hero', 'banner', 'landing', 'header', 'cover'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  static getVariants(): Record<string, ISectionVariant> {
    return heroVariants;
  }

  public canBeInserted(): boolean {
    return true;
  }

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getChildSlots(): IChildSlot[] {
    return [
      { role: 'badge', identifier: 'badge' },
      {
        role: 'title',
        identifier: 'header',
        required: true,
        defaultData: { text: { en: 'Your Hero Title', uk: 'Заголовок секції' }, size: 1 }
      },
      {
        role: 'subtitle',
        identifier: 'text',
        defaultData: { text: { en: 'Describe your product or service.', uk: 'Опишіть продукт.' } }
      },
      { role: 'image', identifier: 'image' },
      {
        role: 'button-primary',
        identifier: 'button',
        defaultData: { text: { en: 'Get Started', uk: 'Розпочати' }, url: '#', variant: 'primary' }
      },
      {
        role: 'button-secondary',
        identifier: 'button',
        defaultData: { text: { en: 'Learn More', uk: 'Дізнатись' }, url: '#', variant: 'secondary' }
      }
    ];
  }

  /** Free content slot: leaf elements only (no nested sections), rendered after the fixed role children. */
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
   * `getChildSlots()`. Defaults to the Hero's own items.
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
    const additional = (this.getAdditionalData() as any) ?? {};
    const hasBgImage = !!additional?.style?.['bg-image'];
    const main = (this.getMainData() as any) ?? {};
    const isWithForm = main.variant === 'with-form';

    const opts: Record<string, unknown>[] = [
      // 'split-media' keeps the rendering of Heroes saved before this option existed.
      getSelectOption(
        'variant',
        this.$t('page-builder.sections.hero.fields.variant.title'),
        {
          'split-media': this.$t('page-builder.sections.hero.fields.variant.items.split-media'),
          centered: this.$t('page-builder.sections.hero.fields.variant.items.centered'),
          'with-form': this.$t('page-builder.sections.hero.fields.variant.items.with-form'),
          dark: this.$t('page-builder.sections.hero.fields.variant.items.dark')
        },
        'split-media'
      ),
      {
        type: 'select',
        key: 'image-position',
        label: this.$t('page-builder.sections.hero.fields.image-position.title'),
        items: {
          left: this.$t('page-builder.sections.hero.fields.image-position.items.left'),
          right: this.$t('page-builder.sections.hero.fields.image-position.items.right'),
          none: this.$t('page-builder.items.none')
        },
        value: 'right'
      },
      {
        type: 'select',
        key: 'content-align',
        label: this.$t('page-builder.options.section.content-align'),
        items: {
          start: this.$t('page-builder.items.align.start'),
          center: this.$t('page-builder.items.align.center'),
          end: this.$t('page-builder.items.align.end')
        },
        value: 'start'
      },
      {
        type: 'spin-number',
        key: 'content-max-width',
        label: this.$t('page-builder.sections.hero.fields.content-max-width'),
        options: { min: 0, max: 1600, step: 20 }
      }
    ];

    if (hasBgImage) {
      opts.push({
        type: 'spin-number',
        key: 'overlay-opacity',
        label: this.$t('page-builder.options.section.bg-overlay-opacity'),
        options: { min: 0, max: 100, step: 5 }
      });
    }

    // Only for the 'with-form' variant's static lead-capture card (deliberately not the full Form section).
    if (isWithForm) {
      opts.push(...this.getFormOptions());
    }

    return opts;
  }

  private getFormOptions(): Record<string, unknown>[] {
    const f = (key: string): string => this.$t(`page-builder.sections.hero.fields.${key}`);

    return [
      { type: 'text', key: 'form-submit-label', label: f('form-submit-label') },
      { type: 'text', key: 'form-success-message', label: f('form-success-message'), multiLang: true },
      { type: 'text', key: 'form-error-message', label: f('form-error-message'), multiLang: true }
    ];
  }

  /** `pb-hero--<variant>` for all variants; 'dark' gets its dedicated CSS (render.scss), the rest are hooks for custom CSS. */
  public readClasses(): string[] {
    const classes = super.readClasses();
    const variant = (this.getMainData() as any)?.variant;

    if (variant) {
      classes.push(`pb-hero--${variant}`);
    }

    return classes;
  }

  public getDefaultSchema(): any {
    return {
      data: {
        // Neutral by default: colour comes from the project schema or the brand-kit, not from the library.
        main: { 'vertical-padding': 'lg', variant: 'split-media' }
      }
    };
  }

  public readStyles(): Record<string, unknown> {
    const base = super.readStyles() as any;
    const main = this.getMainData() as any;
    const maxWidth = main?.['content-max-width'];

    return {
      ...base,
      ...(maxWidth ? { '--hero-content-max-width': `${maxWidth}px` } : {})
    };
  }
}
