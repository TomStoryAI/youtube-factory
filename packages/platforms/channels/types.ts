export interface RawChannelConfig {
  slug?: string;
  name?: string;
  handle?: string;
  /** Optional display order (lower first) in channel lists such as the dashboard tabs. */
  order?: number;
  cdpPort?: number;
  youtube?: { channelId?: string; status?: string; [k: string]: unknown };
  instagram?: { account?: string; status?: string; [k: string]: unknown };
  tiktok?: {
    account?: string;
    status?: string;
    cdpPort?: number;
    chromeOf?: string;
    [k: string]: unknown;
  };
  [k: string]: unknown;
}

export interface ChannelCapabilities {
  youtube: boolean;
  youtubeReplies: boolean;
  instagram: boolean;
  tiktok: boolean;
  promo: boolean;
}

export interface ChannelInfo {
  slug: string;
  name: string;
  handle: string;
  /** Absolute project folder. */
  projectRoot: string;
  /** Absolute folder containing channel.json. */
  configDir: string;
  config: RawChannelConfig;
  capabilities: ChannelCapabilities;
}
