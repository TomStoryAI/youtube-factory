/**
 * Redacts credential-shaped substrings from error messages and logs.
 * Covers the token formats used by the platforms this repo talks to:
 * Google API keys (`AIza…`), Google OAuth (`ya29.`, `1//`, `GOCSPX-`), Meta/Instagram (`EAA…`),
 * bearer headers and `access_token`/`refresh_token` query/form values.
 */
const TOKEN_PATTERNS: RegExp[] = [
  /EAA[A-Za-z0-9_\-|]+/g,
  /ya29\.[A-Za-z0-9._-]+/g,
  /GOCSPX-[A-Za-z0-9_-]+/g,
  /1\/\/[A-Za-z0-9._-]+/g,
  /(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi,
  /\b((?:access_token|refresh_token|id_token|client_secret)=)[^&\s"']+/gi,
];

export function redactSecrets(text: string): string {
  let out = text.replace(/AIza[A-Za-z0-9_-]+/g, '[redacted]');
  out = out.replace(TOKEN_PATTERNS[4], '$1[redacted]');
  out = out.replace(TOKEN_PATTERNS[5], '$1[redacted]');
  for (let i = 0; i < 4; i += 1) out = out.replace(TOKEN_PATTERNS[i], '[redacted]');
  return out;
}
