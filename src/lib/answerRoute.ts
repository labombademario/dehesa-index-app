// Los enlaces de una respuesta son páginas de la web. Aquí se decide qué pantalla de la app las muestra; si ninguna, se abre la web.
export type Route = { app: { pathname: string; params?: Record<string, string> } } | { web: string };

export function answerRoute(href: string | undefined | null, priceIds: ReadonlySet<string>): Route | null {
  if (!href) return null;
  if (/^https:\/\//.test(href)) return { web: href };
  if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*(\.html)?([?#].*)?$/.test(href)) return null;   // ni otros esquemas ni rutas raras
  const [page, query = ''] = href.split('#')[0].split('?');
  const q: Record<string, string> = {};
  for (const kv of query.split('&')) {
    const i = kv.indexOf('=');
    if (i > 0) { try { q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); } catch { /* mal codificado */ } }
  }
  const cc = /^[A-Z]{2}$/.test(q.c || '') ? q.c : '';
  if (page === 'producto.html' && q.p) {
    const [slug, region] = q.p.split(':').length === 2 ? q.p.split(':') : [q.p, ''];
    const id = [...priceIds].find(x => region && x.endsWith('_' + slug + '_' + region));
    if (id) return { app: { pathname: '/serie/[id]', params: { id } } };
  }
  if (page === 'comercio-pais.html' && cc) return { app: { pathname: '/comercio/[cc]', params: { cc } } };
  if (page === 'region.html' && cc && q.r) return { app: { pathname: '/region', params: { cc, r: q.r } } };
  if (page === 'paises.html' && cc) return { app: { pathname: '/pais/[code]', params: { code: cc } } };
  if (page === 'calendario.html') return { app: { pathname: '/calendario' } };
  return { web: 'https://dehesaindex.com/' + href };
}
