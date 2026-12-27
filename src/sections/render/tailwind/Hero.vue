<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', alignClass, ...readClasses()]" v-bind="readAttrs()" :style="sectionStyle">
      <div class="tw-container tw-mx-auto tw-px-4">
        <div :class="['tw-grid tw-items-center tw-gap-12', gridCols]">
          <div :class="contentOrder">
            <child-render v-if="!isWithForm" :element="badge" />
            <child-render :element="title" />
            <child-render :element="subtitle" />
            <div v-if="!isWithForm" :class="['tw-flex tw-gap-2 tw-flex-wrap tw-mt-4', flexJustify]">
              <child-render :element="primaryBtn" />
              <child-render :element="secondaryBtn" />
            </div>
            <div v-if="freeChildren.length" class="pb-hero-free-slots">
              <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
            </div>
          </div>
          <div v-if="showImageCol" :class="[imageOrder, 'pb-hero-image-col']">
            <child-render :element="image" />
          </div>
          <div v-if="showFormCol">
            <hero-form :element="element" kit="tailwind" />
          </div>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import HeroForm from '../HeroForm.vue';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbHeroTailwind',
  components: { ChildRender, HeroForm },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const align = computed(() => block.getData('main.content-align', 'start'));
    const imagePos = computed(() => block.getData('main.image-position', 'right'));
    const variant = computed(() => block.getData('main.variant', 'split-media'));
    const isCentered = computed(() => variant.value === 'centered');
    const isWithForm = computed(() => variant.value === 'with-form');
    const showImageCol = computed(
      () => !isCentered.value && !isWithForm.value && ['left', 'right'].includes(imagePos.value)
    );
    const showFormCol = computed(() => isWithForm.value);
    const alignClass = computed(() =>
      align.value === 'center' ? 'tw-text-center' : align.value === 'end' ? 'tw-text-end' : 'tw-text-start'
    );
    const flexJustify = computed(() =>
      align.value === 'center' ? 'tw-justify-center' : align.value === 'end' ? 'tw-justify-end' : 'tw-justify-start'
    );
    const gridCols = computed(() => (showImageCol.value || showFormCol.value ? 'pb-grid-md-cols-2' : 'tw-grid-cols-1'));
    const contentOrder = computed(() => (imagePos.value === 'right' ? 'pb-order-md-1' : 'pb-order-md-2'));
    const imageOrder = computed(() => (imagePos.value === 'right' ? 'pb-order-md-2' : 'pb-order-md-1'));
    const sectionStyle = computed(() => block.readStyles());

    return {
      ...block,
      badge: block.getChild('badge'),
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle'),
      image: block.getChild('image'),
      primaryBtn: block.getChild('button-primary'),
      secondaryBtn: block.getChild('button-secondary'),
      freeChildren: computed(() => (props.element as any).getFreeSlotChildren?.(block.itemList.value) ?? []),
      align,
      imagePos,
      variant,
      isCentered,
      isWithForm,
      showImageCol,
      showFormCol,
      alignClass,
      flexJustify,
      gridCols,
      contentOrder,
      imageOrder,
      sectionStyle
    };
  }
});
</script>
