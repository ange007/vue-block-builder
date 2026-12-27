import { describe, test, expect, vi } from 'vitest';
import { formatTimeAgo } from '../../../composables/useTimeAgo';

const t = (key: string, params?: Record<string, any>): string => {
  if (key === 'page-builder.history.time-just-now') {
    return 'just now';
  }

  if (key === 'page-builder.history.time-minutes-ago') {
    return `${params?.m}m ago`;
  }

  return key;
};

describe('formatTimeAgo', () => {
  test('returns just-now for timestamps less than 60s ago', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-01T12:00:00Z'));
    const ts = new Date('2026-05-01T11:59:30Z').getTime();

    expect(formatTimeAgo(ts, t)).toBe('just now');
    vi.useRealTimers();
  });

  test('returns minutes for timestamps 60-3599s ago', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-01T12:00:00Z'));
    const ts = new Date('2026-05-01T11:55:00Z').getTime();

    expect(formatTimeAgo(ts, t)).toBe('5m ago');
    vi.useRealTimers();
  });

  test('passes correct m param for 17 minutes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-01T12:00:00Z'));
    const ts = new Date('2026-05-01T11:43:00Z').getTime();

    expect(formatTimeAgo(ts, t)).toBe('17m ago');
    vi.useRealTimers();
  });

  test('returns HH:MM:SS for timestamps 3600s+ ago', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-01T14:00:00Z'));
    const ts = new Date('2026-05-01T10:30:45Z').getTime();
    const result = formatTimeAgo(ts, t);

    expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    vi.useRealTimers();
  });
});
