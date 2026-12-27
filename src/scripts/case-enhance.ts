// Case study body (versions /next/a/ and /next/b/): the Markdoc text stays as written; this only
// labels its parts so each version can give them their own place in the hierarchy.
//   p > strong (alone)  → .is-lead    the section's lead sentence, shown as its heading
//   "Result" / "Results" → .is-result  a small label above the numbers
//   p > img (alone)      → .is-media   wider than the text column
//   p > em right after a visual → .is-caption
// With data-sections (version B) each h2 and its content become a section.
// Videos play only while on screen (and not at all with reduced motion).
const body = document.querySelector<HTMLElement>('[data-story]');
if (body) {
  // Markdoc wraps the body in its own <article>
  body.querySelectorAll<HTMLParagraphElement>(':scope > p, :scope > article > p').forEach((p) => {
    // several images and nothing else: a row of visuals side by side (.is-gallery), each knowing its shape (--ar)
    const imgs = [...p.children].filter((c) => c.tagName === 'IMG') as HTMLImageElement[];
    if (imgs.length > 1 && imgs.length === p.children.length && !p.textContent?.trim()) {
      p.classList.add('is-gallery');
      p.style.setProperty('--n', String(imgs.length));
      imgs.forEach((i) => { const w = Number(i.getAttribute('width')), h = Number(i.getAttribute('height')); if (w && h) i.style.setProperty('--ar', String(w / h)); });
      return;
    }
    const only = p.children.length === 1 && p.textContent?.trim() === p.firstElementChild?.textContent?.trim() ? p.firstElementChild : null;
    if (!only) return;
    if (only.tagName === 'STRONG') p.classList.add(/^results?$/i.test(only.textContent!.trim()) ? 'is-result' : 'is-lead');
    else if (only.tagName === 'IMG') p.classList.add('is-media');
    else if (only.tagName === 'EM') {
      const prev = p.previousElementSibling;
      if (prev?.classList.contains('is-media') || prev?.tagName === 'FIGURE') p.classList.add('is-caption');
    }
  });
  // Version B: each h2 and what follows it become a section, the name pinned on the left
  if (body.hasAttribute('data-sections')) {
    const root = body.querySelector(':scope > article') ?? body;
    let sec: HTMLElement | null = null;
    let content: HTMLElement | null = null;
    const start = (h2?: Element) => {
      sec = document.createElement('section');
      sec.className = h2 ? 'b-sec' : 'b-sec b-sec--intro';
      const label = document.createElement('div');
      label.className = 'b-sec__label';
      if (h2) label.append(h2);
      content = document.createElement('div');
      content.className = 'b-sec__body';
      sec.append(label, content);
      root.append(sec);
    };
    [...root.children].forEach((el) => {
      if (el.classList.contains('b-sec')) return;
      if (el.tagName === 'H2') start(el);
      else { if (!content) start(); content!.append(el); }
    });
  }
  body.classList.add('is-enhanced');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const videos = [...body.querySelectorAll<HTMLVideoElement>('video')];
  // the browser's own player (its play/pause and full screen); with reduced motion they don't start on their own
  videos.forEach((v) => { v.autoplay = false; v.pause(); v.preload = 'none'; v.controls = true; });
  if (reduce) videos.forEach((v) => { v.preload = 'metadata'; });
  else {
    // they start once fully in view (at least 90% of them, so the reader sees them from the first frame), pause when
    // mostly scrolled away; a video the reader paused stays paused, and one in full screen is left alone
    const auto = new WeakSet<HTMLVideoElement>(); // paused by scrolling away, not by the reader (the pause event comes later)
    const io = new IntersectionObserver((entries) => entries.forEach(({ target, intersectionRatio }) => {
      const v = target as HTMLVideoElement;
      if (document.fullscreenElement) return;
      if (intersectionRatio >= 0.9) { if (v.paused && !v.dataset.held) v.play().catch(() => {}); }
      else if (intersectionRatio < 0.35 && !v.paused) { auto.add(v); v.pause(); }
    }), { threshold: [0, 0.35, 0.9, 1] });
    videos.forEach((v) => {
      io.observe(v);
      v.addEventListener('pause', () => { if (!auto.delete(v) && !v.ended) v.dataset.held = '1'; });
      v.addEventListener('play', () => { delete v.dataset.held; });
    });
  }
}

// Visuals: each box learns its media's shape (--ar: width / height) and the file's own width (--nat), so the CSS can
// size it as big as the column or the wide width allows, never taller than the window (seen whole without scrolling)
// and never wider than the file (not stretched). The image fills the box, so the zoom button stays on its corner.
const shape = (box: HTMLElement) => {
  const m = box.querySelector<HTMLImageElement | HTMLVideoElement>('img, video');
  if (!m) return;
  const set = (w: number, h: number, nat: boolean) => {
    if (!w || !h) return;
    box.style.setProperty('--ar', String(w / h));
    if (nat) box.style.setProperty('--nat', `${w}px`);
  };
  const w = Number(m.getAttribute('width')), h = Number(m.getAttribute('height'));
  if (m instanceof HTMLVideoElement) {
    // a video: never wider than its own frames (it would look soft), from its file once the size is known
    if (w && h) box.style.setProperty('--ar', String(w / h));
    const fromFile = () => set(m.videoWidth, m.videoHeight, true);
    if (m.readyState >= 1) fromFile(); else m.addEventListener('loadedmetadata', fromFile, { once: true });
  } else if (w && h) set(w, h, true);
  else { const i = m as HTMLImageElement; const fromFile = () => set(i.naturalWidth, i.naturalHeight, true); if (i.complete && i.naturalWidth) fromFile(); else i.addEventListener('load', fromFile, { once: true }); }
};
document.querySelectorAll<HTMLElement>('.a-story :is(.cs-figure, .is-media, .cs-seq--landscape, .carousel-chapter, .media-video), .a-case__hero > .v-frame').forEach(shape);

// Reading progress: a thin vertical line on the right edge that fills from the top as the story is read (empty at its
// start, full at its end). Decorative: the side menu and the headings carry the place in the case.
const story = document.querySelector<HTMLElement>('.cs-simple .a-story');
if (story) {
  const bar = document.createElement('div');
  bar.className = 'a-progress';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span></span>';
  document.body.append(bar);
  const fill = bar.firstElementChild as HTMLElement;
  let queued = false;
  const update = () => {
    queued = false;
    const r = story.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    fill.style.transform = `scaleY(${p})`;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
}
