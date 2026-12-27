import { vi, beforeAll, beforeEach, afterEach, afterAll, expect } from 'vitest';

import { installWarnHandler, suiteWarnTracker } from './warnPolicy';

/**
 * A Date.now() that never goes back. On WSL2 the wall clock steps back about 1.9 s every half minute while the
 * monotonic clock does not; Vue 3.5 drops an event whose timestamp is not later than its listener's stamp, so a
 * test's trigger() right after a step was silently lost. Fake timers still work: they replace Date as a whole.
 */
const clockBase = Date.now() - performance.now();

Date.now = () => Math.floor(clockBase + performance.now());

/**
 * A `[Vue warn]` fails the spec that caused it unless it is in KNOWN_VUE_WARNINGS (warnPolicy.ts).
 *
 * Two doors, because Vue has two ways to say a warning: through `app.config.warnHandler` when the
 * warning has a component (installed on the test-utils config below), and through `console.warn`
 * when it has none (a hook called outside setup(), a render with no app). Both record into one
 * tracker; the failure is raised by the handler's throw AND again after the test, so a throw that
 * a try/catch or an error handler swallowed still fails the test.
 */
const originalWarn = console.warn;

console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].startsWith('[Vue warn]')) {
    suiteWarnTracker.record(args[0]);
  }

  originalWarn.apply(console, args as []);
};

const currentSpecFile = () => expect.getState().testPath;

beforeAll(() => {
  suiteWarnTracker.setFile(currentSpecFile());
});

beforeEach(() => {
  suiteWarnTracker.setFile(currentSpecFile());
  suiteWarnTracker.takeFailures();
});

afterEach(() => {
  const failures = suiteWarnTracker.takeFailures();

  if (failures.length > 0) {
    throw new Error(failures.join('\n'));
  }
});

afterAll(() => {
  // A listed warning that no longer occurs: the entry is dead weight, the list should shrink.
  // Reported, not failed - a filtered run (-t) legitimately skips the test that warned.
  // VBB_WARN_STALE=fail makes it a failure (a full run, CI).
  const stale = suiteWarnTracker.stale();

  if (stale.length > 0) {
    const message =
      `[warn-policy] STALE KNOWN_VUE_WARNINGS entry (warning no longer occurs in ${currentSpecFile()}): ` +
      stale.map(entry => `${entry.match} - remove this file from the entry`).join('; ');

    if (process.env.VBB_WARN_STALE === 'fail') {
      throw new Error(message);
    }

    originalWarn(message);
  }
});

/**
 * The suite's seam over @vue/test-utils 2.
 *
 * The specs were written against @vue/test-utils 1, and spell a few things the v1 way: `propsData`,
 * and `mocks` / `provide` at the top level of the mount options. The wrapper below translates them
 * to v2's spelling (`props`, `global.mocks`, `global.provide`).
 *
 * It is a `vi.mock` and not a patch of the module's exports: @vue/test-utils 2 is an ES module and
 * its namespace is not writable - `Object.defineProperty(testUtils, 'mount', ...)` throws "Cannot
 * redefine property: mount" and takes every spec file down with it.
 */
vi.mock('@vue/test-utils', async importOriginal => {
  const actual = await importOriginal<typeof import('@vue/test-utils')>();

  // The components translate their own strings through `$t`, and vue-i18n is not part of this
  // package's dependencies — a consumer installs it. Without a translation, every component that
  // renders a label throws "_ctx.$t is not a function" the moment it renders.
  actual.config.global.mocks = {
    ...(actual.config.global.mocks ?? {}),
    $t: (key: string) => key,
    $i18n: { locale: 'en', availableLocales: ['en'] }
  };

  // A Vue warning that is not a known one fails the spec (see the top of this file).
  installWarnHandler(actual.config as any, msg => suiteWarnTracker.record(msg));

  const mount = (...args: any[]) => {
    const options = args[1];

    // `propsData` is @vue/test-utils 1's spelling; v2 calls it `props`. The specs use the v1
    // spelling, so the Vue 3 suite translates it — and v1 ignores the `props` key (it does not
    // know it), which keeps the specs' own spelling working.
    if (options && options.propsData && !options.props) {
      options.props = options.propsData;
    }

    // `mocks` is a TOP-LEVEL option in @vue/test-utils 1 and lives under `global` in v2 — and
    // at the top level v2 IGNORES it. So the specs' own mocks ($t, $i18n) never reached the
    // components: a component that renders a translated string, or that asks the locale which
    // way to lay itself out, quietly rendered nothing.
    if (options && options.mocks) {
      options.global = options.global ?? {};
      options.global.mocks = {
        ...(options.global.mocks ?? {}),
        ...options.mocks
      };
    }

    // `provide` moved under `global` in v2 as well — and a component that reads its
    // configuration through `inject()` got the DEFAULT value instead, silently: the icon
    // picker's `mode` came back as 'both' whatever the spec provided, and its catalog came
    // back as the full list.
    if (options && options.provide) {
      options.global = options.global ?? {};
      options.global.provide = {
        ...(options.global.provide ?? {}),
        ...options.provide
      };
    }

    const wrapper = (actual.mount as any)(...args);

    // The two names for the same thing: v1 says `destroy`, v2 says `unmount`. The specs use
    // both, so each suite gets the other's name.
    if (wrapper && typeof wrapper.unmount === 'function' && !wrapper.destroy) {
      Object.defineProperty(wrapper, 'destroy', {
        value: wrapper.unmount.bind(wrapper),
        enumerable: false,
        configurable: true,
        writable: true
      });
    }

    return wrapper;
  };

  return { ...actual, mount };
});
