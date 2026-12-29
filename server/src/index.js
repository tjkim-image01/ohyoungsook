const DAY = 86400e3, enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const stretch = async (pw, salt) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), 256));
class Stop extends Error { constructor(status, message) { super(message); this.status = status; } }
const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const read = async (req, max) => { if (Number(req.headers.get('content-length')) > max) throw new Stop(413, '글이 너무 깁니다.'); const t = await req.text(); if (t.length > max) throw new Stop(413, '글이 너무 깁니다.');
  try { const o = JSON.parse(t); if (o && typeof o === 'object') return o; } catch {} throw new Stop(400, '보낸 내용을 읽지 못했습니다.'); };

// 들어온 회원의 id, 아니면 null. 정회원(active=1)만 들어온 것으로 본다.
const signedIn = async (req, db) => { const t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!/^[0-9a-f]{64}$/.test(t)) return null;
  return (await db.prepare('SELECT m.id FROM sessions s JOIN members m ON m.id=s.member WHERE s.hash=? AND s.expires>? AND m.active=1').bind(await sha(t), Date.now()).first())?.id || null; };
const newSession = async (db, member) => { const t = rand(32); await db.prepare('INSERT INTO sessions VALUES (?,?,?)').bind(await sha(t), member, Date.now() + 90 * DAY).run(); return { token: t }; };
// 비밀번호와 시작 코드는 15분에 8번까지만 틀릴 수 있다.
const guard = async (req, db) => { const ip = await sha(req.headers.get('cf-connecting-ip') || 'local'), since = Date.now() - 15 * 60e3;
  await db.prepare('DELETE FROM tries WHERE at<?').bind(since).run();
  if ((await db.prepare('SELECT COUNT(*) n FROM tries WHERE ip=?').bind(ip).first()).n >= 8) throw new Stop(429, '여러 번 틀려서 잠시 잠갔습니다. 15분 뒤에 다시 해 주세요.');
  await db.prepare('INSERT INTO tries VALUES (?,?)').bind(ip, Date.now()).run(); return () => db.prepare('DELETE FROM tries WHERE ip=?').bind(ip).run(); };

const KEY = /^[0-9a-f]{24}$/, ID = /^[a-z0-9-]{6,40}$/;
const clean = (b) => { if (!Array.isArray(b) || b.length > 200) throw new Stop(400, '글 형식이 맞지 않습니다.');
  return b.map((x) => { if (x?.t === 'p' && typeof x.v === 'string') return { t: 'p', v: x.v.slice(0, 20000) };
    if (x?.t === 'img' && KEY.test(x.k) && x.w > 0 && x.h > 0) return { t: 'img', k: x.k, w: Math.round(x.w), h: Math.round(x.h), c: String(x.c || '').slice(0, 300) };
    throw new Stop(400, '글 형식이 맞지 않습니다.'); }); };
const full = (r) => r && { ...r, blocks: JSON.parse(r.blocks) };
const card = (r) => { const b = JSON.parse(r.blocks), i = b.find((x) => x.t === 'img'); return { id: r.id, title: r.title, date: r.date, status: r.status, updated: r.updated, cover: i || null, text: b.filter((x) => x.t === 'p').map((x) => x.v).join(' ').replace(/\s+/g, ' ').trim().slice(0, 160) }; };
const ORDER = 'ORDER BY date DESC, created DESC, id DESC';

