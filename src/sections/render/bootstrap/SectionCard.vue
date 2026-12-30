<template>
  <pb-element :id="id" :element="element">
    <section class="section-card" :class="{ 'section-card-bg': getData('main.with-bg') }">
      <component :is="ui.row" align-h="center">
        <component :is="ui.col" lg="10" offset-lg="3" class="mx-auto">
          <div class="section-card-content pb-flex pb-justify-between pb-items-end">
            <img
              v-bind="mediaAttrs({ src: getData('main.left-image'), decorative: true, lead: true })"
              v-if="getData('main.left-image')"
              class="img-fluid"
            />
            <div
              v-else
              class="pb-img-placeholder pb-img-placeholder-square"
              style="width: 120px; flex: 0 0 120px"
            ></div>

            <div class="pb-text-center text-md-left pb-mt-3 pb-mb-3">
              <h2 v-if="getData('main.header')" class="pb-mb-2 text-primary">
                {{ getMultiLangData('main.header', '') }}
              </h2>

              <h3 class="h5" v-html="safeHtml(getMultiLangData('main.content', ''))"></h3>

              <slot name="main"></slot>
            </div>

            <div>
              <img
                v-bind="mediaAttrs({ src: getData('main.right-image'), decorative: true, lead: true })"
                v-if="getData('main.right-image')"
                class="img-fluid"
              />
              <div v-else class="pb-img-placeholder pb-img-placeholder-square" style="width: 120px"></div>
            </div>
          </div>
        </component>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';

export default defineComponent({
  props: blockProps,

  setup(props) {
    const ui = useUIAdapter().components;

    return { ui, ...useBlock(props) };
  }
});
</script>

<style lang="scss" scoped></style>
