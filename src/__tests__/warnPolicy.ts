/**
 * The warning policy of the Vue 3 suite: a `[Vue warn]` fails the spec that caused it, unless it is
 * a KNOWN one.
 *
 * Why: on the production line a Vue warning used to only print. A whole class of defects (a
 * draggable without `item-key`, a prop read before it exists, a template reading `$pinia`) passed
 * green because nothing failed on it. A handler that fails closes the class, not one case.
 *
 * KNOWN_VUE_WARNINGS is a RATCHET. It records today's warnings, each with the reason it is
 * tolerated and the spec files it is tolerated in (a warning in any other spec fails). Entries may
 * be removed - and should be, the moment the warning stops. They may not be added without a stated
 * reason. A listed warning that no longer occurs in a listed file is reported as stale
 * (`staleEntries`), so the list shrinks.
 *
 * No Vue and no vitest import here: the policy is plain data and functions, and its own spec runs
 * on either suite.
 */

export interface KnownVueWarning {
  /** Matches the message WITHOUT the `[Vue warn]: ` prefix. */
  match: RegExp;
  /** Why the warning is tolerated. Never empty. */
  reason: string;
  /** Repo-relative spec paths (posix) the warning is tolerated in. Never empty. */
  files: string[];
}

const PINIA_ABSENT_SPECS = [
  'src/__tests__/component/column-native-bootstrap-no-pinia.spec.ts',
  'src/__tests__/component/pb-element-registration.spec.ts',
  'src/__tests__/component/render-sanitised.spec.ts',
  'src/__tests__/component/render-without-pinia.spec.ts',
  'src/__tests__/component/sections/composed-render-card.spec.ts',
  'src/__tests__/component/sections/composed-render-cta.spec.ts',
  'src/__tests__/component/sections/composed-render-hero.spec.ts',
  'src/__tests__/component/sections/form-about-render.spec.ts',
  'src/__tests__/component/sections/native-title-pricingtable.spec.ts',
  'src/__tests__/component/sections/render.spec.ts',
  'src/__tests__/component/sections/section-titles.spec.ts',
  'src/__tests__/unit/composed-children/card-bootstrap-free-slots.spec.ts',
  'src/__tests__/unit/composed-children/card-bulma-free-slots.spec.ts',
  'src/__tests__/unit/composed-children/card-free-slots.spec.ts',
  'src/__tests__/unit/composed-children/card-tailwind-free-slots.spec.ts',
  'src/__tests__/unit/composed-children/hero-cta-free-slots.spec.ts',
  'src/__tests__/unit/composed-children/hero-free-slot-render.spec.ts',
  'src/__tests__/unit/fixtures/roundtrip.spec.ts'
];

export const KNOWN_VUE_WARNINGS: KnownVueWarning[] = [
  {
    match: /^injection "Symbol\(pinia\)" not found\./,
    reason:
      'render-only mounts run without pinia on purpose (the renderer must work without it); ' +
      'pinia 2 getActivePinia() calls inject(piniaSymbol) with no default, which warns inside a component. ' +
      'Goes away when the call sites use an explicit default or pinia stops warning.',
    files: PINIA_ABSENT_SPECS
  },
  {
    match: /^Property "\$pinia" was accessed during render but is not defined on instance\./,
    reason:
      'the spec mounts a component whose template reads the store without installing the pinia plugin ' +
      "(it stubs the store instead). Fix: install createPinia() in the spec's mount options.",
    files: ['src/__tests__/component/editor/HistoryDropdown.spec.ts', 'src/__tests__/unit/editor/EditorSave.spec.ts']
  },
  {
    match: /^onMounted is called when there is no active component instance/,
    reason:
      'the spec calls a composable (usePageBuilderRoot, useEditorMode) directly, outside setup(); ' +
      'the hook has nothing to attach to. Fix: run the composable inside a tiny host component.',
    files: [
      'src/__tests__/unit/composables/usePageBuilderRoot.spec.ts',
      'src/__tests__/unit/useEditorMode.spec.ts',
      'src/__tests__/unit/renderer-self-registration.spec.ts'
    ]
  },
  {
    match: /^onServerPrefetch is called when there is no active component instance/,
    reason: 'useEditorMode is called directly in a spec, outside setup() (same cause as the onMounted entry).',
    files: ['src/__tests__/unit/useEditorMode.spec.ts']
  },
  {
    match: /^inject\(\) can only be used inside setup\(\) or functional components\./,
    reason: 'useEditorMode is called directly in a spec, outside setup() (same cause as the onMounted entry).',
    files: ['src/__tests__/unit/useEditorMode.spec.ts']
  },
  {
    match: /^Invalid prop: type check failed for prop "pageStructure"\. Expected SchemaElementList, got Object/,
    reason:
      'the spec passes a plain `{ list: () => [] }` where the prop is typed SchemaElementList. ' +
      'Fix: pass a real SchemaElementList or loosen the prop type.',
    files: ['src/__tests__/component/editor/StatusBar.spec.ts']
  },
  {
    match: /^Component is missing template or render function/,
    reason:
      'the spec renders a template entry that is not a component (a bare loader); the case it covers ' +
      'is the "[object Promise]" shape a promise-returning template (as the removed Vue 2 adapter had) took on Vue 3.',
    files: ['src/__tests__/component/render-without-pinia.spec.ts']
  },
  {
    match: /^useId\(\) is called when there is no active component instance to be associated with\./,
    reason:
      'bootstrap-vue-next 1.2.5 BTabs calls useId() inside a computed when it collects its tabs, even for a tab ' +
      'with an explicit id, so any opened BTabs warns. Goes away when bootstrap-vue-next stops calling it there.',
    files: [
      'src/__tests__/component/editor/custom-block-catalog-vue3.spec.ts',
      'src/__tests__/component/editor/editor-global-sections.spec.ts'
    ]
  }
];

