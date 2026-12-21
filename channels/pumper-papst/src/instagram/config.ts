export const GRAPH_BASE = 'https://graph.instagram.com';
export const API_VERSION = 'v25.0';
export const DEFAULT_REDIRECT_URI = 'http://127.0.0.1:8723/callback';
export const AUTH_SCOPES = [
  'instagram_business_basic',
  'instagram_business_content_publish',
  'instagram_business_manage_insights',
] as const;
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
