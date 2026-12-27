<template>
  <div v-if="list.state !== 'idle'" class="pb-data-list-state">
    <div
      v-if="list.state === 'loading'"
      class="pb-data-skeleton"
      aria-hidden="true"
      :style="{ '--pb-skeleton-columns': list.skeletonColumns }"
    >
      <div v-for="n in list.skeletonCount" :key="n" class="pb-data-skeleton__item"></div>
    </div>
    <p v-else-if="list.statusText" :class="['pb-data-empty', list.state === 'error' ? 'pb-data-empty--error' : '']">
      {{ list.statusText }}
    </p>
    <div v-if="list.paging" class="pb-data-more">
      <button
        v-if="list.hasMore"
        type="button"
        class="pb-btn pb-btn--outline pb-data-more__button"
        :aria-disabled="list.loadingMore ? 'true' : undefined"
        @click="onMore"
      >
        {{ list.loadMoreText || t('page-builder.data-list.load-more') }}
      </button>
      <p ref="status" class="pb-data-more__status" role="status" aria-live="polite" tabindex="-1">{{ announcement }}</p>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick, type PropType } from 'vue';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import type { IDataList } from '../composables/useDataSource';

export default defineComponent({
  name: 'PbDataListState',
  props: {
    list: { type: Object as PropType<IDataList>, required: true }
  },
  setup() {
    return { ...usePageBuilderI18n() };
  },
  computed: {
    // The count is announced by a polite live region; a zero-width space tells two equal messages apart.
    announcement(): string {
      const { count, seq } = this.list.added;

      if (!seq) {
        return '';
      }

      const text = this.t('page-builder.data-list.added', { count }).replace('{count}', String(count));

      return seq % 2 ? text : `${text}\u200B`;
    }
  },
  methods: {
    async onMore(): Promise<void> {
      if (this.list.loadingMore) {
        return;
      }

      await this.list.loadMore();
      await nextTick();

      // The button is gone on the last page: keyboard focus would fall to the page, so it moves to the status line.
      if (!this.list.hasMore) {
        (this.$refs.status as HTMLElement | undefined)?.focus();
      }
    }
  }
});
</script>
