(() => {
  const list = document.querySelector('.outline');
  if (!list) return;
  const links = [...list.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const desktop = matchMedia('(min-width:1120px)');
  let current, scheduled = false;

  function update() {
    scheduled = false;
    if (!desktop.matches) return;
    const line = Math.min(160, innerHeight / 4);
    let index = 0;
    while (index + 1 < sections.length && sections[index+1].getBoundingClientRect().top <= line) index++;
    // A short final section may hit the page end before reaching the reading line.
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      const target = links.findIndex(a => a.hash === location.hash);
      index = target >= 0 && sections[target].getBoundingClientRect().top >= 0
        ? target : links.length - 1;
    }
    const next = links[index];
    if (current === next) return;
    current?.removeAttribute('aria-current');
    next.setAttribute('aria-current','location');
    current = next;
    const item = next.getBoundingClientRect(), box = list.getBoundingClientRect();
    if (item.top < box.top) list.scrollTop += item.top - box.top;
    else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom;
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('hashchange', schedule);
  new ResizeObserver(schedule).observe(document.querySelector('.prose'));
  update();
})();
