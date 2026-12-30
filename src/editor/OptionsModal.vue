<template>
  <component
    :is="ui.modal"
    ref="options-modal"
    v-model="isShow"
    data-pb-scope="chrome"
    :title="$t('page-builder.options-modal.title')"
    :ok-title="$t('page-builder.options-modal.buttons.save')"
    :cancel-title="$t('page-builder.options-modal.buttons.cancel')"
    @ok="doUpdate"
    @cancel="onCancel"
  >
    <!-- Profile edits apply live to the store (see the watchers) so the canvas preview updates at once;
         doUpdate() also folds them into `brand.profiles`/`brand.activeProfileId` on Save. -->
    <edit-form-inputs
      v-if="isShow"
      v-model="currentData"
      :schema="getInputs()"
      :is-flatten="false"
      :locale="$i18n.locale"
    />
  </component>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { mapStores } from 'pinia';
import * as _ from 'lodash-es';
import { v4 as uuidv4 } from 'uuid';
import { EditFormInputs, InputBuilder } from 'vue-edit-form-inputs';
import { defaultPageSettings } from './pageSettings';
import { BRAND_ROLE_NAMES, type BrandRole } from '../utils/brandRoles';
import { rolesFromFlat } from '../views/editor/pageOptions';
import type { PageSettingsContext, PageSettingsSchemaFn } from './pageSettings';
import type { TBaseFormInputSchema } from 'vue-edit-form-inputs';

import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useUIAdapter } from '../composables/useUIAdapter';

