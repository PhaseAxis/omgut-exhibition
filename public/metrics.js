(() => {
  if (location.hostname !== 'phaseaxis.org' || navigator.webdriver) return;
  const beacon = document.createElement('script');
  beacon.type = 'module';
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({token:'ad91cec2e7ad4eefb86e0125a84bc8c8'});
  document.head.append(beacon);

  const video = document.querySelector('video[data-film]');
  if (!video || !crypto.randomUUID) return;
  const film = video.dataset.film;
  const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  let id, seconds, coverage, ranges, last, sent, rate, stamp;
  function flush() {
    if (!id || sent === seconds) return;
    sent = seconds;
    const body = JSON.stringify({id,film,lang,seconds:+seconds.toFixed(3),coverage});
    fetch('https://phaseaxis-plays.phaseaxis.workers.dev/v1', {
      method:'POST', body, keepalive:true, credentials:'omit', referrerPolicy:'no-referrer'
    }).catch(() => { if (sent === seconds) sent = -1; });
  }
  function anchor() {
    last = video.currentTime;
    stamp = performance.now();
    rate = video.playbackRate;
  }
  function sample() {
    if (!id || last == null || video.seeking) return;
    const from = last, to = video.currentTime;
    const elapsed = (to - from) / rate;
    const wall = (performance.now() - stamp) / 1000;
    anchor();
    if (!(elapsed > 0 && elapsed <= wall + .35 && video.duration > 0)) return;
    seconds += elapsed;
    // Merge overlapping intervals so rewinding cannot inflate completion.
    ranges.push([from,to]);
    ranges.sort((a,b) => a[0]-b[0]);
    const merged = [];
    for (const span of ranges) {
      const prev = merged[merged.length-1];
      if (prev && span[0] <= prev[1]) prev[1] = Math.max(prev[1],span[1]);
      else merged.push(span);
    }
    ranges = merged;
    const before = coverage;
    coverage = Math.min(1,ranges.reduce((sum,[a,b]) => sum+b-a,0)/video.duration);
    if (seconds-sent >= 30 || (before < .9 && coverage >= .9)) flush();
  }
  function stop() { sample(); last = null; flush(); }
  video.addEventListener('playing', () => {
    if (!id) {
      id = crypto.randomUUID();
      seconds = coverage = 0;
      sent = -1;
      ranges = [];
      flush();
    }
    anchor();
  });
  video.addEventListener('timeupdate',sample);
  video.addEventListener('ratechange',sample);
  video.addEventListener('seeking',() => { last = null; });
  video.addEventListener('seeked',() => { if (id && !video.paused) anchor(); });
  for (const name of ['waiting','pause','emptied','error']) video.addEventListener(name,stop);
  video.addEventListener('ended',() => { stop(); id = null; });
  function save() { sample(); flush(); }
  document.addEventListener('visibilitychange',() => { if (document.hidden) save(); });
  window.addEventListener('pagehide',save);
})();
