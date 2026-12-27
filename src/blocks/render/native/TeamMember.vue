<template>
  <pb-element :id="id" :element="element">
    <div class="pb-team-member pb-text-center" :style="readStyles()">
      <img
        v-bind="mediaAttrs({ src: getData('main.photo', ''), decorative: true })"
        v-if="getData('main.photo', '')"
        class="pb-team-photo pb-mb-3"
        style="width: 120px; height: 120px; object-fit: cover; border-radius: 50%"
      />
      <div
        v-else
        class="pb-team-photo-placeholder pb-mb-3"
        style="
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: #6c757d;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-left: auto;
          margin-right: auto;
        "
      >
        <span class="pb-fs-1" style="color: #fff">👤</span>
      </div>
      <h5 class="pb-mb-1" v-html="safeHtml(getMultiLangData('main.name', ''))"></h5>
      <p class="pb-text-muted pb-mb-2" v-html="safeHtml(getMultiLangData('main.role', ''))"></p>
      <div
        v-if="getMultiLangData('main.bio', '')"
        class="pb-team-bio pb-text-sm pb-text-start pb-mb-3"
        v-html="safeHtml(getMultiLangData('main.bio', ''))"
      ></div>
      <div class="pb-team-social pb-flex pb-gap-2 pb-justify-center">
        <a
          v-if="getData('main.linkedin', '')"
          v-bind="linkAttrs(getData('main.linkedin', ''), '_blank')"
          class="pb-btn pb-btn--sm"
          >in</a
        >
        <a
          v-if="getData('main.twitter', '')"
          v-bind="linkAttrs(getData('main.twitter', ''), '_blank')"
          class="pb-btn pb-btn--sm"
          >𝕏</a
        >
        <a
          v-if="getData('main.github', '')"
          v-bind="linkAttrs(getData('main.github', ''), '_blank')"
          class="pb-btn pb-btn--sm"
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
  name: 'PbTeamMemberNative',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
