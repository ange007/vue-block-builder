<template>
  <pb-element :id="id" :element="element">
    <div :class="['pb-feature-row', ...readClasses()]" :style="readStyles()">
      <component
        :is="ui.row"
        :class="['align-items-center gx-0 gx-lg-5 gy-4 gy-lg-5', mediaOnRight ? 'pb-feature-row--reverse' : '']"
      >
        <component :is="ui.col" :cols="6" class="pb-feature-row__media-col">
          <img
            v-bind="{
              ...mediaAttrs({ src: media, decorative: true, lead: true }),
              loading: 'eager',
              decoding: 'async'
            }"
            v-if="media"
            class="img-fluid rounded-4 shadow-sm pb-feature-row__media"
          />
        </component>
        <component :is="ui.col" :cols="6" class="pb-feature-row__text-col">
          <span v-if="badgeText" class="badge bg-primary-subtle text-primary mb-2">{{ badgeText }}</span>
          <h3 class="fw-bold" v-html="safeHtml(titleText)"></h3>
          <div v-if="textHtml" class="text-muted mb-3" v-html="safeHtml(textHtml)"></div>
          <ul v-if="bulletTexts.length" class="list-unstyled small">
            <li v-for="(txt, i) in bulletTexts" :key="i" class="mb-1">
              <i class="bi bi-check-circle-fill text-success me-2"></i>{{ txt }}
            </li>
          </ul>
          <a v-if="ctaText" v-bind="linkAttrs(ctaUrl || '#')" class="btn btn-primary pb-hover-lift">
            {{ ctaText }} <i class="bi bi-arrow-right pb-dir-icon"></i>
          </a>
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
  name: 'PbFeatureRowBootstrap',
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

      // auto-alternate: odd rows (1st, 3rd, ...) media left, even rows media right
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
.pb-feature-row__media {
  width: 100%;
}
/* DOM order stays media-first, text-second; flip visually via order — keeps
   the container-query `pb-col-md-*` grid classes untouched (no dependency on
   Bootstrap's viewport-based flex-lg-row-reverse utility). */
.pb-feature-row :deep(.pb-feature-row--reverse) {
  display: flex;
  flex-wrap: wrap;
}
.pb-feature-row :deep(.pb-feature-row--reverse .pb-feature-row__media-col) {
  order: 2;
}
.pb-feature-row :deep(.pb-feature-row--reverse .pb-feature-row__text-col) {
  order: 1;
}
</style>
