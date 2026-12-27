/**
 * Canvas width per preview device, in px; null = the full available width (desktop). The canvas
 * frame sizes itself by it and the status bar reports it, so both show the same number.
 */
export const DEVICE_PREVIEW_WIDTHS: Record<string, number | null> = { desktop: null, tablet: 768, mobile: 375 };
