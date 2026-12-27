<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      ref="sectionRoot"
      :class="['pb-statistics-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div v-if="title" class="pb-section-header pb-text-center pb-mb-4">
          <child-render :element="title" />
        </div>
        <component :is="ui.row" v-if="dataList.showList" v-bind="dataList.listAttrs" :style="rowStyle">
          <!-- The filter is a computed, not a `v-if` on the `v-for` element: Vue 3 runs `v-if` first, with the
               loop variable undefined. The computed keeps the original index. -->
          <component :is="ui.col" v-for="statIndex in statIndexes" :key="statIndex" :cols="colSize">
            <div :class="['pb-stat-card', `pb-stat-card--${cardVariant}`]">
              <div
                v-if="getData(`main.stats.${statIndex}.icon`, '')"
                class="pb-stat-icon"
                :style="{ color: resolveStatColor(statIndex) || undefined }"
              >
                <i :class="iconClass(getData('main.stats.' + statIndex + '.icon', ''))"></i>
              </div>
              <div class="pb-stat-value" :data-countup="countUp ? '1' : null">
                {{ getData(`main.stats.${statIndex}.value`, '') }}
              </div>
              <div class="pb-stat-label">{{ getMultiLangData(`main.stats.${statIndex}.label`, '') }}</div>
            </div>
          </component>
        </component>
        <pb-data-list-state :list="dataList" />
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { useDataSource } from '../../../composables/useDataSource';
import { resolveThemeColor } from '../../../composables/useThemeColor';
import { iconClass } from '../../../composables/useIcon';
import { useCountUp } from '../../../composables/useCountUp';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbStatisticsBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const resolveStatColor = (index: number): string => {
      const c = block.getData(`main.stats.${index}.color`);

      return resolveThemeColor(c);
    };

    const columns = computed(() => parseInt(block.getData('main.columns', '4')) || 4);
    const colSize = computed(() => Math.floor(12 / columns.value));
    const cardVariant = computed(() => block.getData('main.card-variant', 'filled'));
    const gap = computed(() => block.getData('main.gap', 0));
    const rowStyle = computed(() =>
      gap.value ? { '--bs-gutter-y': `${gap.value}px`, '--bs-gutter-x': `${gap.value}px` } : {}
    );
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
      ui,
      ...block,
      colSize,
      cardVariant,
      rowStyle,
      size,
      resolveStatColor,
      iconClass,
      countUp,
      sectionRoot,
      statIndexes,
      title: block.getChild('title')
    };
  }
});
</script>
