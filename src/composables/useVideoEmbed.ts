export interface ParsedVideoEmbed {
  type: 'youtube' | 'vimeo' | 'file' | 'empty';
  embedUrl: string;
  /** The provider's video id (`youtube`/`vimeo`), absent otherwise. */
  id?: string;
}

/**
 * Detects YouTube/Vimeo URLs (watch?v=, youtu.be/, embed/, shorts/, vimeo.com/<id>) and builds their iframe embed
 * URL. Anything else non-empty is a direct file URL rendered via <video controls> (also the fallback for
 * unrecognised URLs: better to attempt playback than show nothing). Shared by every adapter's Video template.
 */
export function parseVideoUrl(url: string | null | undefined): ParsedVideoEmbed {
  const raw = (url ?? '').trim();

  if (!raw) {
    return { type: 'empty', embedUrl: '' };
  }

  const youtubeMatch = raw.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/
  );

  if (youtubeMatch) {
    return { type: 'youtube', id: youtubeMatch[1], embedUrl: `https://www.youtube.com/embed/${youtubeMatch[1]}` };
  }

  const vimeoMatch = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/);

  if (vimeoMatch) {
    return { type: 'vimeo', id: vimeoMatch[1], embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  return { type: 'file', embedUrl: raw };
}
