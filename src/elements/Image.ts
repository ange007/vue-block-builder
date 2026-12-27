import BaseElement from '../core/BaseElement';
import { isEqual } from 'lodash-es';

import { numberGroup } from '../schema/fieldOptions';
import type { IBaseSchemaElement } from '../core/interfaces';
import { measureImage } from '../utils/imageDimensions';

// The languages a per-language image starts with: the ones the builder's own texts are written in.
const MEDIA_LOCALES = ['en', 'uk'];

const isLocaleMap = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export default class Image extends BaseElement {
  static _identifier = 'image';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'column';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'image';
  }

  static getTitle(): string | undefined {
    return 'Image';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab() {
    return [
      this.srcField(),
      {
        type: 'switch',
        key: 'src-per-language',
        label: this.$t('page-builder.elements.image.fields.src-per-language'),
        value: false
      },
      {
        type: 'text',
        key: 'alt',
        label: this.$t('page-builder.elements.image.fields.alt'),
        multiLang: true,
        helpText: this.$t('page-builder.elements.image.fields.alt-hint')
      },
      {
        type: 'switch',
        key: 'decorative',
        label: this.$t('page-builder.elements.image.fields.decorative'),
        value: false
      },
      ...this.loadingFields(),
      {
        type: 'section',
        key: 'size',
        label: this.$t('page-builder.inputs.size'),
        inputs: numberGroup([['height'], ['width']], [], {
          spin: true,
          min: 20,
          max: 500,
          step: 5
        })
      },
      {
        type: 'select',
        key: 'object-fit',
        label: this.$t('page-builder.elements.image.fields.object-fit.title'),
        items: {
          '': this.$t('page-builder.elements.image.fields.object-fit.items.default'),
          cover: this.$t('page-builder.items.bg-size.cover'),
          contain: this.$t('page-builder.items.bg-size.contain'),
          fill: this.$t('page-builder.elements.image.fields.object-fit.items.fill')
        },
        value: ''
      },
      {
        type: 'select',
        key: 'aspect-ratio',
        label: this.$t('page-builder.elements.image.fields.aspect-ratio.title'),
        items: {
          '': this.$t('page-builder.elements.image.fields.aspect-ratio.items.free'),
          '1/1': this.$t('page-builder.elements.image.fields.aspect-ratio.items.square'),
          '4/3': this.$t('page-builder.elements.image.fields.aspect-ratio.items.4x3'),
          '16/9': this.$t('page-builder.elements.image.fields.aspect-ratio.items.16x9'),
          '3/4': this.$t('page-builder.elements.image.fields.aspect-ratio.items.3x4')
        },
        value: ''
      },
      {
        type: 'select',
        key: 'mask',
        label: this.$t('page-builder.elements.image.fields.mask.title'),
        items: {
          none: this.$t('page-builder.items.none'),
          circle: this.$t('page-builder.elements.image.fields.mask.items.circle'),
          rounded: this.$t('page-builder.elements.image.fields.mask.items.rounded'),
          blob: this.$t('page-builder.elements.image.fields.mask.items.blob')
        },
        value: 'none'
      }
    ];
  }

  private loadingFields(): Record<string, unknown>[] {
    const t = (key: string): string => this.$t('page-builder.elements.image.fields.' + key);

    return [
      {
        type: 'select',
        key: 'loading',
        label: t('loading.title'),
        items: { '': t('loading.items.auto'), eager: t('loading.items.eager'), lazy: t('loading.items.lazy') },
        value: ''
      },
      {
        type: 'select',
        key: 'fetchpriority',
        label: t('fetchpriority.title'),
        items: {
          '': t('fetchpriority.items.auto'),
          high: t('fetchpriority.items.high'),
          low: t('fetchpriority.items.low')
        },
        value: ''
      }
    ];
  }

  /**
   * The picture field. A single image has the upload / browse picker. Once it is one per language (`{ en, uk }`)
   * the picker, which holds one string, would flatten it on the first edit, so each language is a URL field
   * under the form's language switch instead.
   */
  private srcField(): Record<string, unknown> {
    const label = this.$t('page-builder.inputs.image');

    return isLocaleMap(this.getMainData().src)
      ? { type: 'url', key: 'src', label, multiLang: true }
      : { type: 'image', key: 'src', label, rules: 'required' };
  }

  /**
   * `src-per-language` switches the picture between one string and one per language, keeping what is there: on, every
   * language starts with the current picture; off, the first filled language is kept.
   */
  public setData(data: Record<string, unknown>): this {
    super.setData(data);

    const main = this.getAllData().main as Record<string, unknown> | undefined;
    const perLanguage = (data?.main as Record<string, unknown> | undefined)?.['src-per-language'];

    if (!main || typeof perLanguage !== 'boolean') {
      return this;
    }

    if (perLanguage && !isLocaleMap(main.src)) {
      main.src = Object.fromEntries(MEDIA_LOCALES.map(locale => [locale, main.src ?? '']));
    } else if (!perLanguage && isLocaleMap(main.src)) {
      main.src = Object.values(main.src).find(v => v != null && v !== '') ?? '';
    }

    return this;
  }

  /**
   * The natural size of the picture(s) now saved, as a data patch for `main` (null when the saved sizes are already
   * right). The editor runs it after the picture changed; the renderer reads the result as the image's size.
   */
  public async measureSource(): Promise<Record<string, unknown> | null> {
    const main = this.getMainData();
    const src = main.src;
    const single = !isLocaleMap(src);
    const entries: [string, string][] = single
      ? [['', typeof src === 'string' ? src : '']]
      : Object.entries(src).map(([locale, url]) => [locale, String(url ?? '')]);
    const sizes = await Promise.all(entries.map(([, url]) => (url ? measureImage(url) : Promise.resolve(null))));
    const pack = (side: 'width' | 'height'): unknown => {
      if (single) {
        return sizes[0] ? sizes[0][side] : null;
      }

      const out: Record<string, number> = {};

      entries.forEach(([locale], i) => {
        if (sizes[i]) {
          out[locale] = sizes[i]![side];
        }
      });

      return Object.keys(out).length ? out : null;
    };

    const patch = { 'natural-width': pack('width'), 'natural-height': pack('height') };

    return isEqual(main['natural-width'] ?? null, patch['natural-width']) &&
      isEqual(main['natural-height'] ?? null, patch['natural-height'])
      ? null
      : { main: patch };
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['margins'];
  }

  public readStyles(): Record<string, unknown> {
    const mainData = this.getMainData() as any;
    const objectFit = mainData['object-fit'];
    const aspectRatio = mainData['aspect-ratio'];
    const mask = mainData['mask'];

    // 'circle'/'rounded' use border-radius (simple, universally supported).
    // 'blob' uses the well-known asymmetric-border-radius technique — an
    // organic shape that scales with the element, no SVG/clip-path needed
    // (CSS `clip-path: path(...)` coordinates don't scale with element
    // size, so it can't produce a size-independent blob on its own).
    const maskRadius: Record<string, string> = {
      circle: '50%',
      rounded: '12%',
      blob: '60% 40% 30% 70% / 60% 30% 70% 40%'
    };

    return {
      ...super.readStyles(),
      ...(objectFit ? { 'object-fit': objectFit } : {}),
      ...(aspectRatio ? { 'aspect-ratio': aspectRatio } : {}),
      ...(mask && maskRadius[mask] ? { 'border-radius': maskRadius[mask], overflow: 'hidden' } : {})
    };
  }
}
