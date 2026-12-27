<template>
  <pb-element :id="id" :element="element">
    <div :class="['pb-team-member pb-text-center', ...readClasses()]" :style="readStyles()">
      <img
        v-bind="mediaAttrs({ src: getData('main.photo', ''), decorative: true })"
        v-if="getData('main.photo', '')"
        class="pb-team-photo rounded-circle pb-mb-3"
        style="width: 120px; height: 120px; object-fit: cover"
      />
      <div
        v-else
        class="pb-team-photo-placeholder rounded-circle bg-secondary pb-mb-3 mx-auto"
        style="width: 120px; height: 120px; display: flex; align-items: center; justify-content: center"
      >
        <span class="text-white pb-fs-1">👤</span>
      </div>
      <h5 class="pb-mb-1" v-html="safeHtml(getMultiLangData('main.name', ''))"></h5>
      <p class="pb-text-muted pb-mb-2" v-html="safeHtml(getMultiLangData('main.role', ''))"></p>
      <div
        v-if="getMultiLangData('main.bio', '')"
        class="pb-team-bio pb-text-sm text-start pb-mb-3"
        v-html="safeHtml(getMultiLangData('main.bio', ''))"
      ></div>
      <div class="pb-team-social pb-flex pb-gap-2 pb-justify-center">
        <a
          v-if="getData('main.linkedin', '')"
          v-bind="linkAttrs(getData('main.linkedin', ''), '_blank')"
          class="btn btn-sm btn-outline-secondary"
          >in</a
        >
        <a
          v-if="getData('main.twitter', '')"
          v-bind="linkAttrs(getData('main.twitter', ''), '_blank')"
          class="btn btn-sm btn-outline-secondary"
          >𝕏</a
        >
        <a
          v-if="getData('main.github', '')"
          v-bind="linkAttrs(getData('main.github', ''), '_blank')"
          class="btn btn-sm btn-outline-secondary"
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
