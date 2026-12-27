import { describe, it, expect, vi, afterEach } from 'vitest';
import Image from '../../elements/Image';
import { rememberImageSize, measureImage } from '../../utils/imageDimensions';

const make = (main: Record<string, unknown>) => new Image(undefined, { data: { main } } as never);
const srcField = (el: Image) => (el.getEditOptionsMainTab() as any[]).find(f => f.key === 'src');

afterEach(() => vi.unstubAllGlobals());

describe('image element editing', () => {
  it('turning "a different image per language" on gives each language the current picture', () => {
    const el = make({ src: '/a.png' });

    el.setData({ main: { 'src-per-language': true } });

    expect(el.getMainData().src).toEqual({ en: '/a.png', uk: '/a.png' });
  });

  it('turning it off keeps the first filled language', () => {
    const el = make({ src: { en: '', uk: '/uk.png' } });

    el.setData({ main: { 'src-per-language': false } });

    expect(el.getMainData().src).toBe('/uk.png');
  });

  it('a per-language picture is edited as a url per language, a single one with the image picker', () => {
    expect(srcField(make({ src: '/a.png' })).type).toBe('image');
    expect(srcField(make({ src: { en: 'a', uk: 'b' } }))).toMatchObject({ type: 'url', multiLang: true });
  });

  it('the alt text is a per-language field', () => {
    const alt = (make({}).getEditOptionsMainTab() as any[]).find(f => f.key === 'alt');

    expect(alt.multiLang).toBe(true);
  });

  it('the loading choice defaults to automatic, not eager', () => {
    const loading = (make({}).getEditOptionsMainTab() as any[]).find(f => f.key === 'loading');

    expect(loading.value).toBe('');
  });
});

describe('image natural size', () => {
  it('uses the size an upload reported, without loading the picture', async () => {
    const ctor = vi.fn();

    vi.stubGlobal('Image', ctor);
    rememberImageSize('/up/a.png', { width: 300, height: 200 });

    expect(await measureImage('/up/a.png')).toEqual({ width: 300, height: 200 });
    expect(ctor).not.toHaveBeenCalled();
  });

  it('measures a picture the host did not report through the browser', async () => {
    class FakeImage {
      naturalWidth = 640;
      naturalHeight = 480;
      onload: () => void = () => {};
      onerror: () => void = () => {};
      set src(_: string) {
        queueMicrotask(() => this.onload());
      }
    }

    vi.stubGlobal('Image', FakeImage);

    const el = make({ src: '/x.png' });

    expect(await el.measureSource()).toEqual({ main: { 'natural-width': 640, 'natural-height': 480 } });
  });

  it('measures every language of a per-language picture and saves nothing when the sizes are current', async () => {
    rememberImageSize('/en.png', { width: 100, height: 50 });
    rememberImageSize('/uk.png', { width: 300, height: 100 });
    const el = make({ src: { en: '/en.png', uk: '/uk.png' } });
    const patch = await el.measureSource();

    expect(patch).toEqual({
      main: { 'natural-width': { en: 100, uk: 300 }, 'natural-height': { en: 50, uk: 100 } }
    });

    el.setData(patch as never);

    expect(await el.measureSource()).toBeNull();
  });
});
