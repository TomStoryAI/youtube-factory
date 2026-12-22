import { extractVideoId } from './video-url';

export type Verdict =
  | { kind: 'pending' }
  | { kind: 'approve' }
  | { kind: 'edit'; text: string }
  | { kind: 'reject'; reason: string };

export interface QueueEntry {
  id: string;
  targetUrl: string;
  videoId: string;
  title: string;
  text: string;
  verdict: Verdict;
  status: 'pending' | 'posted' | 'recorded';
  commentId?: string;
}

export function parseVerdict(raw: string): Verdict {
  const value = raw.trim();
  if (value === '' || value === 'pending') return { kind: 'pending' };
  if (value === 'approve') return { kind: 'approve' };
  if (value.startsWith('edit:')) {
    const text = value.slice('edit:'.length).trim();
    if (!text) throw new Error('edit needs text');
    return { kind: 'edit', text };
  }
  if (value.startsWith('reject:')) {
    const reason = value.slice('reject:'.length).trim();
    if (!reason) throw new Error('reject needs reason');
    return { kind: 'reject', reason };
  }
  throw new Error(`invalid verdict: ${value}`);
}

export function formatVerdict(verdict: Verdict): string {
  switch (verdict.kind) {
    case 'pending':
      return '';
    case 'approve':
      return 'approve';
    case 'edit':
      return `edit: ${verdict.text}`;
    case 'reject':
      return `reject: ${verdict.reason}`;
  }
}

function parseStatus(
  raw: string,
  id: string,
): { status: QueueEntry['status']; commentId?: string } {
  const value = raw.trim();
  if (value === 'pending') return { status: 'pending' };
  if (value === 'recorded') return { status: 'recorded' };
  if (value.startsWith('posted:')) {
    const commentId = value.slice('posted:'.length).trim();
    if (!commentId) throw new Error(`queue entry ${id}: posted status needs a comment id`);
    return { status: 'posted', commentId };
  }
  throw new Error(`queue entry ${id}: invalid status "${value}"`);
}

export function parseQueue(md: string): QueueEntry[] {
  const entries: QueueEntry[] = [];
  const seen = new Set<string>();
  let current: { id: string; fields: Map<string, string> } | null = null;

  const flush = () => {
    if (!current) return;
    const { id, fields } = current;
    if (seen.has(id)) throw new Error(`queue entry ${id}: duplicate id`);
    seen.add(id);
    for (const key of ['target', 'title', 'text', 'verdict', 'status']) {
      if (!fields.has(key)) throw new Error(`queue entry ${id}: missing field "${key}"`);
    }
    const targetUrl = fields.get('target')!.trim();
    const videoId = extractVideoId(targetUrl);
    if (!videoId) throw new Error(`queue entry ${id}: invalid target URL "${targetUrl}"`);
    let verdict: Verdict;
    try {
      verdict = parseVerdict(fields.get('verdict')!);
    } catch (error) {
      throw new Error(
        `queue entry ${id}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    const status = parseStatus(fields.get('status')!, id);
    entries.push({
      id,
      targetUrl,
      videoId,
      title: fields.get('title')!.trim(),
      text: fields.get('text')!.trim(),
      verdict,
      status: status.status,
      ...(status.commentId ? { commentId: status.commentId } : {}),
    });
  };

  const allowedFields = new Set(['target', 'title', 'text', 'verdict', 'status']);
  for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
    if (line.trim() === '') continue;
    if (line.startsWith('## ')) {
      const id = line.slice(3).trim();
      if (!id) throw new Error(`queue: malformed entry heading "${line}"`);
      flush();
      current = { id, fields: new Map() };
      continue;
    }
    if (line.startsWith('#')) {
      if (!current && /^# [^#]/.test(line)) continue;
      throw new Error(`queue: malformed entry heading "${line}"`);
    }
    if (!current) {
      throw new Error(`queue: unexpected line before first entry: ${line}`);
    }
    const field = /^-\s+([A-Za-z]+):\s?(.*)$/.exec(line);
    if (!field) {
      throw new Error(`queue entry ${current.id}: unrecognized line "${line}"`);
    }
    const key = field[1].toLowerCase();
    if (!allowedFields.has(key)) {
      throw new Error(`queue entry ${current.id}: unknown field "${key}"`);
    }
    if (current.fields.has(key)) {
      throw new Error(`queue entry ${current.id}: duplicate field "${key}"`);
    }
    current.fields.set(key, field[2]);
  }
  flush();
  return entries;
}

export function renderQueue(entries: QueueEntry[]): string {
  const blocks = entries.map((entry) => {
    const status = entry.status === 'posted' ? `posted: ${entry.commentId ?? ''}` : entry.status;
    return [
      `## ${entry.id}`,
      `- target: ${entry.targetUrl}`,
      `- title: ${entry.title}`,
      `- text: ${entry.text}`,
      `- verdict: ${formatVerdict(entry.verdict)}`,
      `- status: ${status}`,
    ].join('\n');
  });
  return `# Promo Queue\n\n${blocks.join('\n\n')}${blocks.length > 0 ? '\n' : ''}`;
}
