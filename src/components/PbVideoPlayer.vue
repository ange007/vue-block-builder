<template>
  <div class="pb-video__frame" :style="{ aspectRatio: aspect }">
    <video
      v-if="embed.type === 'file'"
      :src="safeUrl(embed.embedUrl, 'src')"
      :poster="safeUrl(poster, 'src')"
      :aria-label="title || undefined"
      preload="metadata"
      controls
    ></video>
    <iframe
      v-else-if="playing"
      :src="playerUrl"
      :title="title || t('page-builder.elements.video.title')"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
    <pb-embed-notice v-else-if="activated" :message="t(`page-builder.embed.notice.${embed.type}`)" @load="onLoad" />
    <button v-else type="button" class="pb-video__play" :aria-label="playLabel" @click="onPlay">
      <img v-if="posterUrl" class="pb-video__poster" :src="posterUrl" alt="" loading="lazy" decoding="async" />
      <span class="pb-video__icon" aria-hidden="true"></span>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref, type PropType } from 'vue';
import { safeUrl } from '../core/sanitize';
import { useEmbedConsent } from '../composables/useEmbedConsent';
import { usePageBuilderI18n } from '../composables/usePageBuilderI18n';
import type { ParsedVideoEmbed } from '../composables/useVideoEmbed';
import PbEmbedNotice from './PbEmbedNotice.vue';

/**
 * A video without third-party traffic until it is played. A YouTube/Vimeo video is a poster and a real button; the
 * iframe (YouTube through youtube-nocookie.com, autoplay) is created on click, after the host's `consent` allows it.
 * A file video is a native <video> that only preloads metadata. The box keeps its aspect ratio throughout.
 */
export default defineComponent({
  name: 'PbVideoPlayer',
  components: { PbEmbedNotice },
  props: {
    embed: { type: Object as PropType<ParsedVideoEmbed>, required: true },
    /** CSS aspect-ratio value, e.g. `16 / 9`. */
    aspect: { type: String, default: '16 / 9' },
    /** The author's poster image; wins over the YouTube thumbnail. */
    poster: { type: String, default: '' },
    /** The author's title of the video, used in the button name and the iframe title. */
    title: { type: String, default: '' }
  },
  setup(props) {
    const { t } = usePageBuilderI18n();
    const gate = useEmbedConsent('media');
    const activated = ref(false);

    const playing = computed(() => activated.value && gate.isAllowed());

    // The YouTube thumbnail is a request to a third party, so it is only drawn when media may load; the author's
    // poster (the host's own picture) and the neutral black box are always fine. Vimeo has no id-derived thumbnail.
    const posterUrl = computed(() => {
      const own = safeUrl(props.poster, 'src');

      if (own) {
        return own;
      }

      return props.embed.type === 'youtube' && props.embed.id && gate.isAllowed()
        ? `https://i.ytimg.com/vi/${props.embed.id}/hqdefault.jpg`
        : undefined;
    });

    const playerUrl = computed(() => {
      const { type, id } = props.embed;

      return type === 'youtube'
        ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`
        : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`;
    });

    const playLabel = computed(
      () => `${t('page-builder.elements.video.play')}: ${props.title || t('page-builder.elements.video.title')}`
    );

    function onPlay(): void {
      activated.value = true;

      if (!gate.isAllowed()) {
        gate.request();
      }
    }

    return { t, activated, playing, posterUrl, playerUrl, playLabel, safeUrl, onPlay, onLoad: gate.grant };
  }
});
</script>

<style scoped>
.pb-video__frame {
  position: relative;
  width: 100%;
  background-color: #000;
  border-radius: var(--pb-radius-sm, 0.25rem);
  overflow: hidden;
}
.pb-video__frame iframe,
.pb-video__frame video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}
.pb-video__frame :deep(.pb-embed-notice) {
  position: absolute;
  inset: 0;
  height: 100%;
}
.pb-video__play {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 0;
}
.pb-video__poster {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.pb-video__icon {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 4rem;
  height: 4rem;
  margin: -2rem 0 0 -2rem;
  background: rgba(0, 0, 0, 0.7);
  border-radius: 50%;
}
.pb-video__icon::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  margin: -0.8rem 0 0 -0.55rem;
  border-style: solid;
  border-width: 0.8rem 0 0.8rem 1.4rem;
  border-color: transparent transparent transparent #fff;
}
.pb-video__play:focus-visible .pb-video__icon {
  outline: 3px solid #fff;
  outline-offset: 2px;
}
</style>
