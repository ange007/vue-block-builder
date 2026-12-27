<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-cta', 'pb-cta-section', 'pb-section', alignClass, ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="isFluid">
        <component :is="ui.row" v-if="isSplitImage" class="pb-items-center pb-g-5">
          <component :is="ui.col" :cols="7">
            <div class="pb-cta-inner">
              <child-render :element="title" />
              <child-render :element="subtitle" />
              <div :class="['pb-cta-buttons pb-flex pb-gap-2 pb-flex-wrap pb-mt-4', flexJustify]">
                <child-render :element="primaryBtn" />
                <child-render :element="secondaryBtn" />
              </div>
              <div v-if="freeChildren.length" class="pb-cta-free-slots">
                <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
              </div>
            </div>
          </component>
          <component :is="ui.col" :cols="5">
            <child-render :element="image" />
          </component>
        </component>
        <div v-else class="pb-cta-inner">
          <child-render :element="title" />
          <child-render :element="subtitle" />
          <div :class="['pb-cta-buttons pb-flex pb-gap-2 pb-flex-wrap pb-mt-4', flexJustify]">
            <child-render :element="primaryBtn" />
            <child-render :element="secondaryBtn" />
          </div>
          <div v-if="freeChildren.length" class="pb-cta-free-slots">
            <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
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
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbCtaBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const align = computed(() => block.getData('main.content-align', 'center'));
    const alignClass = computed(() => `pb-text-${align.value}`);
    const flexJustify = computed(() => `pb-justify-${align.value}`);
    const variant = computed(() => block.getData('main.variant', 'band'));
    const isSplitImage = computed(() => variant.value === 'split-image');
    const isFluid = computed(() => block.getData('main.size', 'boxed') === 'full');

    return {
      ui,
      ...block,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle'),
      primaryBtn: block.getChild('button-primary'),
      secondaryBtn: block.getChild('button-secondary'),
      image: block.getChild('image'),
      freeChildren: computed(() => (props.element as any).getFreeSlotChildren?.(block.itemList.value) ?? []),
      alignClass,
      flexJustify,
      variant,
      isSplitImage,
      isFluid
    };
  }
});
</script>
