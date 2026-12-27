import fs from 'node:fs'; import { createHash } from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as D from './data.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sizes = JSON.parse(fs.readFileSync(path.join(root, 'build/sizes.json'), 'utf8'));
const { site, works, series } = D; const S = Object.fromEntries(series.map((s) => [s.id, s]));
const ver = createHash('sha256').update(['style.css', 'site.js', 'api.js', 'journal.js', 'shows.js', 'sheet.js', 'write.js'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('')).digest('hex').slice(0, 8);
const ratio = (n) => (sizes[n].l[0] / sizes[n].l[1]).toFixed(4);
const img = (n, alt, sz, extra = 'loading="lazy"') => { const [w, h] = sizes[n].l, s = sizes[n]['-s'][0];
  return `<img src="img/${n}.webp"${s < w ? ` srcset="img/${n}-s.webp ${s}w, img/${n}.webp ${w}w" sizes="${sz}"` : ''} width="${w}" height="${h}" alt="${alt}" decoding="async" ${extra}>`; };
const nav = [['index.html#works', '작품'], ['note.html', '작가노트'], ['journal.html', '작업일지'], ['exhibitions.html', '전시'], ['about.html', '작가']];
const page = (file, title, desc, body, cls = '', { js = 'site.js', secret = false } = {}) => fs.writeFileSync(path.join(root, file), `<!DOCTYPE html>
<html lang="ko" data-member="${site.member}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">${site.open && !secret ? '' : '\n<meta name="robots" content="noindex">'}${secret ? `\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' ${site.api} http://127.0.0.1:8790; img-src 'self' ${site.api} http://127.0.0.1:8790 blob:; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; object-src 'none'; base-uri 'none'; form-action 'self'">\n<meta name="referrer" content="no-referrer">` : ''}
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:image" content="${site.url}img/w03.webp"><meta property="og:url" content="${site.url}${file === 'index.html' ? '' : file}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@400;600;900&display=swap">
<link rel="stylesheet" href="style.css?v=${ver}">
</head>
<body class="${cls}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top"><div class="wrap top__in">
<a class="mark" href="index.html" aria-label="오영숙 첫 화면">오영숙 <span lang="en">${site.en}</span></a>
<nav aria-label="주 메뉴"><ul>${nav.map(([h, t]) => `<li><a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></nav>
</div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap foot__in">
<p class="foot__name">오영숙</p>
<ul><li><a href="${site.insta}">인스타그램 @5.osook</a></li><li><a href="about.html#contact">작품·전시 문의</a></li></ul>
<p class="foot__legal">작품과 글의 저작권은 오영숙 작가에게 있습니다. © 2026 Oh Youngsook</p>
</div></footer>
<script src="${js}?v=${ver}" ${js === 'site.js' ? 'defer' : 'type="module"'}></script>
</body>
</html>
`);
const cap = (w) => `${S[w.s].name}, ${w.y}, ${w.size}`;
const block = (id) => { if (id === 'empty') return `<li class="block seat" style="--r:.66"><div class="seat__in"><p>의자는 점유의 대상이 아니라, 하나의 가능성으로서의 자리이다.</p><a href="note.html">작가노트 읽기</a></div></li>`;
  const w = works[id]; return `<li class="block" data-series="${w.s}" style="--r:${ratio(id)}"><figure><button type="button" class="work" data-work="${id}" aria-label="${cap(w)} 크게 보기">${img(id, w.alt, `(min-width:760px) ${Math.round(ratio(id) * 34)}vw, 92vw`)}</button><figcaption>${cap(w)}</figcaption></figure></li>`; };
const rows = (r) => `<table class="log"><tbody>${r.map(([d, t, p]) => `<tr><th scope="row">${d}</th><td>${t}</td><td>${p}</td></tr>`).join('')}</tbody></table>`;

page('index.html', '오영숙: 자아, 짓다', '의자를 그려 흔들리는 자아를 다시 세우는 화가 오영숙의 작품, 작가노트, 전시.', `
<section class="hero">
<div class="hero__photo">${img('v4', '흰 전시장 벽에 노랑, 초록 바탕의 의자 그림들이 걸린 갤러리 마무 초대전 전경', '100vw', 'fetchpriority="high"')}</div>
<div class="wrap hero__in">
<h1>자아, 짓다.</h1>
<div class="hero__say"><p>오영숙은 의자를 그려, 흔들리는 자아를 다시 세웁니다.</p>
<p class="acts"><a class="btn" href="#works">작품 보기</a><a class="btn btn--line" href="about.html#film">소개 영상</a></p></div>
</div>
</section>
<div class="strip"><dl class="wrap">
<div><dt>최근 전시</dt><dd>사하 국립미술관, 야쿠츠크</dd></div>
<div><dt>최근 개인전</dt><dd>자아, 짓다. 갤러리 앨리스</dd></div>
<div><dt>전시 전경</dt><dd>갤러리 마무 초대전</dd></div>
</dl></div>
<section class="wrap works" id="works" aria-labelledby="works-h">
<div class="works__head"><h2 id="works-h">한 층씩 쌓은 의자</h2>
<div class="seg" role="group" aria-label="시리즈 고르기"><button type="button" aria-pressed="true" data-filter="all">전체</button>${series.map((s) => `<button type="button" aria-pressed="false" data-filter="${s.id}">${s.name}</button>`).join('')}</div></div>
<p class="works__say" aria-live="polite" data-say>모두 캔버스에 아크릴. 붙인 재료 없이 작품 전체가 물감입니다.</p>
<div class="wall" data-wall>${D.courses.map((c) => `<ul class="course">${c.map(block).join('')}</ul>`).join('\n')}</div>
</section>
<section class="why"><div class="wrap why__in">
<h2>왜 의자인가</h2>
<div><p class="why__big">“관람자는 그 빈 자리를 통해 자기 안의 중심과 마주하게 되며, 작품은 존재의 구조에 대한 사유의 장을 형성한다.”</p>
<p><a class="more" href="note.html">작가노트 전문과 네 시리즈</a></p></div>
</div></section>
<section class="growth" aria-labelledby="growth-h"><div class="wrap"><h2 id="growth-h">2021년의 선, 2026년의 구조</h2></div>
<ul class="rail" tabindex="0" aria-label="연도별 의자 그림, 옆으로 넘겨 보기">${D.growth.map(([n, y, t, s, alt]) => `<li style="--r:${ratio(n)}">${img(n, alt || works[n].alt, '420px')}<p><b>${y}</b>${t}, ${s}</p></li>`).join('')}</ul></section>
<section class="wrap recent" aria-labelledby="recent-h"><h2 id="recent-h">2026년, 네 나라의 벽에</h2>
${rows([D.y2026[0], D.y2026[1], D.y2026[6], D.y2026[9], ['05.01 ~ 05.15', '개인전 「자아, 짓다」', '갤러리 앨리스, 평촌']])}
<p><a class="more" href="exhibitions.html">전시 이력 모두 보기</a></p></section>
<dialog class="view" data-view aria-label="작품 크게 보기"><div class="view__art" data-view-art></div>
<div class="view__bar"><div><p class="view__t" data-view-t></p><p data-view-m></p></div><div class="view__nav"><button type="button" data-prev>이전</button><button type="button" data-next>다음</button><button type="button" data-close>닫기</button></div></div></dialog>
<script type="application/json" id="works-data">${JSON.stringify({ works: Object.fromEntries(D.courses.flat().filter((i) => works[i]).map((i) => [i, { t: S[works[i].s].name, m: `캔버스에 아크릴, ${works[i].size}, ${works[i].y}`, g: works[i].g, a: works[i].alt }])), say: Object.fromEntries(series.map((s) => [s.id, s.short])) })}</script>`, 'home');

page('note.html', '작가노트: 오영숙', '자기분화에서 출발한 오영숙의 자아, 짓다 연작 작가노트와 네 시리즈 소개.', `
<section class="wrap note">
<figure class="note__art">${img('w01', works.w01.alt, '(min-width:760px) 40vw, 92vw', 'fetchpriority="high"')}<figcaption>${cap(works.w01)}</figcaption></figure>
<div class="note__text"><h1>자아를<br>짓는 일</h1>
<p>본 작업은 ‘자기분화(Self-differentiation)’라는 개념에서 출발한다. 자기분화란 타인과의 관계를 단절하는 것이 아니라, 관계 속에서도 자율적인 중심을 유지하는 상태를 의미한다. 이는 외부의 시선과 환경 속에서도 흔들리지 않는 내적 기준에 관한 탐구이다.</p>
<p>‘자아기초건축’ 연작은 이러한 내적 중심을 하나의 기초 구조로 삼아, 존재를 구축하는 과정을 회화적으로 풀어낸 작업이다. 화면 위에 반복적으로 쌓이는 선과 면은 감정의 표출이라기보다, 무너짐에 대응하는 정신적 구조를 형성하는 시각적 언어에 가깝다.</p>
<p>나는 보이지 않는 내면을 지탱하는 최소한의 구조에 주목하며, 이를 회화적 설계의 방식으로 제시한다. 작품은 완결된 형태를 제안하기보다, 개인이 스스로를 지탱할 수 있는 조건과 균형에 대해 질문한다.</p>
<p>작품에 등장하는 의자는 특정 대상을 지시하지 않는다. 그것은 점유의 대상이 아니라, 하나의 가능성으로서의 자리이다. 관람자는 그 빈 자리를 통해 자기 안의 중심과 마주하게 되며, 작품은 존재의 구조에 대한 사유의 장을 형성한다.</p>
<p class="sign">오영숙</p></div></section>
<section class="ser ser--base"><div class="wrap ser__wide"><figure>${img('w02', works.w02.alt, '(min-width:760px) 62vw, 92vw')}<figcaption>${cap(works.w02)}</figcaption></figure>
<div><h2>자아기초건축</h2><p>보이지 않지만 반드시 존재해야 하는 기초 구조처럼, 자아 역시 관계와 경험 속에서 형성되고 구축된다. 의자는 인간 내면의 건축물로 재해석되며, 존재의 토대를 상징한다.</p></div></div></section>
<section class="ser ser--axis"><div class="wrap ser__cross"><h2>수직과 수평의 미학</h2>
<p class="v">수직은 신념과 정체성, 내면의 중심을 의미한다.</p><figure>${img('w14', works.w14.alt, '(min-width:760px) 40vw, 92vw')}<figcaption>${cap(works.w14)}</figcaption></figure>
<p class="h">수평은 타인과의 관계와 사회적 연결을 상징한다. 두 방향의 긴장과 조화는 인간이 스스로를 유지하며 세상과 연결되는 방식을 보여준다.</p></div></section>
<section class="ser ser--mind"><div class="wrap ser__pair"><h2>의식과 무의식</h2>
<figure>${img('w09', works.w09.alt, '(min-width:760px) 44vw, 92vw')}<figcaption>의식은 논리와 판단, 사회적 자아를 나타낸다.</figcaption></figure>
<figure>${img('w10', works.w10.alt, '(min-width:760px) 44vw, 92vw')}<figcaption>무의식은 기억과 감정, 설명할 수 없는 내면의 흐름을 담고 있다.</figcaption></figure></div></section>
<section class="ser ser--authority"><div class="wrap ser__seat"><div><h2>아름다운 권위</h2><p>작품 속 권위는 타인을 누르는 힘이 아니라 자신을 바로 세우고 책임지는 성숙함에서 비롯된다. 흔들리는 구조 속에서도 중심을 잃지 않는 모습은 인간이 추구해야 할 진정한 권위의 모습을 상징한다.</p></div>
<figure>${img('w15', works.w15.alt, '(min-width:760px) 48vw, 92vw')}<figcaption>${cap(works.w15)}</figcaption></figure></div></section>
<section class="wrap critic"><h2>의자 담론</h2><blockquote><p>오영숙의 의자는 형상과 비형상의 경계를 넘나들며 인간의 내면과 존재의 의미를 질문한다. 의자는 더 이상 일상적 사물이 아니라 자아와 관계, 질서와 감성, 현실과 이상이 교차하는 상징적 공간으로 확장된다.</p></blockquote><p class="by">금보성, 한국예술가협회 이사장. 평론 「의자 담론」에서</p></section>`, 'p-note');

page('exhibitions.html', '전시: 오영숙', '오영숙 작가의 개인전, 초대전과 국내외 단체전, 아트페어 이력.', `
<section class="wrap exh__head"><h1>의자가<br>놓인 곳</h1><figure>${img('v5', '흰 벽을 따라 의자 그림이 이어지는 갤러리 마무 초대전 전경', '(min-width:760px) 60vw, 92vw', 'fetchpriority="high"')}<figcaption>갤러리 마무 초대전</figcaption></figure></section>
<section class="wrap index" aria-label="전시 색인">
<form class="find" role="search" data-find hidden><div class="find__q"><label for="q">전시 찾기</label><input id="q" type="search" data-q placeholder="전시명, 장소로 찾기" autocomplete="off"></div>
<div class="find__y"><label for="y">해</label><select id="y" data-y></select></div>
<div class="seg" role="group" aria-label="전시 구분" data-k></div></form>
<div class="find__sum"><p aria-live="polite" data-sum></p><button type="button" class="wr-link" data-all hidden>모두 보기</button></div>
<div data-shows>${[...new Set(D.shows.map((s) => s.year))].sort((a, b) => b - a).map((y) => `<section class="ix"><h2>${y}</h2><table class="log"><tbody>${D.shows.filter((s) => s.year === y).map((s) => `<tr><th scope="row">${s.period}</th><td>${s.title}</td><td>${s.place}</td><td>${s.kind}</td></tr>`).join('')}</tbody></table></section>`).join('')}</div>
<p class="aside">개인전 27회, 국내외 아트페어 28회 가운데 자료로 정리한 전시입니다.</p></section>
<section class="wrap exh__photos"><figure style="--r:${ratio('v2')}">${img('v2', '작가 사진이 담긴 큰 배너와 색색의 의자 그림이 걸린 아가갤러리 전시장', '(min-width:760px) 60vw, 92vw')}<figcaption>아가갤러리, 춘천</figcaption></figure><figure style="--r:${ratio('v1')}">${img('v1', '계단 위에서 내려다본 양평군립미술관 전시장', '(min-width:760px) 30vw, 92vw')}<figcaption>양평군립미술관</figcaption></figure></section>
<script type="application/json" id="shows-data">${JSON.stringify(D.shows)}</script>`, 'p-exh', { js: 'shows.js' });

page('about.html', '작가: 오영숙', '화가 오영숙의 약력, 소장처, 언론 보도와 작품 문의.', `
<section class="wrap film" id="film"><video controls playsinline preload="none" poster="video/intro.jpg" width="1920" height="1080" aria-label="오영숙 작가 소개 영상, 47초"><source src="video/intro.mp4" type="video/mp4"></video><button type="button" class="btn film__play" data-play hidden>소개 영상 재생, 47초</button></section>
<section class="wrap about"><div class="about__text"><h1>오영숙</h1><p class="about__en" lang="en">Oh Youngsook</p>
<p class="about__say">“불안정한 자아를 치유하고 보다 완전한 자아로 표상하는 방법을 모색하고 싶었다.”</p><p class="by">강원일보, 2020년 9월 3일</p>
<dl class="cv"><div><dt>학력</dt><dd>백석대학교 기독미술학과 석사 졸업<br>건국대학교 졸업</dd></div>
<div><dt>전시</dt><dd>개인전 27회, 국내외 아트페어 28회</dd></div>
<div><dt>소장</dt><dd>에티오피아 MCM 병원, 제주 명성아카데미하우스, 국내외 기업과 개인</dd></div>
<div><dt>책 표지</dt><dd>『역할놀이상담』, 2023</dd></div></dl></div>
<figure class="about__photo">${img('portrait', '작업 앞치마를 입고 자신의 의자 그림 앞에서 웃고 있는 오영숙 작가', '(min-width:760px) 44vw, 92vw', 'fetchpriority="high"')}</figure></section>
<section class="contact" id="contact"><div class="wrap contact__in"><h2>작품과 전시 문의</h2><p><a class="contact__mail" href="mailto:${site.email}">${site.email}</a></p><p>작업 소식은 <a href="${site.insta}">인스타그램 @5.osook</a>에 먼저 올라옵니다.</p></div></section>`, 'p-about');
page('journal.html', '작업일지: 오영숙', '화가 오영숙이 작업실에서 직접 쓰는 그림과 글.', `
<div class="wrap journal" data-journal><header class="journal__head" data-head><h1>작업일지</h1><p>작업실에서 직접 쓰는 그림과 글입니다.</p></header>
<div data-out><p class="jr-none">글을 불러오는 중입니다.</p></div>
<noscript><p>글을 보려면 브라우저의 자바스크립트를 켜 주세요.</p></noscript>
<p class="journal__own"><a href="write.html">작가 글쓰기</a></p></div>`, 'p-journal', { js: 'journal.js' });

page('write.html', '글쓰기: 오영숙', '작가 전용 글쓰기 화면.', `<div class="wrap write" data-write><p>불러오는 중입니다.</p></div>`, 'p-write', { js: 'write.js', secret: true });
console.log('built 6 pages');
