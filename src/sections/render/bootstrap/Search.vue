<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-search-section', 'pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <component :is="ui.container" :fluid="size === 'full'">
        <search-form :element="element" kit="bootstrap" />
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import SearchForm from '../SearchForm.vue';

export default defineComponent({
  name: 'PbSearchBootstrap',
  components: { SearchForm },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { ui, ...block, size };
  }
});
</script>
