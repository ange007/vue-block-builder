/**
 * Values that pages saved by earlier versions rely on when they hold no value of their own.
 *
 * They are NOT defaults for new content - a new block's text comes from its own `getDefaultSchema()`,
 * which is neutral. A render fallback that changed would change a page that was published already, so
 * the old value stays here, named for what it is, out of the sections/blocks/elements folders (whose
 * content is checked to be free of any one product's wording).
 */

/** The submit label a "with form" hero drew when its page never set `main.form-submit-label`. */
export const LEGACY_HERO_FORM_SUBMIT_LABEL = 'Get Demo';
