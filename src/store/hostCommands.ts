// Commands a host registers (`commands` prop of the editor). The palette, toolbar and keyboard handler
// all read and run them through the store, so they share one availability rule and one place that
// reports a failing command.
// Keep under 500 lines and every function under 80 (src/__tests__/size).

export interface HostCommand {
  /** Unique id; a later command with an id already taken is ignored. */
  id: string;
  label: string;
  /** Icon name of the UI adapter (the toolbar button and the palette row). */
  icon?: string;
  /** `Mod+Shift+L`: Mod = Ctrl (Cmd on a Mac); also Alt, Shift and one key. */
  shortcut?: string;
  /** Runs the command; may return a promise. `ctx` is `HostCommandContext`. */
  run: (ctx: HostCommandContext) => unknown;
  /** The command is offered only while this returns true (default: always). */
  when?: (ctx: HostCommandContext) => boolean;
  /** Also show a button in the toolbar. */
  toolbar?: boolean;
}

/** What `run` and `when` receive: the editor API and the state a command decides on. */
export interface HostCommandContext {
  editor: Record<string, (...args: any[]) => any>;
  selectedId: string | null;
  selected: Record<string, unknown> | null;
  isDirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  [key: string]: unknown;
}

/** How the editor connects its commands to the store. All three are read lazily. */
export interface HostCommandBinding {
  commands: () => unknown;
  context: () => HostCommandContext;
  report: (error: { code: string; message: string; source: string; commandId?: string; error?: unknown }) => void;
}

const bindings = new WeakMap<WeakKey, HostCommandBinding>();

interface ParsedShortcut {
  mod: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

/** `Mod+Shift+L` -> its parts; null when it has no key. */
export function parseShortcut(shortcut: string): ParsedShortcut | null {
  const parsed: ParsedShortcut = { mod: false, alt: false, shift: false, key: '' };

  for (const part of String(shortcut)
    .split('+')
    .map(p => p.trim().toLowerCase())
    .filter(Boolean)) {
    if (part === 'mod' || part === 'ctrl' || part === 'cmd' || part === 'meta') {
      parsed.mod = true;
    } else if (part === 'alt' || part === 'option') {
      parsed.alt = true;
    } else if (part === 'shift') {
      parsed.shift = true;
    } else {
      parsed.key = part === 'plus' ? '+' : part;
    }
  }

  return parsed.key ? parsed : null;
}

/** Does this key event press exactly this shortcut? */
export function matchesShortcut(e: KeyboardEvent, shortcut: string): boolean {
  const parsed = parseShortcut(shortcut);

  return (
    !!parsed &&
    (e.ctrlKey || e.metaKey) === parsed.mod &&
    e.altKey === parsed.alt &&
    e.shiftKey === parsed.shift &&
    String(e.key).toLowerCase() === parsed.key
  );
}

/** The valid commands of a list, in order; invalid and duplicate ones are reported and dropped. */
export function normalizeCommands(list: unknown, report: HostCommandBinding['report']): HostCommand[] {
  const commands: HostCommand[] = [];
  const seen = new Set<string>();

  for (const raw of Array.isArray(list) ? list : []) {
    const problem =
      !raw ||
      typeof raw.id !== 'string' ||
      raw.id === '' ||
      typeof raw.label !== 'string' ||
      typeof raw.run !== 'function'
        ? 'A command needs a string id, a string label and a run() function.'
        : seen.has(raw.id)
          ? `The command id "${raw.id}" is used twice.`
          : null;

    if (problem) {
      report({ code: 'invalid-command', message: problem, source: 'commands', commandId: raw?.id });
    } else {
      seen.add(raw.id);
      commands.push(raw as HostCommand);
    }
  }

  return commands;
}

/** Is the command offered right now? A throwing `when` hides it and is reported. */
function isOffered(command: HostCommand, binding: HostCommandBinding): boolean {
  if (typeof command.when !== 'function') {
    return true;
  }

  try {
    return !!command.when(binding.context());
  } catch (error) {
    binding.report({
      code: 'command-error',
      message: `when() of command "${command.id}" threw.`,
      source: 'commands',
      commandId: command.id,
      error
    });

    return false;
  }
}

/** Run a command; a throw (or a rejected promise) is reported, never lets go of the editor. */
function execute(command: HostCommand, binding: HostCommandBinding): void {
  const fail = (error: unknown): void =>
    binding.report({
      code: 'command-error',
      message: `Command "${command.id}" failed: ${error instanceof Error ? error.message : String(error)}`,
      source: 'commands',
      commandId: command.id,
      error
    });

  try {
    const result = command.run(binding.context()) as any;

    if (result && typeof result.then === 'function') {
      result.then(undefined, fail);
    }
  } catch (error) {
    fail(error);
  }
}

export const hostCommandActions = {
  bindHostCommands(binding: HostCommandBinding): void {
    bindings.set(this, binding);
  },

  unbindHostCommands(): void {
    bindings.delete(this);
  },

  /** The commands on offer now (`when` applied), in registration order. */
  availableHostCommands(): HostCommand[] {
    const binding = bindings.get(this);

    if (!binding) {
      return [];
    }

    return normalizeCommands(binding.commands(), () => undefined).filter(command => isOffered(command, binding));
  },

  /** Run the command with this id when it is on offer; true when it ran. */
  runHostCommand(id: string): boolean {
    const binding = bindings.get(this);
    const command = this.availableHostCommands().find((c: HostCommand) => c.id === id);

    if (!binding || !command) {
      return false;
    }

    execute(command, binding);

    return true;
  },

  /** Run the offered command whose shortcut this key event presses; true when one ran. */
  runHostShortcut(e: KeyboardEvent): boolean {
    const command = this.availableHostCommands().find(
      (c: HostCommand) => !!c.shortcut && matchesShortcut(e, c.shortcut)
    );

    return !!command && this.runHostCommand(command.id);
  },

  /** The commands handed to the editor, checked: problems are reported once. */
  reportHostCommandProblems(): void {
    const binding = bindings.get(this);

    if (binding) {
      normalizeCommands(binding.commands(), binding.report);
    }
  }
};
