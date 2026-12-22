import { API_VERSION, type FetchLike, GRAPH_BASE } from './config';

export interface ReelContainerInput {
  igUserId: string;
  accessToken: string;
  videoUrl: string;
  caption: string;
}

export type ContainerStatus = 'IN_PROGRESS' | 'FINISHED' | 'PUBLISHED' | 'ERROR' | 'EXPIRED';

export interface InstagramMedia {
  id: string;
  permalink: string;
  mediaProductType: string;
  isAiGenerated: boolean;
}

export interface InstagramClient {
  createReelContainer(input: ReelContainerInput): Promise<string>;
  getContainerStatus(containerId: string, accessToken: string): Promise<ContainerStatus>;
  publish(igUserId: string, containerId: string, accessToken: string): Promise<string>;
  getMedia(mediaId: string, accessToken: string): Promise<InstagramMedia>;
}

interface ApiErrorBody {
  error?: { message?: string; error_user_msg?: string };
  message?: string;
}

async function apiErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    return body.error?.error_user_msg ?? body.error?.message ?? body.message ?? 'request failed';
  } catch {
    return 'request failed';
  }
}

const STATUSES: readonly ContainerStatus[] = [
  'IN_PROGRESS',
  'FINISHED',
  'PUBLISHED',
  'ERROR',
  'EXPIRED',
];

export function createInstagramClient(fetchImpl: FetchLike = fetch): InstagramClient {
  const base = `${GRAPH_BASE}/${API_VERSION}`;

  async function request(
    url: string,
    accessToken: string,
    init: { method?: string; form?: Record<string, string> } = {},
  ): Promise<Record<string, unknown>> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
    };
    let body: string | undefined;
    if (init.form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = new URLSearchParams(init.form).toString();
    }
    const response = await fetchImpl(url, {
      method: init.method ?? 'GET',
      headers,
      body,
    });
    if (!response.ok) {
      throw new Error(`Instagram API ${response.status}: ${await apiErrorMessage(response)}`);
    }
    return (await response.json()) as Record<string, unknown>;
  }

  return {
    async createReelContainer(input) {
      const body = await request(`${base}/${input.igUserId}/media`, input.accessToken, {
        method: 'POST',
        form: {
          media_type: 'REELS',
          video_url: input.videoUrl,
          caption: input.caption,
          is_ai_generated: 'true',
        },
      });
      const id = body.id;
      if (typeof id !== 'string' || !id) {
        throw new Error('Instagram API: create container returned no id');
      }
      return id;
    },

    async getContainerStatus(containerId, accessToken) {
      const body = await request(`${base}/${containerId}?fields=status_code`, accessToken);
      const status = body.status_code;
      if (typeof status !== 'string' || !STATUSES.includes(status as ContainerStatus)) {
        throw new Error(`Instagram API: unknown container status ${String(status)}`);
      }
      return status as ContainerStatus;
    },

    async publish(igUserId, containerId, accessToken) {
      const body = await request(`${base}/${igUserId}/media_publish`, accessToken, {
        method: 'POST',
        form: { creation_id: containerId },
      });
      const id = body.id;
      if (typeof id !== 'string' || !id) {
        throw new Error('Instagram API: publish returned no id');
      }
      return id;
    },

    async getMedia(mediaId, accessToken) {
      const body = await request(
        `${base}/${mediaId}?fields=id,permalink,media_product_type,is_ai_generated`,
        accessToken,
      );
      return {
        id: typeof body.id === 'string' ? body.id : mediaId,
        permalink: typeof body.permalink === 'string' ? body.permalink : '',
        mediaProductType:
          typeof body.media_product_type === 'string' ? body.media_product_type : '',
        isAiGenerated: body.is_ai_generated === true,
      };
    },
  };
}
