// The timers of the automatic save (`autosave` prop). The save itself is runAutosave (save.ts); this
// file decides WHEN to try: shortly after the author stops changing the page, and every so often
// while there is unsaved work. Pure timers, no Vue, so it is tested with fake timers.
import { onBeforeUnmount } from 'vue';
import { currentSeq } from '../../store/history';
import { runAutosave, type AutosaveConfig, type AutosaveOutcome } from './save';

export const AUTOSAVE_DEFAULT_IDLE_MS = 3000;
export const AUTOSAVE_DEFAULT_INTERVAL_MS = 30000;

export interface AutosaveScheduler {
  /** The page changed: (re)start the idle timer. */
  notifyChange(): void;
  /** (Re)read the config and start the interval timer; stops everything when there is no config. */
  start(): void;
  stop(): void;
}

export interface AutosaveSchedulerDeps {
  config(): AutosaveConfig | null | undefined;
  /** One attempt; 'busy' = a save was in the way, so the idle timer is armed again. */
  run(): Promise<AutosaveOutcome | void>;
}

/** A whole number of milliseconds >= 0, else the default. */
function ms(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function createAutosaveScheduler(deps: AutosaveSchedulerDeps): AutosaveScheduler {
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let intervalTimer: ReturnType<typeof setInterval> | null = null;
  let running = false;
  let stopped = true;

  const idleMs = (): number => ms(deps.config()?.onIdleMs, AUTOSAVE_DEFAULT_IDLE_MS);
  const clearIdle = (): void => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const armIdle = (): void => {
    clearIdle();

    if (stopped || !deps.config() || idleMs() <= 0) {
      return;
    }

    idleTimer = setTimeout(() => {
      idleTimer = null;
      void tick();
    }, idleMs());
  };

  async function tick(): Promise<void> {
    // One attempt at a time, whatever fired it.
    if (running || stopped || !deps.config()) {
      return;
    }

    running = true;

    try {
      if ((await deps.run()) === 'busy') {
        armIdle();
      }
    } catch {
      // The handler's failure is the save state's business (runAutosave); a bug here must not kill the timers.
    } finally {
      running = false;
    }
  }

  const stop = (): void => {
    stopped = true;
    clearIdle();

    if (intervalTimer) {
      clearInterval(intervalTimer);
      intervalTimer = null;
    }
  };

  return {
    notifyChange: armIdle,
    stop,
    start() {
      stop();

      if (!deps.config()) {
        return;
      }

      stopped = false;

      const every = ms(deps.config()?.intervalMs, AUTOSAVE_DEFAULT_INTERVAL_MS);

      if (every > 0) {
        intervalTimer = setInterval(() => void tick(), every);
      }
    }
  };
}

/**
 * Wire the automatic save to an editor instance (called from its mounted hook): changes of the
 * current history entry arm the idle timer, the `autosave` prop is watched, the timers stop with
 * the editor. Returns the scheduler.
 */
export function startAutosave(ctx: any): AutosaveScheduler {
  const scheduler = createAutosaveScheduler({
    config: () => ctx.autosave,
    run: () => runAutosave(ctx)
  });

  ctx.$watch(
    () => currentSeq(ctx.pageBuilderStore.history),
    () => scheduler.notifyChange()
  );
  ctx.$watch(
    () => ctx.autosave,
    () => scheduler.start()
  );

  try {
    onBeforeUnmount(() => scheduler.stop());
  } catch {
    // Not inside a component hook (a bare ctx in a test): the caller stops it.
  }

  scheduler.start();

  return scheduler;
}
