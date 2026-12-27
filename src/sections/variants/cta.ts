import type { ISectionVariant } from '../../core/interfaces';
import { slot, ml, IMAGE_PLACEHOLDER } from './helpers';

// @ts-ignore — handled by Vite's asset import
import previewGradientBanner from '../../assets/previews/sections/variants/cta-gradient-banner.svg';
// @ts-ignore
import previewSplitImage from '../../assets/previews/sections/variants/cta-split-image.svg';

// i18n KEYS, not resolved text: see hero.ts.
const ctaVariants: Record<string, ISectionVariant> = {
  'gradient-banner': {
    label: 'page-builder.sections.cta.variants.gradient-banner.label',
    description: 'page-builder.sections.cta.variants.gradient-banner.description',
    preview: previewGradientBanner,
    schema: {
      data: {
        main: {
          variant: 'band',
          'content-align': 'center',
          'vertical-padding': 'xl'
        },
        additional: {
          style: {
            'text-color': '#f8fafc',
            'bg-gradient': {
              type: 'linear',
              angle: 135,
              stops: [
                { color: '#111827', position: 0 },
                { color: '#312e81', position: 100 }
              ]
            }
          }
        }
      },
      items: [
        slot('header', 'title', {
          text: ml('Ready to get started?', 'Готові розпочати?'),
          size: 2
        }),
        slot('text', 'subtitle', {
          text: ml('Join today — it takes less than a minute.', 'Приєднуйтесь сьогодні — це займе менше хвилини.')
        }),
        slot('button', 'button-primary', {
          text: ml('Create account', 'Створити акаунт'),
          url: '#',
          variant: 'primary'
        })
      ]
    }
  },

  'split-image': {
    label: 'page-builder.sections.cta.variants.split-image.label',
    description: 'page-builder.sections.cta.variants.split-image.description',
    preview: previewSplitImage,
    schema: {
      data: {
        main: {
          variant: 'split-image',
          'vertical-padding': 'lg'
        }
      },
      items: [
        slot('header', 'title', {
          text: ml('See it in action', 'Подивіться, як це працює'),
          size: 2
        }),
        slot('text', 'subtitle', {
          text: ml('A short demo says more than a page of text.', 'Коротке демо скаже більше, ніж сторінка тексту.')
        }),
        slot('button', 'button-primary', { text: ml('Book a demo', 'Замовити демо'), url: '#', variant: 'primary' }),
        slot('image', 'image', { src: IMAGE_PLACEHOLDER, alt: 'Demo preview', loading: 'lazy' })
      ]
    }
  }
};

export default ctaVariants;
