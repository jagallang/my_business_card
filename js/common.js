/* 명함교환 프로토타입 공통 기능 (서버 없음) */
'use strict';

/* 디자인(배치) 3종 */
const DESIGNS = {
  classic: { label: '클래식', desc: '색 배경 + 큰 이름' },
  band: { label: '띠', desc: '위쪽 색 띠 + 흰 바탕' },
  minimal: { label: '미니멀', desc: '연한 바탕 + 색 이름' }
};
/* 색상: c = 바탕색, on = 바탕 위 글자, onSub = 바탕 위 보조 글자, ink = 흰 바탕 위에 쓸 수 있는 진한 색 */
const COLORS = {
  violet: { label: '보라', c: '#5B4CFF', on: '#FFFFFF', onSub: '#E6E4FF', ink: '#4B3DF0' },
  navy: { label: '네이비', c: '#1E3A8A', on: '#FFFFFF', onSub: '#D6DEF5', ink: '#1E3A8A' },
  sky: { label: '하늘', c: '#0369A1', on: '#FFFFFF', onSub: '#D3ECF8', ink: '#0369A1' },
  mint: { label: '민트', c: '#0B7A64', on: '#FFFFFF', onSub: '#D2F2EA', ink: '#0B7A64' },
  coral: { label: '코랄', c: '#FF7A59', on: '#3B1406', onSub: '#5A1F0A', ink: '#C2410C' },
  red: { label: '레드', c: '#C8323A', on: '#FFFFFF', onSub: '#F8D9DB', ink: '#C8323A' },
  pink: { label: '핑크', c: '#C2367E', on: '#FFFFFF', onSub: '#F7D7E8', ink: '#B02D70' },
  yellow: { label: '옐로', c: '#FEE500', on: '#191600', onSub: '#4A4300', ink: '#6E5B00' },
  black: { label: '블랙', c: '#17152B', on: '#FFFFFF', onSub: '#C8C6DA', ink: '#17152B' }
};
/* 예전 링크(s=violet/white/black) 호환 */
const LEGACY = { violet: ['classic', 'violet'], white: ['minimal', 'coral'], black: ['classic', 'black'] };
function mixHex(hex, withHex, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(withHex.slice(1), 16);
  const ch = (x, s) => (x >> s) & 255;
  const m = (s) => Math.round(ch(a, s) * t + ch(b, s) * (1 - t));
  return '#' + ((1 << 24) + (m(16) << 16) + (m(8) << 8) + m(0)).toString(16).slice(1);
}
function themeOf(card) {
  const col = COLORS[card.k] || COLORS.violet;
  const d = DESIGNS[card.s] ? card.s : 'classic';
  if (d === 'classic') return { design: d, col: col, bg: col.c, fg: col.on, sub: col.onSub, deco: col.on === '#FFFFFF' ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.07)', accent: col.on, border: '' };
  if (d === 'band') return { design: d, col: col, bg: '#FFFFFF', fg: '#17152B', sub: '#55526B', deco: col.c, accent: col.ink, border: '#E2E0EE' };
  return { design: d, col: col, bg: mixHex(col.c, '#FFFFFF', 0.08), fg: '#17152B', sub: '#55526B', deco: mixHex(col.c, '#FFFFFF', 0.16), accent: col.ink, border: mixHex(col.c, '#FFFFFF', 0.22) };
}

const SAMPLE_CARD = { n: '홍길동', t: '대표', c: '루프랩', p: '010-1234-5678', e: 'hong@looplab.example', i: '중소 제조공장 재고를 AI로 예측합니다', s: 'classic', k: 'violet' };

const KEYS = { me: 'mh.me', book: 'mh.book', event: 'mh.event' };

/* ---------- 저장소 (이 폰 브라우저에만) ---------- */
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
};

