<template>
  <pb-element :id="id" :element="element">
    <div :style="readStyles()">
      <h6
        v-if="getMultiLangData('main.title', '')"
        class="tw-font-semibold tw-uppercase tw-text-sm tw-tracking-wide tw-mb-3"
        v-html="safeHtml(getMultiLangData('main.title', ''))"
      ></h6>
      <ul class="tw-space-y-2 tw-list-none tw-p-0 tw-m-0">
        <li v-for="(link, i) in getData('main.links', [])" :key="i">
          <a
            v-bind="linkAttrs(link.url || '#')"
            class="tw-text-sm tw-text-gray-400 hover:tw-text-white tw-no-underline"
          >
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
