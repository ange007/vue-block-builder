// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Video from '../../../elements/Video';
import Bootstrap from '../../../elements/render/bootstrap/Video.vue';
import Native from '../../../elements/render/native/Video.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const TEMPLATES = [
  ['bootstrap', Bootstrap],
  ['native', Native]
] as const;

const PassThrough = defineComponent({
  setup:
    (_props, { slots }) =>
    () =>
      h('div', slots.default?.())
});

function mountVideo(template: unknown, url: string, editor: boolean): VueWrapper {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(editor);

  const element = new Video(undefined, { data: { main: { url } } } as never);

  return mount(template as never, {
    props: { id: element.getId(), element },
    global: { plugins: [pinia], stubs: { 'pb-element': PassThrough } }
  });
}

afterEach(() => {
  document.documentElement.lang = '';
});

describe('video element', () => {
  it.each(TEMPLATES)('%s: a video without an address shows nothing to a visitor', (_name, template) => {
    const video = mountVideo(template, '', false);

    expect(video.text()).toBe('');
    expect(video.find('.pb-img-placeholder').exists()).toBe(false);
  });

  it.each(TEMPLATES)('%s: in the editor an empty video tells the author what to add', (_name, template) => {
    const video = mountVideo(template, '', true);

    expect(video.find('.pb-img-placeholder').text()).toBe('Add a YouTube / Vimeo / mp4 URL');
  });

  it.each(TEMPLATES)('%s: the embedded player is titled in the page language', async (_name, template) => {
    document.documentElement.lang = 'uk';
    const video = mountVideo(template, 'https://youtu.be/abcdefghijk', false);

    await video.find('button.pb-video__play').trigger('click');

    expect(video.find('iframe').attributes('title')).toBe('Відео');
  });
});
