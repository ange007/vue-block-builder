<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-hero', 'pb-hero-section', 'pb-section', `pb-text-${align}`, ...readClasses()]"
      v-bind="readAttrs()"
      :style="sectionStyle"
    >
      <component :is="ui.container" :fluid="isFluid">
        <component :is="ui.row" :class="['pb-items-center pb-py-5', rowClass]">
          <component :is="ui.col" :cols="contentCols" class="pb-hero-content" :style="contentStyle">
            <child-render v-if="!isWithForm" :element="badge" />
            <child-render :element="title" />
            <child-render :element="subtitle" />
            <div v-if="!isWithForm" :class="`pb-flex pb-gap-2 pb-flex-wrap pb-justify-${align}`">
              <child-render :element="primaryBtn" />
              <child-render :element="secondaryBtn" />
            </div>
            <div v-if="freeChildren.length" class="pb-hero-free-slots">
              <child-render v-for="child in freeChildren" :key="child.getId()" :element="child" />
            </div>
          </component>
          <component :is="ui.col" v-if="showImageCol" :cols="6" class="pb-hero-image-col">
            <child-render :element="image" />
          </component>
          <component :is="ui.col" v-if="showFormCol" :cols="5" style="margin-inline-start: auto">
            <hero-form :element="element" kit="bootstrap" />
          </component>
        </component>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import HeroForm from '../HeroForm.vue';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbHeroBootstrap',
  components: { ChildRender, HeroForm },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const align = computed(() => block.getData('main.content-align', 'start'));
    const imagePos = computed(() => block.getData('main.image-position', 'right'));
    const variant = computed(() => block.getData('main.variant', 'split-media'));
    const isCentered = computed(() => variant.value === 'centered');
    const isWithForm = computed(() => variant.value === 'with-form');
    const image = block.getChild('image');
    // No media column without an image: otherwise a split/dark hero reserves an empty 6-col slot
    // and squashes the content into the left half.
    const hasImage = computed(() => {
      // getChild() returns a computed ref; unwrap it manually.
      const el: any = (image as any)?.value;
      const src = el && typeof el.getData === 'function' ? el.getData('main.src') : '';

      return typeof src === 'string' && src.trim() !== '';
    });
    const showImageCol = computed(
      () => !isCentered.value && !isWithForm.value && hasImage.value && ['left', 'right'].includes(imagePos.value)
    );
    const showFormCol = computed(() => isWithForm.value);
    const rowClass = computed(() => (imagePos.value === 'left' && showImageCol.value ? 'pb-flex-row-reverse' : ''));
    const contentCols = computed(() => (showImageCol.value || showFormCol.value ? 6 : 12));
    const sectionStyle = computed(() => block.readStyles());
    const isFluid = computed(() => block.getData('main.size', 'boxed') === 'full');
    // Only meaningful when the content spans the full row (no media/form col); centered alignment
    // auto-margins it so it sits in the middle at that width.
    const contentStyle = computed(() => {
      const maxWidth = block.getData('main.content-max-width', null);

      if (contentCols.value !== 12 || !maxWidth) {
        return {};
      }

      const style: Record<string, string> = { maxWidth: `${maxWidth}px` };

      if (align.value === 'center') {
        style.marginLeft = 'auto';
        style.marginRight = 'auto';
      }

      return style;
    });

    return {
      ui,
      ...block,
      badge: block.getChild('badge'),
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle'),
      image,
      primaryBtn: block.getChild('button-primary'),
      secondaryBtn: block.getChild('button-secondary'),
      freeChildren: computed(() => (props.element as any).getFreeSlotChildren?.(block.itemList.value) ?? []),
      align,
      imagePos,
      variant,
      isCentered,
      isWithForm,
      hasImage,
      showImageCol,
      showFormCol,
      rowClass,
      contentCols,
      sectionStyle,
      isFluid,
      contentStyle
    };
  }
});
</script>
