-- active: 1 = 정회원(글을 쓸 수 있음), 0 = 쉬는 회원(글은 남고 쓰기만 막힘)
CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, password TEXT, start_hash TEXT, start_until INTEGER, shows_rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, member TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL, blocks TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('draft','public','trash')), rev INTEGER NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS posts_by_date ON posts (member, status, date DESC, created DESC);
CREATE TABLE IF NOT EXISTS images (key TEXT PRIMARY KEY, member TEXT NOT NULL, post TEXT, loose_since INTEGER);
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, member TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tries (ip TEXT NOT NULL, at INTEGER NOT NULL);
-- 전시 자료. year 는 해, people 은 참여 작가를 쉼표로 이은 것. shows_back 은 바꾸기 직전 자료(회원마다 최근 5벌)
CREATE TABLE IF NOT EXISTS shows (id INTEGER PRIMARY KEY, member TEXT NOT NULL, year INTEGER NOT NULL, period TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, place TEXT NOT NULL, people TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS shows_by_member ON shows (member, year DESC, id);
-- 작가 페이지: 소개, 작품, 약력(data 는 JSON). open 1 = 누구나 볼 수 있음
CREATE TABLE IF NOT EXISTS profiles (member TEXT PRIMARY KEY, open INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL, rev INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS shows_back (id INTEGER PRIMARY KEY, member TEXT NOT NULL, at INTEGER NOT NULL, rows TEXT NOT NULL);
