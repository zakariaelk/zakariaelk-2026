// Enlarge, on every image of the story (not videos, not the chart; a sequence enlarges the screen it shows): a small
// round magnifier-plus in the bottom-right corner. It, or the image, opens the image full screen (the 2x file, up to
// 95% of the window, on a dark backdrop); there the button is a magnifier-minus, and a click outside the image, it, or Esc
// closes. With a mouse: the wheel (or a trackpad pinch) zooms at the pointer, a click on the image zooms in to the file's
// own size there (again to fit), dragging moves a zoomed image, + / - / 0 on the keyboard zoom too; up to twice the
// file's own pixels, so the small text on a board or diagram can be read. Focus goes into the view and back to the button; the page doesn't scroll while it's open. On touch screens
// the image itself zooms: pinch, or double-tap a spot (again to fit); one finger moves a zoomed image around; a tap
// outside the image (or the button) closes. No animation. From a slideshow it has previous / next arrows (and the arrow
// keys) and a strip of all its screens at the bottom, which move the slideshow too; a long screen is shown at a readable width and scrolls; numbered badges on an
// image come along. The visual's caption shows under it, in light text on the dark backdrop. Long pages scrolling in a
// screen enlarge too. Videos don't: they have the browser's own player, full screen included.
// Visuals next to or under each other (figures and pairs with no text between them) open as one slideshow too.
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 20 20M7.5 10.5h6M10.5 7.5v6"/></svg>';
const MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 20 20M7.5 10.5h6"/></svg>';

const dlg = document.createElement('dialog');
dlg.className = 'lbz';
dlg.setAttribute('aria-label', 'Enlarged image');
const ARROW = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
dlg.setAttribute('aria-describedby', 'lbz-cap');
dlg.innerHTML = `<div class="lbz__stage"><div class="lbz__frame"><img class="lbz__img" alt=""><button type="button" class="cs-zoom" aria-label="Close enlarged image">${MINUS}</button></div><p class="lbz__cap" id="lbz-cap" hidden></p></div>`
  + '<p class="lbz__hint" aria-hidden="true">Scroll or click to zoom · drag to move</p>'
  + `<button type="button" class="lbz__arrow lbz__arrow--prev" data-lbz-step="-1" aria-label="Previous screen" hidden>${ARROW('M14.5 6l-6 6 6 6')}</button>`
  + `<button type="button" class="lbz__arrow lbz__arrow--next" data-lbz-step="1" aria-label="Next screen" hidden>${ARROW('M9.5 6l6 6-6 6')}</button>`
  + '<div class="lbz__thumbs" hidden></div>';
