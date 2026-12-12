/**
 * Runs fn once the browser has a quiet moment (or after `timeout` ms at the latest), so
 * background work such as realtime connections and catalog refreshes never competes with
 * the first paint on slow phones. Returns a function that cancels the call.
 */
export function whenIdle(fn: () => void, timeout = 4000): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(fn, { timeout });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 1);
  return () => clearTimeout(id);
}
