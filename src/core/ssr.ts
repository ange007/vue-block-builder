export const isBrowser = typeof window !== 'undefined';

export const safeWindow: Window | null = isBrowser ? window : null;

export const safeDocument: Document | null = isBrowser ? document : null;
