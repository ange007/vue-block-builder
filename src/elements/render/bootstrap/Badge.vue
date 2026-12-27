<template>
  <pb-element :id="id" :element="element">
    <span :class="badgeClass" :style="combinedStyles">
      {{ getMultiLangData('main.text', '') }}
    </span>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';

export default defineComponent({
  name: 'PbBadgeBootstrap',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const badgeClass = computed(() => [
      'pb-badge',
      block.getData('main.pill', true) ? 'pb-badge--pill' : '',
      ...block.readClasses()
    ]);
    const combinedStyles = computed(() => {
      const base = (block.readStyles() as Record<string, any>) ?? {};
      const bg = readColor(props.element, 'main.bg-color', 'main.variant');
      const fg = readColor(props.element, 'main.text-color');
      const out: Record<string, any> = { ...base };

      if (bg) {
        out['background-color'] = bg;
        if (!fg) {
          out['color'] = '#fff';
        }
      }

      if (fg) {
        out['color'] = fg;
      }

      return out;
    });

    return { ...block, badgeClass, combinedStyles };
  }
});
</script>
