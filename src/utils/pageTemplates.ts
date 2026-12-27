// Whole-page starting points the editor offers on an empty page and in the toolbar's "more" menu. Built from the
// built-in sections with neutral copy in both shipped languages (`{ en, uk }`); colours and fonts come from the
// brand kit, never from here. A host adds its own through the editor's `page-templates` prop.

import { slot, block, ml } from '../sections/variants/helpers';
import type { PageTemplate } from './globalSections';

const node = (
  identifier: string,
  main: Record<string, unknown>,
  items: unknown[] = [],
  additional: Record<string, unknown> = {}
) => ({ identifier, data: { main, additional }, items });

const hero = (title: [string, string], subtitle: [string, string], dark = true) =>
  node(
    'hero',
    dark
      ? { variant: 'dark', 'image-position': 'none', 'content-align': 'center', 'vertical-padding': 'xl' }
      : { variant: 'split-media', 'image-position': 'none', 'content-align': 'start', 'vertical-padding': 'lg' },
    [
      slot('header', 'title', { text: ml(...title), size: 1 }),
      slot('text', 'subtitle', { text: ml(...subtitle) }),
      slot('button', 'button-primary', { text: ml('Get started', 'Розпочати'), url: '#', variant: 'primary' })
    ],
    dark
      ? {
          style: {
            'bg-gradient': {
              type: 'linear',
              angle: 160,
              stops: [
                { color: '#111827', position: 0 },
                { color: '#312e81', position: 100 }
              ]
            }
          }
        }
      : {}
  );

const iconCard = (icon: string, title: [string, string], text: [string, string]) =>
  block('icon-card', {
    icon,
    'icon-variant': 'primary',
    title: ml(...title),
    description: ml(`<p>${text[0]}</p>`, `<p>${text[1]}</p>`)
  });

const features = (heading: [string, string], cards: Array<[string, [string, string], [string, string]]>) =>
  node(
    'features',
    { columns: 3, gap: 24, 'card-style': 'bordered', 'content-align': 'center', 'vertical-padding': 'lg' },
    [
      slot('header', 'title', { text: ml(...heading), size: 2 }),
      ...cards.map(([icon, title, text]) => iconCard(icon, title, text))
    ]
  );

const step = (n: number, title: [string, string], text: [string, string]) => ({
  identifier: 'step-item',
  data: {
    main: {
      icon: `${n}-circle`,
      'icon-color': 'primary',
      title: ml(...title),
      text: ml(`<p>${text[0]}</p>`, `<p>${text[1]}</p>`)
    }
  }
});

const faq = (title: [string, string], entries: Array<[[string, string], [string, string]]>) =>
  node(
    'faq',
    { title: ml(...title), 'accordion-mode': 'single', variant: 'boxed' },
    entries.map(([question, answer]) => ({
      identifier: 'faq-item',
      data: {
        main: { question: ml(...question), answer: ml(`<p>${answer[0]}</p>`, `<p>${answer[1]}</p>`) }
      }
    }))
  );

