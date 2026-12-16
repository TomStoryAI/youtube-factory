export interface YouTubeStats {
  channel: { id: string; title: string; subscribers: number; views: number; videos: number };
  videos: Array<{
    videoId: string;
    title: string;
    publishedAt: string;
    views: number;
    likes: number;
    comments: number;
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
  promo: string | null;
}

export interface DashboardData {
  generatedAt: string;
  cached: boolean;
  youtube: YouTubeStats | null;
  instagram: InstagramStats | null;
  promo: PromoStats | null;
  errors: DashboardErrors;
}
