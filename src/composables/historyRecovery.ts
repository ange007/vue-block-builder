import type { HistorySnapshot, DraftSnapshot } from './useHistoryStorage';

/**
 * Whether the editor may offer to restore what localStorage holds for this page: only unsaved work
 * (differs from the loaded copy and, given `serverUpdatedAt`, is newer than it). Restoring anything else
 * would overwrite the server copy, including edits made from another device.
 */

/** A browser clock a few minutes behind the server must not make a real draft look stale. */
export const CLOCK_SKEW_MS = 5 * 60 * 1000;

/** Date | ISO string | epoch (ms, or seconds when small) -> epoch ms; null when not a time. */
export function toMillis(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  let ms: number;

  if (value instanceof Date) {
    ms = value.getTime();
  } else if (typeof value === 'number') {
    ms = value < 1e11 ? value * 1000 : value;
  } else if (typeof value === 'string') {
    ms = /^\d+$/.test(value.trim()) ? (toMillis(Number(value)) ?? NaN) : Date.parse(value);
  } else {
    return null;
  }

  return Number.isFinite(ms) ? ms : null;
}

export type TStoredKind = 'history' | 'draft';

export interface IRecoveryDecision {
  /** What to show the user, or null for nothing. */
  offer: TStoredKind | null;
  /** Stored items to delete now (identical to the loaded copy, or older than it). */
  discard: TStoredKind[];
}

type TVerdict = 'offer' | 'same' | 'stale';

export function decideRecovery(input: {
  history: HistorySnapshot | null;
  draft: DraftSnapshot | null;
  /** The page as just loaded from the host: builder.toArray() */
  current: unknown;
  serverUpdatedAt?: unknown;
}): IRecoveryDecision {
  const server = toMillis(input.serverUpdatedAt);
  const currentJson = JSON.stringify(input.current);

  const judge = (schema: unknown, ts: number): TVerdict => {
    if (JSON.stringify(schema) === currentJson) {
      return 'same';
    }

    if (server !== null && ts + CLOCK_SKEW_MS < server) {
      return 'stale';
    }

    return 'offer';
  };

  const verdicts: Partial<Record<TStoredKind, TVerdict>> = {};
  const { history, draft } = input;

  if (history && history.entries.length > 0) {
    const entry = history.entries[history.currentIndex] ?? history.entries[history.entries.length - 1];
    const newest = Math.max(...history.entries.map(e => e.ts));

    verdicts.history = judge(entry.schema, newest);
  }

  if (draft) {
    verdicts.draft = judge(draft.schema, draft.ts);
  }

  const offer: TStoredKind | null =
    verdicts.history === 'offer' ? 'history' : verdicts.draft === 'offer' ? 'draft' : null;
  const discard = (Object.keys(verdicts) as TStoredKind[]).filter(kind => verdicts[kind] !== 'offer');

  return { offer, discard };
}
