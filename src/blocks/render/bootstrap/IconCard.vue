<template>
  <pb-element :id="id" :element="element">
    <div :class="['pb-icon-card pb-text-center', ...readClasses()]" :style="readStyles()">
      <div class="pb-icon-card__icon" :style="iconStyle">
        <i :class="iconClass(getData('main.icon', 'box-fill'))"></i>
      </div>
      <h3
        v-if="getMultiLangData('main.title', '')"
        class="pb-icon-card__title h5 pb-mt-3"
        v-html="safeHtml(getMultiLangData('main.title', ''))"
      ></h3>
      <div
        v-if="getMultiLangData('main.description', '')"
        class="pb-icon-card__description pb-text-muted"
        v-html="safeHtml(getMultiLangData('main.description', ''))"
      ></div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { iconClass } from '../../../composables/useIcon';

export default defineComponent({
  name: 'PbIconCardBootstrap',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const iconStyle = computed(() => {
      const c = readColor(props.element, 'main.icon-color', 'main.icon-variant');

      return c ? { color: c } : {};
    });

    return { ...block, iconStyle, iconClass };
  }
});
</script>

<style scoped>
.pb-icon-card__icon {
  font-size: 2.5rem;
  line-height: 1;
}
.pb-icon-card__description {
  font-size: 0.95rem;
}
</style>
