<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', alignClass, ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div class="tw-container tw-mx-auto tw-px-4">
        <div v-if="isSplitImage" class="tw-grid tw-items-center tw-gap-12 pb-grid-md-cols-2">
          <div class="pb-cta-inner">
            <child-render :element="title" />
            <child-render :element="subtitle" />
            <div :class="['tw-flex tw-gap-2 tw-flex-wrap tw-mt-4', flexJustify]">
              <child-render :element="primaryBtn" />
              <child-render :element="secondaryBtn" />
            </div>
            <div v-if="freeChildren.length" class="pb-cta-free-slots">
              <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
            </div>
          </div>
          <div>
            <child-render :element="image" />
          </div>
        </div>
        <div v-else class="pb-cta-inner">
          <child-render :element="title" />
          <child-render :element="subtitle" />
          <div :class="['tw-flex tw-gap-2 tw-flex-wrap tw-mt-4', flexJustify]">
            <child-render :element="primaryBtn" />
            <child-render :element="secondaryBtn" />
          </div>
          <div v-if="freeChildren.length" class="pb-cta-free-slots">
            <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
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

export default defineComponent({
  name: 'PbCtaTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const align = computed(() => block.getData('main.content-align', 'center'));
    const alignClass = computed(() =>
      align.value === 'center' ? 'tw-text-center' : align.value === 'end' ? 'tw-text-end' : 'tw-text-start'
    );
    const flexJustify = computed(() =>
      align.value === 'center' ? 'tw-justify-center' : align.value === 'end' ? 'tw-justify-end' : 'tw-justify-start'
    );
    const variant = computed(() => block.getData('main.variant', 'band'));
    const isSplitImage = computed(() => variant.value === 'split-image');

    return {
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
      isSplitImage
    };
  }
});
</script>
