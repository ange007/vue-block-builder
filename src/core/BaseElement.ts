// @ts-nocheck — pre-existing type errors; fix them, then drop this line
import { Component } from 'vue';
import { getActivePinia } from 'pinia';

import { IBaseElement, IChildSlot } from './interfaces';
import { IBaseSchemaElement } from './interfaces';
import BaseSchemaElement from './BaseSchemaElement';
import { resolveProfileData, getActiveProfileId } from '../composables/useProfileData';
import { usePageBuilderStore, type DeviceMode } from '../store/usePageBuilderStore';
import { pbT } from '../composables/usePageBuilderI18n';
import { readComputedValue, readUnitValueOf } from './element/css';
import * as overrides from './element/overrides';
import * as sections from './element/sections';
import { composeStyles } from './element/styles';

export { RESPONSIVE_KEYS, isResponsiveKey, normalizeCssValue } from './element/css';

export default abstract class BaseElement extends BaseSchemaElement implements IBaseElement {
  view?: Component;

  // Falls back to the module-singleton translator (SSR, Render.vue before mount, tests) so
  // `this.$t(...)` always resolves a string before `initForView` rebinds it.
  $t: (key: string, ...args: any[]) => string = pbT;

  public initForView(view: Component): this {
    this.view = view;
    if ((view as any)?.$t) {
      this.$t = (key: string, ...args: any[]) => (view as any).$t(key, ...args);
    }

    return this;
  }

  public isHaveOptions(): boolean {
    return this.getEditOptions().length > 0;
  }

  /** Host feature switch (default on); safe without Pinia (render/SSR). */
  protected isFeatureEnabled(key: string): boolean {
    if (!getActivePinia()) {
      return true;
    }

    return usePageBuilderStore().isFeatureEnabled(key);
  }

  public getEditOptions(): Record<string, unknown>[] {
    let device: DeviceMode = 'desktop';
    let styles = true;

    if (getActivePinia()) {
      const store = usePageBuilderStore();

      device = store.activeDevice as DeviceMode;

      // The permissions of this editor: a block that cannot be edited has no options, and without
      // `canEditStyles` the appearance and code tabs are not offered.
      if (typeof store.can === 'function' && !store.can('update', this)) {
        return [];
      }

      styles = typeof store.canEditStyles !== 'function' || store.canEditStyles();
    }

    const mainInputs = this.decorateForDevice(this.getEditOptionsMainTab() as any[], device, 'main');
    const additionalInputs = this.decorateForDevice(this.getEditOptionsAdditionalTab() as any[], device, 'additional');

    const tabs: any[] = [
      {
        key: 'main',
        label: this.$t('page-builder.elements.labels.Main'),
        inputs: mainInputs
      },
      {
        key: 'additional',
        label: this.$t('page-builder.elements.labels.Additional'),
        inputs: additionalInputs
      }
    ];

    const dsInputs = this.isFeatureEnabled('data-source') ? ((this as any).getEditOptionsDataSourceTab?.() ?? []) : [];

    if (Array.isArray(dsInputs) && dsInputs.length > 0) {
      tabs.push({
        key: 'data-source',
        label: this.$t('page-builder.elements.labels.Data Source'),
        inputs: this.decorateForDevice(dsInputs, device, 'dataSource' as any)
      });
    }

    if (this.isFeatureEnabled('custom-code')) {
      tabs.push({
        key: 'custom',
        label: this.$t('page-builder.elements.labels.Custom'),
        inputs: [...this.getEditOptionsCustomTab()]
      });
    }

    return [
      { type: 'tabs', items: styles ? tabs : tabs.filter(tab => tab.key !== 'additional' && tab.key !== 'custom') }
    ];
  }

  private decorateForDevice(
    inputs: any[],
    device: 'desktop' | 'tablet' | 'mobile',
    bucket: 'main' | 'additional'
  ): any[] {
    return overrides.decorateForDevice(this, inputs, device, bucket);
  }

  private applyOverrideMeta(input: any, device: 'desktop' | 'tablet' | 'mobile', bucket: 'main' | 'additional'): any {
    return overrides.applyOverrideMeta(this, input, device, bucket);
  }

  private applyDeviceScopedValue(input: any, device: 'tablet' | 'mobile', bucket: 'main' | 'additional'): any {
    return overrides.applyDeviceScopedValue(this, input, device, bucket);
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [];
  }

  public getChildSlots(): IChildSlot[] {
    return [];
  }

  public findChildByRole(role: string): IBaseSchemaElement | undefined {
    return this.getItems()
      .list()
      .find((c: any) => c.getProp('role') === role);
  }

  public hasRole(role: string): boolean {
    return !!this.findChildByRole(role);
  }

  protected getValueFromCSS(key: string, defaultValue: any = null): any {
    return readComputedValue(this.view, key, defaultValue);
  }

  protected getValueListFromCSS(
    keys: Record<string, string>,
    defaultValues: Record<string, any> = {}
  ): Record<string, any> {
    const out: Record<string, any> = {};

    for (const outKey in keys) {
      out[outKey] = this.getValueFromCSS(keys[outKey], defaultValues[outKey] ?? null);
    }

    return out;
  }

