<template>
  <pb-element :id="id" :element="element">
    <div :class="['pb-feature-row', ...readClasses()]" :style="readStyles()">
      <component :is="ui.row" :class="['pb-feature-row__row', mediaOnRight ? 'pb-feature-row--reverse' : '']">
        <component :is="ui.col" :cols="6" class="pb-feature-row__media-col">
          <img
            v-bind="mediaAttrs({ src: media, decorative: true, lead: true })"
            v-if="media"
            class="pb-feature-row__media"
          />
        </component>
        <component :is="ui.col" :cols="6" class="pb-feature-row__text-col">
          <span v-if="badgeText" class="pb-badge pb-mb-2">{{ badgeText }}</span>
          <h3 v-html="safeHtml(titleText)"></h3>
          <div v-if="textHtml" class="pb-text-muted pb-mb-3" v-html="safeHtml(textHtml)"></div>
          <ul v-if="bulletTexts.length" class="pb-list-unstyled">
            <li v-for="(txt, i) in bulletTexts" :key="i">{{ txt }}</li>
          </ul>
          <a v-if="ctaText" v-bind="linkAttrs(ctaUrl || '#')" class="pb-btn pb-btn--md">{{ ctaText }}</a>
        </component>
      </component>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFeatureRowNative',
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const media = computed(() => block.getData('main.media', ''));
    const badgeText = computed(() => block.getMultiLangData('main.badge', ''));
    const titleText = computed(() => block.getMultiLangData('main.title', ''));
    const textHtml = computed(() => block.getMultiLangData('main.text', ''));
    const ctaText = computed(() => block.getMultiLangData('main.cta.text', ''));
    const ctaUrl = computed(() => block.getData('main.cta.url', ''));

    const bulletTexts = computed(() => {
      const list = (block.getData('main.bullets', []) as any[]) ?? [];

      return list.map((_item, i) => block.getMultiLangData(`main.bullets.${i}.text`, '')).filter(Boolean);
    });

    const imageSide = computed(() => block.getData('main.image-side', 'auto'));
    const index = computed(() => (props.element as any).getIndex?.() || 1);
    const mediaOnRight = computed(() => {
      if (imageSide.value === 'left') {
        return false;
      }

      if (imageSide.value === 'right') {
        return true;
      }

      return index.value % 2 === 0;
    });

    return {
      ui,
      ...block,
      media,
      badgeText,
      titleText,
      textHtml,
      ctaText,
      ctaUrl,
      bulletTexts,
      mediaOnRight
    };
  }
});
</script>

<style scoped>
.pb-feature-row__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2rem;
}
.pb-feature-row__media {
  width: 100%;
  border-radius: var(--pb-radius-md, 0.5rem);
}
.pb-feature-row :deep(.pb-feature-row--reverse .pb-feature-row__media-col) {
  order: 2;
}
.pb-feature-row :deep(.pb-feature-row--reverse .pb-feature-row__text-col) {
  order: 1;
}
</style>
