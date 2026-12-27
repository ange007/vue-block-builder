<template>
  <pb-element :id="id" :element="element">
    <li :class="['pb-timeline-item', ...readClasses()]" :style="readStyles()">
      <span class="pb-timeline-marker" :style="markerStyle">
        <i v-if="getData('main.icon', '')" :class="iconClass(getData('main.icon', ''))"></i>
      </span>
      <div class="pb-timeline-body">
        <div v-if="getMultiLangData('main.date', '')" class="pb-timeline-date pb-text-sm pb-text-muted">
          {{ getMultiLangData('main.date', '') }}
        </div>
        <h4
          v-if="getMultiLangData('main.title', '')"
          class="pb-timeline-title h6 pb-mb-1"
          v-html="safeHtml(getMultiLangData('main.title', ''))"
        ></h4>
        <div
          v-if="getMultiLangData('main.content', '')"
          class="pb-timeline-content"
          v-html="safeHtml(getMultiLangData('main.content', ''))"
        ></div>
      </div>
    </li>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { readColor } from '../../../composables/useThemeColor';
import { iconClass } from '../../../composables/useIcon';

export default defineComponent({
  name: 'PbTimelineItemBootstrap',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const markerStyle = computed(() => {
      const c = readColor(props.element, 'main.color', 'main.variant');

      return c ? { 'background-color': c } : {};
    });

    return { ...block, markerStyle, iconClass };
  }
});
</script>

<style scoped>
.pb-timeline-item {
  position: relative;
  padding-inline-start: 48px;
  padding-bottom: 1.5rem;
  list-style: none;
}
.pb-timeline-marker {
  position: absolute;
  inset-inline-start: 8px;
  top: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 0.7rem;
  z-index: 1;
}
</style>
