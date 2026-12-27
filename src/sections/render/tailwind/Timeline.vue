<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dataList.hideSection"
      :class="['pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div v-if="title" class="tw-text-center tw-mb-12">
          <child-render :element="title" />
        </div>
        <div v-if="dataList.showList" class="tw-relative">
          <div
            class="tw-absolute tw-top-0 tw-bottom-0 tw-w-0.5 tw-bg-gray-200"
            style="inset-inline-start: 19px"
            aria-hidden="true"
          ></div>
          <ul v-bind="dataList.listAttrs" class="pb-timeline tw-relative tw-list-none tw-p-0 tw-m-0">
            <component
              :is="child.getRenderTemplate()"
              v-for="child in itemList"
              :id="child.getId()"
              :key="child.getId()"
              :element="child"
            />
          </ul>
        </div>
        <pb-data-list-state :list="dataList" />
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';
import { useDataSource } from '../../../composables/useDataSource';

export default defineComponent({
  name: 'PbTimelineTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);

    const { list: dataList } = useDataSource(() => props.element);
    const size = computed(() => block.getData('main.size', 'boxed'));

    return { dataList, ...block, size, title: block.getChild('title') };
  }
});
</script>