function getMe() { return store.get(KEYS.me, null); }
function setMe(card) { return store.set(KEYS.me, card); }
function getBook() { return store.get(KEYS.book, []); }
function addToBook(entry) {
  const book = getBook();
  const id = entry.id || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  const dupe = entry.p ? book.findIndex((b) => b.p && b.p.replace(/\D/g, '') === entry.p.replace(/\D/g, '')) : -1;
  const item = Object.assign({ id: id, at: Date.now(), ev: getEvent() }, entry);
  if (dupe >= 0) book.splice(dupe, 1, Object.assign({}, book[dupe], item, { id: book[dupe].id }));
  else book.unshift(item);
  if (!store.set(KEYS.book, book)) {
    // 사진 때문에 용량이 넘치면 사진 없이 저장
    item.photo = '';
    store.set(KEYS.book, book);
  }
  return item;
}
function removeFromBook(id) { store.set(KEYS.book, getBook().filter((b) => b.id !== id)); }
function getEvent() { return store.get(KEYS.event, ''); }
function setEvent(name) { store.set(KEYS.event, name); }

/* ---------- 링크 안에 명함 담기 ---------- */
function cleanCard(card) {
  const out = {};
  ['n', 't', 'c', 'p', 'e', 'i', 's', 'k'].forEach((k) => {
    const v = (card[k] || '').toString().replace(/[\u0000-\u001F\u007F]+/g, ' ').trim();
    if (v) out[k] = v.slice(0, k === 'i' ? 80 : 60);
  });
  if (LEGACY[out.s] && !out.k) { out.k = LEGACY[out.s][1]; out.s = LEGACY[out.s][0]; }
  if (!DESIGNS[out.s]) out.s = 'classic';
  if (!COLORS[out.k]) out.k = 'violet';
  return out;
}
function encodeCard(card) {
  const bytes = new TextEncoder().encode(JSON.stringify(cleanCard(card)));
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeCard(str) {
  try {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const card = JSON.parse(new TextDecoder().decode(bytes));
    return card && card.n ? cleanCard(card) : null;
  } catch (e) { return null; }
}
/* 짧은 형식: 키 이름 없이 배열로, 전화번호는 숫자만, 디자인·색은 한 글자 코드 */
const D_CODE = { classic: 'c', band: 'b', minimal: 'm' };
const K_CODE = { violet: 'v', navy: 'n', sky: 's', mint: 'm', coral: 'o', red: 'r', pink: 'p', yellow: 'y', black: 'k' };
function rev(o) { const r = {}; Object.keys(o).forEach((k) => { r[o[k]] = k; }); return r; }
const D_FROM = rev(D_CODE), K_FROM = rev(K_CODE);
function b64urlFromBytes(bytes) {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function bytesFromB64url(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function encodeCompact(card) {
  const c = cleanCard(card);
  const arr = [c.n || '', (c.p || '').replace(/[^\d+]/g, ''), c.c || '', c.t || '', c.e || '', c.i || '', (D_CODE[c.s] || 'c') + (K_CODE[c.k] || 'v')];
  while (arr.length > 2 && arr[arr.length - 2] === '') arr.splice(arr.length - 2, 1); // 뒤쪽 빈 칸 생략
  return b64urlFromBytes(new TextEncoder().encode(JSON.stringify(arr)));
}
function decodeCompact(str) {
  try {
    const arr = JSON.parse(new TextDecoder().decode(bytesFromB64url(str)));
    if (!Array.isArray(arr) || !arr[0]) return null;
    const code = arr[arr.length - 1] || 'cv';
    const fields = arr.slice(0, -1);
    const card = { n: fields[0], p: formatPhone(fields[1] || ''), c: fields[2], t: fields[3], e: fields[4], i: fields[5], s: D_FROM[code.charAt(0)] || 'classic', k: K_FROM[code.charAt(1)] || 'violet' };
    return cleanCard(card);
  } catch (e) { return null; }
}
/* 카톡 등은 '#' 앞 주소 단위로 미리보기를 저장함. 썸네일을 바꾸면 이 숫자를 올려 새로 읽게 함 */
const SHARE_VERSION = '3';
/* ---------- 짧은 링크 형식 (#4...) ----------
   한글 1글자=2바이트, 전화번호는 숫자 2개=1바이트로 압축 */
const D_LIST = ['classic', 'band', 'minimal'];
const K_LIST = ['violet', 'navy', 'sky', 'mint', 'coral', 'red', 'pink', 'yellow', 'black'];
function packText(str, out) {
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80) out.push(cp);
    else if (cp >= 0xAC00 && cp <= 0xD7A3) { const i = cp - 0xAC00; out.push(0x80 + (i >> 8), i & 0xFF); }
    else for (let j = 0; j < ch.length; j++) { const u = ch.charCodeAt(j); out.push(0xFF, u >> 8, u & 0xFF); }
  }
}
function unpackText(bytes, start) {
  let s = '', k = start;
  while (k < bytes.length) {
    const b = bytes[k];
    if (b < 0x80) { s += String.fromCharCode(b); k += 1; }
    else if (b <= 0xAB) { s += String.fromCharCode(0xAC00 + ((b - 0x80) << 8) + bytes[k + 1]); k += 2; }
    else if (b === 0xFF) { s += String.fromCharCode((bytes[k + 1] << 8) | bytes[k + 2]); k += 3; }
    else throw new Error('bad');
  }
  return s;
}
function encodeShort(card) {
  const c = cleanCard(card);
  const out = [];
  out.push(Math.max(0, D_LIST.indexOf(c.s)) * 16 + Math.max(0, K_LIST.indexOf(c.k)));
  const nib = (c.p || '').replace(/[^\d+]/g, '').split('').map((d) => (d === '+' ? 10 : +d));
  nib.push(15); if (nib.length % 2) nib.push(15);
  for (let j = 0; j < nib.length; j += 2) out.push(nib[j] * 16 + nib[j + 1]);
  const f = [c.n || '', c.c || '', c.t || '', c.e || '', c.i || ''];
  while (f.length > 1 && f[f.length - 1] === '') f.pop();
  f.forEach((t, j) => { if (j) out.push(0x1F); packText(t, out); });
  return b64urlFromBytes(new Uint8Array(out));
}
function decodeShort(str) {
  try {
    const b = bytesFromB64url(str);
    const s = D_LIST[b[0] >> 4] || 'classic', k = K_LIST[b[0] & 15] || 'violet';
    let p = '', j = 1, done = false;
    while (j < b.length && !done) {
      for (const n of [b[j] >> 4, b[j] & 15]) {
        if (n === 15) { done = true; break; }
        p += n === 10 ? '+' : String(n);
      }
      j++;
    }
    const f = unpackText(b, j).split('\x1f');
    if (!f[0]) return null;
    return cleanCard({ n: f[0], p: formatPhone(p), c: f[1] || '', t: f[2] || '', e: f[3] || '', i: f[4] || '', s, k });
  } catch (e) { return null; }
}
function cardUrl(card) {
  const u = new URL('card.html', location.href);
  u.search = '?v=' + SHARE_VERSION;
  u.hash = '4' + encodeShort(card);
  return u.toString();
}
function cardFromHash() {
  const m = location.hash.match(/^#4([A-Za-z0-9_-]+)$/);
  if (m) return decodeShort(m[1]);
  const c = location.hash.match(/[#&]c=([A-Za-z0-9_-]+)/);
  if (c) return decodeCompact(c[1]);
  const d = location.hash.match(/d=([A-Za-z0-9_-]+)/);
  return d ? decodeCard(d[1]) : null;
}

/* ---------- 문자 링크 (iPhone / 안드로이드 형식이 다름) ---------- */
function isIOS() { return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function smsHref(phone, body) {
  const num = (phone || '').replace(/[^\d+]/g, '');
  const sep = isIOS() ? '&' : '?';
  return 'sms:' + num + sep + 'body=' + encodeURIComponent(body);
}
function openSms(phone, body) { location.href = smsHref(phone, body); }
function isAndroid() { return /Android/i.test(navigator.userAgent); }
function isKakaoInApp() { return /KAKAOTALK/i.test(navigator.userAgent); }
function openExternalHref(url) { return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); }
function formatPhone(v) {
  const raw = (v || '').toString();
  if (/^\s*\+/.test(raw)) return '+' + raw.replace(/[^\d -]/g, '').trim().slice(0, 20); // 국제번호는 그대로
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.startsWith('02')) { // 서울 지역번호
    if (d.length <= 2) return d;
    if (d.length <= 5) return '02-' + d.slice(2);
    if (d.length <= 9) return '02-' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    return '02-' + d.slice(2, 6) + '-' + d.slice(6, 10);
  }
  if (d.length === 8 && /^1[5-9]/.test(d)) return d.slice(0, 4) + '-' + d.slice(4); // 1588-0000 등
  if (d.length < 4) return d;
  if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
  if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
}
function findPhone(text) {
  const m = (text || '').match(/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/);
  return m ? formatPhone(m[0]) : '';
}

/* ---------- 연락처 파일 (.vcf) ---------- */
function vcfEscape(v) { return (v || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m); }
function makeVcf(card, url) {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + vcfEscape(card.n) + ';;;;', 'FN:' + vcfEscape(card.n)];
  if (card.c) lines.push('ORG:' + vcfEscape(card.c));
  if (card.t) lines.push('TITLE:' + vcfEscape(card.t));
  if (card.p) lines.push('TEL;TYPE=CELL:' + card.p);
  if (card.e) lines.push('EMAIL;TYPE=INTERNET:' + card.e);
  if (card.i) lines.push('NOTE:' + vcfEscape(card.i));
  if (url) lines.push('URL:' + url);
  lines.push('END:VCARD');
  return lines.join('\r\n') + '\r\n';
}
/* 파일 이름: 이름_전화번호_명함 (파일 이름에 못 쓰는 글자는 뺌) */
function cardFileName(card, ext) {
  const base = [card.n || '명함', card.p || ''].filter(Boolean).join('_') + '_명함';
  return base.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_') + '.' + ext;
}
function downloadVcf(card, url) {
  const blob = new Blob([makeVcf(card, url)], { type: 'text/vcard;charset=utf-8' });
  downloadBlob(blob, cardFileName(card, 'vcf'));
}
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ---------- QR ---------- */
function qrMatrix(text, ecc) {
  const qr = qrcode(0, ecc || 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const rows = [];
  for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(qr.isDark(r, c)); rows.push(row); }
  return rows;
}
/* 칸 경계를 반올림해 모든 칸이 고르게 그려지게 함 (작게 보일 때도 잘 읽히도록) */
function drawQr(ctx, text, x, y, size, color, ecc) {
  const m = qrMatrix(text, ecc);
  const n = m.length;
  const cell = size / n;
  const edge = (i) => Math.round(i * cell);
  ctx.fillStyle = color || '#17152B';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (m[r][c]) ctx.fillRect(x + edge(c), y + edge(r), edge(c + 1) - edge(c), edge(r + 1) - edge(r));
  }
}
function renderQrCanvas(canvas, text, px) {
  const size = px || 600;
  const quiet = Math.round(size * 0.06);
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  drawQr(ctx, text, quiet, quiet, size - quiet * 2, '#17152B');
}

/* ---------- 명함 이미지 그리기 ---------- */
const CARD_W = 1050, CARD_H = 600;
const FONT = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
let fontsReady = null;
function ensureFonts() {
  if (!fontsReady) {
    fontsReady = (document.fonts && document.fonts.load)
      ? Promise.all(['400', '500', '700', '800'].map((w) => document.fonts.load(w + ' 40px "Noto Sans KR"', '가나다ABC012'))).catch(() => null)
      : Promise.resolve();
  }
  return fontsReady;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fitText(ctx, text, maxW) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
function drawCard(canvas, card, opts) {
  const o = opts || {};
  const th = themeOf(card);
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  const pad = 70;
  const name = card.n || '이름';
  const hasQr = !o.noQr && !!o.url;
  const textW = hasQr ? CARD_W - pad * 2 - 260 : CARD_W - pad * 2;
  const role = [card.c, card.t].filter(Boolean).join(' · ');

  // 바탕
  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  let nameY = 268, roleY = 322, introY = 374, nameColor = th.fg;
  if (th.design === 'classic') {
    ctx.fillStyle = th.deco;
    ctx.beginPath(); ctx.arc(CARD_W - 60, -60, 300, 0, Math.PI * 2); ctx.fill();
    if (card.c) {
      ctx.font = '700 30px ' + FONT; ctx.fillStyle = th.accent; ctx.textAlign = 'right';
      ctx.fillText(fitText(ctx, card.c, 380), CARD_W - pad, pad + 40); ctx.textAlign = 'left';
    }
  } else if (th.design === 'band') {
    ctx.fillStyle = th.col.c;
    ctx.fillRect(0, 0, CARD_W, 150);
    ctx.font = '800 34px ' + FONT; ctx.fillStyle = th.col.on;
    if (card.c) ctx.fillText(fitText(ctx, card.c, CARD_W - pad * 2), pad, 92);
    nameY = 262; roleY = 314; introY = 364;
  } else {
    // 미니멀
    ctx.fillStyle = th.deco;
    ctx.beginPath(); ctx.arc(CARD_W + 30, CARD_H + 30, 300, 0, Math.PI * 2); ctx.fill();
    if (card.c) { ctx.font = '700 26px ' + FONT; ctx.fillStyle = th.sub; ctx.fillText(fitText(ctx, card.c, textW), pad, pad + 30); }
    nameColor = th.col.ink;
    nameY = 236;
    ctx.fillStyle = th.col.ink;
    roundRect(ctx, pad, 262, 90, 8, 4); ctx.fill();
    roleY = 322; introY = 372;
  }
  if (th.border) { ctx.strokeStyle = th.border; ctx.lineWidth = 4; ctx.strokeRect(2, 2, CARD_W - 4, CARD_H - 4); }

  /* 이니셜 배지: 나중에 회사·개인 로고 이미지로 바꿀 자리라 우선 주석 처리
  roundRect(ctx, pad, pad, 96, 96, 28);
  ctx.fillStyle = th.fg; ctx.fill();
  ctx.fillStyle = th.bg;
  ctx.font = '800 46px ' + FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(name.charAt(0), pad + 48, pad + 52);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  */

  // 이름 · 직함 · 소개
  ctx.fillStyle = nameColor;
  ctx.font = '800 68px ' + FONT;
  ctx.fillText(fitText(ctx, name, textW), pad, nameY);
  ctx.fillStyle = th.sub;
  ctx.font = '500 32px ' + FONT;
  const roleText = th.design === 'classic' ? role : (card.t || '');
  if (roleText) ctx.fillText(fitText(ctx, roleText, textW), pad, roleY);
  if (card.i) { ctx.font = '400 27px ' + FONT; ctx.fillText(fitText(ctx, card.i, textW), pad, introY); }

  // 연락처
  ctx.fillStyle = th.fg;
  ctx.font = '700 32px ' + FONT;
  if (card.p) ctx.fillText(card.p, pad, 486);
  ctx.fillStyle = th.sub;
  ctx.font = '400 26px ' + FONT;
  if (card.e) ctx.fillText(fitText(ctx, card.e, textW), pad, 532);

  // QR
  if (hasQr) {
    const box = 240, bx = CARD_W - pad - box, by = CARD_H - pad - box;
    roundRect(ctx, bx, by, box, box, 24);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    if (th.design !== 'classic') { ctx.strokeStyle = '#E2E0EE'; ctx.lineWidth = 3; ctx.stroke(); }
    drawQr(ctx, o.url, bx + 14, by + 14, box - 28, '#17152B', 'L'); // 명함 속 작은 QR은 칸을 크게(L)
  }
  // 브랜드 표기
  ctx.font = '700 18px ' + FONT;
  ctx.fillStyle = th.sub;
  ctx.globalAlpha = 0.85;
  ctx.textAlign = 'right';
  ctx.fillText('마이비지니스카드', CARD_W - pad, CARD_H - 30);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
  return canvas;
}
function canvasToFile(canvas, filename) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(new File([b], filename, { type: 'image/png' })), 'image/png'));
}