export default defineComponent({
  name: 'PbPageOptionsModal',
  components: { EditFormInputs },

  props: {
    data: {
      type: Object,
      required: true
    },
    /** The host's say over the Main tab: `(defaults, context) => fields`. See editor/pageSettings.ts. */
    pageSettingsSchema: {
      type: Function as PropType<PageSettingsSchemaFn | null>,
      default: null
    }
  },

  emits: ['update'],

  setup() {
    const ui = useUIAdapter().components;

    return { ui };
  },

  data() {
    return {
      currentData: {} as Record<string, unknown>,
      snapshot: null as {
        profiles: any[];
        activeProfileId: string;
        brandKit: any;
        profilePalettes: Record<string, any>;
        currentData: Record<string, unknown>;
      } | null,
      savedOnClose: false,
      restoring: false
    };
  },

  computed: {
    ...mapStores(usePageBuilderStore),

    isShow: {
      get(): boolean {
        return this.pageBuilderStore.optionsModal.isShow;
      },
      set(value: boolean): void {
        if (value) {
          this.pageBuilderStore.showOptionsModal();
        } else {
          this.pageBuilderStore.hideOptionsModal();
        }
      }
    }
  },

  watch: {
    data: {
      immediate: true,
      handler(settings) {
        // Pre-seed every tab's sub-object so `v-model="currentData.<tab>"` binds to an existing key
        // even for a brand-new page with no settings.
        this.currentData = {
          main: {},
          custom: {},
          seo: {},
          brand: {},
          ...(settings ?? {}),
          // Seeded from the live store, not `settings.brand.profiles`: the store already holds the
          // right set (the page's saved profiles, or the host-default `profiles` prop).
          profiles: this._profilesToTabData()
        };
      }
    },

    isShow(shown: boolean) {
      if (shown) {
        this.savedOnClose = false;
        this.snapshot = {
          profiles: _.cloneDeep(this.pageBuilderStore.profiles ?? []),
          activeProfileId: this.pageBuilderStore.activeProfileId ?? '',
          brandKit: _.cloneDeep(this.pageBuilderStore.brandKit),
          profilePalettes: _.cloneDeep(this.pageBuilderStore.profilePalettes ?? {}),
          currentData: _.cloneDeep(this.currentData)
        };
      } else if (!this.savedOnClose) {
        this.restoreSnapshot();
      }
    },

    'pageBuilderStore.profiles'(profiles) {
      if (this.restoring) {
        return;
      }

      const items = (profiles ?? []).map(this._profileToItem);

      if (!_.isEqual(items, this.currentData.profiles?.items)) {
        this.currentData = {
          ...this.currentData,
          profiles: { ...this.currentData.profiles, items }
        };
      }
    },

    'pageBuilderStore.activeProfileId'(id) {
      if (this.restoring) {
        return;
      }

      if (id !== this.currentData.profiles?._activeProfileId) {
        this.currentData = {
          ...this.currentData,
          profiles: { ...this.currentData.profiles, _activeProfileId: id }
        };
      }
    },

    'currentData.profiles': {
      deep: true,
      handler(tabData) {
        if (!tabData || this.restoring) {
          return;
        }

        const profiles = (tabData.items ?? []).map(this._itemToProfile);

        // Applied immediately, not only on Save: the live preview's CSS vars must follow. The isEqual
        // checks keep this from ping-ponging with the watchers that seed from the store.
        if (!_.isEqual(profiles, this.pageBuilderStore.profiles)) {
          this.pageBuilderStore.setProfiles(profiles, tabData._activeProfileId);
        } else if (tabData._activeProfileId && tabData._activeProfileId !== this.pageBuilderStore.activeProfileId) {
          this.pageBuilderStore.setActiveProfile(tabData._activeProfileId);
        }
      }
    },

    // Brand edits are committed live, not only on Save. Switching the active profile makes Editor.vue
    // recompute `pageOptions.brand.colorN` and pass it back as the `data` prop, whose watcher replaces
    // `currentData` wholesale and would discard unsaved brand edits for the profile just left.
    'currentData.brand': {
      deep: true,
      handler(brand) {
        if (!brand || this.restoring) {
          return;
        }

        const kit = {
          colors: [1, 2, 3, 4, 5].map(i => brand[`color${i}`] ?? '').filter(Boolean),
          fonts: { heading: brand['font-heading'] || '', body: brand['font-body'] || '' },
          radius: brand.radius || 'md'
        };
        // Only the roles the author filled in: an untouched role stays derived and is never written.
        const roles = rolesFromFlat(brand);
        const next = Object.keys(roles).length ? { ...kit, roles } : kit;

        if (!_.isEqual(next, this.pageBuilderStore.brandKit)) {
          this.pageBuilderStore.setBrandKit({ ...kit, roles });
        }
      }
    }
  },

  methods: {
    getInputs(): TBaseFormInputSchema[] {
      // Tab visibility follows the host's feature switches; 'main' is always shown.
      const enabled = (key: string) => this.pageBuilderStore.isFeatureEnabled(key);

      const items = [
        {
          key: 'main',
          label: this.$t('page-builder.options-modal.main.title'),
          inputs: this.mainInputs()
        },
        ...(enabled('custom-code')
          ? [
              {
                key: 'custom',
                label: this.$t('page-builder.options-modal.custom.title'),
                inputs: this.customInputs()
              }
            ]
          : []),
        ...(enabled('seo')
          ? [
              {
                key: 'seo',
                label: this.$t('page-builder.options-modal.seo.title'),
                inputs: this.seoInputs()
              }
            ]
          : []),
        ...(enabled('profiles')
          ? [
              {
                key: 'profiles',
                label: this.$t('page-builder.profiles.title'),
                inputs: this.profilesInputs()
              }
            ]
          : []),
        ...(enabled('brand')
          ? [
              {
                key: 'brand',
                label: this._brandTabLabel(),
                inputs: this.brandInputs()
              }
            ]
          : [])
      ];

      return [{ type: 'tabs', items }];
    },

    profilesInputs(): TBaseFormInputSchema[] {
      return [
        {
          type: 'select',
          key: '_activeProfileId',
          label: this.$t('page-builder.profiles.editing-label'),
          value: this.pageBuilderStore.activeProfileId,
          // Top-level `items`, not options.items: SchemaParser only normalizes the top-level key.
          items: (this.pageBuilderStore.profiles ?? []).map((p: any) => ({ value: p.id, text: p.name }))
        },
        {
          // Not compact-list: it does not self-slice its data by key, so next to the sibling
          // `_activeProfileId` select it would receive the whole object instead of `.items`. `list`
          // self-slices.
          type: 'list',
          key: 'items',
          label: this.$t('page-builder.profiles.hint'),
          inputs: [
            {
              type: 'text',
              key: 'name',
              label: this.$t('page-builder.profiles.name-label'),
              props: { placeholder: this.$t('page-builder.profiles.name-placeholder') }
            },
            {
              // Semantic hint for the editor canvas preview (paper bg, preset variants), not a class
              // name; the host's theme class comes from the trigger. 'auto' infers from a name/trigger
              // containing "dark".
              type: 'select',
              key: 'appearance',
              label: this.$t('page-builder.profiles.appearance.label'),
              helpText: this.$t('page-builder.profiles.appearance.help'),
              value: 'auto',
              items: [
                { value: 'auto', text: this.$t('page-builder.profiles.appearance.auto') },
                { value: 'light', text: this.$t('page-builder.profiles.appearance.light') },
                { value: 'dark', text: this.$t('page-builder.profiles.appearance.dark') }
              ]
            },
            {
              type: 'select',
              key: 'triggerType',
              label: this.$t('page-builder.profiles.trigger.label'),
              value: 'none',
              items: [
                { value: 'none', text: this.$t('page-builder.profiles.trigger.none') },
                { value: 'selector', text: this.$t('page-builder.profiles.trigger.selector') },
                { value: 'js', text: this.$t('page-builder.profiles.trigger.js') }
              ]
            },
            {
              // One selector (`body.dark-layout`, `[data-theme="dark"]`); the profile activates when the
              // document matches it.
              type: 'text',
              key: 'triggerSelector',
              label: this.$t('page-builder.profiles.trigger.selector-label'),
              helpText: this.$t('page-builder.profiles.trigger.selector-help'),
              props: { placeholder: 'body.dark-layout' },
              options: { visible: { triggerType: 'selector' } }
            },
            {
              type: 'text',
              key: 'triggerPath',
              label: this.$t('page-builder.profiles.trigger.js-path-label'),
              props: { placeholder: 'window.__profile' },
              options: { visible: { triggerType: 'js' } }
            },
            {
              type: 'text',
              key: 'triggerEquals',
              label: this.$t('page-builder.profiles.trigger.js-equals-label'),
              props: { placeholder: 'dark' },
              options: { visible: { triggerType: 'js' } }
            }
          ],
          options: {
            // Reorder stays enabled because order matters (first matching trigger wins); the bulky
            // Sort-mode toggle and Clear All do not.
            compact: true,
            allowAdd: true,
            allowRemove: true,
            allowClearAll: false,
            allowSort: false,
            allowReorder: true,
            allowDuplicate: false,
            minItems: 0,
            addButtonText: this.$t('page-builder.profiles.add')
          }
        }
      ];
    },

    mainInputs(): TBaseFormInputSchema[] {
      // The fields every page has; the host's `pageSettingsSchema` prop adds the CMS ones
      // (slug, status, show_in_menu, ...) - see editor/pageSettings.ts.
      const context: PageSettingsContext = {
        t: (key: string) => this.$t(key),
        locale: this.$i18n.locale,
        availableLocales: this.$i18n.availableLocales as string[]
      };
      const defaults = defaultPageSettings(context);
      const custom = this.pageSettingsSchema as PageSettingsSchemaFn | null | undefined;

      return typeof custom === 'function' ? custom(defaults, context) : defaults;
    },

    customInputs(): TBaseFormInputSchema[] {
      return [
        {
          type: 'select',
          key: 'page-size',
          label: this.$t('page-builder.options-modal.main.inputs.page-size'),
          items: {
            full: this.$t('page-builder.elements.labels.Full'),
            boxed: this.$t('page-builder.elements.labels.Boxed')
          },
          value: 'boxed'
        },
        new InputBuilder('code')
          .setKey('style')
          .setLabel(this.$t('page-builder.options-modal.custom.inputs.style'))
          .setOption('language', 'css')
          .setOption('canSelectLanguage', false)
          .toObject(),
        InputBuilder.text('class').setLabel(this.$t('page-builder.options-modal.custom.inputs.classes')).toObject()
      ];
    },

    seoInputs(): TBaseFormInputSchema[] {
      return [
        InputBuilder.text('title').setLabel(this.$t('page-builder.seo.meta-title')).toObject(),
        new InputBuilder('textarea').setKey('description').setLabel(this.$t('page-builder.seo.description')).toObject(),
        InputBuilder.text('og-image').setLabel(this.$t('page-builder.seo.og-image')).toObject(),
        InputBuilder.text('canonical').setLabel(this.$t('page-builder.seo.canonical')).toObject(),
        {
          type: 'select',
          key: 'robots',
          label: this.$t('page-builder.seo.robots'),
          items: {
            'index,follow': 'index, follow',
            'noindex,follow': 'noindex, follow',
            'index,nofollow': 'index, nofollow',
            'noindex,nofollow': 'noindex, nofollow'
          },
          value: 'index,follow'
        }
      ];
    },

    /** Colour/font/radius fields of the active profile (store.activeProfileId). */
    brandInputs(): TBaseFormInputSchema[] {
      return [
        {
          type: 'columns',
          items: [
            {
              size: 4,
              inputs: [
                new InputBuilder('color')
                  .setKey('color1')
                  .setLabel(`${this.$t('page-builder.brand.colors')} 1`)
                  .toObject()
              ]
            },
            {
              size: 4,
              inputs: [
                new InputBuilder('color')
                  .setKey('color2')
                  .setLabel(`${this.$t('page-builder.brand.colors')} 2`)
                  .toObject()
              ]
            },
            {
              size: 4,
              inputs: [
                new InputBuilder('color')
                  .setKey('color3')
                  .setLabel(`${this.$t('page-builder.brand.colors')} 3`)
                  .toObject()
              ]
            }
          ]
        },
        {
          type: 'columns',
          items: [
            {
              size: 4,
              inputs: [
                new InputBuilder('color')
                  .setKey('color4')
                  .setLabel(`${this.$t('page-builder.brand.colors')} 4`)
                  .toObject()
              ]
            },
            {
              size: 4,
              inputs: [
                new InputBuilder('color')
                  .setKey('color5')
                  .setLabel(`${this.$t('page-builder.brand.colors')} 5`)
                  .toObject()
              ]
            }
          ]
        },
        // Flat `role-<name>` keys (like `color1`): a nested section would move them out of `brand`.
        ...this.roleInputs(),
        InputBuilder.text('font-heading').setLabel(this.$t('page-builder.brand.font-heading')).toObject(),
        InputBuilder.text('font-body').setLabel(this.$t('page-builder.brand.font-body')).toObject(),
        {
          type: 'select',
          key: 'radius',
          label: this.$t('page-builder.brand.radius'),
          items: { none: 'None', sm: 'S', md: 'M', lg: 'L' },
          value: 'md'
        }
      ];
    },

    /** One colour field per role, three to a row; the label carries the group name, since there is no heading input. */
    roleInputs(): TBaseFormInputSchema[] {
      const field = (role: BrandRole) =>
        new InputBuilder('color')
          .setKey(`role-${role}`)
          .setLabel(
            `${this.$t('page-builder.brand.roles.title')}: ${this.$t(`page-builder.brand.roles.names.${role}`)}`
          )
          .setClearable(true)
          .toObject();
      const rows: TBaseFormInputSchema[] = [];

      for (let i = 0; i < BRAND_ROLE_NAMES.length; i += 3) {
        rows.push({
          type: 'columns',
          items: BRAND_ROLE_NAMES.slice(i, i + 3).map((role: BrandRole) => ({ size: 4, inputs: [field(role)] }))
        });
      }

      return rows;
    },

    onCancel(): void {
      this.restoreSnapshot();
    },

    restoreSnapshot(): void {
      if (!this.snapshot) {
        return;
      }

      const snap = this.snapshot;

      this.snapshot = null;
      this.restoring = true;
      try {
        this.restoreStore(snap);
        this.currentData = snap.currentData;
      } finally {
        this.$nextTick(() => {
          this.restoring = false;
        });
      }
    },

    restoreStore(snap: { profiles: any[]; activeProfileId: string; brandKit: any; profilePalettes: any }): void {
      const store = this.pageBuilderStore;
      const unchanged = _.isEqual(
        [store.profiles ?? [], store.activeProfileId ?? '', store.brandKit, store.profilePalettes ?? {}],
        [snap.profiles, snap.activeProfileId, snap.brandKit, snap.profilePalettes]
      );

      // Writing an untouched kit back would publish brand variables on a page that had none.
      if (unchanged) {
        return;
      }

      store.profiles = snap.profiles;
      store.activeProfileId = snap.activeProfileId;
      // `roles` must be passed even when unset: setBrandKit() merges, and would keep the ones added since.
      store.setBrandKit({ ...snap.brandKit, roles: snap.brandKit.roles ?? {} });
      // setBrandKit() records the kit as the active profile's own palette; the snapshot may have had none.
      store.profilePalettes = snap.profilePalettes;
    },

    doUpdate(): void {
      this.savedOnClose = true;
      this.snapshot = null;
      // Profiles are already in the store (edited live) but are also persisted with the page:
      // Editor.vue's applyProfilesFromBrand() reloads them from `brand.profiles`/`brand.activeProfileId`,
      // so fold the Profiles tab's data into that shape.
      const { profiles, ...pageSettings } = this.currentData as Record<string, unknown>;
      const items = (profiles as any)?.items ?? [];
      const activeProfileId = (profiles as any)?._activeProfileId ?? this.pageBuilderStore.activeProfileId;

      const brand = {
        ...((pageSettings as any).brand ?? {}),
        activeProfileId,
        profiles: items.map((item: any) => {
          const profile = this._itemToProfile(item);

          return {
            ...profile,
            palette: this.pageBuilderStore.profilePalettes?.[profile.id]
          };
        })
      };

      this.$emit('update', { ...pageSettings, brand });
    },

    /** Appends the active profile name to the tab label when 2+ profiles exist. */
    _brandTabLabel(): string {
      const base = this.$t('page-builder.brand.title') as string;
      const profiles = this.pageBuilderStore.profiles ?? [];

      if (profiles.length < 2) {
        return base;
      }

      const active = profiles.find((p: any) => p.id === this.pageBuilderStore.activeProfileId);

      if (!active) {
        return base;
      }

      return `${base} (${active.name})`;
    },

    _profilesToTabData(): Record<string, unknown> {
      return {
        _activeProfileId: this.pageBuilderStore.activeProfileId,
        items: (this.pageBuilderStore.profiles ?? []).map(this._profileToItem)
      };
    },

    /** Store profile (nested `trigger`) -> flat list item. Legacy `class` triggers in saved pages are
     *  upgraded to a CSS selector on read ({target:'body', value:'dark-layout'} -> `body.dark-layout`). */
    _profileToItem(profile: any): Record<string, unknown> {
      const trigger = profile?.trigger;

      let selector = '';

      if (trigger?.type === 'selector') {
        selector = trigger.selector ?? '';
      } else if (trigger?.type === 'class') {
        selector = trigger.value ? `${trigger.target || 'body'}.${trigger.value}` : trigger.target || '';
      }

      return {
        id: profile.id,
        name: profile.name,
        appearance: profile.appearance ?? 'auto',
        triggerType: trigger?.type === 'class' ? 'selector' : (trigger?.type ?? 'none'),
        triggerSelector: selector,
        triggerPath: trigger?.type === 'js' ? trigger.path : '',
        triggerEquals: trigger?.type === 'js' ? trigger.equals : ''
      };
    },

    /** Inverse of _profileToItem; a row keeps its id, a new row gets a fresh uuid. */
    _itemToProfile(item: any): any {
      const id = item?.id || uuidv4();

      let trigger = null;

      if (item?.triggerType === 'selector') {
        trigger = { type: 'selector', selector: item.triggerSelector || '' };
      } else if (item?.triggerType === 'js') {
        trigger = { type: 'js', path: item.triggerPath || '', equals: item.triggerEquals ?? '' };
      }

      const profile: any = { id, name: item?.name || '', trigger };

      // 'auto' = leave undefined so the store's heuristic applies.
      if (item?.appearance === 'light' || item?.appearance === 'dark') {
        profile.appearance = item.appearance;
      }

      return profile;
    }
  }
});
</script>

<style scoped></style>
