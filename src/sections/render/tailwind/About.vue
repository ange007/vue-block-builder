<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title || subtitle" class="tw-text-center tw-mb-16">
          <child-render :element="title" />
          <child-render :element="subtitle" />
        </div>
        <!-- The filter is a computed, not a `v-if` on the `v-for` element: Vue 3 runs `v-if` first, with the
             loop variable undefined. The computed keeps the original index. -->
        <div
          v-for="index in visibleItemIndexes()"
          :key="index"
          class="tw-grid tw-grid-cols-1 pb-grid-md-cols-2 tw-items-center tw-mb-16"
          :style="rowStyle"
        >
          <div
            v-if="getData(`main.items.${index}.image`, '')"
            :class="shouldReverse(Number(index)) ? 'pb-order-md-2' : ''"
          >
            <img
              v-bind="
                mediaAttrs({
                  src: getData(`main.items.${index}.image`, ''),
                  decorative: true,
                  lead: Number(index) === 0
                })
              "
              class="tw-w-full tw-rounded-xl tw-shadow-md"
            />
          </div>
          <div :class="shouldReverse(Number(index)) ? 'pb-order-md-1' : ''">
            <h3
              v-if="getMultiLangData(`main.items.${index}.title`, '')"
              class="tw-text-2xl tw-font-bold tw-mb-4"
              v-html="safeHtml(getMultiLangData(`main.items.${index}.title`, ''))"
            ></h3>
            <div
              v-if="getMultiLangData(`main.items.${index}.content`, '')"
              class="tw-text-[var(--pb-color-muted,#6b7280)] tw-leading-relaxed"
              v-html="safeHtml(getMultiLangData(`main.items.${index}.content`, ''))"
            ></div>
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
  name: 'PbAboutTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const alternate = computed(() => block.getData('main.image-position-alternate', true));
    const gap = computed(() => block.getData('main.gap', 48));
    const rowStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const shouldReverse = (index: number) => alternate.value && index % 2 !== 0;
    const size = computed(() => block.getData('main.size', 'boxed'));
    // A method, not a computed: it is read on every render.
    const visibleItemIndexes = (): number[] =>
      (block.getData('main.items', []) as unknown[])
        .map((_, index) => index)
        .filter(
          index =>
            block.getMultiLangData(`main.items.${index}.title`, '') || block.getData(`main.items.${index}.image`, '')
        );

    return {
      ...block,
      rowStyle,
      shouldReverse,
      size,
      visibleItemIndexes,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle')
    };
  }
});
</script>
