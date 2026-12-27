// @ts-nocheck — pre-existing type errors (see `tsc` with this line removed); fix them, then drop this line
import { inject, getCurrentInstance } from 'vue';
import type { InjectionKey } from 'vue';
import enMessages from '../locales/en.json';
import ukMessages from '../locales/uk.json';

export type TTranslateFn = (key: string, ...args: any[]) => string;

export const PB_I18N_KEY: InjectionKey<TTranslateFn> = Symbol('pbI18n');

function flatKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  return Object.entries(obj).reduce(
    (acc, [k, v]) => {
      const full = prefix ? `${prefix}.${k}` : k;

      if (v && typeof v === 'object') {
        Object.assign(acc, flatKeys(v, full));
      } else {
        acc[full] = String(v);
      }

      return acc;
    },
    {} as Record<string, string>
  );
}

const _flatEn = flatKeys(enMessages);
const _flatByLocale: Record<string, Record<string, string>> = { en: _flatEn, uk: flatKeys(ukMessages) };

function bundledT(key: string): string {
  return _flatEn[key] ?? key;
}

// The bundled table in a given language, falling back to en for a language or key the library lacks.
function bundledIn(locale: string | null | undefined): TTranslateFn {
  const table = (locale && _flatByLocale[locale.toLowerCase().split('-')[0]]) || _flatEn;

  return key => table[key] ?? _flatEn[key] ?? key;
}

// The page language without a builder translator: the host i18n's current locale when the app has one
// (legacy `$i18n` or the composition-mode global), otherwise <html lang>. Read on every call, so a
// language switch is followed.
function hostLocale(appContext: any): string | null {
  const locale = appContext?.config?.globalProperties?.$i18n?.locale ?? appContext?.app?.__VUE_I18N__?.global?.locale;

  return (typeof locale === 'string' ? locale : locale?.value) || null;
}

function pageLocale(instance: ReturnType<typeof getCurrentInstance>): string | null {
  const fromHost = hostLocale(instance?.appContext);

  if (fromHost) {
    return fromHost;
  }

  return typeof document !== 'undefined' ? document.documentElement.lang || null : null;
}

// Module-singleton translator for schema classes (BaseElement/BaseSection and subclasses), which build their
// option schemas outside any component render context and so cannot read `$t` from an instance. The mounted
// `Index.vue` root registers the host's `$t` here; `pbT` resolves through it, falling back to the bundled en
// table (SSR, Render.vue before mount, unit tests).
let _schemaT: TTranslateFn | null = null;

export function setSchemaTranslator(fn: TTranslateFn | null): void {
  _schemaT = fn;
}

export function pbT(key: string, ...args: any[]): string {
  return (_schemaT ?? bundledT)(key, ...args);
}

export function usePageBuilderI18n(): { t: TTranslateFn } {
  const injected = inject(PB_I18N_KEY, null);

  if (injected) {
    return { t: injected };
  }

  const instance = getCurrentInstance();
  const proxy = instance?.proxy as any;
  const bundled: TTranslateFn = key => bundledIn(pageLocale(instance))(key);

  if (proxy?.$t) {
    // Prefer the host app's $t, but fall back to the bundled table when the host lacks a `page-builder.*` key:
    // outside a mounted builder the host usually has not merged that namespace, so vue-i18n returns the key
    // itself (raw keys in a standalone reused component such as the icon picker).
    return {
      t: (key, ...args) => {
        const res = proxy.$t(key, ...args) as string;

        return res === key ? bundled(key) : res;
      }
    };
  }

  return { t: instance ? bundled : bundledT };
}
