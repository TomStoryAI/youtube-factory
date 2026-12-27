/** Studio shows Shorts as youtube.com/shorts/<id> and every other video as youtu.be/<id>. */
const LINK =
  /https:\/\/(?:(?:www\.)?youtube\.com\/(shorts)\/|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/;

/** The video behind the first link in a text, or null. */
export function videoFromText(text) {
  const match = LINK.exec(text ?? '');
  if (!match) return null;
  const [, short, id] = match;
  return {
    id,
    url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
  };
}
