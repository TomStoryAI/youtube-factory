export function checkMetaVisibility(
  meta: { visibility: string; publishAt?: string },
  options?: { now?: Date; timeZone?: string },
): { iso: string; date: string; time: string; offset: string } | null;
