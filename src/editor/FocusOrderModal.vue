<template>
  <component
    :is="ui.modal"
    v-if="isShow"
    v-model="isShow"
    data-pb-scope="chrome"
    size="lg"
    :title="$t('page-builder.editor.focus-order.title')"
    :ok-only="true"
    :ok-title="$t('page-builder.editor.focus-order.close')"
    @ok="onClose"
  >
    <div class="pb-focus-order__summary">
      <strong>{{ summary }}</strong>
      <button type="button" class="pb-focus-order__rescan" @click.stop="rescan">
        <component :is="ui.icon" icon="arrow-clockwise" />
        {{ $t('page-builder.editor.focus-order.rescan') }}
      </button>
    </div>

    <p v-if="issues.length === 0" class="pb-focus-order__empty">
      {{ $t('page-builder.editor.focus-order.no-issues') }}
    </p>

    <ul v-else class="pb-focus-order__list">
      <li v-for="(issue, i) in issues" :key="i" class="pb-focus-order__item" @click.stop="scrollTo(issue.selector)">
        <div class="pb-focus-order__row">
          <span :class="['pb-focus-order__badge', `pb-focus-order__badge--${issue.issue}`]">
            {{ $t(`page-builder.editor.focus-order.issue-${issue.issue}`) }}
          </span>
          <span class="pb-focus-order__descriptor">{{ issue.descriptor }}</span>
        </div>
        <div class="pb-focus-order__detail">
          <span v-if="issue.issue === 'visual-order-mismatch'">
            DOM #{{ issue.domIndex }} → Visual #{{ issue.visualIndex }}
          </span>
          <span v-else-if="issue.tabindex">tabindex={{ issue.tabindex }}</span>
        </div>
        <div class="pb-focus-order__text">{{ issue.text }}</div>
        <code class="pb-focus-order__sel">{{ issue.selector }}</code>
      </li>
    </ul>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { useFocusOrderScanner, type FocusOrderIssue } from '../composables/useFocusOrderScanner';

export default defineComponent({
  name: 'PbFocusOrderModal',

  setup() {
    const ui = useUIAdapter().components;
    const scanner = useFocusOrderScanner();

    return { ui, scanner };
  },

  data() {
    return {
      issues: [] as FocusOrderIssue[]
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.focusOrderModal?.isShow ?? false;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showFocusOrderModal();
        } else {
          this.pageBuilderStore.hideFocusOrderModal();
        }
      }
    },

    summary(): string {
      const n = this.issues.length;

      if (n === 0) {
        return this.$t('page-builder.editor.focus-order.summary-clean') as string;
      }

      return this.$t('page-builder.editor.focus-order.summary-found', { n }) as string;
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
      this.pageBuilderStore.hideFocusOrderModal();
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
        // ignore
      }
    }
  }
});
</script>

<style scoped lang="scss">
.pb-focus-order__summary {
  display: flex;
  align-items: center;
  margin-bottom: var(--pb-spacing-md, 0.5rem);

  strong {
    flex: 1;
  }
}

.pb-focus-order__rescan {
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

.pb-focus-order__empty {
  text-align: center;
  color: var(--pb-color-fg-muted, #6b7280);
  margin: var(--pb-spacing-lg, 1rem) 0;
}

.pb-focus-order__list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 60vh;
  overflow-y: auto;
}

.pb-focus-order__item {
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  padding: var(--pb-spacing-sm, 0.375rem);
  margin-bottom: var(--pb-spacing-sm, 0.375rem);
  cursor: pointer;

  &:hover {
    background: var(--pb-color-bg-soft, #f8f9fa);
  }
}

.pb-focus-order__row {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-sm, 0.375rem);
  font-size: 0.85em;
  margin-bottom: 4px;
}

.pb-focus-order__badge {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  border-radius: var(--pb-radius-sm, 4px);
  font-weight: 600;
  font-size: 0.75em;
  text-transform: uppercase;

  &--positive-tabindex {
    background: #fee2e2;
    color: #991b1b;
  }
  &--visual-order-mismatch {
    background: #fef3c7;
    color: #92400e;
  }
  &--hidden-but-focusable {
    background: #fde68a;
    color: #78350f;
  }
}

.pb-focus-order__descriptor {
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  color: var(--pb-color-fg-muted, #6b7280);
  font-size: 0.85em;
}

.pb-focus-order__detail {
  font-size: 0.8em;
  color: var(--pb-color-fg-muted, #6b7280);
  margin-bottom: 2px;
}

.pb-focus-order__text {
  font-size: 0.9em;
  margin-bottom: 4px;
}

.pb-focus-order__sel {
  display: block;
  font-family: var(--pb-font-mono, ui-monospace, monospace);
  font-size: 0.75em;
  color: var(--pb-color-fg-muted, #6b7280);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
