// The page contains the whole catalogue. Search, Back and language changes remain local.
(() => {
  const search = document.querySelector('.catalogue-search');
  if (!search) return;
  const input = search.querySelector('input');
  const clear = search.querySelector('button');
  const output = search.querySelector('output');
  const zh = document.documentElement.lang.startsWith('zh');
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[‐‑–—]/g, '-').trim();
  const films = Array.from(document.querySelectorAll('#stories [data-film]'), item => {
    const title = item.querySelector('h3').textContent;
    return [item, item.dataset.film, normalize(title + ' ' + item.dataset.terms)];
  });
  const toggle = document.querySelector('.language');
  function filter(write) {
    const q = normalize(input.value);
    const num = q.match(/^(?:第\s*|no\.?\s*|shu\s*|#\s*)?0*(\d+)\s*期?$/);
    const keys = q.split(/\s+/).filter(Boolean);
    let n = 0;
    for (const [el, id, words] of films) {
      const ok = num ? id === 'shu' + num[1].padStart(2,'0') : keys.every(k => words.includes(k));
      el.hidden = !ok;
      n += Number(ok);
    }
    output.textContent = n ? (zh ? n + ' 部' : n + (n === 1 ? ' film' : ' films')) :
      (zh ? '没有匹配的影片，试试其他关键词。' : 'No matches. Try a different keyword.');
    clear.hidden = !q;
    if (!write || location.protocol === 'file:') return;
    for (const dest of [location.href, toggle?.href]) {
      if (!dest) continue;
      const url = new URL(dest);
      if (q) url.searchParams.set('q',input.value.trim());
      else url.searchParams.delete('q');
      url.hash = 'stories';
      if (dest === location.href) history.replaceState(null,'',url);
      else toggle.href = url.href;
    }
  }
  function restore() {
    input.value = new URL(location.href).searchParams.get('q') || '';
    filter(false);
  }
  search.hidden = false;
  restore();
  input.addEventListener('input', () => filter(true));
  clear.addEventListener('click', () => {input.value = ''; filter(true); input.focus();});
  window.addEventListener('pageshow', restore);
  window.addEventListener('popstate', restore);
})();
