<template>
  <pb-element :id="id" :element="element">
    <section
      :class="['pb-newsletter-section', 'pb-section', ...readClasses()]"
      v-bind="readAttrs()"
      :style="readStyles()"
    >
      <component :is="ui.container" :fluid="size === 'full'">
        <div class="pb-row pb-justify-center">
          <div class="pb-col-md-8 pb-col-lg-6 pb-col-12 pb-text-center">
            <child-render :element="title" />
            <child-render :element="subtitle" />
            <form
              v-if="!done"
              class="pb-flex pb-gap-2 pb-mt-3"
              :action="safeUrl(getData('main.action', '') || undefined)"
              method="POST"
              @submit="onSubmit"
            >
              <input
                type="email"
                name="email"
                :aria-label="t('page-builder.sections.newsletter.email-label')"
                class="pb-form-control"
                :placeholder="getMultiLangData('main.placeholder', 'Enter your email')"
              />
              <child-render :element="submitBtn" />
            </form>
            <p v-else class="pb-newsletter-done">{{ getMultiLangData('main.success-text', '') }}</p>
            <p v-if="failed" class="pb-newsletter-failed">{{ failed }}</p>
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
import { usePageBuilderI18n } from '../../../composables/usePageBuilderI18n';
import { useNewsletterSubmit } from '../../../composables/useFormSubmit';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbNewsletterNative',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const ui = useUIAdapter().components;
    const block = useBlock(props);
    const { t } = usePageBuilderI18n();
    const size = computed(() => block.getData('main.size', 'boxed'));
    const submit = useNewsletterSubmit(
      () => props.element.getId(),
      () => block.getData('main.action', '')
    );

    return {
      t,
      ui,
      size,
      ...block,
      ...submit,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle'),
      submitBtn: block.getChild('button-submit')
    };
  }
});
</script>
