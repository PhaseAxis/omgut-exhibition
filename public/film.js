(() => {
  const root = document.getElementById('watch');
  const video = root.querySelector('video');
  const portrait = video.querySelector('source[media], source[data-format="9x16"]');
  const landscape = video.querySelector('source:not([media]):not([data-format="9x16"])');
  const landscapePoster = video.poster;
  const vertical = portrait && landscape ? matchMedia(portrait.media) : null;
  const formats = root.querySelector('.formats');
  const chapters = root.querySelector('.chapters');
  const start = root.querySelector('.start-film');
  const screen = root.querySelector('.screen');
  const captionBox = root.querySelector('.captions');
  const language = root.querySelector('.language-pick');
  const size = root.querySelector('.size-pick');
  const tracks = Array.from(video.textTracks);
  let inNativePlayer = false;
  let chosen = language.value;
  function renderCaption() {
    const track = tracks.find(item => item.language === chosen);
    const text = Array.from(track?.activeCues || [], cue => cue.text).join('\n');
    captionBox.replaceChildren();
    if (!text || inNativePlayer) return;
    const lines = text.split('\n');
    for (const [i, line] of lines.entries()) {
      const row = document.createElement('span');
      row.lang = chosen === 'mul' ? (i ? 'en' : 'zh-Hans') : chosen;
      row.textContent = line;
      captionBox.append(row);
    }
  }
  function syncTracks() {
    for (const track of tracks) {
      const mode = track.language !== chosen ? 'disabled' : inNativePlayer ? 'showing' : 'hidden';
      if (track.mode !== mode) track.mode = mode;
    }
    language.value = chosen;
    captionBox.hidden = chosen === 'off' || inNativePlayer;
    captionBox.dataset.language = chosen;
    size.disabled = chosen === 'off';
    renderCaption();
  }
  for (const track of tracks) track.addEventListener('cuechange', renderCaption);
  language.addEventListener('change', () => {
    chosen = language.value;
    syncTracks();
  });
  function applySize() {
    root.dataset.size = size.value;
    try { localStorage.setItem('phaseaxis.captionSize', size.value); } catch {}
  }
  try {
    const saved = localStorage.getItem('phaseaxis.captionSize');
    if (['small','medium','large'].includes(saved)) size.value = saved;
  } catch {}
  size.addEventListener('change', applySize);
  applySize();
  root.querySelector('.caption-tools').hidden = false;
  if (/^shu(27|28|29|30)$/.test(video.dataset.film) && document.fullscreenEnabled && root.requestFullscreen && video.controlsList) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'film-expand';
    const zh = document.documentElement.lang.startsWith('zh');
    const bar = document.createElement('div');
    bar.className = 'film-transport';
    const button = () => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'film-expand';
      bar.append(el);
      return el;
    };
    const transport = button();
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.step = '0.1';
    seek.setAttribute('aria-label', zh ? '播放位置' : 'Seek');
    const clock = document.createElement('span');
    bar.append(seek, clock);
    const mute = button();
    captionBox.after(bar);
    const stamp = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');
    function refresh() {
      if (bar.hidden) return;
      transport.textContent = video.paused ? (zh ? '播放' : 'Play') : (zh ? '暂停' : 'Pause');
      mute.textContent = video.muted ? (zh ? '取消静音' : 'Unmute') : (zh ? '静音' : 'Mute');
      seek.max = video.duration || 0;
      seek.value = video.currentTime;
      clock.textContent = stamp(video.currentTime) + ' / ' + stamp(video.duration || 0);
    }
    transport.onclick = () => video.paused ? play() : video.pause();
    video.addEventListener('click', () => { if (!bar.hidden) transport.click(); });
    mute.onclick = () => { video.muted = !video.muted; };
    seek.oninput = () => { if (video.duration) video.currentTime = Number(seek.value); };
    for (const event of ['play','pause','volumechange','loadedmetadata','timeupdate']) video.addEventListener(event, refresh);
    function updateExpand() {
      bar.hidden = document.fullscreenElement !== root;
      video.controls = bar.hidden;
      refresh();
      toggle.textContent = document.fullscreenElement === root
        ? (zh ? '退出全屏' : 'Exit fullscreen') : (zh ? '全屏' : 'Fullscreen');
    }
    video.controlsList.add('nofullscreen');
    toggle.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement === root) await document.exitFullscreen();
        else await root.requestFullscreen();
      } catch {
        video.controlsList.remove('nofullscreen');
        toggle.hidden = true;
      }
    });
    document.addEventListener('fullscreenchange', updateExpand);
    updateExpand();
    root.querySelector('.caption-tools').append(toggle);
  }
  // Keep inline captions outside the picture. Native fullscreen uses WebVTT.
  function nativeMode(enabled) {
    if (enabled === inNativePlayer) return;
    if (!enabled) chosen = tracks.find(t => t.mode === 'showing')?.language || 'off';
    inNativePlayer = enabled;
    syncTracks();
  }
  document.addEventListener('fullscreenchange', () => nativeMode(document.fullscreenElement === video));
  video.addEventListener('webkitbeginfullscreen', () => nativeMode(true));
  video.addEventListener('webkitendfullscreen', () => nativeMode(false));
  video.addEventListener('enterpictureinpicture', () => nativeMode(true));
  video.addEventListener('leavepictureinpicture', () => nativeMode(false));
  video.textTracks.addEventListener('change', () => {
    const showing = tracks.find(t => t.mode === 'showing');
    if (inNativePlayer || !showing) return;
    chosen = showing.language;
    syncTracks();
  });
  video.addEventListener('loadedmetadata', syncTracks);
  video.addEventListener('emptied', () => captionBox.replaceChildren());
  const selected = () => !landscape || vertical?.matches ? '9x16' : '16x9';
  let manual = false;
  let resume;

  function loadFormat(format) {
    if (root.dataset.format === format) return;
    const source = format === '9x16' ? portrait : landscape;
    const position = video.ended ? 0 : video.currentTime;
    const playing = !video.paused;
    const rate = video.playbackRate;
    root.dataset.format = format;
    video.poster = source.dataset.poster || landscapePoster;
    for (const button of formats?.children ?? []) {
      button.setAttribute('aria-pressed', button.dataset.format === format);
    }
    screen.classList.toggle('show-cover', !position && !playing);
    if (resume) video.removeEventListener('loadedmetadata', resume);
    video.preload = position ? 'metadata' : 'none';
    video.src = source.src;
    if (position || playing) {
      resume = () => {
        video.currentTime = Math.min(position, video.duration);
        video.playbackRate = rate;
      };
      video.addEventListener('loadedmetadata', resume, { once: true });
    }
    if (playing) play();
    else start.hidden = position > 0;
  }

  function play() {
    start.hidden = true;
    video.play().catch(error => {
      if (error.name !== 'AbortError') start.hidden = false;
    });
  }

  loadFormat(selected());
  syncTracks();
  if (formats) formats.hidden = !vertical;
  chapters.hidden = false;
  start.addEventListener('click', () => { video.focus({preventScroll:true}); play(); });
  function showFilm() {
    screen.classList.remove('show-cover');
    start.hidden = true;
  }
  video.addEventListener('playing', showFilm);
  video.addEventListener('seeked', showFilm);
  video.addEventListener('ended', () => { start.hidden = false; });
  video.addEventListener('error', () => { start.hidden = true; });
  for (const button of formats?.children ?? []) {
    button.addEventListener('click', () => {
      manual = true;
      loadFormat(button.dataset.format);
    });
  }
  // Keep an active session stable on rotation and when entering fullscreen.
  vertical?.addEventListener('change', () => {
    if (!manual && video.paused && !video.currentTime) loadFormat(selected());
  });
  for (const jump of chapters.querySelectorAll('button')) {
    jump.addEventListener('click', () => {
      if (resume) video.removeEventListener('loadedmetadata', resume);
      video.currentTime = Number(jump.dataset.time);
      play();
      chapters.open = false;
      screen.scrollIntoView({ block: 'center' });
      video.focus({preventScroll:true});
    });
  }
})();
