<template>
  <pb-element :id="id" :element="element">
    <component :is="ui.card" :class="['pb-card', ...readClasses()]" :style="readStyles()">
      <child-render :element="headerBar" />
      <child-render v-if="showImage" :element="image" />
      <component :is="ui.cardBody">
        <child-render :element="title" />
        <child-render :element="content" />
        <child-render :element="button" />
      </component>
      <child-render :element="footerBar" />
      <div v-if="freeChildren.length" class="pb-card-free-slots">
        <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
      </div>
    </component>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbCardNative',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const showImage = computed(() => block.getData('main.image-position', 'top') === 'top');

    return {
      ui,
      ...block,
      headerBar: block.getChild('header-bar'),
      image: block.getChild('image'),
      title: block.getChild('title'),
      content: block.getChild('content'),
      footerBar: block.getChild('footer-bar'),
      button: block.getChild('button'),
      // Children dropped into Card's free content slot and any child
      // without a fixed role; rendered after every fixed-role child.
      freeChildren: computed(() => (props.element as any).getFreeSlotChildren?.(block.itemList.value) ?? []),
      showImage
    };
  }
});
</script>
