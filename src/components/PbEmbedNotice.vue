<template>
  <div class="pb-embed-notice" role="group" :aria-label="message">
    <p class="pb-embed-notice__text">{{ message }}</p>
    <button type="button" class="pb-embed-notice__load" @click="$emit('load')">
      {{ t('page-builder.embed.load') }}
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';

/** The inline "this content is hosted by X, loading shares data" notice with a Load button. */
export default defineComponent({
  name: 'PbEmbedNotice',
  props: { message: { type: String, required: true } },
  emits: ['load'],
  setup() {
    return { t: usePageBuilderI18n().t };
  }
});
</script>

<style scoped>
.pb-embed-notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  box-sizing: border-box;
  width: 100%;
  min-height: 8rem;
  padding: 1rem;
  text-align: center;
  background: #f1f3f5;
  color: #212529;
  border-radius: var(--pb-radius-sm, 0.25rem);
}
.pb-embed-notice__text {
  margin: 0;
  font-size: 0.9rem;
}
.pb-embed-notice__load {
  padding: 0.4rem 1rem;
  font: inherit;
  cursor: pointer;
  color: #fff;
  background: #212529;
  border: 0;
  border-radius: var(--pb-radius-sm, 0.25rem);
}
</style>
