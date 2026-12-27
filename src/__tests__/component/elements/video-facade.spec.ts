// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia } from 'pinia';

import Render from '../../../views/Render.vue';
import '../../../elements';
import '../../../sections';
import '../../../blocks';

const ADAPTERS = ['native', 'bootstrap-vue3'] as const;
const YOUTUBE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const VIMEO = 'https://vimeo.com/76979871';

const wrappers: VueWrapper[] = [];

async function mountVideo(adapter: string, main: Record<string, unknown>, props: Record<string, unknown> = {}) {
  const wrapper = mount(Render as never, {
    props: { schema: [{ identifier: 'video', data: { main } }], adapter, ...props },
    global: { plugins: [createPinia()] }
  });

  wrappers.push(wrapper);
  await vi.waitFor(() => expect(wrapper.find('.pb-video__frame').exists()).toBe(true));

  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(w => w.unmount());
  document.documentElement.lang = '';
});

describe.each(ADAPTERS)('video facade (%s)', adapter => {
  it('a YouTube video starts as a play button with no iframe and no request to the player host', async () => {
    const wrapper = await mountVideo(adapter, { url: YOUTUBE, poster: '/media/cover.jpg' });

    expect(wrapper.find('iframe').exists()).toBe(false);
    expect(wrapper.find('button.pb-video__play').exists()).toBe(true);
    expect(wrapper.html()).not.toContain('youtube');
    expect(wrapper.find('img.pb-video__poster').attributes('src')).toBe('/media/cover.jpg');
  });

  it('clicking a YouTube video swaps in the nocookie player with autoplay', async () => {
    const wrapper = await mountVideo(adapter, { url: YOUTUBE });

    await wrapper.find('button.pb-video__play').trigger('click');

    const iframe = wrapper.find('iframe');

    expect(iframe.attributes('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1');
    expect(iframe.attributes('sandbox')).toContain('allow-scripts');
    expect(wrapper.find('button.pb-video__play').exists()).toBe(false);
  });

  it('a Vimeo video without a poster shows a neutral box and no third-party image before the click', async () => {
    const wrapper = await mountVideo(adapter, { url: VIMEO });

    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.html()).not.toContain('vimeo');

    await wrapper.find('button.pb-video__play').trigger('click');

    expect(wrapper.find('iframe').attributes('src')).toBe('https://player.vimeo.com/video/76979871?autoplay=1&dnt=1');
  });

  it('the play button is named in the page language, with the author title', async () => {
    document.documentElement.lang = 'uk';
    const wrapper = await mountVideo(adapter, { url: YOUTUBE, title: 'Огляд' });

    expect(wrapper.find('button.pb-video__play').attributes('aria-label')).toBe('Відтворити відео: Огляд');
  });

  it('the play button name falls back to the generic video title', async () => {
    const wrapper = await mountVideo(adapter, { url: YOUTUBE });

    expect(wrapper.find('button.pb-video__play').attributes('aria-label')).toBe('Play video: Video');
  });

  it('the box keeps the chosen aspect ratio before and after the click', async () => {
    const wrapper = await mountVideo(adapter, { url: YOUTUBE, ratio: '4x3' });

    expect(wrapper.find('.pb-video__frame').attributes('style')).toContain('aspect-ratio: 4 / 3');

    await wrapper.find('button.pb-video__play').trigger('click');

    expect(wrapper.find('.pb-video__frame').attributes('style')).toContain('aspect-ratio: 4 / 3');
  });

  it('an mp4 stays a native video that preloads metadata only', async () => {
    const wrapper = await mountVideo(adapter, { url: 'https://cdn.example.com/clip.mp4' });
    const video = wrapper.find('video');

    expect(video.attributes('preload')).toBe('metadata');
    expect(video.attributes('controls')).toBeDefined();
    expect(wrapper.find('iframe').exists()).toBe(false);
  });
});

