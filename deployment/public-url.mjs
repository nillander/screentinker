// The browser fetches this module under the same root as the rest of the dashboard.
const base = new URL('../', import.meta.url);
const basePath = base.pathname.replace(/\/$/, '');
export const publicBase = base.origin + basePath;

export function publicUrl(path) {
  const url = new URL(path, base);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TypeError('Expected an HTTP URL');
  }
  if (url.origin === base.origin && basePath
      && url.pathname !== basePath && !url.pathname.startsWith(basePath + '/')) {
    url.pathname = basePath + url.pathname;
  }
  return url.href;
}
