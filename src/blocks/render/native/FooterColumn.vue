<template>
  <pb-element :id="id" :element="element">
    <div class="pb-footer-column" :style="readStyles()">
      <h6
        v-if="getMultiLangData('main.title', '')"
        class="pb-footer-col-title pb-fw-semibold pb-text-upper pb-mb-3"
        v-html="safeHtml(getMultiLangData('main.title', ''))"
      ></h6>
      <ul class="pb-list-unstyled pb-mb-0">
        <li v-for="(link, i) in getData('main.links', [])" :key="i" class="pb-mb-1">
          <a v-bind="linkAttrs(link.url || '#')" class="pb-text-no-decor pb-text-muted">
            {{ getMultiLangLink(link.label) }}
          </a>
        </li>
      </ul>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, getCurrentInstance } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbFooterColumnNative',
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const instance = getCurrentInstance()?.proxy as any;

    function getMultiLangLink(val: any): string {
      if (!val || typeof val === 'string') {
        return val || '';
      }

      const locale: string = instance?.$i18n?.locale || 'en';

      return val[locale] || val['en'] || Object.values(val)[0] || '';
    }

    return { ...block, getMultiLangLink };
  }
});
</script>
