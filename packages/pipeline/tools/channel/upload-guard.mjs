// Guards that stop an upload before a browser opens when the channel, the
// episode's cwd or the platform account do not agree.
import { channelSlugFromCwd, listChannelSlugs } from './config.mjs';

function normalizeAccount(value) {
  return String(value ?? '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase();
}

/**
 * Upload tools read the episode from cwd, so the channel must be the folder
 * containing cwd. `CHANNEL` may repeat it but must not name a different one.
 */
export function resolveUploadChannel({ cwd = process.cwd(), env = process.env } = {}) {
  const fromCwd = channelSlugFromCwd(cwd);
  if (!fromCwd) {
    const valid = listChannelSlugs();
    throw new Error(
      `upload must run inside a channel folder (channels/<slug>), got ${cwd}. ` +
        `Valid channels: ${valid.length ? valid.join(', ') : '(none)'}`,
    );
  }
  const fromEnv = (env.CHANNEL ?? '').trim();
  if (fromEnv && fromEnv !== fromCwd) {
    throw new Error(
      `CHANNEL=${fromEnv} conflicts with channel folder ${fromCwd} containing ${cwd} ` +
        '(episodes are read from cwd)',
    );
  }
  return fromCwd;
}

/** Stops when upload.json names a different YouTube channel than channel.json. */
export function assertYoutubeChannelId({ metaChannelId, channel }) {
  const configured = String(channel?.youtube?.channelId ?? '').trim();
  const fromUpload = String(metaChannelId ?? '').trim();
  if (fromUpload && configured && fromUpload !== configured) {
    throw new Error(
      `upload.json channelId "${fromUpload}" differs from channel.json youtube.channelId ` +
        `"${configured}" for ${channel?.slug ?? 'channel'}`,
    );
  }
  return fromUpload || configured;
}

/** Stops when content/tiktok/config.json and channel.json name different accounts. */
export function assertTiktokConfigAccount({
  configAccount,
  channel,
  configPath = 'content/tiktok/config.json',
}) {
  const fromConfig = normalizeAccount(configAccount);
  const fromChannel = normalizeAccount(channel?.tiktok?.account ?? channel?.handle ?? '');
  if (fromConfig && fromChannel && fromConfig !== fromChannel) {
    throw new Error(
      `${configPath} account "@${fromConfig}" differs from channel.json tiktok.account ` +
        `"@${fromChannel}" for ${channel?.slug ?? 'channel'}`,
    );
  }
}

function isOwnProfileLink(handle) {
  const labels = [handle?.text, handle?.ariaLabel]
    .map((value) => String(value ?? '').trim())
    .filter(Boolean);
  if (
    labels.some(
      (label) =>
        /^(?:(?:mein|dein|my|your)\s+)?(?:profil|profile)$/i.test(label) ||
        /^(?:account|konto)$/i.test(label) ||
        /\b(?:own|eigenes)\s+(?:profil|profile)\b/i.test(label),
    )
  ) {
    return true;
  }
  const dataE2e = String(handle?.dataE2e ?? '').trim();
  return Boolean(
    dataE2e &&
      /(?:^|[-_])(?:(?:my|user|own)[-_]?)?profile(?:[-_](?:icon|link|button|menu))?(?:$|[-_])/i.test(
        dataE2e,
      ),
  );
}

/** Picks the handle of a link clearly marked as the user's own profile. */
export function pickTiktokHandle(handles) {
  const ownProfile = (handles ?? []).find(isOwnProfileLink);
  return ownProfile?.handle ?? '';
}

/**
 * Compares the detected logged-in TikTok handle with the configured account.
 * Throws on a mismatch; warns clearly when the page does not reveal a handle.
 */
export function resolveTiktokAccount({ expected = '', detected = '', warn = console.warn } = {}) {
  const exp = normalizeAccount(expected);
  const det = normalizeAccount(detected);
  if (exp && det && exp !== det) {
    throw new Error(
      `logged-in TikTok account @${det} differs from configured @${exp} — upload aborted`,
    );
  }
  if (!det) {
    warn(
      exp
        ? `[warn] could not detect the logged-in TikTok account on the page; cannot verify it matches @${exp}`
        : '[warn] could not detect the logged-in TikTok account on the page',
    );
  }
  return exp || det;
}
