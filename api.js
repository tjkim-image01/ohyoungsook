export const HERE = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
export const API = HERE ? 'http://127.0.0.1:8790' : 'https://artist-blog.godpainter.workers.dev';
export const WHO = document.documentElement.dataset.member;
const SLOT = `artist-blog:${WHO}`;
export const box = { get: (k) => { try { return JSON.parse(localStorage.getItem(`${SLOT}:${k}`)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(`${SLOT}:${k}`, JSON.stringify(v)); return true; } catch { return false; } }, del: (k) => { try { localStorage.removeItem(`${SLOT}:${k}`); } catch {} } };
export const pic = (k, small) => `${API}/img/${k}${small ? '-s' : ''}`;
export const day = (d) => { const [y, m, n] = d.split('-').map(Number); return `${y}년 ${m}월 ${n}일`; };
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); n.append(...kids.filter((x) => x != null)); return n; };
export const call = async (path, { method = 'GET', body } = {}) => { const token = box.get('token'), headers = token ? { authorization: `Bearer ${token}` } : {};
  if (body && !(body instanceof FormData)) { headers['content-type'] = 'application/json'; body = JSON.stringify(body); }
  let r; try { r = await fetch(API + path, { method, body, headers }); } catch { throw Object.assign(new Error('인터넷 연결을 확인하고 다시 해 주세요.'), { status: 0 }); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || '잠시 뒤에 다시 해 주세요.'), { status: r.status }); return d; };
