import { computed, getCurrentInstance } from 'vue';
import type { IBaseElement } from '../core/interfaces';
import { useBlock } from './useBlock';
import { useDataSource } from './useDataSource';
import { useEditorMode } from './useEditorMode';
import { useUIAdapter } from './useUIAdapter';
import type { ILocaleContext } from '../utils/dataSections';

/** What the three data sections (`link-list`, `comparison`, `table`) share: the frame of a section and its context. */
export function useDataSection(props: { id: string | number; element: IBaseElement }, kit: string) {
  const instance = getCurrentInstance()?.proxy as any;
  const block = useBlock(props);
  const editorMode = useEditorMode();

  // A no-op in the editor: the sample rows of a data source never reach a visitor, and the editor makes no request.
  const { list: dataList } = useDataSource(() => props.element);

  const ui = kit === 'tailwind' ? null : useUIAdapter().components;
  const size = computed(() => block.getData('main.size', 'boxed'));
  const tailwind = kit === 'tailwind';

  const container = computed(() => (tailwind ? 'div' : (ui as any).container));
  const containerProps = computed(() =>
    tailwind
      ? { class: size.value === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4' }
      : { fluid: size.value === 'full' }
  );

  /** The page language, read when a template draws, so a language switch redraws the section. */
  const ctx = (): ILocaleContext => ({
    locale: instance?.$i18n?.locale,
    fallback: instance?.$i18n?.fallbackLocale,
    linkUrl: block.linkUrl
  });

  const sectionClasses = (name: string): string[] =>
    tailwind ? ['pb-section', ...block.readClasses()] : [`pb-${name}-section`, 'pb-section', ...block.readClasses()];

  return { ...block, dataList, editorMode, size, container, containerProps, ctx, sectionClasses, tailwind };
}
