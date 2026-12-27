import { WHO, call, day, el, pic } from './api.js';
const main = document.querySelector('[data-journal]'), head = main.querySelector('[data-head]'), out = main.querySelector('[data-out]'), id = new URLSearchParams(location.search).get('p');
const photo = (b, sizes, alt, first) => el('img', { loading: first ? 'eager' : 'lazy', decoding: 'async', width: b.w, height: b.h, alt, sizes, srcset: `${pic(b.k, 1)} ${Math.round(b.w * Math.min(1, 800 / Math.max(b.w, b.h)))}w, ${pic(b.k)} ${b.w}w`, src: pic(b.k) });
const said = (text) => out.replaceChildren(el('p', { className: 'jr-none' }, text));
const row = (p, i) => { const a = el('a', { href: `?p=${p.id}`, className: 'jr' });
  a.append(el('div', { className: 'jr__text' }, el('time', { dateTime: p.date }, day(p.date)), el('h2', {}, p.title), p.text ? el('p', {}, p.text + (p.text.length >= 160 ? '…' : '')) : null));
  if (p.cover) a.append(el('div', { className: 'jr__pic' }, photo(p.cover, '(min-width:760px) 50vw, 92vw', p.cover.c, i < 2)));
  return el('li', {}, a); };
const list = async () => { const ul = el('ul', { className: 'jr-list' }), more = el('button', { type: 'button', className: 'btn btn--ink' }, '이전 글 더 보기'); let from = 0;
  const load = async () => { more.disabled = true; try { const d = await call(`/posts?by=${encodeURIComponent(WHO)}&from=${from}`); if (!from && !d.posts.length) return said('첫 글을 준비하고 있습니다.');
      if (!from) out.replaceChildren(ul, more); const at = ul.children.length; ul.append(...d.posts.map((p, i) => row(p, at + i))); if (from) ul.children[at]?.querySelector('a').focus(); from += d.posts.length; more.hidden = !d.more; } catch (e) { from ? alert(e.message) : said(e.message); } more.disabled = false; };
  more.onclick = load; await load(); };
const one = async () => { let d; try { d = await call(`/posts/${encodeURIComponent(id)}?by=${encodeURIComponent(WHO)}`); } catch (e) { head.hidden = false; return said(e.message); }
  const { post: p, newer, older } = d; document.title = `${p.title || '제목 없는 글'}: 오영숙 작업일지`; let n = 0;
  const art = el('article', { className: 'jp' }, p.status !== 'public' ? el('p', { className: 'jp__only' }, '미리 보기입니다. 아직 공개하지 않은 글이라 작가님에게만 보입니다.') : null, el('header', {}, el('time', { dateTime: p.date }, day(p.date)), el('h1', {}, p.title || '제목 없는 글')));
  for (const b of p.blocks) { if (b.t === 'p') { for (const t of b.v.split(/\n\s*\n/)) if (t.trim()) art.append(el('p', {}, t.trim())); }
    else { const f = el('figure', {}, photo(b, '(min-width:1100px) 1000px, 92vw', b.c || `${p.title} ${n + 1}번째 그림`, !n++), b.c ? el('figcaption', {}, b.c) : null); f.style.setProperty('--r', b.w / b.h); art.append(f); } }
  const go = (x, t) => x ? el('a', { href: `?p=${x.id}` }, el('span', {}, t), x.title) : null;
  out.replaceChildren(art, el('nav', { className: 'jp__nav', 'aria-label': '다른 글' }, go(older, '이전 글'), go(newer, '다음 글'), el('a', { href: 'journal.html' }, el('span', {}, '작업일지'), '전체 글 보기'))); };
if (id) { head.hidden = true; one(); } else list();
