import type { ISectionVariant } from '../../core/interfaces';
import { slot, block, ml } from './helpers';

// @ts-ignore — handled by Vite's asset import
import previewThreeBordered from '../../assets/previews/sections/variants/features-three-bordered.svg';
// @ts-ignore
import previewSixElevated from '../../assets/previews/sections/variants/features-six-elevated.svg';

const hoverLift = { hover: { preset: 'lift' } };
const scrollStagger = {
  animation: { type: 'fade', trigger: 'scroll', duration: 600, delay: 0, stagger: true }
};

// i18n KEYS, not resolved text: see hero.ts.
const featuresVariants: Record<string, ISectionVariant> = {
  'three-bordered': {
    label: 'page-builder.sections.features.variants.three-bordered.label',
    description: 'page-builder.sections.features.variants.three-bordered.description',
    preview: previewThreeBordered,
    schema: {
      data: {
        main: {
          columns: 3,
          gap: 24,
          'card-style': 'bordered',
          'content-align': 'center',
          'vertical-padding': 'lg'
        },
        additional: scrollStagger
      },
      items: [
        slot('header', 'title', { text: ml('Why teams choose us', 'Чому команди обирають нас'), size: 2 }),
        slot('text', 'subtitle', {
          text: ml('Three reasons that matter most.', 'Три причини, що важать найбільше.')
        }),
        block(
          'icon-card',
          {
            icon: 'lightning-charge-fill',
            'icon-variant': 'primary',
            title: ml('Fast to launch', 'Швидкий старт'),
            description: ml('<p>Go live in days, not months.</p>', '<p>Запуск за дні, а не місяці.</p>')
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'shield-check',
            'icon-variant': 'primary',
            title: ml('Secure by default', 'Безпечно за замовчуванням'),
            description: ml(
              '<p>Encryption and access control built in.</p>',
              '<p>Шифрування та контроль доступу з коробки.</p>'
            )
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'graph-up-arrow',
            'icon-variant': 'primary',
            title: ml('Made to scale', 'Створено для масштабу'),
            description: ml(
              '<p>Grows with you from ten users to ten thousand.</p>',
              '<p>Росте разом з вами — від десяти користувачів до десяти тисяч.</p>'
            )
          },
          hoverLift
        )
      ]
    }
  },

  'six-elevated': {
    label: 'Six Cards · Elevated',
    description: 'Dense two-row grid of six elevated cards on a soft background.',
    preview: previewSixElevated,
    schema: {
      data: {
        main: {
          columns: 3,
          gap: 24,
          'card-style': 'elevated',
          preset: 'soft',
          'content-align': 'center',
          'vertical-padding': 'lg'
        },
        additional: scrollStagger
      },
      items: [
        slot('header', 'title', { text: ml('Everything you need', 'Усе, що потрібно'), size: 2 }),
        slot('text', 'subtitle', {
          text: ml('One platform, six superpowers.', 'Одна платформа — шість суперсил.')
        }),
        block(
          'icon-card',
          {
            icon: 'lightning-charge-fill',
            'icon-variant': 'primary',
            title: ml('Fast', 'Швидко'),
            description: ml('<p>Instant responses across the board.</p>', '<p>Миттєвий відгук у всьому.</p>')
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'shield-check',
            'icon-variant': 'primary',
            title: ml('Secure', 'Безпечно'),
            description: ml('<p>Your data stays yours.</p>', '<p>Ваші дані лишаються вашими.</p>')
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'people-fill',
            'icon-variant': 'primary',
            title: ml('Collaborative', 'Командно'),
            description: ml('<p>Built for teams from day one.</p>', '<p>Створено для команд із першого дня.</p>')
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'bar-chart-line',
            'icon-variant': 'primary',
            title: ml('Insightful', 'Аналітично'),
            description: ml('<p>Numbers that explain themselves.</p>', '<p>Цифри, які пояснюють себе самі.</p>')
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'plug',
            'icon-variant': 'primary',
            title: ml('Connected', 'Інтегровано'),
            description: ml(
              '<p>Plays well with the tools you use.</p>',
              '<p>Дружить з інструментами, якими ви користуєтесь.</p>'
            )
          },
          hoverLift
        ),
        block(
          'icon-card',
          {
            icon: 'headset',
            'icon-variant': 'primary',
            title: ml('Supported', 'З підтримкою'),
            description: ml('<p>Real humans, ready to help.</p>', '<p>Живі люди, готові допомогти.</p>')
          },
          hoverLift
        )
      ]
    }
  }
};

export default featuresVariants;
