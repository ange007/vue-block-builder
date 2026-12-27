<template>
  <div class="pb-builder-image-plugin">
    <div class="pb-builder-image-plugin__row">
      <input
        :value="urlValue"
        type="text"
        class="form-control pb-builder-image-plugin__url"
        :placeholder="placeholder"
        @input="onUrlInput"
        @change="onUrlChange"
      />
      <label v-if="hasUpload" class="pb-builder-image-plugin__upload-btn" :class="{ 'is-busy': uploading }">
        <input ref="file" type="file" accept="image/*" class="pb-builder-image-plugin__file" @change="onFileSelected" />
        <span v-if="uploading">{{ t('page-builder.image-plugin.uploading') }}</span>
        <span v-else>{{ t('page-builder.image-plugin.upload') }}</span>
      </label>
      <button
        v-if="hasInlineBrowse"
        type="button"
        class="pb-builder-image-plugin__browse-btn"
        :class="{ 'is-active': inlineOpen }"
        @click="inlineOpen = !inlineOpen"
      >
        {{ t('page-builder.image-plugin.browse') }}
      </button>
      <button v-if="hasModalBrowse" type="button" class="pb-builder-image-plugin__browse-btn" @click="openModal">
        {{ hasInlineBrowse ? t('page-builder.image-plugin.expand') : t('page-builder.image-plugin.browse') }}
      </button>
    </div>
    <div v-if="urlValue && !hasError" class="pb-builder-image-plugin__preview">
      <img :src="urlValue" :alt="alt" @error="hasError = true" @load="hasError = false" />
    </div>
    <div v-if="errorMessage" class="pb-builder-image-plugin__error">{{ errorMessage }}</div>

    <builder-image-browser
      v-if="hasInlineBrowse && inlineOpen"
      class="pb-builder-image-plugin__inline-browser"
      :browser="browser"
      :selected-url="urlValue"
      @select="onSelect"
    />

    <component
      :is="ui.modal"
      v-if="hasModalBrowse"
      v-model="modalOpen"
      data-pb-scope="chrome"
      :title="t('page-builder.image-plugin.browse')"
      :ok-title="t('page-builder.image-plugin.close')"
      :cancel-title="t('page-builder.image-plugin.close')"
      @ok="modalOpen = false"
    >
      <builder-image-browser v-if="modalOpen" :browser="browser" :selected-url="urlValue" @select="onSelect" />
    </component>
  </div>
</template>

<script lang="ts">
import { defineComponent, inject, ref, computed, onBeforeUnmount } from 'vue';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useImageBrowser, resolveImageUrl } from '../composables/useImageBrowser';
import type { BuilderImageUploadConfig } from './config';
import BuilderImageBrowser from './BuilderImageBrowser.vue';
import { rememberImageSize } from '../utils/imageDimensions';

/**
 * Builder-scoped image plugin, the default for `image` fields (a host-level global registration for the
 * same type still wins, see `registry.has()` in initializeBuilderPlugins). Config is injected via
 * `pbBuilderImageUpload` (from Editor.vue's `imageUpload` prop); without it only URL mode is available.
 *
 * Independently opt-in capabilities:
 * - URL: text input + live preview, always available.
 * - Upload: posts a file to `url`; the response maps to a URL.
 * - Browse: search/paginate/navigate uploaded files from `browse.url`, inline and/or in a modal
 *   (`browse.mode`). Paging/search work against any endpoint via a client-side fallback (see
 *   useImageBrowser.ts); server-side paging is opt-in via `browse.serverParams`.
 */
export type { BuilderImageUploadConfig } from './config';

export type {
  BuilderImageBrowseConfig,
  BuilderImageBrowseItem,
  BuilderImageBrowseDir
} from '../composables/useImageBrowser';

