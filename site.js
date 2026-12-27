(() => {
  const play = document.querySelector('[data-play]');
  if (play) { const film = play.parentNode.querySelector('video'); film.controls = false; play.hidden = false; const go = () => { play.hidden = true; film.controls = true; }; play.addEventListener('click', () => { go(); film.play(); film.focus(); }); film.addEventListener('play', go); }
  const data = document.getElementById('works-data'); if (!data) return;
  const { works, say } = JSON.parse(data.textContent), wall = document.querySelector('[data-wall]'), sayEl = document.querySelector('[data-say]'), base = sayEl.textContent;
  const blocks = [...wall.querySelectorAll('.block')], btns = [...document.querySelectorAll('[data-filter]')]; let shown = Object.keys(works), now = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lay = (f) => { btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
    wall.classList.toggle('is-picked', f !== 'all'); blocks.forEach((b) => { b.hidden = f !== 'all' && b.dataset.series !== f; });
    sayEl.textContent = say[f] || base; shown = blocks.filter((b) => !b.hidden && b.dataset.series).map((b) => b.querySelector('.work').dataset.work); };
  btns.forEach((b) => b.addEventListener('click', () => (document.startViewTransition && !still ? document.startViewTransition(() => lay(b.dataset.filter)) : lay(b.dataset.filter))));
  const v = document.querySelector('[data-view]'), im = new Image(), $ = (s) => v.querySelector(s);
  $('[data-view-art]').append(im);
  const show = (id) => { now = shown.indexOf(id); const w = works[id]; im.src = `img/${id}.webp`; im.alt = w.a; $('[data-view-t]').textContent = w.t; $('[data-view-m]').textContent = w.m; v.dataset.ground = w.g; };
  const step = (d) => show(shown[(now + d + shown.length) % shown.length]);
  wall.addEventListener('click', (e) => { const b = e.target.closest('.work'); if (b) { show(b.dataset.work); v.showModal(); } });
  $('[data-prev]').onclick = () => step(-1); $('[data-next]').onclick = () => step(1); $('[data-close]').onclick = () => v.close();
  v.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  v.addEventListener('click', (e) => { if (e.target.closest('.view__art') && e.target !== im) v.close(); });
})();
