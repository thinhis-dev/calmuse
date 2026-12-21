/** Messages the popup sends to the content script in a Facebook tab. */
export type CalmuseMessage = { type: 'logout' };

export type LogoutResult = { ok: true } | { ok: false; reason: string };

export function isCalmuseMessage(value: unknown): value is CalmuseMessage {
  return typeof value === 'object' && value !== null && (value as { type?: unknown }).type === 'logout';
}
