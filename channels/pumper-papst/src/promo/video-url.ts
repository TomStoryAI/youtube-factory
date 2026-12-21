const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);

/** Extracts an 11-character YouTube video id from a shorts/watch/youtu.be URL. */
export function extractVideoId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') {
    return segments.length === 1 && ID_RE.test(segments[0]) ? segments[0] : null;
  }
  if (YOUTUBE_HOSTS.has(host)) {
    if (segments.length === 2 && segments[0] === 'shorts' && ID_RE.test(segments[1])) {
      return segments[1];
    }
    if (segments.length === 1 && segments[0] === 'watch') {
      const v = parsed.searchParams.get('v');
      return v && ID_RE.test(v) ? v : null;
    }
  }
  return null;
}
