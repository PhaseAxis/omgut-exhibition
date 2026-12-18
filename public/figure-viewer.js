(() => {
  if (!window.HTMLDialogElement) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const dialog = document.createElement('dialog');
  dialog.className = 'figure-viewer';
  dialog.setAttribute('aria-label', zh ? '查看大图' : 'Enlarged figure');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', zh ? '关闭' : 'Close');
  const image = document.createElement('img');
  const caption = document.createElement('p');
  dialog.append(close, image, caption);
  document.body.append(dialog);
  dialog.addEventListener('click', event => {
    if (event.target !== caption) dialog.close();
  });
  for (const img of document.querySelectorAll('.prose figure img')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'figure-open';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', (zh ? '放大插图 ' : 'Enlarge figure ') + img.alt);
    img.before(button);
    button.append(img);
    button.addEventListener('click', () => {
      image.src = img.currentSrc || img.src;
      image.alt = img.alt;
      caption.textContent = img.closest('figure').querySelector('figcaption').textContent;
      dialog.showModal();
    });
  }
})();
