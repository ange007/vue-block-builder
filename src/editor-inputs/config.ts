/**
 * The plugin configuration types, in a TypeScript module so the published declarations can carry
 * them (a type declared inside a .vue file is invisible to a declaration build).
 */
import type { BuilderImageBrowseConfig, BuilderImageBrowseFn } from '../composables/useImageBrowser';

/** What the host's `upload` function is given besides the file. */
export interface BuilderImageUploadContext {
  kind: 'image';
  /** Aborted when the field is left or the user picks another file mid-upload. */
  signal: AbortSignal;
}

/** What `upload` resolves with: the URL to store, or an object that carries it. */
export type BuilderImageUploadResult = string | { url: string; alt?: string; width?: number; height?: number };

export type BuilderImageUploadFn = (file: File, ctx: BuilderImageUploadContext) => Promise<BuilderImageUploadResult>;

export interface BuilderImageUploadConfig {
  /**
   * The host's own upload: `(file, ctx) => Promise<{ url } | string>`. Takes precedence over `url`.
   * Use it for a client with refreshing tokens, cookie sessions with CSRF, presigned S3/Cloudinary uploads,
   * size limits. `headers`/`fieldName`/`responseExtractor` belong to the REST path and are not used with it;
   * `urlPrefix` still applies to the returned URL.
   */
  upload?: BuilderImageUploadFn;
  /** REST upload endpoint (the default implementation of `upload`) — optional (browse-only hosts need no upload). */
  url?: string;
  /** Shared by upload AND browse requests. */
  headers?: Record<string, string>;
  fieldName?: string;
  responseExtractor?: (resp: any) => string;
  /** Shared by upload AND browse — prepended to any non-absolute url. */
  urlPrefix?: string;
  /**
   * Browse existing files: a function `(state) => Promise<page | items[]>` (the host pages, searches and
   * lists folders itself), or the REST config object (`{ url, params, serverParams, extractor, ... }`).
   */
  browse?: BuilderImageBrowseConfig | BuilderImageBrowseFn;
}

export interface BuilderIconConfig {
  /** 'inline' | 'modal' | 'both' (default). */
  mode?: 'inline' | 'modal' | 'both';
  /**
   * Full icon-name catalog (e.g. the keys of `bootstrap-icons/font/bootstrap-icons.json`). Replaces the curated
   * subset (`iconList.ts`) and is always searched flat, since curated groups do not apply. Omit for the default.
   */
  catalog?: string[];
}
