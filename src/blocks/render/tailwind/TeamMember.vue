<template>
  <pb-element :id="id" :element="element">
    <div class="tw-text-center" :style="readStyles()">
      <img
        v-bind="mediaAttrs({ src: getData('main.photo', ''), decorative: true })"
        v-if="getData('main.photo', '')"
        class="tw-w-28 tw-h-28 tw-rounded-full tw-object-cover tw-mx-auto tw-mb-3"
      />
      <div
        v-else
        class="tw-w-28 tw-h-28 tw-rounded-full tw-bg-gray-200 tw-mx-auto tw-mb-3 tw-flex tw-items-center tw-justify-center"
      >
        <span class="tw-text-4xl">👤</span>
      </div>
      <h5 class="tw-font-bold tw-mb-1" v-html="safeHtml(getMultiLangData('main.name', ''))"></h5>
      <p
        class="tw-text-[var(--pb-color-muted,#6b7280)] tw-text-sm tw-mb-2"
        v-html="safeHtml(getMultiLangData('main.role', ''))"
      ></p>
      <div
        v-if="getMultiLangData('main.bio', '')"
        class="tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)] tw-text-start tw-mb-3"
        v-html="safeHtml(getMultiLangData('main.bio', ''))"
      ></div>
      <div class="tw-flex tw-gap-2 tw-justify-center">
        <a
          v-if="getData('main.linkedin', '')"
          v-bind="linkAttrs(getData('main.linkedin', ''), '_blank')"
          class="tw-text-xs tw-px-3 tw-py-1 tw-border tw-rounded tw-text-[var(--pb-color-muted,#6b7280)]"
          >in</a
        >
        <a
          v-if="getData('main.twitter', '')"
          v-bind="linkAttrs(getData('main.twitter', ''), '_blank')"
          class="tw-text-xs tw-px-3 tw-py-1 tw-border tw-rounded tw-text-[var(--pb-color-muted,#6b7280)]"
          >𝕏</a
        >
        <a
          v-if="getData('main.github', '')"
          v-bind="linkAttrs(getData('main.github', ''), '_blank')"
          class="tw-text-xs tw-px-3 tw-py-1 tw-border tw-rounded tw-text-[var(--pb-color-muted,#6b7280)]"
          >GH</a
        >
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
