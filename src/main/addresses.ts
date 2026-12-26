/** Same scheme, host and port. */
export function isAddressOf(url: string, origin: string | null): boolean {
  if (!origin) return false;
  try { return new URL(url).origin === origin; } catch { return false; }
}

/** Links that may be handed to the user's browser; never a file or a program. */
export function opensInBrowser(url: string): boolean {
  try { return ['http:', 'https:', 'mailto:'].includes(new URL(url).protocol); } catch { return false; }
}
