import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { promoPaths } from './paths';

export const promoConfigSchema = z.object({
  humanId: z.string().min(1),
  ownChannelId: z.string().min(1),
  queries: z.array(z.string().min(1)).min(1),
  lookbackDays: z.number().int().positive(),
  minViews: z.number().int().nonnegative(),
  blocklistChannels: z.array(z.string()),
  blocklistVideos: z.array(z.string()),
  maxCommentsPerDay: z.number().int().nonnegative(),
  minMinutesBetweenPosts: z.number().int().nonnegative(),
  requireApproval: z.boolean(),
  bannedPhrases: z.array(z.string().min(1)),
  maxLength: z.number().int().positive(),
});

export type PromoConfig = z.infer<typeof promoConfigSchema>;

export function parseConfig(data: unknown): PromoConfig {
  const result = promoConfigSchema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`invalid promo config: ${issues}`);
  }
  return result.data;
}

export function loadConfig(path = promoPaths().config): PromoConfig {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  return parseConfig(raw);
}
