<template>
  <div class="pb-children-manager">
    <div class="pb-cm-label">{{ config.label }}</div>

    <pb-draggable
      v-model="rowsModel"
      tag="div"
      handle=".pb-cm-handle"
      class="pb-cm-list"
      :animation="180"
      @start="store.setDragging(true)"
      @end="store.setDragging(false)"
    >
      <template #default="{ element: row }">
        <div :key="row.getId()" class="pb-cm-row" :data-pb-row-id="row.getId()">
          <span class="pb-cm-handle" :title="$t('page-builder.children.move')">⋮⋮</span>
          <span class="pb-cm-name" :title="resolveDisplayName(row)">
            {{ resolveDisplayName(row) || $t('page-builder.children.empty') }}
          </span>
          <span v-if="config.flags && config.flags.length" class="pb-cm-flags">
            <label v-for="flag in config.flags" :key="flag.key" class="pb-cm-flag">
              <input
                type="checkbox"
                :checked="!!resolveFlagValue(row, flag.key)"
                @change="onFlagToggle(row, flag.key, $event.target.checked)"
              />
              {{ flag.label }}
            </label>
          </span>
          <button
            type="button"
            class="pb-cm-remove"
            :title="$t('page-builder.children.remove')"
            :aria-label="$t('page-builder.children.remove')"
            @click="onRemove(row)"
          >
            ×
          </button>
        </div>
      </template>
    </pb-draggable>

    <button type="button" class="pb-cm-add" @click="onAdd">
      + {{ $t('page-builder.children.add') }} {{ config.label }}
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, getCurrentInstance } from 'vue';
import * as _ from 'lodash-es';
import PbDraggable from '../components/PbDraggable.vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import type { IBaseElement, IStructuralChildrenConfig, IBaseSchemaElement } from '../core/interfaces';

export default defineComponent({
  name: 'PbChildrenManager',
  components: { PbDraggable },

  props: {
    element: {
      type: Object as PropType<IBaseElement>,
      required: true
    },
    config: {
      type: Object as PropType<IStructuralChildrenConfig>,
      required: true
    }
  },

  setup(props) {
    const store = usePageBuilderStore();
    const instance = getCurrentInstance()?.proxy as any;

    function getCurrentLocale(): string | undefined {
      return instance?.$i18n?.locale;
    }

    function getFallbackLocale(): string | undefined {
      return instance?.$i18n?.fallbackLocale;
    }

    const rowsModel = computed({
      get: (): IBaseSchemaElement[] => props.element.getItems().list(),
      set: (newOrder: IBaseSchemaElement[]) => {
        const orderedIds = newOrder.map(r => r.getId());

        props.element.getItems().reorder(orderedIds);
        store.commitHistory('structural');
      }
    });

    // `''` (a locale slot never filled in) is not present: a partially-translated
    // `{ en: '', uk: 'Hi' }` must fall through to another locale, not render blank.
    function isPresentValue(v: unknown): boolean {
      return v != null && v !== '';
    }

    function resolveMultiLang(value: any): string {
      if (!isPresentValue(value)) {
        return '';
      }

      if (typeof value === 'string') {
        return stripHtml(value);
      }

      if (typeof value === 'object' && !Array.isArray(value)) {
        const locale = getCurrentLocale();
        const fallback = getFallbackLocale();

        if (locale && isPresentValue(value[locale])) {
          return stripHtml(String(value[locale]));
        }

        if (fallback && isPresentValue(value[fallback])) {
          return stripHtml(String(value[fallback]));
        }

        const first = Object.values(value).find(isPresentValue);

        return first ? stripHtml(String(first)) : '';
      }

      return String(value);
    }

    function stripHtml(s: string): string {
      return s.replace(/<[^>]*>/g, '').trim();
    }

    function resolveDisplayName(row: IBaseSchemaElement): string {
      const raw = row.getData(`main.${props.config.displayField}`);

      return resolveMultiLang(raw);
    }

    function resolveFlagValue(row: IBaseSchemaElement, key: string): any {
      return row.getData(`main.${key}`);
    }

    function onAdd(): void {
      if (!store.can('insert', props.element)) {
        return;
      }

      props.element.getItems().addByName(props.config.childIdentifier);
      store.commitHistory('structural');
    }

    function onRemove(row: IBaseSchemaElement): void {
      if (!store.can('remove', row)) {
        return;
      }

      props.element.getItems().removeById(row.getId());
      store.commitHistory('structural');
    }

    function onFlagToggle(row: IBaseSchemaElement, key: string, value: boolean): void {
      const next = _.cloneDeep(row.getAllData() || { main: {}, additional: {} });

      _.set(next, `main.${key}`, value);
      row.setData(next);
      store.commitHistoryDebounced('data');
    }

    return {
      store,
      rowsModel,
      resolveDisplayName,
      resolveFlagValue,
      onAdd,
      onRemove,
      onFlagToggle
    };
  }
});
</script>

<style lang="scss" scoped>
// Uses the editor chrome's `--pb-color-*` tokens (editor/style/tokens.scss) so the panel follows dark
// mode; the hex fallbacks apply for a host that does not define them.
.pb-children-manager {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--pb-color-border, #eee);

  .pb-cm-label {
    font-size: 11px;
    text-transform: uppercase;
    color: var(--pb-color-fg-muted, #666);
    margin-bottom: 8px;
    letter-spacing: 0.5px;
  }

  .pb-cm-list {
    border: 1px solid var(--pb-color-border, #ddd);
    border-radius: 4px;
    background: var(--pb-color-bg, #fff);
  }

  .pb-cm-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--pb-color-border, #eee);

    &:last-child {
      border-bottom: none;
    }
  }

  .pb-cm-handle {
    cursor: grab;
    color: var(--pb-color-fg-muted, #aaa);
    user-select: none;

    &:active {
      cursor: grabbing;
    }
  }

  .pb-cm-name {
    flex-grow: 1;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--pb-color-fg, #212529);
  }

  .pb-cm-flags {
    display: flex;
    gap: 8px;
    color: var(--pb-color-fg, #212529);
  }

  .pb-cm-flag {
    font-size: 12px;
    margin: 0;
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }

  .pb-cm-remove {
    background: none;
    border: 1px solid var(--pb-color-danger, #dc3545);
    color: var(--pb-color-danger, #dc3545);
    border-radius: 3px;
    width: 22px;
    height: 22px;
    line-height: 1;
    cursor: pointer;
    padding: 0;

    &:hover {
      background: var(--pb-color-danger, #dc3545);
      color: var(--pb-color-bg, white);
    }
  }

  .pb-cm-add {
    margin-top: 8px;
    width: 100%;
    padding: 6px;
    background: var(--pb-color-bg-soft, #f8f9fa);
    border: 1px dashed var(--pb-color-border-hover, #aaa);
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    color: var(--pb-color-fg, #212529);

    &:hover {
      background: var(--pb-color-bg-muted, #e9ecef);
    }
  }
}
</style>