const cta = (title: [string, string], text: [string, string], button: [string, string]) =>
  node(
    'cta',
    { variant: 'band', 'content-align': 'center', 'vertical-padding': 'xl' },
    [
      slot('header', 'title', { text: ml(...title), size: 2 }),
      slot('text', 'subtitle', { text: ml(...text) }),
      slot('button', 'button-primary', { text: ml(...button), url: '#', variant: 'primary' })
    ],
    {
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
  );

const plan = (name: [string, string], price: string, period: [string, string], popular: boolean) => ({
  name: ml(...name),
  price,
  period: ml(...period),
  popular,
  'cta-text': ml('Choose plan', 'Обрати план'),
  'cta-url': '#'
});

const row = (label: [string, string], values: [string, string, string]) => ({
  label: ml(...label),
  'value-1': values[0],
  'value-2': values[1],
  'value-3': values[2]
});

function landing(): unknown[] {
  return [
    hero(
      ['Launch your product with confidence', 'Запускайте продукт впевнено'],
      [
        'Everything you need to go from idea to live: fast, polished and reliable.',
        'Усе, щоб пройти шлях від ідеї до запуску: швидко, якісно та надійно.'
      ]
    ),
    features(
      ['Why teams choose us', 'Чому команди обирають нас'],
      [
        [
          'lightning-charge-fill',
          ['Fast to launch', 'Швидкий старт'],
          ['Go live in days, not months.', 'Запуск за дні, а не місяці.']
        ],
        [
          'shield-check',
          ['Secure by default', 'Безпечно за замовчуванням'],
          ['Encryption and access control built in.', 'Шифрування та контроль доступу з коробки.']
        ],
        [
          'graph-up-arrow',
          ['Made to scale', 'Створено для масштабу'],
          [
            'Grows with you from ten users to ten thousand.',
            'Росте разом з вами: від десяти користувачів до десяти тисяч.'
          ]
        ]
      ]
    ),
    node('steps', { layout: 'horizontal', connector: true, numbered: true, columns: 3, 'content-align': 'center' }, [
      step(1, ['Sign up', 'Зареєструйтесь'], ['Create an account in a minute.', 'Створіть акаунт за хвилину.']),
      step(2, ['Set up', 'Налаштуйте'], ['Add your content and brand.', 'Додайте свій вміст і бренд.']),
      step(3, ['Go live', 'Запускайтесь'], ['Publish and share with the world.', 'Опублікуйте й поділіться зі світом.'])
    ]),
    faq(
      ['Frequently asked questions', 'Часті запитання'],
      [
        [
          ['How long does it take to start?', 'Скільки часу займає старт?'],
          ['Most teams are live within a day.', 'Більшість команд запускається за день.']
        ],
        [
          ['Can I change my plan later?', 'Чи можна змінити план пізніше?'],
          ['Yes, at any time and without penalty.', 'Так, будь-коли й без штрафів.']
        ],
        [
          ['Do you offer support?', 'Чи є підтримка?'],
          [
            'Our team answers every request within one business day.',
            'Наша команда відповідає на кожен запит протягом робочого дня.'
          ]
        ]
      ]
    ),
    cta(
      ['Ready to get started?', 'Готові розпочати?'],
      ['Join today: it takes less than a minute.', 'Приєднуйтесь сьогодні: це займе менше хвилини.'],
      ['Create account', 'Створити акаунт']
    )
  ];
}

function pricing(): unknown[] {
  return [
    hero(
      ['Simple, honest pricing', 'Проста й чесна ціна'],
      [
        'Pick a plan that fits today and change it when you grow.',
        'Оберіть план на сьогодні й змініть його, коли виростете.'
      ],
      false
    ),
    node('pricing-table', {
      title: ml('Plans', 'Плани'),
      'billing-toggle': false,
      plan1: plan(['Starter', 'Старт'], '0', ['forever', 'назавжди'], false),
      plan2: plan(['Pro', 'Про'], '29', ['/ mo', '/ міс'], true),
      plan3: plan(['Business', 'Бізнес'], '99', ['/ mo', '/ міс'], false),
      features: [
        row(['Users', 'Користувачі'], ['1', '10', '∞']),
        row(['Projects', 'Проєкти'], ['3', '50', '∞']),
        row(['Priority support', 'Пріоритетна підтримка'], ['no', 'yes', 'yes']),
        row(['Custom domain', 'Власний домен'], ['no', 'yes', 'yes'])
      ]
    }),
    faq(
      ['Pricing questions', 'Запитання про ціни'],
      [
        [
          ['Is there a free plan?', 'Чи є безкоштовний план?'],
          ['Yes, Starter is free for as long as you like.', 'Так, Старт безкоштовний без обмеження в часі.']
        ],
        [
          ['How does billing work?', 'Як працює оплата?'],
          ['You are billed monthly and can cancel at any time.', 'Оплата щомісячна, скасувати можна будь-коли.']
        ]
      ]
    ),
    cta(
      ['Not sure which plan fits?', 'Не знаєте, який план обрати?'],
      ['Talk to us and we will help you choose.', 'Напишіть нам, і ми допоможемо обрати.'],
      ['Contact us', 'Зв’язатися']
    )
  ];
}

function about(): unknown[] {
  return [
    hero(
      ['About us', 'Про нас'],
      ['Who we are, what we believe in and where we are heading.', 'Хто ми, у що віримо і куди рухаємось.'],
      false
    ),
    node('about', {
      items: [
        {
          image: '',
          title: ml('Our story', 'Наша історія'),
          content: ml(
            '<p>Tell how it all began and what you learned on the way.</p>',
            '<p>Розкажіть, як усе починалося і чого ви навчилися.</p>'
          )
        },
        {
          image: '',
          title: ml('Our mission', 'Наша місія'),
          content: ml(
            '<p>Say what drives your team and who you build this for.</p>',
            '<p>Скажіть, що рухає вашу команду і для кого ви це робите.</p>'
          )
        }
      ]
    }),
    node('statistics', {
      columns: 4,
      'card-variant': 'filled',
      'count-up': true,
      stats: [
        { value: '100+', label: ml('Happy clients', 'Задоволених клієнтів'), icon: 'people', color: 'primary' },
        { value: '5+', label: ml('Years of experience', 'Років досвіду'), icon: 'award', color: 'success' },
        { value: '99%', label: ml('Satisfaction', 'Задоволення'), icon: 'star', color: 'warning' },
        { value: '24/7', label: ml('Support', 'Підтримка'), icon: 'headset', color: 'info' }
      ]
    }),
    cta(
      ['Want to work with us?', 'Хочете працювати разом?'],
      ['We would love to hear from you.', 'Ми будемо раді почути вас.'],
      ['Get in touch', 'Звернутися']
    )
  ];
}

function contacts(): unknown[] {
  return [
    hero(
      ['Contact us', 'Зв’яжіться з нами'],
      ['Questions, ideas or a project in mind? Write to us.', 'Запитання, ідеї чи проєкт? Напишіть нам.'],
      false
    ),
    node('contacts', {
      address: ml('123 Main St, New York, NY 10001', 'вул. Хрещатик 1, Київ, 01001'),
      phone: '+1 (555) 000-0000',
      email: 'hello@example.com',
      'map-url': '',
      social: []
    }),
    node('form', {
      size: 'boxed',
      'submit-label': 'Send',
      'action-type': 'none',
      'action-url': '',
      'success-message': 'Thank you! We will be in touch.',
      fields: [
        { type: 'text', label: 'Name', placeholder: 'Your name', required: true },
        { type: 'email', label: 'Email', placeholder: 'your@email.com', required: true },
        { type: 'textarea', label: 'Message', placeholder: 'Your message', required: false }
      ]
    })
  ];
}

/**
 * The templates the editor ships: a landing page, a pricing page, an about page and a contact page. Ids start with
 * `builtin-`, the names are English (the editor shows them in the page language). A fresh copy on every call.
 */
export function getBuiltInTemplates(): PageTemplate[] {
  return [
    { id: 'builtin-landing', name: 'Landing page', schema: landing() },
    { id: 'builtin-pricing', name: 'Pricing page', schema: pricing() },
    { id: 'builtin-about', name: 'About page', schema: about() },
    { id: 'builtin-contacts', name: 'Contact page', schema: contacts() }
  ];
}