document.body.append(dlg);
const big = dlg.querySelector<HTMLImageElement>('.lbz__img')!;
const close = dlg.querySelector<HTMLButtonElement>('.cs-zoom')!;
let opener: HTMLElement | null = null;
let seq: HTMLElement | null = null; // the slideshow it was opened from
let group: HTMLImageElement[] = []; // or the run of visuals it belongs to (figures and pairs with no text between them)
let gi = 0; // and which of them is shown
// a visual block on its own in the story: a figure, a pair of them, or a Markdown image (its caption line is passed over)
const BLOCK = ':is(figure.cs-figure, figure.cs-pair, .is-media):not(:has(video, [data-seq], [data-carousel]))';
const groupOf = (img: HTMLImageElement) => {
  const block = img.closest<HTMLElement>('figure.cs-pair') ?? img.closest<HTMLElement>('figure.cs-figure, .is-media');
  if (!block?.matches(BLOCK)) return [img];
  const blocks = [block];
  const walk = (dir: 'previousElementSibling' | 'nextElementSibling') => {
    for (let el = block[dir]; el; el = el[dir]) {
      if (el.matches('.is-caption')) continue;
      if (!el.matches(BLOCK)) break;
      dir === 'nextElementSibling' ? blocks.push(el as HTMLElement) : blocks.unshift(el as HTMLElement);
    }
  };
  walk('previousElementSibling'); walk('nextElementSibling');
  return blocks.flatMap((b) => [...b.querySelectorAll<HTMLImageElement>(':is(.cs-media, .is-media) img')]);
};
const arrows = [...dlg.querySelectorAll<HTMLButtonElement>('[data-lbz-step]')];
const strip = dlg.querySelector<HTMLElement>('.lbz__thumbs')!;
strip.addEventListener('click', (e) => e.stopPropagation()); // a click between the thumbnails doesn't close
// the slideshow's screens, and which one is shown
// (the older fade carousel, CHDC: its images are the screens, the one with is-active is shown)
const isCarousel = () => !!seq?.matches('[data-carousel]');
const seqSlides = () => [...(seq?.querySelectorAll<HTMLElement>(isCarousel() ? '.carousel-stage img' : '.cs-seq__slide') ?? [])];
const shown = () => seqSlides().findIndex((s) => (isCarousel() ? s.classList.contains('is-active') : !s.hidden));
const shownImg = () => seq?.querySelector<HTMLImageElement>(isCarousel() ? '.carousel-stage img.is-active' : '.cs-seq__slide:not([hidden], .is-leaving) img') ?? null;
const markThumb = () => { const k = seq ? shown() : gi; [...strip.children].forEach((b, j) => b.toggleAttribute('aria-current', j === k)); strip.children[k]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
const frameEl = dlg.querySelector<HTMLElement>('.lbz__frame')!;
const capEl = dlg.querySelector<HTMLElement>('.lbz__cap')!;
// the caption of the visual an image belongs to: a slideshow's current one, a figure's, or the caption line after a
// Markdown image; without the "Before:" / "After:" label
const captionOf = (img: Element) => {
  const fig = img.closest('figure');
  let cap: Element | null | undefined = fig?.querySelector(':scope > figcaption');
  if (!cap) { const media = img.closest('.is-media'); const next = media?.nextElementSibling; cap = next?.classList.contains('is-caption') ? next : null; }
  if (!cap) return '';
  const copy = cap.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('.cs-cap__frame').forEach((e) => e.remove());
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};
const showCaption = (img: Element) => {
  const text = captionOf(img);
  capEl.textContent = text;
  capEl.hidden = !text;
  dlg.classList.toggle('has-cap', !!text);
};
// the image, its badges, and the long-screen view
const fill = (img: HTMLImageElement) => {
  big.src = largest(img);
  big.alt = img.alt;
  showCaption(img);
  frameEl.querySelector('.cs-badges')?.remove();
  const badges = img.closest('.cs-media')?.querySelector('.cs-badges');
  if (badges) frameEl.append(badges.cloneNode(true));
  const tall = () => dlg.classList.toggle('is-tall', big.naturalHeight / big.naturalWidth > 2.4);
  if (big.complete) tall(); else big.addEventListener('load', tall, { once: true });
  dlg.querySelector('.lbz__stage')!.scrollTop = 0;
};

// the largest version of an image: data-full, else the widest candidate in its srcset
const largest = (el: HTMLImageElement) => el.dataset.full || el.srcset.split(',').map((c) => c.trim().split(/\s+/)).sort((a, b) => parseInt(b[1] ?? '0') - parseInt(a[1] ?? '0'))[0]?.[0] || el.currentSrc || el.src;
const open = (img: HTMLImageElement, from: HTMLElement) => {
  opener = from;
  seq = from.closest<HTMLElement>('.cs-simple :is([data-seq], [data-carousel])'); // the Simple case's slideshows
  group = seq ? [] : groupOf(img);
  gi = Math.max(0, group.indexOf(img));
  const many = seqSlides().length > 1 || group.length > 1;
  arrows.forEach((a) => (a.hidden = !many));
  strip.hidden = !many;
  dlg.classList.toggle('has-thumbs', many);
  strip.replaceChildren(...(many ? (seq ? seqSlides() : group) : []).map((s, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Screen ${k + 1} of ${seq ? seqSlides().length : group.length}`);
    const t = s instanceof HTMLImageElement ? s.currentSrc || s.src : s.querySelector<HTMLImageElement>('img')?.dataset.thumb; // a carousel's or a group's image, or a slide's thumbnail
    b.innerHTML = t ? `<img src="${t}" alt="">` : '<span class="cs-seq__divthumb"></span>'; // a divider slide
    b.addEventListener('click', () => step(k - (seq ? shown() : gi)));
    return b;
  }));
  fill(img);
  reset();
  if (many) markThumb();
  document.documentElement.classList.add('is-lbz-open');
  dlg.showModal();
  close.focus();
};
// mouse: a click anywhere closes (the image and the button included); touch: a tap outside the image closes
const step = (d: number) => {
  if (!seq) {
    if (group.length < 2) return;
    gi = (gi + d + group.length) % group.length;
    fill(group[gi]); reset(); markThumb();
    return;
  }
  seq.dispatchEvent(new CustomEvent('ze:seq-step', { detail: d }));
  // a divider slide (text, no image) is passed over in the enlarged view
  for (let n = 0; n < seqSlides().length && !shownImg(); n++) seq.dispatchEvent(new CustomEvent('ze:seq-step', { detail: Math.sign(d) || 1 }));
  const img = shownImg();
  if (img) { fill(img); reset(); markThumb(); }
};
arrows.forEach((a) => a.addEventListener('click', (e) => { e.stopPropagation(); step(Number(a.dataset.lbzStep)); }));
dlg.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' && (seq || group.length > 1)) { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft' && (seq || group.length > 1)) { e.preventDefault(); step(-1); }
});
dlg.addEventListener('click', (e) => {
  if (e.target === big) return; // the image zooms (mouse and touch handle it below), it doesn't close
  if ((e.target as Element).closest('.lbz__hint')) return;
  dlg.close();
});

// ---------- touch zoom: pinch, double-tap, one-finger pan, on the image itself ----------
const frame = dlg.querySelector<HTMLElement>('.lbz__frame')!;
let scale = 1, x = 0, y = 0, touched = false;
const apply = () => { big.style.transform = scale === 1 ? '' : `translate(${x}px, ${y}px) scale(${scale})`; dlg.classList.toggle('is-zoomed', scale > 1); };
const clamp = () => {
  const r = frame.getBoundingClientRect(), w = r.width, h = r.height; // the image's fitted size (its frame doesn't move)
  const mx = Math.max(0, (w * scale - innerWidth) / 2 + 24), my = Math.max(0, (h * scale - innerHeight) / 2 + 24);
  x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
};
function reset() { scale = 1; x = 0; y = 0; apply(); }
// how far it zooms: at least 4x, and up to twice the file's own pixels (a big board's small text becomes readable)
const maxScale = () => { const w = frame.getBoundingClientRect().width || 1; return Math.max(4, (big.naturalWidth / w) * 2); };
// the file's own size: 1 image pixel to 1 screen pixel (at least 2.5x)
const nativeScale = () => { const w = frame.getBoundingClientRect().width || 1; return Math.min(maxScale(), Math.max(2.5, big.naturalWidth / w)); };
// zoom to s keeping the screen point (cx, cy) where it is
const zoomAt = (s: number, cx: number, cy: number) => {
  s = Math.min(maxScale(), Math.max(1, s));
  const r = frame.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2; // the fitted image's centre
  x = cx - ox - ((cx - ox - x) * s) / scale; y = cy - oy - ((cy - oy - y) * s) / scale;
  scale = s;
  if (scale === 1) { x = 0; y = 0; }
  clamp(); apply();
};
const pts = new Map<number, { x: number; y: number }>();
let start: { d: number; s: number; mx: number; my: number; x: number; y: number } | null = null, lastTap = 0, moved = false;
big.style.touchAction = 'none';
big.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  touched = true; moved = false;
  big.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const p = [...pts.values()];
  start = p.length === 2
    ? { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), s: scale, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, x, y }
    : { d: 0, s: scale, mx: e.clientX, my: e.clientY, x, y };
});
big.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId) || !start) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const p = [...pts.values()];
  if (p.length === 2 && start.d) {
    moved = true;
    const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
    scale = start.s; x = start.x + (mx - start.mx); y = start.y + (my - start.my);
    zoomAt(start.s * (d / start.d), mx, my);
  } else if (p.length === 1 && scale > 1) { // one finger moves the zoomed image
    const dx = e.clientX - start.mx, dy = e.clientY - start.my;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    x = start.x + dx; y = start.y + dy; clamp(); apply();
  }
});
const lift = (e: PointerEvent) => {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  const p = [...pts.values()];
  if (p.length === 1) start = { d: 0, s: scale, mx: p[0].x, my: p[0].y, x, y }; // one finger left after a pinch: go on moving
  if (p.length === 0) {
    start = null;
    if (!moved && e.type === 'pointerup') { // a tap: a second one within 300ms zooms in on it, or back to fit
      const now = Date.now();
      if (now - lastTap < 300) { lastTap = 0; if (scale > 1) reset(); else zoomAt(2.5, e.clientX, e.clientY); }
      else lastTap = now;
    }
  }
};
big.addEventListener('pointerup', lift);
big.addEventListener('pointercancel', lift);
dlg.addEventListener('close', () => {
  if (dlg.open) return; // the close event arrives late: already reopened
  document.documentElement.classList.remove('is-lbz-open');
  opener?.focus();
});

const add = (box: HTMLElement, current: () => HTMLImageElement | null) => {
  box.classList.add('has-zoom');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cs-zoom';
  btn.setAttribute('aria-label', 'Enlarge image');
  btn.innerHTML = PLUS;
  btn.addEventListener('click', (e) => { e.stopPropagation(); const img = current(); if (img) open(img, btn); });
  box.append(btn);
  box.addEventListener('click', (e) => { const img = current(); if (img && e.target === img) open(img, btn); });
};
document.querySelectorAll<HTMLElement>('.a-story :is(.cs-media, .is-media):not(.carousel-stage *)').forEach((box) => { const img = box.querySelector('img'); if (img) add(box, () => img); }); // figures, and the other cases' markdown images
document.querySelectorAll<HTMLElement>('.a-story .cs-seq__stage').forEach((stage) => add(stage, () => stage.querySelector<HTMLImageElement>('.cs-seq__slide:not([hidden]) img')));
// the older fade carousel (CHDC): the image shown
document.querySelectorAll<HTMLElement>('.a-story .carousel-stage').forEach((stage) => add(stage, () => stage.querySelector<HTMLImageElement>('img.is-active') ?? stage.querySelector('img')));
// long pages in a screen: the enlarge button sits on the screen, not in what scrolls
document.querySelectorAll<HTMLElement>('.a-story .cs-scrollshot .dev__screen').forEach((screen) => { if (screen.querySelector('img')) add(screen, () => screen.querySelector<HTMLImageElement>('[data-scrollshot]:not([hidden]) img')); }); // the version shown

// ---------- mouse zoom: wheel or trackpad pinch at the pointer, click to zoom in / back, drag to move ----------
dlg.addEventListener('wheel', (e) => {
  if (dlg.classList.contains('is-tall') && !e.ctrlKey && scale === 1) return; // a long screen scrolls; pinch still zooms
  e.preventDefault();
  zoomAt(scale * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY);
}, { passive: false });
let drag: { mx: number; my: number; x: number; y: number; moved: boolean } | null = null;
big.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  e.preventDefault(); // no native image drag
  drag = { mx: e.clientX, my: e.clientY, x, y, moved: false };
  big.setPointerCapture(e.pointerId);
});
big.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerType !== 'mouse') return;
  const dx = e.clientX - drag.mx, dy = e.clientY - drag.my;
  if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
  if (drag.moved && scale > 1) { x = drag.x + dx; y = drag.y + dy; clamp(); apply(); dlg.classList.add('is-dragging'); }
});
big.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerType !== 'mouse') return;
  const wasDrag = drag.moved; drag = null; dlg.classList.remove('is-dragging');
  if (wasDrag) return;
  if (scale > 1) reset(); else zoomAt(nativeScale(), e.clientX, e.clientY);
});
dlg.addEventListener('keydown', (e) => {
  const r = frame.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(scale * 1.5, cx, cy); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(scale / 1.5, cx, cy); }
  else if (e.key === '0') { e.preventDefault(); reset(); }
});
