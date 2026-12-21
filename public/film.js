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
  // Keep the same video mounted across window, OS fullscreen and PiP.
  const zh = document.documentElement.lang.startsWith('zh');
  const enter = document.createElement('button');
  const leave = document.createElement('button');
  enter.type = leave.type = 'button';
  enter.className = 'expand-window';
  leave.className = 'exit-window';
  enter.textContent = zh ? '网页全屏' : 'Fill window';
  leave.textContent = zh ? '退出网页全屏' : 'Exit window mode';
  leave.title = leave.textContent + ' (Esc)';
  root.querySelector('.film-tools').append(enter);
  screen.append(leave);
  let expanded = false;
  let systemFull = false;
  let pip = false;
  let scrollYBefore;
  const disabled = [];
  function nativeMode() {
    const enabled = expanded || systemFull || pip;
    if (enabled === inNativePlayer) return;
    if (!enabled) chosen = tracks.find(t => t.mode === 'showing')?.language || 'off';
    inNativePlayer = enabled;
    syncTracks();
  }
  function fillWindow(on) {
    expanded = on;
    if (on) {
      scrollYBefore = window.scrollY;
      for (let node = screen; node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node && !sibling.inert) {
            sibling.inert = true;
            disabled.push(sibling);
          }
        }
      }
    } else {
      for (const sibling of disabled.splice(0)) sibling.inert = false;
    }
    document.documentElement.classList.toggle('film-expanded', on);
    nativeMode();
    (on ? video : enter).focus({preventScroll:true});
    if (!on) window.scrollTo({top:scrollYBefore, behavior:'instant'});
    showExit();
  }
  let idle;
  function showExit() {
    clearTimeout(idle);
    screen.classList.remove('idle');
    if (expanded && !video.paused) idle = setTimeout(() => screen.classList.add('idle'), 2600);
  }
  for (const event of ['pointermove','pointerdown','keydown','playing','pause']) {
    screen.addEventListener(event, showExit, true);
  }
  enter.addEventListener('click', () => fillWindow(true));
  leave.addEventListener('click', () => fillWindow(false));
  document.addEventListener('keydown', event => {
    if (expanded && !systemFull && event.key === 'Escape' && !event.repeat) fillWindow(false);
  });
  document.addEventListener('fullscreenchange', () => {
    systemFull = document.fullscreenElement === video;
    nativeMode();
  });
  video.addEventListener('webkitbeginfullscreen', () => { systemFull = true; nativeMode(); });
  video.addEventListener('webkitendfullscreen', () => { systemFull = false; nativeMode(); });
  video.addEventListener('enterpictureinpicture', () => { pip = true; nativeMode(); });
  video.addEventListener('leavepictureinpicture', () => { pip = false; nativeMode(); });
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