  /** Additional-tab section descriptors. BaseSection injects extra inputs by `key`, so keys must stay stable. */
  protected getAdditionalSectionBuilders(): ReadonlyArray<{
    key: string;
    feature?: string;
    build: () => Record<string, unknown>;
  }> {
    return [
      { key: 'style', build: () => this.buildAdditionalStyleSection() },
      { key: 'paddings', build: () => this.buildAdditionalPaddingsSection() },
      { key: 'margins', build: () => this.buildAdditionalMarginsSection() },
      { key: 'font', feature: 'font', build: () => this.buildAdditionalFontSection() },
      { key: 'transform', feature: 'transform', build: () => this.buildAdditionalTransformSection() },
      { key: 'animation', feature: 'animation', build: () => this.buildAdditionalAnimationSection() },
      { key: 'hover', feature: 'hover', build: () => this.buildAdditionalHoverSection() },
      { key: 'border', build: () => this.buildAdditionalBorderSection() },
      { key: 'position', feature: 'position', build: () => this.buildAdditionalPositionSection() }
    ];
  }

  public getEditOptionsAdditionalTab(): Record<string, unknown>[] {
    const optionSections = this.usedEditOptionsAdditionalSections();
    const options: Record<string, unknown>[] = [];

    for (const s of this.getAdditionalSectionBuilders()) {
      if (optionSections && optionSections.indexOf(s.key) < 0) {
        continue;
      }

      if (s.feature && !this.isFeatureEnabled(s.feature)) {
        continue;
      }

      options.push(s.build());
    }

    return options;
  }

  protected buildAdditionalStyleSection(): Record<string, unknown> {
    return sections.buildStyleSection(this);
  }

  protected buildAdditionalPaddingsSection(): Record<string, unknown> {
    return sections.buildPaddingsSection(this);
  }

  protected buildAdditionalMarginsSection(): Record<string, unknown> {
    return sections.buildMarginsSection(this);
  }

  protected buildAdditionalFontSection(): Record<string, unknown> {
    return sections.buildFontSection(this);
  }

  protected buildAdditionalTransformSection(): Record<string, unknown> {
    return sections.buildTransformSection(this);
  }

  protected buildAdditionalAnimationSection(): Record<string, unknown> {
    return sections.buildAnimationSection(this);
  }

  protected buildAdditionalHoverSection(): Record<string, unknown> {
    return sections.buildHoverSection(this);
  }

  protected buildAdditionalBorderSection(): Record<string, unknown> {
    return sections.buildBorderSection(this);
  }

  // 'pull-up'/'sticky' are section-only and injected here by BaseSection.getEditOptionsAdditionalTab().
  protected buildAdditionalPositionSection(): Record<string, unknown> {
    return sections.buildPositionSection(this);
  }

  public usedEditOptionsAdditionalSections(): string[] {
    return ['paddings', 'margins', 'border', 'font', 'transform', 'animation', 'hover', 'position'];
  }

  public getEditOptionsCustomTab(): Record<string, unknown>[] {
    return sections.buildCustomTab(this);
  }

  /**
   * Hover-effect preset class (`pb-hover-<preset>`), declared here so every block inherits it.
   * BaseSection layers on `super.readClasses()`; Card overrides it with its own hover system.
   */
  public readClasses(): string[] {
    const additional = (this.getAdditionalData() as any) ?? {};
    const hoverPreset = additional?.hover?.preset;
    const classes: string[] = [];

    if (hoverPreset) {
      classes.push(`pb-hover-${hoverPreset}`);
    }

    return classes;
  }

  protected readUnitValue(
    object: Record<string, unknown>,
    key: string,
    unit = 'px',
    defaultValue: any = null,
    hasNull = false
  ) {
    return readUnitValueOf(object, key, { unit, defaultValue, hasNull });
  }

  /**
   * Main-tab field currently driving the rendered text color (null = none), so the contrast
   * quick fix writes there: `additional.style.text-color` is masked by main-tab color fields.
   */
  public getTextColorOverrideTarget(): { key: string; variantKey?: string } | null {
    return null;
  }

  /**
   * Active profile overrides on top of the `main` bucket. Only profile-scoped keys (see
   * ElementSidebar onOptionsChange) are overridden; other main fields stay global.
   */
  public getMainData(): Record<string, unknown> {
    const main = this.getAllData().main ?? {};

    return resolveProfileData(main, getActiveProfileId());
  }

  /** Active profile overrides on top of the `additional` bucket; every appearance reader goes through this. */
  public getAdditionalData(): Record<string, unknown> {
    const additional = this.getAllData().additional ?? {};

    return resolveProfileData(additional, getActiveProfileId());
  }

  public getCustomData(): Record<string, unknown> {
    return this.getAllData().custom ?? {};
  }

  /** True when any appearance override is saved for the profile (`additional` or profile-scoped `main` fields). */
  public hasProfileOverride(profileId: string): boolean {
    return overrides.hasProfileOverride(this, profileId);
  }

  /** Discards the element's whole override for one profile (both buckets). */
  public clearProfileOverride(profileId: string): void {
    overrides.clearProfileOverride(this, profileId);
  }

  public setResponsiveData(bucket: 'main' | 'additional', key: string, device: 'tablet' | 'mobile', value: any): void {
    overrides.setResponsiveData(this, { bucket, key, device }, value);
  }

  public clearResponsiveData(bucket: 'main' | 'additional', key: string, device: 'tablet' | 'mobile'): void {
    overrides.clearResponsiveData(this, bucket, key, device);
  }

  public hasOverridesBelow(
    bucket: 'main' | 'additional',
    key: string,
    device: 'desktop' | 'tablet' | 'mobile'
  ): ('tablet' | 'mobile')[] {
    return overrides.hasOverridesBelow(this, bucket, key, device);
  }

  public readStyles(): Record<string, unknown> {
    const additionalData = this.getAdditionalData();
    const customStyleStr: string = this.getCustomData().style;

    return composeStyles(this, additionalData, customStyleStr);
  }
}
