export type AppView = 'sales' | 'shop' | 'admin';

export function resolveAppView(pathname: string, search: string): AppView {
  const normalizedPath = pathname.replace(/\/+$/, '').toLowerCase();
  if (normalizedPath === '/admin') return 'admin';
  if (normalizedPath === '/shop' || normalizedPath === '/watches') return 'shop';

  const params = new URLSearchParams(search);
  const viewParam = params.get('view');
  if (viewParam === 'admin') return 'admin';
  if (viewParam === 'shop' || viewParam === 'watches') return 'shop';

  return 'sales';
}
