<template>
  <pb-element :id="id" :element="element">
    <div
      class="pb-card tw-rounded-lg tw-overflow-hidden tw-flex tw-flex-col"
      :class="readClasses()"
      :style="readStyles()"
    >
      <child-render :element="headerBar" />
      <child-render v-if="showImage" :element="image" />
      <div class="tw-p-6 tw-flex-1">
        <child-render :element="title" />
        <child-render :element="content" />
        <child-render :element="button" />
      </div>
      <child-render :element="footerBar" />
      <div v-if="freeChildren.length" class="pb-card-free-slots">
        <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbCardTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const showImage = computed(() => block.getData('main.image-position', 'top') === 'top');

    return {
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
