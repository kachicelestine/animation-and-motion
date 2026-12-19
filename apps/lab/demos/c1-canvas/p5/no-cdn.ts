/**
 * When p5 is imported, it loads Friendly Error System translations: first from localStorage,
 * then from `./<language>.json`, then from cdn.jsdelivr.net. p5 2.4 asks the CDN for
 * `translations/en-US/...`, which doesn't exist (the package only has `en/`), so every page load
 * makes a failed third-party request.
 *
 * With FES disabled the translations are unused, so we pre-fill p5's localStorage cache entry
 * (`<language>-<version>`) with an empty table. Import this module before 'p5'.
 */
try {
  const key = `${navigator.language}-${__P5_VERSION__}`;
  if (!localStorage.getItem(key)) localStorage.setItem(key, '{}');
} catch {
  // localStorage can be unavailable (private mode, blocked storage). p5 then falls back to fetching.
}
