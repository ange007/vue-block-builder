<template>
  <div class="pb-image-browser">
    <div v-if="searchable || directoriesEnabled" class="pb-image-browser__toolbar">
      <input
        v-if="searchable"
        :value="query"
        type="text"
        class="form-control form-control-sm pb-image-browser__search"
        :placeholder="t('page-builder.image-plugin.search')"
        @input="setQuery($event.target.value)"
      />
      <button v-if="directoriesEnabled && !atRoot" type="button" class="pb-image-browser__up" @click="upDir">
        ↑ {{ t('page-builder.image-plugin.up') }}
      </button>
    </div>

    <div v-if="loading" class="pb-image-browser__status">
      {{ t('page-builder.image-plugin.loading') }}
    </div>
    <div v-else-if="error" class="pb-image-browser__status is-error">
      {{ t('page-builder.image-plugin.browse-failed') }}{{ error ? ` (${error})` : '' }}
    </div>
    <template v-else>
      <div v-if="directoriesEnabled && directories.length" class="pb-image-browser__dirs">
        <button
          v-for="dir in directories"
          :key="dir.path"
          type="button"
          class="pb-image-browser__dir"
          :title="dir.name || dir.path"
          @click="enterDir(dir.path)"
        >
          📁 {{ dir.name || dir.path }}
        </button>
      </div>

      <div v-if="!items.length" class="pb-image-browser__status">
        {{ t('page-builder.image-plugin.empty') }}
      </div>
      <div v-else class="pb-image-browser__grid">
        <button
          v-for="item in items"
          :key="item.url"
          type="button"
          class="pb-image-browser__cell"
          :class="{ 'is-active': item.url === selectedUrl }"
          :title="item.name || item.url"
          @click="$emit('select', item)"
        >
          <img :src="item.thumb || item.url" :alt="item.name || ''" loading="lazy" />
          <span v-if="item.name" class="pb-image-browser__cell-name">{{ item.name }}</span>
        </button>
      </div>

      <div v-if="pageCount !== null && pageCount > 1" class="pb-image-browser__pager">
        <button type="button" :disabled="!hasPrevPage" @click="prevPage">
          {{ t('page-builder.image-plugin.prev') }}
        </button>
        <span>{{ t('page-builder.image-plugin.page-of', [page, pageCount]) }}</span>
        <button type="button" :disabled="!hasNextPage" @click="nextPage">
          {{ t('page-builder.image-plugin.next') }}
        </button>
      </div>
      <div v-else-if="hasMore !== null && hasMore" class="pb-image-browser__pager">
        <button type="button" @click="nextPage">
          {{ t('page-builder.image-plugin.load-more') }}
        </button>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';

/**
 * Presentational browse grid (search, folders, thumbnails, pagination) with no fetch/state logic of its
 * own (see useImageBrowser.ts); shared by the inline row and the modal.
 */
export default defineComponent({
  name: 'PbBuilderImageBrowser',
  props: {
    /** Return value of useImageBrowser() — refs/computeds/actions bundle. */
    browser: { type: Object, required: true },
    selectedUrl: { type: String, default: '' }
  },
  emits: ['select'],
  setup(props) {
    const { t } = usePageBuilderI18n();

    // Spread so every ref/computed the composable returns is exposed as a
    // TOP-LEVEL setup() return — Vue's template compiler only auto-unwraps
    // refs at that level, not ones nested inside a plain prop object.
    return { t, ...props.browser };
  }
});
</script>

<style scoped lang="scss">
.pb-image-browser {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.pb-image-browser__toolbar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.pb-image-browser__search {
  flex: 1;
  min-width: 0;
}
.pb-image-browser__up {
  background: var(--pb-color-surface-2, #f8f9fa);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  padding: 0.25rem 0.6rem;
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.875rem);
  white-space: nowrap;

  &:hover {
    background: var(--pb-color-surface-3, #e9ecef);
  }
}
.pb-image-browser__status {
  font-size: var(--pb-font-size-sm, 0.875rem);
  color: rgba(0, 0, 0, 0.55);
  padding: 0.75rem;
  text-align: center;

  &.is-error {
    color: var(--pb-color-danger, #dc3545);
  }
}
.pb-image-browser__dirs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.pb-image-browser__dir {
  background: var(--pb-color-surface-2, #f8f9fa);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.25rem;
  padding: 0.25rem 0.6rem;
  cursor: pointer;
  font-size: var(--pb-font-size-sm, 0.875rem);
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    background: var(--pb-color-surface-3, #e9ecef);
  }
}
.pb-image-browser__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 0.5rem;
  max-height: 320px;
  overflow-y: auto;
}
.pb-image-browser__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.3rem;
  background: var(--pb-color-bg, #fff);
  color: var(--pb-color-fg, inherit);
  border: 1px solid var(--pb-color-border, #dee2e6);
  border-radius: 0.375rem;
  cursor: pointer;
  transition:
    border-color 0.12s ease,
    transform 0.12s ease;
  overflow: hidden;

  img {
    width: 100%;
    height: 56px;
    object-fit: cover;
    border-radius: 0.2rem;
  }

  &:hover {
    border-color: var(--bs-primary, #0d6efd);
    transform: translateY(-1px);
  }
  &.is-active {
    border-color: var(--bs-primary, #0d6efd);
    box-shadow: 0 0 0 2px var(--bs-primary, #0d6efd) inset;
  }
}
.pb-image-browser__cell-name {
  font-size: 0.65rem;
  color: rgba(0, 0, 0, 0.55);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pb-image-browser__pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  font-size: var(--pb-font-size-sm, 0.875rem);

  button {
    background: var(--pb-color-surface-2, #f8f9fa);
    border: 1px solid var(--pb-color-border, #dee2e6);
    border-radius: 0.25rem;
    padding: 0.2rem 0.6rem;
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--pb-color-surface-3, #e9ecef);
    }
    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
}
</style>
