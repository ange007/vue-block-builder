<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      ref="sectionRoot"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title" class="tw-text-center tw-mb-12">
          <child-render :element="title" />
        </div>
        <div
          v-if="dataList.showList"
          v-bind="dataList.listAttrs"
          :class="['tw-grid tw-grid-cols-1', gridColsClass]"
          :style="gridStyle"
        >
          <!-- The filter is a computed, not a `v-if` on the `v-for` element: Vue 3 runs `v-if` first, with the
               loop variable undefined. The computed keeps the original index. -->

          <div
            v-for="statIndex in statIndexes"
            :key="statIndex"
            :class="['tw-text-center tw-p-6 tw-rounded-xl', cardVariantClass]"
          >
            <div v-if="getData(`main.stats.${statIndex}.icon`, '')" class="tw-text-4xl tw-mb-2">
              <i :class="iconClass(getData('main.stats.' + statIndex + '.icon', ''))"></i>
            </div>
            <div class="tw-text-3xl tw-font-bold tw-mb-1" :data-countup="countUp ? '1' : null">
              {{ getData(`main.stats.${statIndex}.value`, '') }}
            </div>
            <div class="tw-text-sm tw-text-[var(--pb-color-muted,#6b7280)]">
              {{ getMultiLangData(`main.stats.${statIndex}.label`, '') }}
            </div>
          </div>
        </div>
        <pb-data-list-state :list="dataList" />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';
import { useDataSource } from '../../../composables/useDataSource';
import { iconClass } from '../../../composables/useIcon';
import { useCountUp } from '../../../composables/useCountUp';

export default defineComponent({
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const columns = computed(() => parseInt(block.getData('main.columns', '4')) || 4);
    const gridColsClass = computed(() => `pb-grid-md-cols-${columns.value}`);
    const cardVariant = computed(() => block.getData('main.card-variant', 'filled'));
    const cardVariantClass = computed(() =>
      cardVariant.value === 'outline'
        ? 'pb-stat-card--outline tw-border tw-border-gray-200'
        : cardVariant.value === 'plain'
          ? 'pb-stat-card--plain'
          : 'pb-stat-card--filled tw-bg-white tw-shadow'
    );
    const gap = computed(() => block.getData('main.gap', 24));
    const gridStyle = computed(() => (gap.value ? { gap: `${gap.value}px` } : {}));
    const size = computed(() => block.getData('main.size', 'boxed'));
    const countUp = computed(() => block.getData('main.count-up', true));
    const statIndexes = computed<number[]>(() => {
      const stats = block.getData('main.stats', []) as unknown[];
      const indexes: number[] = [];

      for (let i = 0; i < (stats?.length ?? 0); i += 1) {
        if (block.getData(`main.stats.${i}.value`, '')) {
          indexes.push(i);
        }
      }

      return indexes;
    });

    const sectionRoot = ref<HTMLElement | null>(null);

    useCountUp(sectionRoot, countUp);

    return {
      dataList,
      ...block,
      gridColsClass,
      cardVariant,
      cardVariantClass,
      gridStyle,
      size,
      iconClass,
      countUp,
      sectionRoot,
      statIndexes,
      title: block.getChild('title')
    };
  }
});
</script>
