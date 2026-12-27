import { InputBuilder } from 'vue-edit-form-inputs';
// The shape EFI's InputBuilder.toObject() returns; EFI's own type is not exported by name.
type TBaseFormInputSchema = Record<string, any>;

/**
 * The "Main" tab of the page options (the OptionsModal) is the HOST's business: which fields a page
 * has (a slug, a publication status, a menu flag, ...) depends on the CMS behind the builder. The
 * library ships only the fields every page has, and a host adds, removes or reorders the rest with
 * the editor's `pageSettingsSchema` prop:
 *
 *     <PageBuilder
 *       :page-settings-schema="(defaults, ctx) => [...defaults, pageSettingsPresets.slug(ctx.t), pageSettingsPresets.status(ctx.t)]"
 *     />
 *
 * Whatever the callback returns is shown. Values already saved under keys it no longer lists stay in
 * the page's `settings.main` untouched: the modal edits a copy of the whole object, and an unlisted
 * key is carried through.
 */
export interface PageSettingsContext {
  /** The editor's translate function (library keys and the host's own). */
  t: (key: string) => string;
  /** The language the editor UI is in. */
  locale: string;
  /** Every language the host's i18n knows. */
  availableLocales: string[];
}

export type PageSettingsSchemaFn = (
  defaults: TBaseFormInputSchema[],
  context: PageSettingsContext
) => TBaseFormInputSchema[];

/** The fields every page has: its title (per language) and the languages it is written in. */
export function defaultPageSettings(context: PageSettingsContext): TBaseFormInputSchema[] {
  return [
    InputBuilder.text('title')
      .setLabel(context.t('page-builder.options-modal.main.inputs.title'))
      .setOption('multiLang', true)
      .toObject(),
    {
      type: 'select-search',
      key: 'lang',
      label: context.t('page-builder.options-modal.main.inputs.lang'),
      items: Object.fromEntries(context.availableLocales.map(l => [l, l])),
      value: context.locale,
      options: { multiple: true }
    }
  ];
}

/**
 * Ready-made fields a CMS-backed host usually wants. Their keys (`slug`, `status`, `show_in_menu`)
 * and values are what the library saved before the Main tab became configurable, so a host that
 * lists them keeps every saved page's settings readable.
 */
export const pageSettingsPresets = {
  slug: (t: PageSettingsContext['t']): TBaseFormInputSchema =>
    InputBuilder.text('slug').setLabel(t('page-builder.options-modal.main.inputs.slug')).toObject(),

  status: (t: PageSettingsContext['t']): TBaseFormInputSchema => ({
    type: 'select',
    key: 'status',
    label: t('page-builder.options-modal.main.inputs.status'),
    items: {
      pending: t('page-builder.elements.labels.Pending'),
      published: t('page-builder.elements.labels.Published')
    },
    value: 'pending'
  }),

  showInMenu: (t: PageSettingsContext['t']): TBaseFormInputSchema =>
    InputBuilder.checkbox('show_in_menu').setLabel(t('page-builder.options-modal.main.inputs.show_in_menu')).toObject()
};
