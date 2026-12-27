import BaseSection from '../core/BaseSection';
// @ts-ignore — handled by Vite's asset import
import previewSvg from '../assets/previews/sections/slider.svg';
import { getToggleOption, getSelectOption } from '../schema/fieldOptions';

import type { IStructuralChildrenConfig } from '../core/interfaces';

export default class Slider extends BaseSection {
  static _identifier = 'slider';
  static _canBeInserted = true;

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'images';
  }
  static getTitle(): string | undefined {
    return 'Slider';
  }
  static getDescription(): string | undefined {
    return 'Horizontal slide carousel';
  }
  static getKeywords(): string[] {
    return ['slider', 'carousel', 'slideshow', 'gallery'];
  }
  static getPreview(): string {
    return previewSvg;
  }

  public canBeInserted(): boolean {
    return true;
  }

  static getCategory(): string {
    return 'media';
  }
  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getStructuralChildrenConfig(): IStructuralChildrenConfig {
    return {
      label: this.$t('page-builder.sections.slider.fields.slides'),
      childIdentifier: 'slide-item',
      displayField: 'title'
    };
  }

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      getToggleOption('arrows', this.$t('page-builder.sections.slider.fields.arrows'), true),
      getToggleOption('dots', this.$t('page-builder.sections.slider.fields.dots'), true),
      getToggleOption('autoplay', this.$t('page-builder.sections.slider.fields.autoplay'), false),
      getToggleOption('loop', this.$t('page-builder.sections.slider.fields.loop'), true),
      getSelectOption(
        'slides-per-view',
        this.$t('page-builder.sections.slider.fields.slides-per-view'),
        { '1': '1', '2': '2', '3': '3' },
        '1'
      )
    ];
  }

  public getDefaultSchema() {
    return {
      data: { main: { arrows: true, dots: true, autoplay: false, loop: true, 'slides-per-view': '1' } },
      items: [
        { identifier: 'slide-item', data: { main: { title: { en: 'Slide 1', uk: 'Слайд 1' } } } },
        { identifier: 'slide-item', data: { main: { title: { en: 'Slide 2', uk: 'Слайд 2' } } } }
      ]
    };
  }
}
