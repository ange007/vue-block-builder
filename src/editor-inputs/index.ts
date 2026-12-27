// @ts-nocheck — pre-existing type errors; fix them, then drop this line
/**
 * Page-builder plugin registration on a scoped overlay registry (`createPluginRegistry` from
 * vue-edit-form-inputs) that falls through to the global one, so builder overrides (chiefly the image
 * plugin) do not pollute the registry shared with the host project.
 */

import type { PluginRegistry } from 'vue-edit-form-inputs';
import BuilderImagePlugin from './BuilderImagePlugin.vue';
import BuilderIconPickerPlugin from './BuilderIconPickerPlugin.vue';
import BuilderLinkPlugin from './BuilderLinkPlugin.vue';
import type { BuilderImageUploadConfig, BuilderIconConfig } from './config';
import BuilderIconBrowser from './BuilderIconBrowser.vue';

export interface InitializeBuilderPluginsOptions {
  /** Enables the image plugin upload button (POST to the endpoint) and Browse; without it the plugin is URL-only. */
  uploadConfig?: BuilderImageUploadConfig;
}

/**
 * Registers builder-scoped plugins on the supplied overlay registry (see Editor.vue). `image` and `link`
 * register unconditionally; `icon-picker` only when the host has not registered its own, which then wins.
 * Idempotent: `register` overwrites by type.
 */
export function initializeBuilderPlugins(
  registry: PluginRegistry,
  _options: InitializeBuilderPluginsOptions = {}
): void {
  // Unconditional: the built-in image plugin is a complete upload/browse implementation, and a host's global
  // 'image' plugin (built for its other forms) may lack what this field needs; which one won used to be a
  // dynamic-import load-order race.
  registry.register({
    name: 'Page Builder Image Plugin',
    type: 'image',
    component: BuilderImagePlugin as any,
    description:
      'Builder-scoped image input — upload + browse + search + pagination + folders via `imageUpload` config',
    kind: 'input'
  });

  // `link`: the field type of every URL field of the built-in blocks. A plain text box until the host passes
  // `resolveLinks`; registered unconditionally for the same reason as `image` (it is the builder's own type).
  registry.register({
    name: 'Page Builder Link Plugin',
    type: 'link',
    component: BuilderLinkPlugin as any,
    description: 'Builder-scoped link input: text box with suggestions from the host resolveLinks function',
    kind: 'input'
  });

  if (!registry.has('icon-picker')) {
    registry.register({
      name: 'Page Builder Icon Picker Plugin',
      type: 'icon-picker',
      component: BuilderIconPickerPlugin as any,
      description: 'Builder-scoped icon input — searchable Bootstrap Icons grid, stores a bare icon identifier string',
      kind: 'input'
    });
  }

  // editor (Quill), code (CodeMirror), select (vue-select) and compact-list still resolve via the parent (global)
  // registry; if the host does not initialize them, the builder edit forms for those types will not render.
}

export { BuilderImagePlugin, BuilderIconPickerPlugin, BuilderIconBrowser, BuilderLinkPlugin };
export type { BuilderImageUploadConfig, BuilderIconConfig };
