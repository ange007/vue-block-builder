<template>
  <pb-element :id="id" :element="element">
    <section :class="['tw-py-16', getData('main.with-bg') ? 'tw-bg-gray-50' : '']">
      <div class="tw-container tw-mx-auto tw-px-4">
        <div class="tw-max-w-4xl tw-mx-auto">
          <div class="tw-flex tw-justify-between tw-items-end tw-gap-6">
            <img
              v-bind="mediaAttrs({ src: getData('main.left-image'), decorative: true, lead: true })"
              v-if="getData('main.left-image')"
              class="tw-max-w-full"
            />
            <div
              v-else
              class="pb-img-placeholder pb-img-placeholder-square"
              style="width: 120px; flex: 0 0 120px"
            ></div>

            <div class="tw-text-center tw-mt-3 tw-mb-3">
              <h2
                v-if="getData('main.header')"
                class="tw-mb-2 tw-text-[var(--pb-color-primary,#2563eb)] tw-text-2xl tw-font-bold"
              >
                {{ getMultiLangData('main.header', '') }}
              </h2>

              <h5 class="tw-text-lg tw-font-semibold" v-html="safeHtml(getMultiLangData('main.content', ''))"></h5>

              <slot name="main"></slot>
            </div>

            <div>
              <img
                v-bind="mediaAttrs({ src: getData('main.right-image'), decorative: true, lead: true })"
                v-if="getData('main.right-image')"
                class="tw-max-w-full"
              />
              <div v-else class="pb-img-placeholder pb-img-placeholder-square" style="width: 120px"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  name: 'PbSectionCardTailwind',
  props: blockProps,
  setup(props) {
    return { ...useBlock(props) };
  }
});
</script>
