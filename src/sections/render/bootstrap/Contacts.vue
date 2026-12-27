<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-contacts-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title" class="pb-section-header pb-text-center pb-mb-5">
          <child-render :element="title" />
        </div>
        <div class="pb-grid pb-gap-4 pb-contacts-grid">
          <div :class="mapUrl ? 'pb-col-md-5 pb-col-12' : 'col-12'">
            <ul class="pb-list-unstyled pb-contact-info">
              <li v-if="getMultiLangData('main.address', '')" class="pb-mb-3 pb-flex pb-gap-2">
                <span>📍</span>
                <span v-html="safeHtml(getMultiLangData('main.address', ''))"></span>
              </li>
              <li v-if="getData('main.phone', '')" class="pb-mb-3 pb-flex pb-gap-2">
                <span>📞</span>
                <a :href="safeUrl(`tel:${getData('main.phone', '')}`)" class="pb-text-no-decor">
                  {{ getData('main.phone', '') }}
                </a>
              </li>
              <li v-if="getData('main.email', '')" class="pb-mb-3 pb-flex pb-gap-2">
                <span>✉️</span>
                <a :href="safeUrl(`mailto:${getData('main.email', '')}`)" class="pb-text-no-decor">
                  {{ getData('main.email', '') }}
                </a>
              </li>
            </ul>
            <div
              v-if="getData('main.social', []).length"
              class="pb-contact-social pb-flex pb-gap-2 pb-flex-wrap pb-mt-3"
            >
              <a
                v-for="(s, i) in getData('main.social', [])"
                :key="i"
                v-bind="linkAttrs(s.url || '#', '_blank')"
                class="pb-btn pb-btn--outline pb-btn--sm pb-text-cap"
              >
                {{ s.platform }}
              </a>
            </div>
          </div>
          <div v-if="mapUrl" class="pb-col-md-7 pb-col-12">
            <pb-gated-iframe
              category="maps"
              :src="safeUrl(mapUrl)"
              class="pb-w-100 rounded"
              style="height: 360px; border: 0"
              allowfullscreen
            ></pb-gated-iframe>
          </div>
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useDataSource } from '../../../composables/useDataSource';
import { useOrganizationStructuredData } from '../../../composables/useStructuredData';
import ChildRender from '../../../components/ChildRender.vue';
import PbGatedIframe from '../../../components/PbGatedIframe.vue';

export default defineComponent({
  name: 'PbContactsBootstrap',
  components: { ChildRender, PbGatedIframe },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const source = useDataSource(() => props.element);

    useOrganizationStructuredData(
      () => props.element,
      () => source.ready
    );
    const mapUrl = computed(() => block.getData('main.map-url', ''));
    const size = computed(() => block.getData('main.size', 'boxed'));

    return {
      ui,
      mapUrl,
      size,
      ...block,
      title: block.getChild('title')
    };
  }
});
</script>
