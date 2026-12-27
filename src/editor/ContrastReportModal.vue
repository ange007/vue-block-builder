<template>
  <component
    :is="ui.modal"
    v-if="isShow"
    v-model="isShow"
    data-pb-scope="chrome"
    size="lg"
    :title="$t('page-builder.editor.contrast.title')"
    :ok-only="true"
    :ok-title="$t('page-builder.editor.contrast.close')"
    @ok="onClose"
  >
    <div class="pb-contrast__summary">
      <strong>{{ summary }}</strong>
      <button type="button" class="pb-contrast__rescan" @click.stop="rescan">
        <component :is="ui.icon" icon="arrow-clockwise" />
        {{ $t('page-builder.editor.contrast.rescan') }}
      </button>
    </div>

    <p v-if="issues.length === 0" class="pb-contrast__empty">
      {{ $t('page-builder.editor.contrast.no-issues') }}
    </p>

    <ul v-else class="pb-contrast__list">
      <li v-for="(issue, i) in issues" :key="i" class="pb-contrast__item" @click.stop="scrollTo(issue.selector)">
        <div class="pb-contrast__row">
          <span :class="['pb-contrast__badge', `pb-contrast__badge--${issue.level}`]">
            {{ issue.level }}
          </span>
          <span class="pb-contrast__ratio">{{ issue.ratio }}:1</span>
          <span class="pb-contrast__sel">{{ issue.selector }}</span>
        </div>
        <div class="pb-contrast__sample" :style="{ background: issue.bg, color: issue.fg }">
          {{ issue.text || '(no text)' }}
        </div>
        <div class="pb-contrast__colors">
          <span class="pb-contrast__swatch" :style="{ background: issue.fg }"></span>
          <code>{{ issue.fg }}</code>
          <span class="pb-contrast__sep">on</span>
          <span class="pb-contrast__swatch" :style="{ background: issue.bg }"></span>
          <code>{{ issue.bg }}</code>
        </div>

        <div v-if="issue.suggestion && issue.elementId" class="pb-contrast__fix" @click.stop>
          <span class="pb-contrast__sep">{{ $t('page-builder.editor.contrast.recommend') }}</span>
          <span class="pb-contrast__swatch" :style="{ background: issue.suggestion }"></span>
          <code>{{ issue.suggestion }}</code>
          <button type="button" class="pb-contrast__apply" @click.stop="applyFix(issue)">
            {{ $t('page-builder.editor.contrast.apply-fix') }}
          </button>
        </div>
      </li>
    </ul>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useContrastScanner, type ContrastIssue } from '../composables/useContrastScanner';

export default defineComponent({
  name: 'PbContrastReportModal',

  setup() {
    const ui = useUIAdapter().components;
    const scanner = useContrastScanner();

    return { ui, scanner };
  },

  data() {
    return {
      issues: [] as ContrastIssue[]
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.contrastModal.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showContrastModal();
        } else {
          this.pageBuilderStore.hideContrastModal();
        }
      }
    },

    summary(): string {
      const n = this.issues.length;

      if (n === 0) {
        return this.$t('page-builder.editor.contrast.summary-clean') as string;
      }

      return this.$t('page-builder.editor.contrast.summary-found', { n }) as string;
    }
  },

  watch: {
    isShow: {
      immediate: true,
      handler(open: boolean) {
        if (open) {
          this.$nextTick(() => this.rescan());
        }
      }
    }
  },

  methods: {
    rescan(): void {
      this.issues = (this as any).scanner.scan();
    },

    onClose(): void {
      this.pageBuilderStore.hideContrastModal();
    },

    scrollTo(selector: string): void {
      if (typeof document === 'undefined' || !selector) {
        return;
      }

      try {
        const el = document.querySelector(selector);

        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } catch {
        // Invalid selector — silently ignore.
      }
    },

    /**
     * Applies the recommended text color to `additional.style.text-color`, and also to the main-tab
     * color field that `getTextColorOverrideTarget()` reports as active: readColor() prefers `main`
     * over `additional`, so the fix would otherwise silently no-op. Both writes are scoped to the
     * active profile, like a manual sidebar edit.
     */
    applyFix(issue: ContrastIssue): void {
      if (!issue.suggestion || !issue.elementId) {
        return;
      }

      const store: any = this.pageBuilderStore;
      const root = store.builderRef?.items?.();

      if (!root) {
        return;
      }

      store.selectElementById(root, issue.elementId);

      const el = store.selected?.element;

      if (!el || typeof el.setData !== 'function') {
        return;
      }

      const pid = store.activeProfileId;
      const isNonDefaultProfile = !!pid && pid !== 'default';
      const stylePatch = { style: { 'text-color': issue.suggestion } };
      const payload: Record<string, unknown> = {
        additional: isNonDefaultProfile ? { profiles: { [pid]: stylePatch } } : stylePatch
      };

      const target = typeof el.getTextColorOverrideTarget === 'function' ? el.getTextColorOverrideTarget() : null;

      if (target) {
        const mainData = (typeof el.getMainData === 'function' ? el.getMainData() : {}) as any;
        const mainColorActive = target.variantKey
          ? !!mainData[target.variantKey] && mainData[target.variantKey] !== 'none'
          : !!mainData[target.key];

        if (mainColorActive) {
          const mainPatch = { [target.key]: issue.suggestion };

          payload.main = isNonDefaultProfile ? { profiles: { [pid]: mainPatch } } : mainPatch;
        }
      }

      el.setData(payload);
      store.commitHistoryDebounced('data');

      // Let the render apply the new inline style before re-measuring.
      this.$nextTick(() => setTimeout(() => this.rescan(), 60));
    }
  }
});
</script>

