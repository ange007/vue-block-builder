import BaseElement from '../core/BaseElement';

import * as _ from 'lodash-es';
import { FieldBuilder as InputBuilder } from '../schema/FieldBuilder';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class Text extends BaseElement {
  static _identifier = 'text';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    if (parent?.getIdentifier() === 'column') {
      return true;
    }

    // A composed section (Hero/Cta/Card…) locked to a fixed role layout can
    // still grow: its declared free content slot accepts leaf text elements,
    // which render after the fixed role children.
    return typeof parent?.hasFreeContentSlotFor === 'function' ? parent.hasFreeContentSlotFor('text') : false;
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'fonts';
  }

  static getTitle(): string | undefined {
    return 'Text';
  }

  static getDescription(): string | undefined {
    return '';
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      InputBuilder.text('text')
        .setLabel(this.$t('page-builder.inputs.text'))
        .setRules(['required'])
        .setOption('multiLang', true)
        .toObject(),
      InputBuilder.select('position')
        .setLabel(this.$t('page-builder.inputs.position'))
        .setOption('items', [
          { label: this.$t('page-builder.items.bg-position.left'), value: 'left' },
          { label: this.$t('page-builder.items.align.center'), value: 'center' },
          { label: this.$t('page-builder.items.bg-position.right'), value: 'right' }
        ])
        .toObject(),
      {
        type: 'button-toggle-group',
        key: 'style',
        label: this.$t('page-builder.elements.text.fields.style.title'),
        multiple: true,
        items: [
          { value: 'bold', icon: 'bi-type-bold', label: this.$t('page-builder.elements.text.fields.style.items.bold') },
          {
            value: 'italic',
            icon: 'bi-type-italic',
            label: this.$t('page-builder.elements.text.fields.style.items.italic')
          },
          {
            value: 'underline',
            icon: 'bi-type-underline',
            label: this.$t('page-builder.elements.text.fields.style.items.underline')
          },
          {
            value: 'strikethrough',
            icon: 'bi-type-strikethrough',
            label: this.$t('page-builder.elements.text.fields.style.items.strikethrough')
          }
        ]
      },
      {
        type: 'select',
        key: 'text-transform',
        label: this.$t('page-builder.elements.text.fields.text-transform.title'),
        items: {
          none: this.$t('page-builder.items.none'),
          uppercase: this.$t('page-builder.elements.text.fields.text-transform.items.uppercase'),
          lowercase: this.$t('page-builder.elements.text.fields.text-transform.items.lowercase'),
          capitalize: this.$t('page-builder.elements.text.fields.text-transform.items.capitalize')
        }
      },
      {
        type: 'spin-number',
        key: 'line-height',
        label: this.$t('page-builder.elements.text.fields.line-height'),
        options: { min: 0.8, max: 4, step: 0.1 }
      },
      {
        type: 'spin-number',
        key: 'letter-spacing',
        label: this.$t('page-builder.elements.text.fields.letter-spacing'),
        options: { min: -2, max: 10, step: 0.5 }
      }
    ];
  }

  public readStyles(): Record<string, unknown> {
    const mainData = this.getMainData();
    const rawStyle = _.get(mainData, 'style');
    // Support both array (new) and object (legacy) formats
    const activeStyles: string[] = Array.isArray(rawStyle)
      ? rawStyle
      : rawStyle && typeof rawStyle === 'object'
        ? Object.keys(rawStyle).filter(k => rawStyle[k])
        : [];

    const styles = {
      ...super.readStyles(),

      'text-align': _.get(mainData, 'position')
    };

    if (activeStyles.includes('bold')) {
      styles['font-weight'] = 'bold';
    }

    if (activeStyles.includes('italic')) {
      styles['font-style'] = 'italic';
    }

    const hasUnderline = activeStyles.includes('underline');
    const hasStrikethrough = activeStyles.includes('strikethrough');

    if (hasUnderline || hasStrikethrough) {
      if (hasUnderline && hasStrikethrough) {
        styles['text-decoration-line'] = 'underline line-through';
      } else if (hasUnderline) {
        styles['text-decoration-line'] = 'underline';
      } else {
        styles['text-decoration-line'] = 'line-through';
      }
    }

    const transform = _.get(mainData, 'text-transform');

    if (transform && transform !== 'none') {
      styles['text-transform'] = transform;
    }

    const lineHeight = _.get(mainData, 'line-height');

    if (lineHeight !== null && lineHeight !== undefined && lineHeight !== '') {
      styles['line-height'] = lineHeight;
    }

    const letterSpacing = _.get(mainData, 'letter-spacing');

    if (letterSpacing !== null && letterSpacing !== undefined && letterSpacing !== '') {
      styles['letter-spacing'] = `${letterSpacing}px`;
    }

    return styles;
  }
}
