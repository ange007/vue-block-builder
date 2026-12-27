/**
 * Curated Bootstrap Icons catalog for the `icon-picker` plugin (BuilderIconPickerPlugin.vue).
 *
 * Icons are bare identifiers (e.g. "lightning-charge-fill"), the same string blocks save under
 * `data.main.icon`; rendering is unchanged (`useIcon.ts#iconClass()` emits `bi bi-<name>`).
 *
 * A hand-picked subset, not exhaustive: the picker search also accepts any name typed by hand.
 */

export interface IconGroup {
  /**
   * i18n KEY, not resolved text: this module-level constant is evaluated once, so translated strings
   * would freeze at the import-time locale. Resolved via `t(group.label)` at render time.
   */
  label: string;
  icons: string[];
}

export const ICON_GROUPS: IconGroup[] = [
  {
    label: 'page-builder.icon-picker.groups.popular',
    icons: [
      'lightning-charge-fill',
      'shield-check',
      'shield-lock-fill',
      'star-fill',
      'heart-fill',
      'check-circle-fill',
      'check2-circle',
      'rocket-takeoff-fill',
      'award-fill',
      'gem',
      'trophy-fill',
      'gift-fill'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.arrows-navigation',
    icons: [
      'arrow-right',
      'arrow-left',
      'arrow-up',
      'arrow-down',
      'arrow-right-circle-fill',
      'arrow-left-circle-fill',
      'arrow-up-right',
      'arrow-down-right',
      'chevron-right',
      'chevron-left',
      'chevron-double-right',
      'compass-fill',
      'geo-alt-fill',
      'signpost-split-fill',
      'map-fill',
      'pin-map-fill'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.communication',
    icons: [
      'envelope-fill',
      'chat-dots-fill',
      'chat-left-text-fill',
      'telephone-fill',
      'headset',
      'megaphone-fill',
      'send-fill',
      'bell-fill',
      'at',
      'share-fill',
      'reply-fill',
      'mailbox'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.business-finance',
    icons: [
      'briefcase-fill',
      'graph-up-arrow',
      'graph-up',
      'bar-chart-fill',
      'pie-chart-fill',
      'currency-dollar',
      'cash-coin',
      'credit-card-fill',
      'wallet2',
      'building-fill',
      'bank',
      'handshake',
      'clipboard-check-fill',
      'calculator-fill'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.security-verification',
    icons: [
      'shield-check',
      'shield-lock-fill',
      'shield-fill-exclamation',
      'lock-fill',
      'unlock-fill',
      'key-fill',
      'fingerprint',
      'eye-fill',
      'eye-slash-fill',
      'patch-check-fill',
      'geo-alt-fill',
      'nfc',
      'qr-code',
      'wifi',
      'broadcast',
      'bluetooth',
      'camera-fill',
      'cursor-fill'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.technology-devices',
    icons: [
      'laptop-fill',
      'phone-fill',
      'tablet-fill',
      'display-fill',
      'cpu-fill',
      'wifi',
      'bluetooth',
      'cloud-fill',
      'cloud-arrow-up-fill',
      'cloud-arrow-down-fill',
      'hdd-fill',
      'server',
      'code-slash',
      'terminal-fill',
      'gear-fill',
      'sliders',
      'toggles',
      'plug-fill',
      'battery-full',
      'camera-video-fill'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.social-people',
    icons: [
      'people-fill',
      'person-fill',
      'person-check-fill',
      'person-badge-fill',
      'person-hearts',
      'person-workspace',
      'emoji-smile-fill',
      'hand-thumbs-up-fill',
      'globe',
      'globe2',
      'instagram',
      'facebook',
      'twitter-x',
      'linkedin',
      'youtube',
      'telegram',
      'whatsapp'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.media-files',
    icons: [
      'play-circle-fill',
      'play-btn-fill',
      'camera-fill',
      'camera-video-fill',
      'image-fill',
      'images',
      'film',
      'music-note-beamed',
      'mic-fill',
      'file-earmark-fill',
      'file-earmark-text-fill',
      'file-earmark-pdf-fill',
      'folder-fill',
      'download',
      'upload',
      'link-45deg',
      'paperclip'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.status-alerts',
    icons: [
      'check-circle-fill',
      'x-circle-fill',
      'exclamation-circle-fill',
      'exclamation-triangle-fill',
      'info-circle-fill',
      'question-circle-fill',
      'dash-circle-fill',
      'plus-circle-fill',
      'check-lg',
      'x-lg',
      'hourglass-split',
      'clock-history',
      'stopwatch-fill',
      'calendar-check-fill'
    ]
  },
  {
    label: 'page-builder.icon-picker.groups.shapes-misc',
    icons: [
      'box-fill',
      'boxes',
      'stack',
      'grid-fill',
      'grid-3x3-gap-fill',
      'palette-fill',
      'brush-fill',
      'magic',
      'puzzle-fill',
      'lightbulb-fill',
      'sun-fill',
      'moon-stars-fill',
      'lightning-charge-fill',
      'flag-fill',
      'bookmark-fill',
      'tag-fill',
      'ticket-perforated-fill',
      'basket-fill',
      'cart-fill',
      'truck',
      'airplane-fill',
      'car-front-fill'
    ]
  }
];

// Some icons intentionally appear in more than one group above (e.g.
// "shield-check" fits both Popular and Security) — dedupe for flat/search use.
export const ALL_ICONS: string[] = Array.from(new Set(ICON_GROUPS.flatMap(g => g.icons)));