const savePost = async (me, id, o, env) => { const db = env.DB, now = Date.now();
  if (typeof o.title !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(o.date) || !['draft', 'public', 'trash'].includes(o.status)) throw new Stop(400, '글 형식이 맞지 않습니다.');
  const title = o.title.trim().slice(0, 200), blocks = clean(o.blocks), keys = [...new Set(blocks.filter((x) => x.t === 'img').map((x) => x.k))];
  if (o.status === 'public' && !title) throw new Stop(400, '제목을 적어 주세요.');
  const rev = Number(o.rev) || 0, body = JSON.stringify(blocks);
  const r = rev ? await db.prepare('UPDATE posts SET title=?,date=?,blocks=?,status=?,rev=rev+1,updated=? WHERE id=? AND member=? AND rev=?').bind(title, o.date, body, o.status, now, id, me, rev).run()
    : await db.prepare('INSERT OR IGNORE INTO posts VALUES (?,?,?,?,?,?,1,?,?)').bind(id, me, title, o.date, body, o.status, now, now).run();
  if (!r.meta.changes) throw new Stop(409, '이 글을 다른 기기나 다른 창에서 먼저 고쳤습니다.');
  await db.batch([db.prepare('UPDATE images SET loose_since=? WHERE post=? AND loose_since IS NULL').bind(now, id), ...keys.map((k) => db.prepare('UPDATE images SET post=?, loose_since=NULL WHERE key=? AND member=?').bind(id, k, me))]);
  return full(await db.prepare('SELECT * FROM posts WHERE id=?').bind(id).first()); };
