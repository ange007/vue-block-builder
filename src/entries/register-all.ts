/**
 * `vue-block-builder/register-all` - registers every built-in element, section and block class.
 *
 * Importing it is a side effect only. The renderer, the editor and the main entry already do it
 * themselves; this entry is for a host that parses or walks a page schema WITHOUT any of them
 * (a server-side pre-pass, an export script), where `addByName()` would otherwise find nothing.
 */
import '../elements';
import '../sections';
import '../blocks';

export {};
