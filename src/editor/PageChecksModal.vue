<template>
  <component
    :is="ui.modal"
    v-if="isShow"
    v-model="isShow"
    data-pb-scope="chrome"
    size="lg"
    :title="$t('page-builder.editor.page-checks.title')"
    :ok-only="true"
    :ok-title="$t('page-builder.editor.page-checks.close')"
    @ok="onClose"
  >
    <div class="pb-page-checks__summary">
      <strong>{{ summary }}</strong>
      <button type="button" class="pb-page-checks__rescan" @click.stop="rescan">
        <component :is="ui.icon" icon="arrow-clockwise" />
        {{ $t('page-builder.editor.page-checks.rescan') }}
      </button>
    </div>

    <p v-if="issues.length === 0" class="pb-page-checks__empty">
      {{ $t('page-builder.editor.page-checks.no-issues') }}
    </p>

    <ul v-else class="pb-page-checks__list">
      <li v-for="(issue, i) in issues" :key="i" class="pb-page-checks__item">
        <button type="button" class="pb-page-checks__target" :data-code="issue.code" @click.stop="select(issue)">
          <span class="pb-page-checks__row">
            <span :class="['pb-page-checks__badge', `pb-page-checks__badge--${issue.severity}`]">
              {{ $t(`page-builder.editor.page-checks.severity-${issue.severity}`) }}
            </span>
            <span class="pb-page-checks__section">
              {{ $t('page-builder.editor.page-checks.section', { name: issue.sectionName }) }}
            </span>
          </span>
          <span class="pb-page-checks__text">{{
            $t(`page-builder.editor.page-checks.${issue.code}`, issue.params)
          }}</span>
        </button>
      </li>
    </ul>
  </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapStores } from 'pinia';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';
import { checkPage, type PageCheckIssue } from '../core/pageChecks';
import { resolveBrandRoles } from '../utils/brandRoles';

export default defineComponent({
  name: 'PbPageChecksModal',

  setup() {
    const ui = useUIAdapter().components;

    return { ui };
  },

  data() {
    return {
      issues: [] as PageCheckIssue[]
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.pageChecksModal?.isShow ?? false;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showPageChecksModal();
        } else {
          this.pageBuilderStore.hidePageChecksModal();
        }
      }
    },

    summary(): string {
      const n = this.issues.length;

      if (n === 0) {
        return this.$t('page-builder.editor.page-checks.summary-clean') as string;
      }

      return this.$t('page-builder.editor.page-checks.summary-found', { n }) as string;
    }
  },

  watch: {
    isShow: {
      immediate: true,
      handler(open: boolean) {
        if (open) {
          this.rescan();
        }
      }
    }
  },

  methods: {
    /** Checks the page as it is now: the live tree the editor bound to the store. */
    rescan(): void {
      const store: any = this.pageBuilderStore;

      this.issues = checkPage(store.builderRef?.toArray?.() ?? [], {
        brandColors: store.brandKit?.colors ?? [],
        brandRoles: resolveBrandRoles(store.brandKit, store.getActiveProfileAppearance?.())
      });
    },

    onClose(): void {
      this.pageBuilderStore.hidePageChecksModal();
    },

    /** Closes the list, selects the element the finding is about (its section when it has no id) and scrolls to it. */
    select(issue: PageCheckIssue): void {
      const store: any = this.pageBuilderStore;
      const id = issue.elementId ?? issue.sectionId;

      store.hidePageChecksModal();

      if (!id) {
        return;
      }

      store.selectElementById(store.builderRef?.items?.(), id);

      this.$nextTick(() => {
        if (typeof document === 'undefined') {
          return;
        }

        document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      });
    }
  }
});
</script>

<style scoped lang="scss">
.pb-page-checks__summary {
  display: flex;
  align-items: center;
  margin-bottom: var(--pb-spacing-md, 0.5rem);

  strong {
    flex: 1;
  }
}

.pb-page-checks__rescan {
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

.pb-page-checks__empty {
  text-align: center;
  color: var(--pb-color-fg-muted, #6b7280);
  margin: var(--pb-spacing-lg, 1rem) 0;
}

.pb-page-checks__list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 60vh;
  overflow-y: auto;
}

.pb-page-checks__item {
  margin-bottom: var(--pb-spacing-sm, 0.375rem);
}

.pb-page-checks__target {
  display: block;
  width: 100%;
  text-align: start;
  background: transparent;
  border: 1px solid var(--pb-color-border, #d0d4dc);
  border-radius: var(--pb-radius-sm, 4px);
  padding: var(--pb-spacing-sm, 0.375rem);
  cursor: pointer;
  color: inherit;

  &:hover {
    background: var(--pb-color-bg-soft, #f8f9fa);
  }
}

.pb-page-checks__row {
  display: flex;
  align-items: center;
  gap: var(--pb-spacing-sm, 0.375rem);
  font-size: 0.85em;
  margin-bottom: 4px;
}

.pb-page-checks__badge {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  border-radius: var(--pb-radius-sm, 4px);
  font-weight: 600;
  font-size: 0.75em;
  text-transform: uppercase;

  &--error {
    background: #fee2e2;
    color: #991b1b;
  }
  &--warning {
    background: #fef3c7;
    color: #92400e;
  }
  &--info {
    background: #dbeafe;
    color: #1e40af;
  }
}

.pb-page-checks__section {
  color: var(--pb-color-fg-muted, #6b7280);
}

.pb-page-checks__text {
  display: block;
  font-size: 0.9em;
}
</style>
