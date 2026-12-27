<template>
  <pb-element :id="id" :element="element">
    <section :class="['pb-section', ...readClasses()]" v-bind="readAttrs()" :style="readStyles()">
      <div :class="size === 'full' ? 'tw-w-full tw-px-4' : 'tw-container tw-mx-auto tw-px-4'">
        <div class="tw-max-w-xl tw-mx-auto tw-text-center">
          <child-render :element="title" />
          <child-render :element="subtitle" />
          <form
            v-if="!done"
            class="tw-flex tw-gap-2 tw-mt-4"
            :action="safeUrl(getData('main.action', '') || undefined)"
            method="POST"
            @submit="onSubmit"
          >
            <input
              type="email"
              name="email"
              :aria-label="t('page-builder.sections.newsletter.email-label')"
              class="tw-flex-1 tw-px-4 tw-py-2 tw-border tw-rounded-lg tw-outline-none"
              :placeholder="getMultiLangData('main.placeholder', 'Enter your email')"
            />
            <child-render :element="submitBtn" />
          </form>
          <p v-else class="tw-text-[var(--pb-color-success,#16a34a)]">
            {{ getMultiLangData('main.success-text', '') }}
          </p>
          <p v-if="failed" class="tw-text-[var(--pb-color-danger,#dc2626)]">{{ failed }}</p>
        </div>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import ChildRender from '../../../components/ChildRender.vue';
import { usePageBuilderI18n } from '../../../composables/usePageBuilderI18n';
import { useNewsletterSubmit } from '../../../composables/useFormSubmit';

export default defineComponent({
  name: 'PbNewsletterTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const { t } = usePageBuilderI18n();
    const size = computed(() => block.getData('main.size', 'boxed'));
    const submit = useNewsletterSubmit(
      () => props.element.getId(),
      () => block.getData('main.action', '')
    );

    return {
      ...block,
      size,
      ...submit,
      t,
      title: block.getChild('title'),
      subtitle: block.getChild('subtitle'),
      submitBtn: block.getChild('button-submit')
    };
  }
});
</script>
