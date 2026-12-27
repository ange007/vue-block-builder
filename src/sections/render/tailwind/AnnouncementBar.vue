<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dismissed"
      :class="['pb-announcement-bar', 'tw-w-full tw-text-sm', ...readClasses()]"
      v-bind="readAttrs()"
      :style="combinedStyles"
    >
      <div class="tw-w-full tw-px-4 tw-flex tw-items-center tw-justify-center tw-gap-3 tw-py-2">
        <child-render :element="text" />
        <child-render :element="ctaLink" />
        <button
          v-if="dismissible"
          type="button"
          class="tw-ms-auto tw-bg-transparent tw-border-0 tw-text-inherit tw-text-xl tw-leading-none tw-cursor-pointer tw-opacity-80 hover:tw-opacity-100 tw-px-1"
          :aria-label="t('page-builder.editor.close')"
          @click="onDismiss"
        >
          &times;
        </button>
      </div>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { usePageBuilderI18n } from '../../../composables/usePageBuilderI18n';
import { useDataSource } from '../../../composables/useDataSource';
import { readColor } from '../../../composables/useThemeColor';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbAnnouncementBarTailwind',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    // The host's $t returns the key itself when it lacks `page-builder.*`; this falls back to the bundled en.
    const { t } = usePageBuilderI18n();
    const block = useBlock(props);

    useDataSource(() => props.element);
    const dismissible = computed(() => block.getData('main.dismissible', true));
    const storageKey = computed(() => block.getData('main.storage-key', ''));

    const dismissed = ref(false);

    if (typeof localStorage !== 'undefined' && storageKey.value) {
      try {
        dismissed.value = localStorage.getItem(storageKey.value) === '1';
      } catch {}
    }

    const onDismiss = () => {
      dismissed.value = true;
      if (typeof localStorage !== 'undefined' && storageKey.value) {
        try {
          localStorage.setItem(storageKey.value, '1');
        } catch {}
      }
    };

    const combinedStyles = computed(() => {
      const base = (block.readStyles() as Record<string, any>) ?? {};
      const bg = readColor(props.element, 'main.bg-color', 'main.bg-variant');
      const fg = readColor(props.element, 'main.text-color');
      const out: Record<string, any> = { ...base };

      if (bg) {
        out['background-color'] = bg;
        if (!fg) {
          out['color'] = '#fff';
        }
      }

      if (fg) {
        out['color'] = fg;
      }

      return out;
    });

    return {
      t,
      ...block,
      text: block.getChild('text'),
      ctaLink: block.getChild('cta-link'),
      dismissible,
      dismissed,
      onDismiss,
      combinedStyles
    };
  }
});
</script>
