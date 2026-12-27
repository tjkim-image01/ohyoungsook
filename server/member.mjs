// 회원을 더하거나, 비밀번호를 (다시) 만드는 시작 주소를 뽑는다. 주소는 14일 안에 한 번만 쓸 수 있다.
//   node member.mjs oh-youngsook 오영숙 https://tjkim-image01.github.io/ohyoungsook/write.html
//   끝에 --local 을 붙이면 이 PC 시험용 저장소에 넣는다.
import { execFileSync } from 'node:child_process'; import { createHash, randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url)), local = process.argv.includes('--local'), [id, name, page] = process.argv.slice(2).filter((a) => a !== '--local');
if (!/^[a-z0-9-]{2,40}$/.test(id || '') || !name || /['";\\]/.test(name) || !/^https?:\/\//.test(page || '')) { console.error('쓰는 법: node member.mjs <영문-id> <이름> <글쓰기 주소>'); process.exit(1); }
const wrangler = process.env.WRANGLER || path.join(here, "../../painter'sroom/gallery/node_modules/wrangler/bin/wrangler.js");
const code = randomBytes(18).toString('base64url'), hash = createHash('sha256').update(code).digest('hex'), now = Date.now();
execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'artist-blog', local ? '--local' : '--remote', '--yes', '--command', `INSERT INTO members (id,name,start_hash,start_until,created) VALUES ('${id}','${name}','${hash}',${now + 14 * 86400e3},${now}) ON CONFLICT(id) DO UPDATE SET start_hash=excluded.start_hash, start_until=excluded.start_until`], { cwd: here, stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`${page}#start=${code}`);
