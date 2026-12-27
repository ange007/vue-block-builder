<template>
  <h1 v-if="safeTag === 'h1'" class="pb-section-title" v-html="html"></h1>
  <h3 v-else-if="safeTag === 'h3'" class="pb-section-title" v-html="html"></h3>
  <h4 v-else-if="safeTag === 'h4'" class="pb-section-title" v-html="html"></h4>
  <h5 v-else-if="safeTag === 'h5'" class="pb-section-title" v-html="html"></h5>
  <h6 v-else-if="safeTag === 'h6'" class="pb-section-title" v-html="html"></h6>
  <h2 v-else class="pb-section-title" v-html="html"></h2>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';

const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

// Renders the title inside a real heading at `title-tag` for a sane heading hierarchy (AT/SEO). Anything
// outside h1-h6 (legacy data, hand-edited schemas, typos) falls back to h2.
//
// One static element per level, not `<component :is="tag" v-html="html">`: the server renderer drops
// `v-html` on a dynamic `<component>`, leaving the heading empty in SSR and causing a hydration mismatch.
export default defineComponent({
  name: 'PbSectionTitle',
  props: {
    html: { type: String, default: '' },
    tag: { type: String, default: 'h2' }
  },
  setup(props) {
    const safeTag = computed(() => (HEADING_TAGS.includes(props.tag) ? props.tag : 'h2'));

    return { safeTag };
  }
});
</script>
