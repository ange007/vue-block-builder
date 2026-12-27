<template>
  <pb-element :id="id" :element="element">
    <article
      class="pb-blog-post tw-bg-white tw-rounded-lg tw-overflow-hidden tw-shadow tw-flex tw-flex-col tw-h-full"
      :style="readStyles()"
    >
      <a v-bind="linkAttrs(getData('main.url', '#'))" class="tw-block">
        <img
          v-bind="mediaAttrs({ src: getData('main.image', ''), alt: getMultiLangData('main.title', '') })"
          v-if="getData('main.image', '')"
          class="tw-w-full tw-object-cover"
          style="aspect-ratio: 16/10"
        />
        <div v-else class="pb-img-placeholder"></div>
      </a>
      <div class="tw-p-4 tw-flex tw-flex-col tw-flex-1">
        <div
          v-if="getMultiLangData('main.category', '')"
          class="tw-uppercase tw-text-sm tw-font-bold tw-mb-2 tw-text-[var(--pb-color-primary,#2563eb)]"
        >
          {{ getMultiLangData('main.category', '') }}
        </div>
        <h3 class="tw-text-lg tw-font-semibold tw-mb-2">
          <a
            v-bind="linkAttrs(getData('main.url', '#'))"
            class="tw-no-underline tw-text-inherit"
            v-html="safeHtml(getMultiLangData('main.title', ''))"
          ></a>
        </h3>
        <div
          v-if="getMultiLangData('main.excerpt', '')"
          class="tw-text-[var(--pb-color-muted,#6b7280)] tw-text-sm tw-mb-3"
          v-html="safeHtml(getMultiLangData('main.excerpt', ''))"
        ></div>
        <div class="tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)] tw-flex tw-gap-2 tw-mt-auto">
          <span v-if="getData('main.author', '')">{{ getData('main.author', '') }}</span>
          <span v-if="getData('main.author', '') && getData('main.date', '')">·</span>
          <span v-if="getData('main.date', '')">{{ getData('main.date', '') }}</span>
        </div>
      </div>
    </article>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbBlogPostTailwind',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
