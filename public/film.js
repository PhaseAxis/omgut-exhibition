(() => {
  const root = document.getElementById('watch');
  const video = root.querySelector('video');
  const [portrait, landscape] = video.querySelectorAll('source');
  const small = matchMedia(portrait.media);
  const formats = root.querySelector('.formats');
  const chapters = root.querySelector('.chapters');
  const start = root.querySelector('.start-film');
  const screen = root.querySelector('.screen');
  const selected = () => small.matches ? '9x16' : '16x9';
  let manual = false;
  let resume;

  function loadFormat(format) {
    if (root.dataset.format === format) return;
    const src = format === '9x16' ? portrait.src : landscape.src;
    const position = video.ended ? 0 : video.currentTime;
    const playing = !video.paused;
    const rate = video.playbackRate;
    const modes = Array.from(video.textTracks, track => track.mode);
    root.dataset.format = format;
    for (const button of formats.children) {
      button.setAttribute('aria-pressed', button.dataset.format === format);
    }
    video.poster = src.replace(/\.mp4$/, '.webp');
    if (resume) video.removeEventListener('loadedmetadata', resume);
    video.preload = position ? 'metadata' : 'none';
    video.src = src;
    if (position || playing) {
      resume = () => {
        video.currentTime = Math.min(position, video.duration);
        video.playbackRate = rate;
        modes.forEach((mode, i) => { video.textTracks[i].mode = mode; });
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
  formats.hidden = chapters.hidden = false;
  start.addEventListener('click', () => { video.focus({preventScroll:true}); play(); });
  video.addEventListener('play', () => { start.hidden = true; });
  video.addEventListener('seeked', () => { start.hidden = true; });
  video.addEventListener('ended', () => { start.hidden = false; });
  video.addEventListener('error', () => { start.hidden = true; });
  for (const button of formats.children) {
    button.addEventListener('click', () => {
      manual = true;
      loadFormat(button.dataset.format);
    });
  }
  // Keep an active session stable on rotation and when entering fullscreen.
  small.addEventListener('change', () => {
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