<style scoped lang="scss">
.pb-contrast__summary {
  display: flex;
  align-items: center;
  margin-bottom: var(--pb-spacing-md, 0.5rem);

  strong {
    flex: 1;
  }
}

.pb-contrast__rescan {
  display: inline-flex;
  align-items: center;
  gap: var(--pb-spacing-xs, 0.25rem);
  background: var(--pb-color-bg-soft, #f3f4f6);
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.375rem);
  cursor: pointer;
  font-size: 0.85em;

  &:hover {
    background: var(--pb-color-bg, #fff);
  }
}

.pb-contrast__empty {
  text-align: center;
  color: var(--pb-color-fg-muted, #6b7280);
  margin: var(--pb-spacing-lg, 1rem) 0;
}

.pb-contrast__list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 60vh;
  overflow-y: auto;
}

.pb-contrast__item {
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  padding: var(--pb-spacing-sm, 0.375rem);
  margin-bottom: var(--pb-spacing-sm, 0.375rem);
  cursor: pointer;

  &:hover {
    background: var(--pb-color-bg-soft, #f8f9fa);
  }
}

.pb-contrast__row {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-sm, 0.375rem);
  font-size: 0.85em;
}

.pb-contrast__badge {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  border-radius: var(--pb-radius-sm, 4px);
  font-weight: 600;
  font-size: 0.75em;
  text-transform: uppercase;

  &--fail {
    background: #fee2e2;
    color: #991b1b;
  }
  &--AA-large {
    background: #fef3c7;
    color: #92400e;
  }
  &--AA {
    background: #dbeafe;
    color: #1e40af;
  }
  &--AAA {
    background: #d1fae5;
    color: #065f46;
  }
}

.pb-contrast__ratio {
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  color: var(--pb-color-fg-muted, #6b7280);
}

.pb-contrast__sel {
  flex: 1;
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  font-size: 0.8em;
  color: var(--pb-color-fg-muted, #6b7280);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pb-contrast__sample {
  margin: var(--pb-spacing-xs, 0.25rem) 0;
  padding: var(--pb-spacing-xs, 0.25rem) var(--pb-spacing-sm, 0.375rem);
  border-radius: var(--pb-radius-sm, 4px);
  font-size: 0.9em;
}

.pb-contrast__colors {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-xs, 0.25rem);
  font-size: 0.8em;
  font-family: var(--pb-font-mono, ui-monospace, monospace);
}

.pb-contrast__swatch {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: 2px;
}

.pb-contrast__sep {
  color: var(--pb-color-fg-muted, #6b7280);
}

.pb-contrast__fix {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-xs, 0.25rem);
  margin-top: var(--pb-spacing-xs, 0.25rem);
  font-size: 0.8em;
  font-family: var(--pb-font-mono, ui-monospace, monospace);
}

.pb-contrast__apply {
  margin-left: auto;
  background: var(--bs-primary, #0d6efd);
  color: #fff;
  border: 0;
  border-radius: var(--pb-radius-sm, 4px);
  padding: 0.2rem 0.6rem;
  cursor: pointer;
  font-size: 0.95em;
  font-family: inherit;

  &:hover {
    filter: brightness(1.05);
  }
}
</style>
