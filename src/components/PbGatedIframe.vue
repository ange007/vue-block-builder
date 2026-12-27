<template>
  <iframe
    v-if="gate.isAllowed()"
    v-bind="$attrs"
    :src="src"
    loading="lazy"
    :sandbox="sandbox"
    referrerpolicy="strict-origin-when-cross-origin"
  ></iframe>
  <pb-embed-notice v-else :message="t(`page-builder.embed.notice.${category}`)" @load="gate.grant" />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { useEmbedConsent, type TEmbedCategory } from '../composables/useEmbedConsent';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import PbEmbedNotice from './PbEmbedNotice.vue';

/**
 * An iframe the builder draws for a third-party page (a map, an embedded form): lazy, sandboxed, and - when the host
 * gives a `consent` function that says no - a notice with a "Load" button in its place. Attributes go to the iframe.
 */
export default defineComponent({
  name: 'PbGatedIframe',
  components: { PbEmbedNotice },
  inheritAttrs: false,
  props: {
    src: { type: String, default: undefined },
    category: { type: String as PropType<TEmbedCategory>, required: true },
    sandbox: { type: String, default: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox' }
  },
  setup(props) {
    return { gate: useEmbedConsent(props.category), t: usePageBuilderI18n().t };
  }
});
</script>
