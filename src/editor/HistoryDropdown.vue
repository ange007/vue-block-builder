<template>
  <div class="pb-history-dropdown">
    <div class="pb-history-dropdown__header">
      <span>{{ $t('page-builder.history.panel-title') }}</span>
    </div>
    <ul v-if="orderedEntries.length" class="pb-history-dropdown__list">
      <li v-for="entry in orderedEntries" :key="entry.idx + '-' + entry.ts" class="pb-history-dropdown__item">
        <button
          type="button"
          class="pb-history-entry"
          :class="{ 'is-current': entry.idx === pageBuilderStore.history.currentIndex }"
          :aria-current="entry.idx === pageBuilderStore.history.currentIndex ? 'true' : undefined"
          @click="onJump(entry.idx)"
        >
          <span class="pb-history-entry__time">{{ formatTime(entry.ts) }}</span>
          <span
            v-if="entry.idx === pageBuilderStore.history.currentIndex"
            class="pb-history-entry__marker"
            aria-hidden="true"
            >●</span
          >
        </button>
      </li>
    </ul>
    <div v-else class="pb-history-dropdown__empty">{{ $t('page-builder.history.empty') }}</div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

export default defineComponent({
  name: 'PbHistoryDropdown',

  computed: {
    ...mapStores(usePageBuilderStore),

    orderedEntries(): Array<{ idx: number; ts: number }> {
      const entries = this.pageBuilderStore.history.entries;

      return entries.map((e, idx) => ({ idx, ts: e.ts })).reverse();
    }
  },

  methods: {
    onJump(idx: number) {
      this.pageBuilderStore.jumpToHistory(idx);
      this.$emit('jumped', idx);
    },

    formatTime(ts: number): string {
      const sec = Math.floor((Date.now() - ts) / 1000);

      if (sec < 60) {
        return this.$t('page-builder.history.time-just-now') as string;
      }

      if (sec < 3600) {
        return this.$t('page-builder.history.time-minutes-ago', { m: Math.floor(sec / 60) }) as string;
      }

      const d = new Date(ts);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const ss = String(d.getSeconds()).padStart(2, '0');

      return `${hh}:${mm}:${ss}`;
    }
  }
});
</script>

<style scoped lang="scss">
.pb-history-dropdown {
  min-width: 200px;
  max-width: 280px;
  background: var(--pb-color-bg, #fff);
  color: var(--pb-color-fg, #212529);
  border: 1px solid var(--pb-color-border, #e5e7eb);
  border-radius: var(--pb-radius-md, 6px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  padding: 0.25rem 0;

  &__header {
    padding: 0.5rem 0.75rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--pb-color-muted, #6c757d);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-bottom: 1px solid var(--pb-color-border, #e5e7eb);
  }

  &__list {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 320px;
    overflow-y: auto;
  }

  &__empty {
    padding: 0.75rem;
    font-size: 0.85rem;
    color: var(--pb-color-muted, #6c757d);
    text-align: center;
  }
}

.pb-history-dropdown__item {
  list-style: none;
}

.pb-history-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  padding: 0.4rem 0.75rem;
  cursor: pointer;
  font-size: 0.85rem;

  &:hover {
    background: var(--pb-color-hover, rgba(0, 0, 0, 0.04));
  }
  &:focus-visible {
    outline: 2px solid var(--pb-color-primary, var(--bs-primary, #0d6efd));
    outline-offset: -2px;
  }
  &.is-current {
    font-weight: 600;
    background: rgba(13, 110, 253, 0.06);
  }

  &__time {
    font-family: ui-monospace, monospace;
  }
  &__marker {
    color: var(--pb-color-primary, var(--bs-primary, #0d6efd));
    font-size: 0.6rem;
  }
}
</style>
