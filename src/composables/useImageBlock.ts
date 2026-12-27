import { getCurrentInstance, inject } from 'vue';
import { useBlock } from './useBlock';
import type { IBaseElement } from '../core/interfaces';
import { lacksAlt, resolveImageAttrs, type ImageAttrs, type ImageData } from '../utils/imageAttrs';
import { useEditorMode } from './useEditorMode';
import { isPriorityImage, PB_PRIORITY_SECTIONS_KEY } from '../utils/imagePriority';

const IMAGE_KEYS = [
  'src',
  'alt',
  'decorative',
  'width',
  'height',
  'natural-width',
  'natural-height',
  'loading',
  'fetchpriority'
];

/**
 * `useBlock()` plus the `<img>` of an image element (see `resolveImageAttrs`): `imageAttrs()` to `v-bind`, and
 * `imageStyle()` for what the size attributes need, to be merged with the element's own `readStyles()`.
 */
export function useImageBlock(props: { id: string | number; element: IBaseElement }) {
  const block = useBlock(props);
  const editorMode = useEditorMode();
  const instance = getCurrentInstance()?.proxy as any;
  const prioritySections = inject<(() => string[]) | null>(PB_PRIORITY_SECTIONS_KEY, null);

  function read(): ImageData {
    // Through getData, like every template read (it tracks a data source's revision counter).
    return Object.fromEntries(IMAGE_KEYS.map(key => [key, block.getData(`main.${key}`)])) as ImageData;
  }

  function resolve(): ImageAttrs {
    return resolveImageAttrs(read(), {
      locale: instance?.$i18n?.locale,
      fallbackLocale: instance?.$i18n?.fallbackLocale,
      isPriority: isPriorityImage(props.element as any, prioritySections?.())
    });
  }

  // The editor outlines an image that has no alt text and is not decorative; a visitor never sees it.
  const showsAltWarning = (): boolean => editorMode.value && lacksAlt(read());

  function imageAttrs(): Record<string, unknown> {
    const { style: _style, ...attrs } = resolve();

    return {
      ...attrs,
      src: block.safeUrl(attrs.src, 'src'),
      ...(showsAltWarning() ? { 'data-pb-missing-alt': 'true' } : {})
    };
  }

  function imageStyle(): Record<string, string> {
    return {
      ...resolve().style,
      ...(showsAltWarning() ? { outline: '2px dashed #d97706', 'outline-offset': '2px' } : {}),
      ...block.readStyles()
    };
  }

  return { ...block, imageAttrs, imageStyle };
}
