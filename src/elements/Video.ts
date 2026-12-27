import BaseElement from '../core/BaseElement';

import { getSelectOption } from '../schema/fieldOptions';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class Video extends BaseElement {
  static _identifier = 'video';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    if (parent?.getIdentifier() === 'column') {
      return true;
    }

    // A composed section (Hero/Cta/Card…) locked to a fixed role layout can
    // still grow: its declared free content slot accepts leaf video elements,
    // which render after the fixed role children.
    return typeof parent?.hasFreeContentSlotFor === 'function' ? parent.hasFreeContentSlotFor('video') : false;
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'camera-reels-fill';
  }

  static getTitle(): string | undefined {
    return 'Video';
  }

  static getDescription(): string | undefined {
    return 'YouTube/Vimeo/mp4 link, rendered as a responsive embed';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      {
        type: 'text',
        key: 'url',
        label: this.$t('page-builder.elements.video.fields.url'),
        placeholder: this.$t('page-builder.elements.video.fields.url-placeholder'),
        helpText: this.$t('page-builder.elements.video.fields.url-help'),
        rules: 'required'
      },
      {
        type: 'text',
        key: 'title',
        label: this.$t('page-builder.elements.video.fields.title'),
        helpText: this.$t('page-builder.elements.video.fields.title-help')
      },
      {
        type: 'image',
        key: 'poster',
        label: this.$t('page-builder.elements.video.fields.poster'),
        helpText: this.$t('page-builder.elements.video.fields.poster-help')
      },
      getSelectOption(
        'ratio',
        this.$t('page-builder.elements.video.fields.ratio.title'),
        {
          '16x9': this.$t('page-builder.elements.video.fields.ratio.items.16x9'),
          '4x3': this.$t('page-builder.elements.video.fields.ratio.items.4x3'),
          '1x1': this.$t('page-builder.elements.video.fields.ratio.items.1x1')
        },
        '16x9'
      )
    ];
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['margins', 'border', 'transform', 'animation', 'hover'];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          ratio: '16x9'
        }
      }
    };
  }
}
