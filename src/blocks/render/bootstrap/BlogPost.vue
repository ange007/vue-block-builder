<template>
  <pb-element :id="id" :element="element">
    <article :class="['pb-blog-post pb-card pb-h-100', ...readClasses()]" :style="readStyles()">
      <a v-bind="linkAttrs(getData('main.url', '#'))" class="pb-blog-post__media">
        <img
          v-bind="mediaAttrs({ src: getData('main.image', ''), alt: getMultiLangData('main.title', '') })"
          v-if="getData('main.image', '')"
          class="pb-blog-post__image"
        />
        <div v-else class="pb-img-placeholder"></div>
      </a>
      <div class="pb-blog-post__body pb-flex pb-flex-col">
        <div
          v-if="getMultiLangData('main.category', '')"
          class="pb-blog-post__category pb-text-upper pb-text-sm pb-fw-bold pb-mb-2"
          :style="categoryStyle"
        >
          {{ getMultiLangData('main.category', '') }}
        </div>
        <h3 class="pb-blog-post__title h5">
          <a
            v-bind="linkAttrs(getData('main.url', '#'))"
            class="pb-text-no-decor pb-text-reset"
            v-html="safeHtml(getMultiLangData('main.title', ''))"
          ></a>
        </h3>
        <div
          v-if="getMultiLangData('main.excerpt', '')"
          class="pb-blog-post__excerpt pb-text-muted pb-text-sm pb-mb-3"
          v-html="safeHtml(getMultiLangData('main.excerpt', ''))"
        ></div>
        <div class="pb-blog-post__meta pb-text-sm pb-text-muted pb-blog-post__meta-row pb-flex pb-gap-2">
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
  name: 'PbBlogPostBootstrap',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  },
  computed: {
    categoryStyle(): Record<string, string> {
      return { color: 'var(--bs-primary, #0d6efd)' };
    }
  }
});
</script>

<style scoped>
.pb-blog-post__image {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}
.pb-blog-post__media {
  display: block;
}
.pb-blog-post__body {
  padding: 1rem;
  flex: 1;
}
.pb-blog-post__meta-row {
  margin-top: auto;
}
</style>
