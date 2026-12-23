const PREFIX = '[calmuse]';
/** How many different messages are kept for a problem report. */
const MAX_EVENTS = 20;

const events = new Map<string, number>();

function describe(value: unknown): string {
  return value instanceof Error ? `${value.name}: ${value.message}` : String(value);
}

/**
 * Remembers a message for the problem report. It stays in this page's memory only.
 * Quoted parts can hold text from the page, so they are left out.
 */
export function remember(...args: unknown[]): void {
  const message = args.map(describe).join(' ').replace(/"[^"]*"/g, '"…"').slice(0, 300);
  const count = (events.get(message) ?? 0) + 1;
  // Deleting first moves a repeated message to the end, so the oldest one is dropped.
  events.delete(message);
  events.set(message, count);
  if (events.size > MAX_EVENTS) events.delete(events.keys().next().value!);
}

/** Recent problems, oldest first, such as "slow feed scan (3 times)". */
export function recentEvents(): string[] {
  return [...events].map(([message, count]) => (count > 1 ? `${message} (${count} times)` : message));
}

/** Console output with a fixed prefix, so Calmuse messages are easy to filter in DevTools. */
export const log = {
  debug: (...args: unknown[]) => console.debug(PREFIX, ...args),
  info: (...args: unknown[]) => console.info(PREFIX, ...args),
  warn: (...args: unknown[]) => {
    remember(...args);
    console.warn(PREFIX, ...args);
  },
};
