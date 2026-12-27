<template>
  <pb-element :id="id" :element="element">
    <div :class="['pb-feature-row', ...readClasses()]" :style="readStyles()">
      <div :class="['tw-flex tw-flex-wrap tw-items-center tw-gap-8', mediaOnRight ? 'pb-feature-row--reverse' : '']">
        <div class="tw-w-full md:tw-w-1/2 pb-feature-row__media-col">
          <img
            v-bind="mediaAttrs({ src: media, decorative: true, lead: true })"
            v-if="media"
            class="tw-w-full tw-rounded-2xl tw-shadow"
          />
        </div>
        <div class="tw-w-full md:tw-w-1/2 pb-feature-row__text-col">
          <span
            v-if="badgeText"
            class="tw-inline-block tw-text-xs tw-font-semibold tw-text-[var(--pb-color-primary,#2563eb)] tw-bg-[color-mix(in_srgb,var(--pb-color-primary,#2563eb)_12%,transparent)] tw-rounded tw-px-2 tw-py-1 tw-mb-2"
            >{{ badgeText }}</span
          >
          <h3 class="tw-text-2xl tw-font-bold" v-html="safeHtml(titleText)"></h3>
          <div
            v-if="textHtml"
            class="tw-text-[var(--pb-color-muted,#6b7280)] tw-mb-3"
            v-html="safeHtml(textHtml)"
          ></div>
          <ul v-if="bulletTexts.length" class="tw-text-sm tw-mb-3">
            <li v-for="(txt, i) in bulletTexts" :key="i" class="tw-mb-1">✓ {{ txt }}</li>
          </ul>
          <a
            v-if="ctaText"
            v-bind="linkAttrs(ctaUrl || '#')"
            class="tw-inline-flex tw-items-center tw-rounded tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white tw-px-4 tw-py-2 tw-text-sm tw-font-medium"
          >
            {{ ctaText }}
          </a>
        </div>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFeatureRowTailwind',
  props: blockProps,
  setup(props) {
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
.pb-feature-row--reverse .pb-feature-row__media-col {
  order: 2;
}
.pb-feature-row--reverse .pb-feature-row__text-col {
  order: 1;
}
</style>