/** The prefix Vue puts on a warning it prints; `warnHandler` receives the message without it. */
export const VUE_WARN_PREFIX = '[Vue warn]: ';

export const stripWarnPrefix = (msg: string): string => msg.replace(/^\[Vue warn\]:?\s*/, '');

const normaliseFile = (file: string): string =>
  file.replace(/\\/g, '/').replace(/^.*?(src\/__tests__\/)/, 'src/__tests__/');

/** The entry that tolerates `msg` (in `file`, when given), or undefined. */
export function findKnownWarning(
  msg: string,
  file?: string,
  list: KnownVueWarning[] = KNOWN_VUE_WARNINGS
): KnownVueWarning | undefined {
  const text = stripWarnPrefix(msg);
  const rel = file ? normaliseFile(file) : undefined;

  return list.find(entry => entry.match.test(text) && (rel === undefined || entry.files.includes(rel)));
}

/** True when the warning is NOT in the list - the spec fails. */
export function shouldFailOnWarning(msg: string, file?: string, list: KnownVueWarning[] = KNOWN_VUE_WARNINGS): boolean {
  return !findKnownWarning(msg, file, list);
}

/**
 * The entries listed for `file` that did not occur in it - the warning stopped, so the entry is
 * dead weight. `hits` are the entries `findKnownWarning` returned during the file's run.
 */
export function staleEntries(
  file: string,
  hits: Set<KnownVueWarning>,
  list: KnownVueWarning[] = KNOWN_VUE_WARNINGS
): KnownVueWarning[] {
  const rel = normaliseFile(file);

  return list.filter(entry => entry.files.includes(rel) && !hits.has(entry));
}

/** What one spec file's run collects: the failing warnings and the entries that tolerated one. */
export function createWarnTracker(list: KnownVueWarning[] = KNOWN_VUE_WARNINGS) {
  const failures: string[] = [];
  const hits = new Set<KnownVueWarning>();
  let currentFile: string | undefined;

  return {
    setFile(file: string | undefined) {
      currentFile = file;
    },
    /** Returns the failure message when the warning is not allowed, otherwise undefined. */
    record(msg: string): string | undefined {
      const text = stripWarnPrefix(msg);
      const entry = findKnownWarning(text, currentFile, list);

      if (entry) {
        hits.add(entry);

        return undefined;
      }

      const where = currentFile ? ` in ${normaliseFile(currentFile)}` : '';
      const failure = `Unexpected Vue warning${where}: ${text.split('\n')[0]}`;

      failures.push(failure);

      return failure;
    },
    takeFailures(): string[] {
      return failures.splice(0, failures.length);
    },
    stale(): KnownVueWarning[] {
      return currentFile ? staleEntries(currentFile, hits, list) : [];
    }
  };
}

/** The tracker of the running spec file (a vitest worker runs one file at a time, module state is per file). */
export const suiteWarnTracker = createWarnTracker();

/**
 * Makes the test-utils config fail on a warning that is not in the list: `warnHandler` runs inside
 * Vue's warn(), so a throw there reaches the mount that caused it. `record` is called first, so a
 * warning whose throw is swallowed (an async hook, an error handler) is still recorded.
 */
export function installWarnHandler(
  config: { global: { config?: Record<string, any> } },
  record: (msg: string) => string | undefined = msg => (shouldFailOnWarning(msg) ? msg : undefined)
): void {
  config.global.config = {
    ...(config.global.config ?? {}),
    warnHandler: (msg: string, _instance: unknown, trace?: string) => {
      const failure = record(msg);

      if (failure) {
        throw new Error(`${failure}${trace ? `\n${trace}` : ''}`);
      }
    }
  };
}