// 작가 페이지. 그림은 자기가 올린 것만 쓸 수 있고, 빠진 그림은 글과 같이 30일 뒤에 지운다.
const WALLS = ['white', 'stone', 'sky', 'sand', 'green', 'yellow', 'pink', 'plum', 'blue', 'night'];
const cleanMe = (d) => { const s = (v, n) => String(v ?? '').trim().slice(0, n), list = (v, n) => Array.isArray(v) ? v.slice(0, n) : [], pic = (x) => x && KEY.test(x.k) && x.w > 0 && x.h > 0 ? { k: x.k, w: Math.round(x.w), h: Math.round(x.h) } : null;
  const works = list(d?.works, 100).map((x) => pic(x) && { ...pic(x), title: s(x.title, 120), year: s(x.year, 20), mat: s(x.mat, 80), size: s(x.size, 60), say: s(x.say, 2000) }).filter(Boolean);
  return { en: s(d?.en, 60), roster: s(d?.roster, 30), group: s(d?.group, 60), line: s(d?.line, 120), wall: WALLS.includes(d?.wall) ? d.wall : 'white', note: s(d?.note, 8000), works, cover: works.some((x) => x.k === d?.cover) ? d.cover : works[0]?.k || '', face: pic(d?.face),
    bio: list(d?.bio, 20).map((x) => ({ h: s(x?.h, 40), t: s(x?.t, 2000) })).filter((x) => x.h || x.t), links: list(d?.links, 8).map((x) => ({ t: s(x?.t, 40), u: s(x?.u, 300) })).filter((x) => x.t && /^https?:\/\/[^\s"'<>]+$/.test(x.u)) }; };
const page = (r) => r && { id: r.id, name: r.name, open: !!r.open, rev: r.rev || 0, ...(r.data ? JSON.parse(r.data) : {}) };
const onePage = async (db, id) => page(await db.prepare('SELECT m.id,m.name,p.open,p.rev,p.data FROM members m LEFT JOIN profiles p ON p.member=m.id WHERE m.id=?').bind(id).first());
const saveMe = async (me, o, db) => { const data = cleanMe(o.data), now = Date.now(), rev = Number(o.rev) || 0, open = o.open ? 1 : 0, body = JSON.stringify(data), keys = JSON.stringify([...new Set([...data.works.map((x) => x.k), ...(data.face ? [data.face.k] : [])])]);
  if ((await db.prepare('SELECT COUNT(*) n FROM images WHERE member=? AND key IN (SELECT value FROM json_each(?))').bind(me, keys).first()).n !== JSON.parse(keys).length) throw new Stop(400, '찾을 수 없는 그림이 있습니다. 그림을 다시 올려 주세요.');
  const r = rev ? await db.prepare('UPDATE profiles SET open=?,data=?,rev=rev+1,updated=? WHERE member=? AND rev=?').bind(open, body, now, me, rev).run() : await db.prepare('INSERT OR IGNORE INTO profiles VALUES (?,?,?,1,?)').bind(me, open, body, now).run();
  if (!r.meta.changes) throw new Stop(409, '다른 창에서 먼저 고쳤습니다. 새로고침한 뒤 다시 해 주세요.');
  await db.batch([db.prepare('UPDATE images SET loose_since=? WHERE post=? AND loose_since IS NULL').bind(now, `@${me}`), db.prepare('UPDATE images SET post=?, loose_since=NULL WHERE member=? AND key IN (SELECT value FROM json_each(?))').bind(`@${me}`, me, keys)]); };
const allShows = async (db, who) => (await db.prepare('SELECT year,period,kind,title,place,people FROM shows WHERE member=? ORDER BY year DESC, id').bind(who).all()).results;
// 전시 자료는 통째로 바꾼다. 바꾸기 직전 것을 남겨 되돌릴 수 있게 한다.
const saveShows = async (me, o, db) => { if (!Array.isArray(o.shows) || o.shows.length > 5000) throw new Stop(400, '전시 자료는 5,000건까지 담을 수 있습니다.'); const cut = (v, n) => String(v ?? '').trim().slice(0, n);
  const rows = o.shows.map((s) => { const r = [Number(s?.year), cut(s?.period, 60), cut(s?.kind, 30) || '전시', cut(s?.title, 200), cut(s?.place, 200), cut(s?.people, 6000)]; if (!Number.isInteger(r[0]) || r[0] < 1900 || r[0] > 2100 || !r[3]) throw new Stop(400, '연도나 전시명이 빠진 전시가 있습니다.'); return r; });
  const body = JSON.stringify(rows); if (enc.encode(body).length > 1.8e6) throw new Stop(413, '전시 자료가 너무 큽니다.');
  const old = await allShows(db, me), won = await db.prepare('UPDATE members SET shows_rev=shows_rev+1 WHERE id=? AND shows_rev=?').bind(me, Number(o.rev) || 0).run(); if (!won.meta.changes) throw new Stop(409, '다른 창에서 전시 자료를 먼저 바꿨습니다. 새로고침한 뒤 다시 해 주세요.');
  const pick = [0, 1, 2, 3, 4, 5].map((i) => `json_extract(value,'$[${i}]')`).join(',');
  await db.batch([...(old.length ? [db.prepare('INSERT INTO shows_back (member,at,rows) VALUES (?,?,?)').bind(me, Date.now(), JSON.stringify(old))] : []), db.prepare('DELETE FROM shows_back WHERE member=?1 AND id NOT IN (SELECT id FROM shows_back WHERE member=?1 ORDER BY id DESC LIMIT 5)').bind(me), db.prepare('DELETE FROM shows WHERE member=?').bind(me), db.prepare(`INSERT INTO shows (member,year,period,kind,title,place,people) SELECT ?,${pick} FROM json_each(?) ORDER BY key`).bind(me, body)]); };
const myShows = async (db, me) => { const b = await db.prepare('SELECT at,rows FROM shows_back WHERE member=? ORDER BY id DESC LIMIT 1').bind(me).first(); return { shows: await allShows(db, me), rev: (await db.prepare('SELECT shows_rev r FROM members WHERE id=?').bind(me).first()).r, back: b && { at: b.at, shows: JSON.parse(b.rows) } }; };
// 지운 글은 30일, 글에서 뺀 그림은 30일 뒤에 완전히 없앤다.
const sweep = async (env) => { const db = env.DB, old = Date.now() - 30 * DAY;
  const gone = (await db.prepare("SELECT id FROM posts WHERE status='trash' AND updated<? LIMIT 20").bind(old).all()).results;
  for (const { id } of gone) await db.batch([db.prepare('UPDATE images SET loose_since=1 WHERE post=?').bind(id), db.prepare('DELETE FROM posts WHERE id=?').bind(id)]);
  const pics = (await db.prepare('SELECT key FROM images WHERE loose_since<? LIMIT 50').bind(old).all()).results;
  if (pics.length) { await env.PICS.delete(pics.flatMap(({ key }) => [key, key + '-s'])); await db.batch(pics.map(({ key }) => db.prepare('DELETE FROM images WHERE key=?').bind(key))); }
  await db.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now()).run(); };

const route = async (req, env, ctx) => { const url = new URL(req.url), by = String(url.searchParams.get('by') || ''), p = url.pathname.split('/').filter(Boolean), at = `${req.method} /${p[0] || ''}`, db = env.DB;
  if (at === 'GET /img' && /^[0-9a-f]{24}(-s)?$/.test(p[1])) { const o = await env.PICS.get(p[1]); if (!o) throw new Stop(404, '그림이 없습니다.');
    return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', etag: o.httpEtag } }); }
  if (at === 'GET /posts' && !p[1]) { const from = Math.max(0, Number(url.searchParams.get('from')) || 0) | 0, r = (await db.prepare(`SELECT * FROM posts WHERE member=? AND status='public' ${ORDER} LIMIT 11 OFFSET ?`).bind(by, from).all()).results;
    return json({ posts: r.slice(0, 10).map(card), more: r.length > 10 }); }
  if (at === 'GET /posts' && ID.test(p[1])) { const r = await db.prepare('SELECT * FROM posts WHERE id=?').bind(p[1]).first();
    if (!r || (by && r.member !== by) || (r.status !== 'public' && r.member !== (await signedIn(req, db)))) throw new Stop(404, '글을 찾지 못했습니다.');
    const all = (await db.prepare(`SELECT id,title FROM posts WHERE member=? AND status='public' ${ORDER}`).bind(r.member).all()).results, i = all.findIndex((x) => x.id === r.id);
    return json({ post: full(r), newer: i > 0 ? all[i - 1] : null, older: i >= 0 ? all[i + 1] || null : null }); }
  if (at === 'GET /shows') return json({ shows: await allShows(db, by) });
  if (at === 'GET /members' && !p[1]) return json({ members: (await db.prepare('SELECT m.id,m.name,p.open,p.rev,p.data FROM members m JOIN profiles p ON p.member=m.id WHERE p.open=1 ORDER BY m.name, m.id').all()).results.map(page).map((x) => ({ id: x.id, name: x.name, roster: x.roster, group: x.group, line: x.line, wall: x.wall, cover: x.works.find((w) => w.k === x.cover) || null })) });
  if (at === 'GET /members' && ID.test(p[1])) { const x = await onePage(db, p[1]); if (!x || (!x.open && x.id !== (await signedIn(req, db)))) throw new Stop(404, '작가 페이지를 찾지 못했습니다.'); return json({ page: x }); }
  if (at === 'POST /login') { const { who, password } = await read(req, 2000), ok = await guard(req, db), name = String(who || '').trim();
    // 아이디로 찾고, 없으면 이름으로 찾는다. 이름이 같은 회원이 둘이면 아이디를 써야 한다.
    const same = (await db.prepare('SELECT * FROM members WHERE id=?1 OR name=?1 ORDER BY id=?1 DESC LIMIT 3').bind(name).all()).results, m = same.length === 1 || same[0]?.id === name ? same[0] : null;
    if (same.length > 1 && !m) throw new Stop(403, '이름이 같은 회원이 있습니다. 받으신 아이디로 들어와 주세요.');
    if (m && !m.active) throw new Stop(403, '지금은 글쓰기가 쉬고 있는 회원입니다.');
    if (!m?.password) throw new Stop(403, '아직 비밀번호를 만들지 않았습니다. 받으신 시작 주소로 들어와 주세요.');
    const [salt, hash] = m.password.split(':'); if ((await stretch(String(password || ''), salt)) !== hash) throw new Stop(403, '비밀번호가 맞지 않습니다.'); await ok(); return json({ ...(await newSession(db, m.id)), id: m.id }); }
  if (at === 'POST /setup') { const { code, password } = await read(req, 2000), ok = await guard(req, db);
    if (String(password || '').length < 8) throw new Stop(400, '비밀번호는 여덟 글자 이상으로 정해 주세요.');
    const salt = rand(16), hash = `${salt}:${await stretch(password, salt)}`;
    const m = await db.prepare('UPDATE members SET password=?, start_hash=NULL, start_until=NULL WHERE start_hash=? AND start_until>? AND active=1 RETURNING id').bind(hash, await sha(String(code || '')), Date.now()).first();
    if (!m) throw new Stop(403, '이 시작 주소는 이미 썼거나 기간이 지났습니다.');
    await db.prepare('DELETE FROM sessions WHERE member=?').bind(m.id).run(); await ok(); return json({ ...(await newSession(db, m.id)), id: m.id }); }
  if (p[0] !== 'my') throw new Stop(404, '없는 주소입니다.');
  const me = await signedIn(req, db); if (!me) throw new Stop(401, '다시 들어와 주세요.');
  const my = `${req.method} /${p[1] || ''}`;
  if (my === 'POST /logout') { await db.prepare('DELETE FROM sessions WHERE hash=?').bind(await sha(req.headers.get('authorization').slice(7))).run(); return json({ ok: true }); }
  if (my === 'GET /posts') return json({ posts: (await db.prepare(`SELECT * FROM posts WHERE member=? ${ORDER}`).bind(me).all()).results.map(card) });
  if (my === 'PUT /posts' && ID.test(p[2])) { const post = await savePost(me, p[2], await read(req, 600000), env); ctx.waitUntil(sweep(env)); return json({ post }); }
  if (my === 'GET /page') return json({ page: await onePage(db, me) });
  if (my === 'PUT /page') { await saveMe(me, await read(req, 600000), db); ctx.waitUntil(sweep(env)); return json({ page: await onePage(db, me) }); }
  if (my === 'GET /shows') return json(await myShows(db, me));
  if (my === 'PUT /shows') { await saveShows(me, await read(req, 2.5e6), db); return json(await myShows(db, me)); }
  if (my === 'POST /images') { if (Number(req.headers.get('content-length')) > 9e6) throw new Stop(413, '그림이 너무 큽니다.');
    const f = await req.formData(), big = await f.get('big')?.arrayBuffer?.(), small = await f.get('small')?.arrayBuffer?.(), jpg = (b) => { const h = b && new Uint8Array(b, 0, Math.min(3, b.byteLength)); return h && h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff; };
    if (!jpg(big) || !jpg(small) || big.byteLength + small.byteLength > 9e6) throw new Stop(400, '그림을 읽지 못했습니다.');
    const k = rand(12); await db.prepare('INSERT INTO images VALUES (?,?,NULL,?)').bind(k, me, Date.now()).run(); await Promise.all([env.PICS.put(k, big), env.PICS.put(k + '-s', small)]); return json({ k }); }
  throw new Stop(404, '없는 주소입니다.'); };

export default { async fetch(req, env, ctx) { const origin = req.headers.get('origin'), ok = origin && env.SITES.split(' ').includes(origin);
  const cors = ok ? { 'access-control-allow-origin': origin, vary: 'Origin', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT', 'access-control-max-age': '86400' } : { vary: 'Origin' };
  let res; if (req.method === 'OPTIONS') res = new Response(null, { status: 204 });
  else try { res = await route(req, env, ctx); } catch (e) { if (!(e instanceof Stop)) console.error(e); res = json({ error: e instanceof Stop ? e.message : '서버에 문제가 생겼습니다. 잠시 뒤에 다시 해 주세요.' }, e.status || 500); }
  res = new Response(res.body, res); for (const [k, v] of Object.entries(cors)) res.headers.set(k, v); return res; } };
