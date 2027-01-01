// Preserve bookmarks from the original single-page site, including search queries.
(() => {
  const url = new URL(location.href);
  const routes = new Map([['#stories','films'],['#films','films'],['#projects','projects'],
    ['#focus','topics'],['#about','about'],['#author','about']]);
  const page = routes.get(url.hash) || (url.searchParams.has('q') && 'films');
  if (!page) return;
  const next = new URL(page + (document.documentElement.lang.startsWith('zh') ? '-zh.html' : '.html'), url);
  next.search = url.search;
  if (url.hash === '#author') next.hash = 'author';
  location.replace(next.href);
})();
