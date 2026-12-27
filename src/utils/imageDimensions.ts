export interface ImageSize {
  width: number;
  height: number;
}

// Sizes the host's upload or listing reported with the URL: no need to download the picture to learn them.
const reported = new Map<string, ImageSize>();

/** Remember the size an upload / browse result carried for `url` (used by `measureImage`). */
export function rememberImageSize(url: string, size: { width?: number; height?: number } | undefined): void {
  if (url && size && size.width && size.height && size.width > 0 && size.height > 0) {
    reported.set(url, { width: size.width, height: size.height });
  }
}

/** The natural size of the picture at `url`: what the host reported, else read from the browser's own decode. */
export function measureImage(url: string): Promise<ImageSize | null> {
  const known = reported.get(url);

  if (known) {
    return Promise.resolve(known);
  }

  if (!url || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise(resolve => {
    const img = new Image();

    img.onload = () =>
      resolve(
        img.naturalWidth > 0 && img.naturalHeight > 0 ? { width: img.naturalWidth, height: img.naturalHeight } : null
      );
    img.onerror = () => resolve(null);
    img.src = url;
  });
}
