/** How often the fallback checks the URL when the Navigation API is missing. */
export const POLL_MS = 500;

interface NavigationLike {
  addEventListener(type: 'currententrychange', listener: () => void): void;
  removeEventListener(type: 'currententrychange', listener: () => void): void;
}

/**
 * Calls back with the new URL after every single-page navigation. Content scripts
 * run in an isolated world and cannot see the page's history.pushState calls, but
 * the Navigation API reports them; without it, a cheap URL check runs every 500 ms.
 * Back/forward (popstate) is covered by both paths.
 */
export function watchRoute(onChange: (url: URL) => void, win: Window = window): () => void {
  let last = win.location.href;
  const check = () => {
    const href = win.location.href;
    if (href === last) return;
    last = href;
    onChange(new URL(href));
  };
  const navigation = (win as Window & { navigation?: NavigationLike }).navigation;
  win.addEventListener('popstate', check);
  if (navigation) {
    navigation.addEventListener('currententrychange', check);
    return () => {
      win.removeEventListener('popstate', check);
      navigation.removeEventListener('currententrychange', check);
    };
  }
  const timer = win.setInterval(check, POLL_MS);
  return () => {
    win.removeEventListener('popstate', check);
    win.clearInterval(timer);
  };
}
