export interface YouTubeStats {
  channel: { id: string; title: string; subscribers: number; views: number; videos: number };
  videos: Array<{
    videoId: string;
    title: string;
    publishedAt: string;
    views: number;
    likes: number;
    comments: number;
    /** False for private, scheduled and unlisted videos. */
    isPublic?: boolean;
  }>;
  warnings: string[];
}

export interface InstagramStats {
  profile: {
    username: string;
    followers: number;
    following: number;
    posts: number;
    biography: string;
    profilePictureUrl: string | null;
  };
  reels: Array<{
    id: string;
    permalink: string;
    caption: string;
    publishedAt: string;
    thumbnailUrl: string | null;
    likes: number;
    comments: number;
    views: number | null;
    reach: number | null;
    saved: number | null;
    shares: number | null;
    interactions: number | null;
  }>;
  warnings: string[];
}

export interface TikTokVideoStats {
  videoId: string;
  episodeId: string | null;
  permalink: string;
  caption: string;
  publishedAt: string | null;
  thumbnailUrl: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
}

export interface TikTokStats {
  profile: {
    username: string;
    nickname: string;
    followers: number;
    following: number;
    likes: number;
    videos: number;
    biography: string;
    avatarUrl: string | null;
  };
  videos: TikTokVideoStats[];
  warnings: string[];
}

export type CommentPlatform = 'youtube' | 'instagram' | 'tiktok';

export interface OpenComment {
  id: string;
  platform: CommentPlatform;
  author: string;
  text: string;
  publishedAt: string;
  likeCount: number;
  videoTitle: string;
  videoUrl: string;
  commentUrl: string;
  /** TikTok aweme id (the video the comment belongs to). */
  videoId?: string;
  /** TikTok top-level comment id when this comment is itself a reply. */
  parentId?: string;
  /** Author and text of the parent comment, used to locate the reply thread in TikTok Studio. */
  parentAuthor?: string;
  parentText?: string;
}

export interface CommentsPlatformStats {
  comments: OpenComment[];
  warning: string | null;
}

export interface CommentsStats {
  youtube: CommentsPlatformStats;
  instagram: CommentsPlatformStats;
  tiktok: CommentsPlatformStats;
}

export interface PromoCommentStats {
  commentId: string;
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  text: string;
  likes: number;
  replies: number;
  live: boolean;
}

export interface PromoStats {
  comments: PromoCommentStats[];
  warnings: string[];
}

export interface DashboardErrors {
  youtube: string | null;
  instagram: string | null;
  tiktok: string | null;
  comments: string | null;
  promo: string | null;
}

export interface DashboardData {
  generatedAt: string;
  cached: boolean;
  youtube: YouTubeStats | null;
  instagram: InstagramStats | null;
  tiktok: TikTokStats | null;
  comments: CommentsStats | null;
  promo: PromoStats | null;
  errors: DashboardErrors;
}