/* ---------- 카카오톡 공유 (JavaScript 키가 있을 때) ---------- */
function initKakao() {
  try {
    if (typeof KAKAO_JS_KEY === 'undefined' || !KAKAO_JS_KEY || !window.Kakao) return false;
    if (!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY);
    return window.Kakao.isInitialized();
  } catch (e) { return false; }
}
/* 공유용 이미지 파일을 미리 만들어 둠 (버튼을 누른 순간 바로 공유창을 열어야 iPhone 등에서 막히지 않음) */
const shareCache = { key: '', thumb: null, full: null, thumbUrl: '', fullUrl: '' };
async function prepareShareFiles(card, url) {
  const key = JSON.stringify(card) + url;
  if (shareCache.key === key && shareCache.full) return shareCache;
  await ensureFonts();
  const t = document.createElement('canvas');
  drawCard(t, card, { noQr: true });
  const f = document.createElement('canvas');
  drawCard(f, card, { url: url });
  shareCache.thumb = await canvasToFile(t, cardFileName(card, 'png'));
  shareCache.full = await canvasToFile(f, cardFileName(card, 'png'));
  shareCache.thumbUrl = t.toDataURL('image/png');
  shareCache.fullUrl = f.toDataURL('image/png');
  shareCache.key = key;
  shareCache.kakaoImg = '';
  if (initKakao()) {
    try {
      const up = await window.Kakao.Share.uploadImage({ file: [shareCache.thumb] });
      if (shareCache.key === key) shareCache.kakaoImg = (up && up.infos && up.infos.original && up.infos.original.url) || '';
    } catch (e) { /* 카카오 업로드 실패 시 기본 공유로 */ }
  }
  return shareCache;
}
/* 클릭 직후 곧바로 호출해야 함. 결과: shared / cancel / fail / unsupported */
function shareFileNow(file, title, text) {
  try {
    if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: title, text: text })
        .then(() => 'shared', (e) => (e && e.name === 'AbortError' ? 'cancel' : 'fail'));
    }
  } catch (e) { return Promise.resolve('fail'); }
  return Promise.resolve('unsupported');
}

