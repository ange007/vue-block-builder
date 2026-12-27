<template>
  <pb-element :id="id" :element="element">
    <section
      v-if="!dismissed"
      :class="['pb-announcement-bar', ...readClasses()]"
      v-bind="readAttrs()"
      :style="combinedStyles"
    >
      <component :is="ui.container" fluid>
        <div class="pb-announcement-bar__inner">
          <child-render :element="text" />
          <child-render :element="ctaLink" />
          <button
            v-if="dismissible"
            type="button"
            class="pb-announcement-close"
            :aria-label="t('page-builder.editor.close')"
            @click="onDismiss"
          >
            &times;
          </button>
        </div>
      </component>
    </section>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { useUIAdapter } from '../../../composables/useUIAdapter';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { usePageBuilderI18n } from '../../../composables/usePageBuilderI18n';
import { useDataSource } from '../../../composables/useDataSource';
import { readColor } from '../../../composables/useThemeColor';
import ChildRender from '../../../components/ChildRender.vue';

export default defineComponent({
  name: 'PbAnnouncementBarBootstrap',
  components: { ChildRender },
  props: blockProps,
  setup(props) {
    // The host's $t returns the key itself when it lacks `page-builder.*`; this falls back to the bundled en.
    const { t } = usePageBuilderI18n();
    const ui = useUIAdapter().components;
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
      ui,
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

<style scoped>
.pb-announcement-bar {
  width: 100%;
  font-size: 0.875rem;
  background-color: var(--bs-primary, #0d6efd);
  color: #fff;
}
.pb-announcement-bar__inner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
}
.pb-announcement-close {
  margin-inline-start: auto;
  background: transparent;
  border: 0;
  color: inherit;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  opacity: 0.8;
  padding: 0 0.25rem;
}
.pb-announcement-close:hover {
  opacity: 1;
}
</style>