export default defineComponent({
  name: 'PbBuilderImagePlugin',
  components: { BuilderImageBrowser },
  props: {
    modelValue: { type: String, default: '' },
    value: { type: String, default: '' },
    placeholder: { type: String, default: 'https://…' },
    alt: { type: String, default: '' }
  },
  emits: ['update:modelValue', 'input', 'change'],
  setup(props, { emit }) {
    const { t } = usePageBuilderI18n();
    const ui = useUIAdapter().components;
    const uploadConfig = inject<BuilderImageUploadConfig | null>('pbBuilderImageUpload', null);
    const uploading = ref(false);
    // The size the host's upload answered with (`{ url, width, height }`), kept for the URL it returns.
    let reportedSize: { width?: number; height?: number } | undefined;
    const errorMessage = ref('');
    const hasError = ref(false);

    const browseConfig = uploadConfig?.browse;
    const browseMode = (typeof browseConfig === 'object' && browseConfig?.mode) || 'both';
    const browser = useImageBrowser(uploadConfig?.browse ?? null, {
      headers: uploadConfig?.headers,
      urlPrefix: uploadConfig?.urlPrefix
    });

    const inlineOpen = ref(false);
    const modalOpen = ref(false);

    const hasInlineBrowse = computed(() => browser.enabled && (browseMode === 'inline' || browseMode === 'both'));
    const hasModalBrowse = computed(() => browser.enabled && (browseMode === 'modal' || browseMode === 'both'));

    const urlValue = computed({
      get: () => props.modelValue ?? props.value ?? '',
      set: (val: string) => {
        emit('update:modelValue', val);
        emit('input', val);
      }
    });

    const hasUpload = computed(() => !!(uploadConfig?.upload || uploadConfig?.url));

    // Aborts a host upload that is still running when the field goes away.
    const abort = new AbortController();

    onBeforeUnmount(() => abort.abort());

    /** The default implementation of `upload`: POST the file to `url`, read the URL out of the response. */
    async function restUpload(file: File): Promise<string> {
      const fieldName = uploadConfig!.fieldName || 'file';
      const form = new FormData();

      form.append(fieldName, file);
      const resp = await fetch(uploadConfig!.url as string, {
        method: 'POST',
        headers: uploadConfig!.headers || {},
        body: form
      });

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }

      const json = await resp.json().catch(() => ({}));

      reportedSize = { width: json?.width, height: json?.height };
      const extractor = uploadConfig!.responseExtractor || ((r: any) => r?.url ?? r?.path ?? '');

      return extractor(json);
    }

    async function uploadFile(file: File): Promise<string> {
      reportedSize = undefined;

      if (typeof uploadConfig?.upload === 'function') {
        const result = await uploadConfig.upload(file, { kind: 'image', signal: abort.signal });

        reportedSize = typeof result === 'object' ? { width: result?.width, height: result?.height } : undefined;

        return typeof result === 'string' ? result : (result?.url ?? '');
      }

      return restUpload(file);
    }

    function openModal(): void {
      modalOpen.value = true;
      if (!browser.items.value.length && !browser.loading.value) {
        browser.load();
      }
    }

    function onSelect(item: { url: string; width?: number; height?: number }): void {
      rememberImageSize(item.url, item);
      urlValue.value = item.url;
      emit('change', item.url);
      hasError.value = false;
      inlineOpen.value = false;
      modalOpen.value = false;
    }

    function onUrlInput(e: Event): void {
      urlValue.value = (e.target as HTMLInputElement).value;
      hasError.value = false;
      errorMessage.value = '';
    }

    function onUrlChange(): void {
      emit('change', urlValue.value);
    }

    // Lazy-load the inline grid's first page on open, as openModal() does, so it never shows a stale empty state.
    function onInlineToggle(): void {
      if (inlineOpen.value && !browser.items.value.length && !browser.loading.value) {
        browser.load();
      }
    }

    async function onFileSelected(e: Event): Promise<void> {
      const file = (e.target as HTMLInputElement).files?.[0];

      if (!file || !hasUpload.value) {
        return;
      }

      uploading.value = true;
      errorMessage.value = '';
      try {
        const url = resolveImageUrl(await uploadFile(file), uploadConfig!.urlPrefix);

        if (!url) {
          throw new Error('empty-response');
        }

        // Before the value is written, so the editor finds the size when it measures the new picture.
        rememberImageSize(url, reportedSize);
        urlValue.value = url;
        emit('change', url);
        hasError.value = false;
        // Freshly uploaded file isn't in the browser's cache yet —
        // force a re-fetch next time Browse is opened/shown.
        browser.refresh();
      } catch (err: any) {
        const detail = err?.message && err.message !== 'empty-response' ? ` (${err.message})` : '';

        errorMessage.value = t('page-builder.image-plugin.upload-failed') + detail;
      } finally {
        uploading.value = false;
        // Reset file input so the same file can be re-selected if needed.
        (e.target as HTMLInputElement).value = '';
      }
    }

    return {
      t,
      ui,
      uploading,
      errorMessage,
      hasError,
      urlValue,
      hasUpload,
      onUrlInput,
      onUrlChange,
      onFileSelected,

      browser,
      inlineOpen,
      modalOpen,
      hasInlineBrowse,
      hasModalBrowse,
      openModal,
      onSelect,
      onInlineToggle
    };
  },
  watch: {
    inlineOpen() {
      this.onInlineToggle();
    }
  }
});
</script>

<style scoped lang="scss">
.pb-builder-image-plugin {
  display: flex;
  flex-direction: column;
  gap: var(--pb-spacing-xs, 0.25rem);
}
.pb-builder-image-plugin__row {
  display: flex;
  gap: var(--pb-spacing-xs, 0.25rem);
  align-items: stretch;
}
.pb-builder-image-plugin__url {
  flex: 1;
  min-width: 0;
}
.pb-builder-image-plugin__upload-btn {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--pb-spacing-md, 0.75rem);
  background: var(--pb-color-surface-2, #f8f9fa);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.875rem);
  white-space: nowrap;

  &:hover {
    background: var(--pb-color-surface-3, #e9ecef);
  }
  &.is-busy {
    opacity: 0.6;
    cursor: progress;
  }
}
.pb-builder-image-plugin__file {
  display: none;
}
.pb-builder-image-plugin__browse-btn {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--pb-spacing-md, 0.75rem);
  background: var(--pb-color-surface-2, #f8f9fa);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.875rem);
  white-space: nowrap;

  &:hover {
    background: var(--pb-color-surface-3, #e9ecef);
  }
  &.is-active {
    background: var(--bs-primary, #0d6efd);
    border-color: var(--bs-primary, #0d6efd);
    color: #fff;
  }
}
.pb-builder-image-plugin__inline-browser {
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  padding: 0.5rem;
}
.pb-builder-image-plugin__preview {
  img {
    max-width: 100%;
    max-height: 160px;
    object-fit: contain;
    border: 1px solid var(--pb-color-border, #dee2e6);
    border-radius: 0.25rem;
    background: var(--pb-color-bg, #fff);
  }
}
.pb-builder-image-plugin__error {
  font-size: var(--pb-font-size-sm, 0.875rem);
  color: var(--pb-color-danger, #dc3545);
}
</style>
