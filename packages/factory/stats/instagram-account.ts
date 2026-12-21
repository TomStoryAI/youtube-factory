/**
 * Picks the assigned Instagram account matching `expectedUsername` (a token can
 * cover several accounts, e.g. every channel in the same business portfolio).
 */
export function selectAssignedInstagramAccount<T extends { id?: string; username?: string }>(
  accounts: T[] | undefined,
  expectedUsername?: string,
): T | undefined {
  const list = accounts ?? [];
  const wanted = (expectedUsername ?? '').trim().replace(/^@/, '').toLowerCase();
  if (!wanted) return list[0];
  return list.find((account) => (account.username ?? '').trim().toLowerCase() === wanted);
}

/**
 * Resolves the Instagram account for a channel or throws a descriptive error
 * listing the accounts the token is actually assigned to.
 */
export function pickAssignedInstagramAccount<T extends { id?: string; username?: string }>(
  accounts: T[] | undefined,
  accountUsername: string | undefined,
): T & { id: string } {
  const account = selectAssignedInstagramAccount(accounts, accountUsername);
  if (account?.id) return account as T & { id: string };
  const wanted = (accountUsername ?? '').trim().replace(/^@/, '');
  if (wanted) {
    const names = (accounts ?? [])
      .map((item) => item.username)
      .filter((name): name is string => Boolean(name))
      .map((name) => `@${name}`)
      .join(', ');
    throw new Error(
      `Instagram API: @${wanted} is not assigned to the token (assigned: ${names || 'none'})`,
    );
  }
  throw new Error('Instagram API: no Instagram account assigned to the token');
}
