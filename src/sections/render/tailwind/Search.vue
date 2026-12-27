<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <search-form :element="element" kit="tailwind" />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import SearchForm from '../SearchForm.vue';

export default defineComponent({
  name: 'PbSearchTailwind',
  components: { SearchForm },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ...block, size };
  }
});
</script>
