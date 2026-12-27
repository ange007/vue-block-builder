<template>
  <pb-element :id="id" :element="element">
    <div :class="['pb-video', ...readClasses()]" :style="readStyles()">
      <pb-video-player
        v-if="embed.type !== 'empty'"
        :embed="embed"
        :aspect="aspect"
        :poster="poster"
        :title="videoTitle"
      />
      <div v-else-if="editorMode" class="pb-img-placeholder">
        <span class="pb-video__placeholder-text">{{ t('page-builder.elements.video.empty') }}</span>
      </div>
    </div>
  </pb-element>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useBlock, blockProps } from '../../../composables/useBlock';
import { parseVideoUrl } from '../../../composables/useVideoEmbed';
import { useEditorMode } from '../../../composables/useEditorMode';
import { usePageBuilderI18n } from '../../../composables/usePageBuilderI18n';
import PbVideoPlayer from '../../../components/PbVideoPlayer.vue';

const ASPECTS: Record<string, string> = { '16x9': '16 / 9', '4x3': '4 / 3', '1x1': '1 / 1' };

export default defineComponent({
  name: 'PbVideoBootstrap',
  components: { PbVideoPlayer },
  props: blockProps,
  setup(props) {
    const block = useBlock(props);
    const embed = computed(() => parseVideoUrl(block.getData('main.url', '')));
    const aspect = computed(() => ASPECTS[block.getData('main.ratio', '16x9')] ?? ASPECTS['16x9']);
    const poster = computed(() => block.getData('main.poster', '') || '');
    const videoTitle = computed(() => block.getData('main.title', '') || '');

    // The hint is for the author: a visitor gets nothing where a video was not set.
    const editorMode = useEditorMode();
    const { t } = usePageBuilderI18n();

    return { ...block, embed, aspect, poster, videoTitle, editorMode, t };
  }
});
</script>

<style scoped>
.pb-video__placeholder-text {
  font-size: 0.85rem;
}
</style>
