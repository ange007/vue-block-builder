/**
 * The example custom block of docs/page-builder/extending.md, imported ONLY from the package's public
 * entry (`../../../../index` stands for `vue-block-builder`). The specs in this folder and in
 * component/custom-block-ssr.spec.ts prove it registers, shows up in the insert catalog, edits through
 * its option fields and renders on the server with the native renderer.
 */
import { defineBlock } from '../../../../index';
import PromoBannerNative from './PromoBanner.native.vue';
import PromoBannerTailwind from './PromoBanner.tailwind.vue';

export const PromoBanner = defineBlock({
  identifier: 'promo-banner',
  category: 'section',
  title: 'Promo banner',
  description: 'A one-line promotion with a link',
  icon: 'megaphone',
  group: 'marketing',
  keywords: ['promo', 'offer', 'announcement'],
  defaultData: {
    title: { en: 'Spring sale: 20% off' },
    tone: 'info',
    'button-text': { en: 'Shop now' },
    'button-url': '/sale'
  },
  fields: [
    { type: 'text', key: 'title', label: 'Title', multiLang: true },
    { type: 'select', key: 'tone', label: 'Tone', items: { info: 'Info', warning: 'Warning' }, value: 'info' },
    { type: 'text', key: 'button-text', label: 'Button text', multiLang: true },
    { type: 'text', key: 'button-url', label: 'Link' }
  ],
  render: { native: PromoBannerNative, 'tailwind-vue3': PromoBannerTailwind }
});
