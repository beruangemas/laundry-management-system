export function apiUrl(path: string): string {
  const pageUrl = new URL(document.baseURI);
  const isLoopback = pageUrl.hostname === 'localhost' || pageUrl.hostname === '127.0.0.1';
  const isTomcatUi = /\/ui\/?$/.test(pageUrl.pathname);

  if (isLoopback && !isTomcatUi) {
    return new URL(path.startsWith('/') ? path : `/${path}`, 'http://127.0.0.1:8080').toString();
  }

  const relativePath = path.startsWith('/') ? path.slice(1) : path;
  return new URL(`../${relativePath}`, pageUrl).toString();
}
