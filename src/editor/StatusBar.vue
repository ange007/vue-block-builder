<template>
  <div v-if="!store.isPreviewMode" class="pb-status-bar">
    <span class="pb-status-bar__device"> {{ deviceLabel }} · {{ deviceWidth }}px </span>

    <span v-if="store.notice" class="pb-status-bar__notice" role="status" aria-live="polite">
      <span class="pb-status-bar__notice-text">{{ store.notice.message }}</span>
      <span v-if="store.notice.undoAction" class="pb-status-bar__sep" aria-hidden="true">·</span>
      <button v-if="store.notice.undoAction" class="pb-status-bar__notice-undo" type="button" @click="onNoticeUndo">
        {{ $t('page-builder.statusbar.undo') }}
      </button>
      <button
        class="pb-status-bar__notice-close"
        type="button"
        :aria-label="$t('page-builder.statusbar.dismiss')"
        @click="store.dismissNotice()"
      >
        ×
      </button>
    </span>
    <span
      v-else
      class="pb-status-bar__save"
      :role="saveStatus === 'failed' ? 'alert' : 'status'"
      aria-live="polite"
      :data-save-status="saveStatus"
      :title="saveStatus === 'failed' ? saveErrorText : null"
    >
      <span :class="['pb-status-bar__dot', dotClass]"></span>
      {{ $t(statusKey) }}
      <button v-if="saveStatus === 'failed'" class="pb-status-bar__retry" type="button" @click="$emit('retry-save')">
        {{ $t('page-builder.statusbar.retry') }}
      </button>
      <template v-if="lastSavedAgo"> · {{ $t('page-builder.statusbar.last-saved', { ago: lastSavedAgo }) }} </template>
    </span>

    <span class="pb-status-bar__breadcrumb">
      <span v-for="(seg, i) in breadcrumb" :key="seg.id" class="pb-status-bar__crumb">
        <span v-if="i > 0" class="pb-status-bar__sep" aria-hidden="true">›</span>
        <button class="pb-status-bar__seg" type="button" @click="onBreadcrumbClick(seg.id)">{{ seg.label }}</button>
      </span>
      <span v-if="!breadcrumb.length" class="pb-status-bar__empty">—</span>
    </span>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useWindowWidth } from '../composables/useWindowWidth';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import { formatTimeAgo, useNow } from '../composables/useTimeAgo';
import { SchemaElementList } from '../core/SchemaParser';
import { DEVICE_PREVIEW_WIDTHS } from './deviceWidths';
import type { IBaseSchemaElement } from '../core/interfaces';
import type { DeviceMode } from '../store/usePageBuilderStore';

const DEVICE_LABELS: Record<DeviceMode, string> = {
  desktop: 'Desktop',
  tablet: 'Tablet',
  mobile: 'Mobile'
};

type SaveStatus = 'saving' | 'failed' | 'unsaved' | 'sent' | 'saved';

/**
 * Where the save stands, most urgent first: a request in flight, a failed one (with a retry),
 * unsaved edits, a legacy save that was only handed over ("sent"), saved.
 */
function useSaveStatus(store: any) {
  const saveStatus = computed((): SaveStatus => {
    if (store.saveState === 'saving') {
      return 'saving';
    }

    if (store.saveState === 'failed') {
      return 'failed';
    }

    if (store.isDirty) {
      return 'unsaved';
    }

    return store.saveConfirmed === false ? 'sent' : 'saved';
  });
  const dotClass = computed(() => (saveStatus.value === 'unsaved' ? 'is-dirty' : `is-${saveStatus.value}`));
  const statusKey = computed(() => `page-builder.statusbar.${saveStatus.value}`);
  const saveErrorText = computed((): string | null => {
    const error = store.saveError as any;

    return typeof error === 'string' ? error : (error?.message ?? null);
  });

  return { saveStatus, dotClass, statusKey, saveErrorText };
}

export default defineComponent({
  name: 'PbStatusBar',

  props: {
    pageStructure: {
      type: SchemaElementList,
      default: null
    }
  },

  // The "Retry" button of a failed save; Editor.vue runs its save flow again.
  emits: ['retry-save'],

  setup(props) {
    const store = usePageBuilderStore();
    const { width: windowWidth } = useWindowWidth();
    const { t } = usePageBuilderI18n();
    const { now } = useNow(30_000);

    const deviceLabel = computed(() => DEVICE_LABELS[store.activeDevice] ?? store.activeDevice);

    const breadcrumb = computed((): Array<{ id: string; label: string }> => {
      const el = store.selected.element;

      if (!el) {
        return [];
      }

      const segs: Array<{ id: string; label: string }> = [];
      let cur: IBaseSchemaElement | undefined = el as IBaseSchemaElement;

      while (cur) {
        segs.unshift({
          id: cur.getId(),
          label: cur.getTitle() ?? cur.getIdentifier() ?? '?'
        });
        cur = cur.getParent();
      }

      return segs;
    });

    const { saveStatus, dotClass, statusKey, saveErrorText } = useSaveStatus(store);

    // When the server copy was last saved: the host's `server-updated-at`, then each confirmed
    // save - never the time of a history entry (the page as loaded is not "saved just now").
    const lastSavedAgo = computed((): string | null => {
      void now.value; // reactive clock, re-evaluates every 30s

      return typeof store.lastSavedAt === 'number' ? formatTimeAgo(store.lastSavedAt, t) : null;
    });

    // The width the canvas previews at (tablet/mobile), the window's on desktop.
    const deviceWidth = computed(() => DEVICE_PREVIEW_WIDTHS[store.activeDevice] ?? windowWidth.value);

    function onBreadcrumbClick(id: string) {
      if (!props.pageStructure) {
        return;
      }

      store.selectElementById(props.pageStructure, id);
    }

    function onNoticeUndo() {
      // store.undo() dismisses the notice itself
      store.notice?.undoAction?.();
    }

    return {
      store,
      windowWidth,
      deviceWidth,
      deviceLabel,
      breadcrumb,
      lastSavedAgo,
      saveStatus,
      dotClass,
      statusKey,
      saveErrorText,
      onBreadcrumbClick,
      onNoticeUndo
    };
  }
});
</script>
