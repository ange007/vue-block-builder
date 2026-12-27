import { ref, onMounted, onBeforeUnmount } from 'vue';

export function formatTimeAgo(ts: number, t: (key: string, params?: Record<string, any>) => string): string {
  const sec = Math.floor((Date.now() - ts) / 1000);

  if (sec < 60) {
    return t('page-builder.history.time-just-now');
  }

  if (sec < 3600) {
    return t('page-builder.history.time-minutes-ago', { m: Math.floor(sec / 60) });
  }

  const d = new Date(ts);

  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export function useNow(intervalMs = 30_000) {
  const now = ref(Date.now());
  let id: ReturnType<typeof setInterval> | null = null;

  onMounted(() => {
    id = setInterval(() => {
      now.value = Date.now();
    }, intervalMs);
  });
  onBeforeUnmount(() => {
    if (id !== null) {
      clearInterval(id);
    }
  });

  return { now };
}
