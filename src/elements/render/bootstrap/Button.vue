<template>
  <pb-element :id="id" :element="element">
    <component
      :is="getData('main.url') ? 'a' : 'button'"
      :class="[
        'pb-btn',
        `pb-btn--${getData('main.style', 'solid')}`,
        `pb-btn--${getData('main.size', 'md')}`,
        ...readClasses()
      ]"
      v-bind="linkAttrs(getData('main.url'), getData('main.target', '_self'))"
      :type="getData('main.url') ? undefined : 'button'"
      :style="combinedStyles"
    >
      {{ getMultiLangData('main.text', 'GO') }}
    </component>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { readableOn } from '../../../utils/readableOn';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';

export default defineComponent({
  props: blockProps,

  setup(props) {
    const block = useBlock(props);

    const combinedStyles = computed(() => {
      const base = (block.readStyles() as Record<string, any>) ?? {};
      const bg = readColor(props.element, 'main.bg-color', 'main.variant');
      const fg = readColor(props.element, 'main.text-color');
      const bgHover = readColor(props.element, 'main.bg-color-hover');
      const fgHover = readColor(props.element, 'main.text-color-hover');
      const styleVariant = block.getData('main.style', 'solid');
      const out: Record<string, any> = { ...base };

      if (bg) {
        if (styleVariant === 'solid') {
          out['--pb-btn-bg'] = bg;
          out['--pb-btn-border'] = bg;
          if (!fg) {
            // Derive the label from the fill instead of always defaulting to white:
            // white text vanishes on a light fill (cream button = 1.15 contrast). An
            // explicit text-color from content still wins over this fallback.
            out['--pb-btn-color'] = readableOn(bg);
          }
        } else {
          out['--pb-btn-border'] = bg;
          if (!fg) {
            out['--pb-btn-color'] = bg;
          }

          if (styleVariant === 'ghost') {
            out['--pb-btn-bg'] = 'transparent';
          }
        }
      }

      if (fg) {
        out['--pb-btn-color'] = fg;
      }

      if (bgHover) {
        out['--pb-btn-bg-hover'] = bgHover;
      }

      if (fgHover) {
        out['--pb-btn-color-hover'] = fgHover;
      }

      // When user defines an explicit hover override, suppress the generic
      // brightness fallback so the chosen hover color shows untinted.
      if (bgHover || fgHover) {
        out['--pb-btn-hover-brightness'] = '1';
      }

      return out;
    });

    return { ...block, combinedStyles };
  }
});
</script>
