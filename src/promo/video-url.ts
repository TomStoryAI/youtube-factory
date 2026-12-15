const VIDEO_ID_RE = /(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

/** Extracts an 11-character YouTube video id from a shorts/watch/youtu.be URL. */
export function extractVideoId(url: string): string | null {
  const match = VIDEO_ID_RE.exec(url);
  return match ? match[1] : null;
}