/* 내 명함 이미지를 썸네일로, 긴 링크는 버튼 뒤에 숨겨 카카오톡으로 보냄. 결과: kakao / fail */
function shareKakaoNow(card, url) {
  if (!initKakao() || !shareCache.kakaoImg) return 'fail';
  try {
    const role = [card.c, card.t].filter(Boolean).join(' ');
    window.Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title: card.n + (role ? ' · ' + role : '') + ' 명함',
        description: card.i || '눌러서 명함을 보고 연락처에 저장하세요',
        imageUrl: shareCache.kakaoImg,
        imageWidth: 1050,
        imageHeight: 600,
        link: { mobileWebUrl: url, webUrl: url }
      },
      buttons: [{ title: '명함 보기 · 연락처 저장', link: { mobileWebUrl: url, webUrl: url } }]
    });
    return 'kakao';
  } catch (e) { console.warn('카카오 공유 실패', e); return 'fail'; }
}

/* ---------- 공유 ---------- */
async function shareImage(canvas, card, url, text) {
  const file = await canvasToFile(canvas, (card.n || 'card') + '_명함.png');
  const data = { files: [file], title: (card.n || '') + ' 명함', text: text || '' };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share(data); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  downloadBlob(file, file.name);
  return 'downloaded';
}
async function shareLink(card, url, text) {
  if (navigator.share) {
    try { await navigator.share({ title: (card.n || '') + ' 명함', text: text, url: url }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  await copyText(url);
  return 'copied';
}
/* 클릭 직후 동기로 먼저 시도해야 카톡 안 브라우저·iPhone에서도 잘 됨. 성공 여부 반환 */
function copyTextSync(t) {
  const ta = document.createElement('textarea');
  ta.value = t;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;';
  document.body.appendChild(ta);
  ta.focus(); ta.select(); ta.setSelectionRange(0, t.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}
async function copyText(t) {
  if (copyTextSync(t)) return true;
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; }
}

/* ---------- 사진 줄이기 (명함첩 저장용) ---------- */
function shrinkImage(file, maxSide) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, (maxSide || 480) / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => resolve('');
    img.src = URL.createObjectURL(file);
  });
}

/* ---------- 작은 도우미 ---------- */
function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
let toastTimer = null;
function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function esc(s) { return (s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function timeLabel(ts) {
  const d = new Date(ts);
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
