import type { ISectionVariant } from '../../core/interfaces';
import { slot, ml, IMAGE_PLACEHOLDER } from './helpers';

// @ts-ignore — handled by Vite's asset import
import previewSplitDark from '../../assets/previews/sections/variants/hero-split-dark.svg';
// @ts-ignore
import previewCenteredDark from '../../assets/previews/sections/variants/hero-centered-dark.svg';
// @ts-ignore
import previewMinimalLight from '../../assets/previews/sections/variants/hero-minimal-light.svg';

/**
 * Hero design variants. Layout/colour live in the SCHEMA (the library stays de-opinionated): neutral dark-slate
 * gradients that read well under any accent; buttons use theme variants so the host palette drives the accent.
 */
// `label`/`description` are i18n KEYS, not text: this module-level constant is evaluated once at import, so
// translated strings would freeze at the locale active then. InsertModal.vue resolves them via `trOrRaw()`.
const heroVariants: Record<string, ISectionVariant> = {
  'split-dark': {
    label: 'page-builder.sections.hero.variants.split-dark.label',
    description: 'page-builder.sections.hero.variants.split-dark.description',
    preview: previewSplitDark,
    schema: {
      data: {
        main: {
          variant: 'dark',
          'image-position': 'right',
          'vertical-padding': 'xl'
        },
        additional: {
          style: {
            'bg-gradient': {
              type: 'linear',
              angle: 135,
              stops: [
                { color: '#0f172a', position: 0 },
                { color: '#1e1b4b', position: 100 }
              ]
            }
          }
        }
      },
      items: [
        slot('badge', 'badge', { text: ml('New release', 'Новий реліз') }),
        slot('header', 'title', {
          text: ml('Launch your product with confidence', 'Запускайте продукт впевнено'),
          size: 1
        }),
        slot('text', 'subtitle', {
          text: ml(
            'Everything you need to go from idea to live — fast, polished and reliable.',
            'Усе, щоб пройти шлях від ідеї до запуску — швидко, якісно та надійно.'
          )
        }),
        slot('image', 'image', { src: IMAGE_PLACEHOLDER, alt: 'Product preview', loading: 'eager' }),
        slot('button', 'button-primary', { text: ml('Get Started', 'Розпочати'), url: '#', variant: 'primary' }),
        slot('button', 'button-secondary', { text: ml('Learn More', 'Дізнатись'), url: '#', variant: 'secondary' })
      ]
    }
  },

  'centered-dark': {
    label: 'page-builder.sections.hero.variants.centered-dark.label',
    description: 'page-builder.sections.hero.variants.centered-dark.description',
    preview: previewCenteredDark,
    schema: {
      data: {
        main: {
          variant: 'dark',
          'image-position': 'none',
          'content-align': 'center',
          'vertical-padding': 'xl',
          'content-max-width': 780
        },
        additional: {
          style: {
            'bg-gradient': {
              type: 'linear',
              angle: 160,
              stops: [
                { color: '#111827', position: 0 },
                { color: '#0f172a', position: 100 }
              ]
            }
          }
        }
      },
      items: [
        slot('badge', 'badge', { text: ml('Now in beta', 'Уже в беті') }),
        slot('header', 'title', {
          text: ml('One clear promise, front and center', 'Одна чітка обіцянка — в центрі уваги'),
          size: 1
        }),
        slot('text', 'subtitle', {
          text: ml(
            'State the outcome your customer gets. Keep it short and bold.',
            'Сформулюйте результат для клієнта. Коротко та сміливо.'
          )
        }),
        slot('button', 'button-primary', {
          text: ml('Start free', 'Почати безкоштовно'),
          url: '#',
          variant: 'primary'
        }),
        slot('button', 'button-secondary', {
          text: ml('See how it works', 'Як це працює'),
          url: '#',
          variant: 'secondary'
        })
      ]
    }
  },

  'minimal-light': {
    label: 'page-builder.sections.hero.variants.minimal-light.label',
    description: 'page-builder.sections.hero.variants.minimal-light.description',
    preview: previewMinimalLight,
    schema: {
      data: {
        main: {
          variant: 'split-media',
          'image-position': 'none',
          'content-align': 'start',
          'vertical-padding': 'lg',
          'content-max-width': 720
        }
      },
      items: [
        slot('header', 'title', {
          text: ml('Less noise. More signal.', 'Менше шуму. Більше суті.'),
          size: 1
        }),
        slot('text', 'subtitle', {
          text: ml(
            'A calm, typography-first opening for products that speak for themselves.',
            'Спокійний, типографіка-перш відкривач для продуктів, які говорять самі за себе.'
          )
        }),
        slot('button', 'button-primary', { text: ml('Explore', 'Оглянути'), url: '#', variant: 'primary' })
      ]
    }
  }
};

export default heroVariants;
