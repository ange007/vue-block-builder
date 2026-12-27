<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title" class="tw-text-center tw-mb-10">
          <child-render :element="title" />
        </div>
        <div :class="['tw-grid tw-gap-8', mapUrl ? 'pb-grid-md-cols-2' : 'tw-grid-cols-1']">
          <div>
            <ul class="tw-space-y-4 tw-list-none tw-p-0">
              <li v-if="getMultiLangData('main.address', '')" class="tw-flex tw-gap-3">
                <span>📍</span><span v-html="safeHtml(getMultiLangData('main.address', ''))"></span>
              </li>
              <li v-if="getData('main.phone', '')" class="tw-flex tw-gap-3">
                <span>📞</span>
                <a :href="safeUrl(`tel:${getData('main.phone', '')}`)" class="tw-no-underline">{{
                  getData('main.phone', '')
                }}</a>
              </li>
              <li v-if="getData('main.email', '')" class="tw-flex tw-gap-3">
                <span>✉️</span>
                <a :href="safeUrl(`mailto:${getData('main.email', '')}`)" class="tw-no-underline">{{
                  getData('main.email', '')
                }}</a>
              </li>
            </ul>
            <div v-if="getData('main.social', []).length" class="tw-flex tw-gap-2 tw-flex-wrap tw-mt-4">
              <a
                v-for="(s, i) in getData('main.social', [])"
                :key="i"
                v-bind="linkAttrs(s.url || '#', '_blank')"
                class="tw-text-sm tw-px-3 tw-py-1 tw-border tw-rounded tw-capitalize"
              >
                {{ s.platform }}
              </a>
            </div>
          </div>
          <div v-if="mapUrl">
            <pb-gated-iframe
              category="maps"
              :src="safeUrl(mapUrl)"
              class="tw-w-full tw-rounded-lg"
              style="height: 360px; border: 0"
              allowfullscreen
            ></pb-gated-iframe>
          </div>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';
import { useDataSource } from '../../../composables/useDataSource';
import { useOrganizationStructuredData } from '../../../composables/useStructuredData';
import PbGatedIframe from '../../../components/PbGatedIframe.vue';

export default defineComponent({
  components: { ChildRender, PbGatedIframe },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const source = useDataSource(() => props.element);

    useOrganizationStructuredData(
      () => props.element,
      () => source.ready
    );
    const mapUrl = computed(() => block.getData('main.map-url', ''));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ...block, mapUrl, size, title: block.getChild('title') };
  }
});
</script>
