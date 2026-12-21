const PREFIX = '[calmuse]';

/** Console output with a fixed prefix, so Calmuse messages are easy to filter in DevTools. */
export const log = {
  debug: (...args: unknown[]) => console.debug(PREFIX, ...args),
  info: (...args: unknown[]) => console.info(PREFIX, ...args),
  warn: (...args: unknown[]) => console.warn(PREFIX, ...args),
};
