/** Test helper: TikTok's embed page of an account with these public videos. */
export function embedResponse(
  account: string,
  videos: Array<{ id: string; desc?: string; privateItem?: boolean }>,
): Response {
  const state = { source: { data: { [`/embed/@${account}`]: { videoList: videos } } } };
  return new Response(
    `<html><script id="__FRONTITY_CONNECT_STATE__" type="application/json">${JSON.stringify(state)}</script></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html' } },
  );
}