describe.each(ADAPTERS)('video consent (%s)', adapter => {
  it('when consent says no, a click shows the notice and loads nothing', async () => {
    const consent = vi.fn(() => false);
    const wrapper = await mountVideo(adapter, { url: YOUTUBE }, { consent });

    await wrapper.find('button.pb-video__play').trigger('click');

    expect(wrapper.find('iframe').exists()).toBe(false);
    expect(wrapper.find('.pb-embed-notice').text()).toContain('This video is hosted by YouTube');
    expect(consent).toHaveBeenCalledWith('media');
  });

  it('pressing Load on the notice loads the player', async () => {
    const wrapper = await mountVideo(adapter, { url: YOUTUBE }, { consent: () => false });

    await wrapper.find('button.pb-video__play').trigger('click');
    await wrapper.find('.pb-embed-notice button').trigger('click');

    expect(wrapper.find('iframe').attributes('src')).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(wrapper.find('.pb-embed-notice').exists()).toBe(false);
  });

  it('the consent request hook gets the category when a click is refused', async () => {
    const onConsentRequest = vi.fn();
    const wrapper = await mountVideo(adapter, { url: YOUTUBE }, { consent: () => false, onConsentRequest });

    await wrapper.find('button.pb-video__play').trigger('click');

    expect(onConsentRequest).toHaveBeenCalledTimes(1);
    expect(onConsentRequest).toHaveBeenCalledWith('media');
  });

  it('when consent says yes, a click loads the player at once and the hook stays silent', async () => {
    const onConsentRequest = vi.fn();
    const wrapper = await mountVideo(adapter, { url: YOUTUBE }, { consent: () => true, onConsentRequest });

    await wrapper.find('button.pb-video__play').trigger('click');

    expect(wrapper.find('iframe').exists()).toBe(true);
    expect(wrapper.find('.pb-embed-notice').exists()).toBe(false);
    expect(onConsentRequest).not.toHaveBeenCalled();
  });

  it('while media is not allowed the YouTube thumbnail is not requested, an own poster still is', async () => {
    const blocked = await mountVideo(adapter, { url: YOUTUBE }, { consent: () => false });
    const own = await mountVideo(adapter, { url: YOUTUBE, poster: '/media/cover.jpg' }, { consent: () => false });

    expect(blocked.find('img').exists()).toBe(false);
    expect(own.find('img').attributes('src')).toBe('/media/cover.jpg');
  });

  it('without a consent function the YouTube thumbnail is the poster', async () => {
    const wrapper = await mountVideo(adapter, { url: YOUTUBE });

    expect(wrapper.find('img').attributes('src')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  });
});

describe.each(ADAPTERS)('contacts map consent (%s)', adapter => {
  const map = 'https://www.google.com/maps/embed?pb=abc';
  const mountContacts = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(Render as never, {
      props: { schema: [{ identifier: 'contacts', data: { main: { 'map-url': map } } }], adapter, ...props },
      global: { plugins: [createPinia()] }
    });

    wrappers.push(wrapper);
    await vi.waitFor(() => expect(wrapper.find('iframe, .pb-embed-notice').exists()).toBe(true));

    return wrapper;
  };

  it('without a consent function the map is a lazy sandboxed iframe as before', async () => {
    const iframe = (await mountContacts()).find('iframe');

    expect(iframe.attributes('src')).toBe(map);
    expect(iframe.attributes('loading')).toBe('lazy');
    expect(iframe.attributes('sandbox')).toContain('allow-scripts');
  });

  it('when maps are not allowed the map is a notice until Load is pressed', async () => {
    const consent = vi.fn((category: string) => category !== 'maps');
    const wrapper = await mountContacts({ consent });

    expect(wrapper.find('iframe').exists()).toBe(false);
    expect(wrapper.find('.pb-embed-notice').text()).toContain('This map is hosted by a third party');
    expect(consent).toHaveBeenCalledWith('maps');

    await wrapper.find('.pb-embed-notice button').trigger('click');

    expect(wrapper.find('iframe').attributes('src')).toBe(map);
  });
});
