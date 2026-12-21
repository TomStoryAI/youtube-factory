import { loadTokenStore } from '../instagram/auth';
import { instagramPaths } from '../instagram/paths';
import { preflightEpisode, publishEpisode } from '../instagram/publish';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const id = args.find((arg) => !arg.startsWith('--'));
  const send = args.includes('--send');
  const allowRepost = args.includes('--allow-repost');

  if (!id) {
    console.error('usage: npm run episode:instagram -- <id> [--send] [--allow-repost]');
    process.exit(1);
  }

  const preflight = preflightEpisode(id, { allowRepost });

  let account = '(not authorized - run npm run instagram:auth)';
  if (preflight.hasToken) {
    try {
      account = `@${loadTokenStore(instagramPaths().tokenFile).username}`;
    } catch {
      account = '(not authorized - run npm run instagram:auth)';
    }
  }
  const cloudflared = preflight.hasCloudflared
    ? 'ok'
    : 'MISSING (install: winget install Cloudflare.cloudflared)';
  const history = preflight.published
    ? `already published ${preflight.published.permalink || preflight.published.mediaId}`
    : preflight.unresolvedIntent
      ? `unresolved publish attempt (container ${preflight.unresolvedIntent.containerId})`
      : 'not published';

  console.log(`episode: ${preflight.episodeId} (${preflight.slug || 'no-slug'})`);
  console.log(`video: ${preflight.finalPath} (${preflight.finalBytes} bytes)`);
  console.log(`account: ${account}`);
  console.log(`caption:\n${preflight.caption}`);
  console.log('AI label: yes (is_ai_generated=true)');
  console.log(`cloudflared: ${cloudflared}`);
  console.log(`history: ${history}`);

  if (!send) {
    console.log('dry run - pass --send to publish');
    return;
  }

  if (!preflight.hasToken) {
    throw new Error('Instagram token missing - run: npm run instagram:auth');
  }
  if (!preflight.hasCloudflared) {
    throw new Error(
      'cloudflared not found on PATH - install it with: winget install Cloudflare.cloudflared',
    );
  }

  const record = await publishEpisode(preflight);
  console.log(`published Reel: ${record.permalink || record.mediaId}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
