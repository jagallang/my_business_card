/* 내 명함 앱 (index.html) */
'use strict';

const app = {
  pickedDesign: 'classic',
  pickedColor: 'violet',
  draft: null,
  snapPhoto: ''
};

function show(view) {
  $all('.view').forEach((v) => { v.hidden = v.id !== 'v-' + view; });
  window.scrollTo(0, 0);
  if (view === 'home') renderHome();
  if (view === 'book') renderBook();
  if (view === 'qr') renderQr();
  if (view === 'snap') prepareSnap();
}

/* ---------- 1. 디자인 고르기 ---------- */
function swatchRow(box, current, onPick) {
  box.innerHTML = '';
  Object.keys(COLORS).forEach((key) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch' + (key === current ? ' on' : '');
    b.style.background = COLORS[key].c;
    b.setAttribute('aria-label', COLORS[key].label);
    b.setAttribute('title', COLORS[key].label);
    b.setAttribute('aria-pressed', key === current ? 'true' : 'false');
    b.addEventListener('click', () => onPick(key));
    box.appendChild(b);
  });
}
function designRow(box, current, onPick) {
  box.innerHTML = '';
  Object.keys(DESIGNS).forEach((key) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg' + (key === current ? ' on' : '');
    b.textContent = DESIGNS[key].label;
    b.setAttribute('aria-pressed', key === current ? 'true' : 'false');
    b.addEventListener('click', () => onPick(key));
    box.appendChild(b);
  });
}
function renderStylePick() {
  const list = $('#style-list');
  list.innerHTML = '';
  Object.keys(DESIGNS).forEach((key) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'style-opt' + (key === app.pickedDesign ? ' on' : '');
    btn.setAttribute('aria-pressed', key === app.pickedDesign ? 'true' : 'false');
    btn.setAttribute('aria-label', DESIGNS[key].label + ' 디자인');
    const c = document.createElement('canvas');
    const sample = Object.assign({}, SAMPLE_CARD, { s: key, k: app.pickedColor });
    drawCard(c, sample, { url: cardUrl(sample) });
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = DESIGNS[key].label + ' · ' + DESIGNS[key].desc;
    btn.appendChild(c);
    btn.appendChild(tag);
    btn.addEventListener('click', () => { app.pickedDesign = key; renderStylePick(); });
    list.appendChild(btn);
  });
  swatchRow($('#style-swatches'), app.pickedColor, (k) => { app.pickedColor = k; renderStylePick(); });
  $('#btn-style-home').hidden = !getMe();
  $('#style-color-name').textContent = COLORS[app.pickedColor].label;
}

/* ---------- 2. 정보 입력 ---------- */
function openForm() {
  const me = getMe();
  app.editing = !!me;
  app.draft = Object.assign({}, me || {}, { s: app.pickedDesign, k: app.pickedColor });
  $('#form-title').textContent = me ? '명함 수정' : '내 명함 만들기';
  $('#btn-form-done').textContent = me ? '수정 완료' : '완성하기';
  $('#btn-form-cancel').hidden = !me;
  const form = $('#card-form');
  ['n', 'p', 'c', 't', 'e', 'i'].forEach((k) => { form.elements[k].value = app.draft[k] || ''; });
  renderSwatches();
  drawFormPreview();
  show('form');
}
function renderSwatches() {
  designRow($('#form-designs'), app.draft.s, (k) => { app.draft.s = k; app.pickedDesign = k; renderSwatches(); drawFormPreview(); });
  swatchRow($('#form-swatches'), app.draft.k, (k) => { app.draft.k = k; app.pickedColor = k; renderSwatches(); drawFormPreview(); });
}
function drawFormPreview() {
  const preview = Object.assign({}, app.draft);
  if (!preview.n) preview.n = '이름';
  drawCard($('#form-preview'), preview, { url: cardUrl(preview) });
}
function bindForm() {
  const form = $('#card-form');
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.name === 'p') {
      const pos = el.value.length;
      el.value = formatPhone(el.value);
      if (pos === el.value.length) el.setSelectionRange(pos, pos);
    }
    app.draft[el.name] = el.value.trim();
    drawFormPreview();
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); finishForm(); });
  $('#btn-form-done').addEventListener('click', finishForm);
  $('#btn-form-back').addEventListener('click', () => { renderStylePick(); show('style'); });
  $('#btn-form-cancel').addEventListener('click', () => show('home'));
}
function finishForm() {
  const form = $('#card-form');
  const d = app.draft;
  if (!d.n) { toast('이름을 넣어 주세요'); form.elements.n.focus(); return; }
  if ((d.p || '').replace(/\D/g, '').length < 9) { toast('휴대폰 번호를 확인해 주세요'); form.elements.p.focus(); return; }
  setMe(cleanCard(d));
  toast(app.editing ? '명함을 수정했어요' : '명함이 완성됐어요');
  show('home');
}

/* ---------- 3. 홈 ---------- */
function myUrl() { return cardUrl(getMe()); }
function shareText(me) {
  const ev = getEvent();
  return '안녕하세요, ' + (ev ? '오늘 ' + ev + '에서 ' : '') + '만난 ' + me.n + '입니다. 누르면 제 명함이 저장돼요: ' + cardUrl(me);
}
function renderHome() {
  const me = getMe();
  if (!me) return;
  drawCard($('#home-card'), me, { url: myUrl() });
  prepareShareFiles(me, myUrl()); // 공유용 이미지를 미리 만들어 둠
  $('#event-input').value = getEvent();
  $('#book-count').textContent = String(getBook().length);
}
function bindHome() {
  const edit = () => { const me = getMe() || {}; app.pickedDesign = me.s || 'classic'; app.pickedColor = me.k || 'violet'; openForm(); };
  $('#btn-edit').addEventListener('click', edit);
  $('#btn-edit-fab').addEventListener('click', edit);
  $('#home-card').addEventListener('click', edit);
  $('#event-input').addEventListener('change', (e) => setEvent(e.target.value.trim()));
  $('#btn-share-kakao').addEventListener('click', () => shareMyCard(true));
  $('#btn-share-img').addEventListener('click', () => shareMyCard(false));
  $('#btn-share-link').addEventListener('click', async () => {
    const me = getMe();
    const r = await shareLink(me, myUrl(), shareText(me).replace(/:\s*https?:\S+$/, ''));
    if (r === 'copied') toast('링크를 복사했어요');
  });
  $('#btn-show-qr').addEventListener('click', () => show('qr'));
  $('#btn-go-snap').addEventListener('click', () => show('snap'));
  $('#btn-go-book').addEventListener('click', () => show('book'));
}

/* ---------- 공유 ---------- */
function openShareSheet(imgUrl, reason) {
  $('#sheet-img').src = imgUrl;
  $('#sheet-desc').innerHTML = (reason === 'fail' ? '공유창을 열지 못했어요. ' : '') + '이미지를 <b>길게 눌러</b> 저장하거나 공유한 뒤, 카톡·문자에 첨부하면 돼요.';
  $('#share-sheet').hidden = false;
}
function bindShareSheet() {
  $('#sheet-close').addEventListener('click', () => { $('#share-sheet').hidden = true; });
  $('#share-sheet').addEventListener('click', (e) => { if (e.target.id === 'share-sheet') $('#share-sheet').hidden = true; });
  $('#sheet-copy').addEventListener('click', async () => { await copyText(myUrl()); toast('링크를 복사했어요'); });
  $('#sheet-sms').addEventListener('click', () => openSms('', shareText(getMe())));
}
function shareMyCard(viaKakao) {
  const me = getMe();
  const url = myUrl();
  // 카카오 키가 설정돼 있으면 카카오 공유(내 명함 썸네일 + 버튼)
  if (viaKakao && initKakao()) {
    shareKakao(me, url, shareText(me)).then((r) => { if (r !== 'kakao' && shareCache.thumbUrl) openShareSheet(shareCache.thumbUrl, 'fail'); });
    return;
  }
  const ready = shareCache.key === JSON.stringify(me) + url && shareCache.full;
  if (!ready) {
    // 아직 이미지가 준비 안 됨: 만들어서 시트로 보여줌
    prepareShareFiles(me, url).then(() => openShareSheet(shareCache.fullUrl, 'unsupported'));
    return;
  }
  // 클릭 직후 바로 공유창 열기
  shareFileNow(shareCache.full, me.n + ' 명함', shareText(me)).then((r) => {
    if (r === 'unsupported' || r === 'fail') openShareSheet(shareCache.fullUrl, r);
  });
}

/* ---------- 4. QR ---------- */
function renderQr() {
  const me = getMe();
  $('#qr-name').textContent = me.n;
  $('#qr-role').textContent = [me.c, me.t].filter(Boolean).join(' · ');
  renderQrCanvas($('#qr-canvas'), myUrl(), 600);
}

/* ---------- 5. 상대 명함 찍고 보내기 ---------- */
function prepareSnap() {
  app.snapPhoto = '';
  $('#snap-img').hidden = true;
  $('#snap-label').hidden = false;
  $('#snap-file').value = '';
  $('#snap-name').value = '';
  $('#snap-phone').value = '';
  $('#snap-msg').value = shareText(getMe());
}
function snapEntry() {
  const phone = formatPhone($('#snap-phone').value);
  if (phone.replace(/\D/g, '').length < 10) { toast('상대 휴대폰 번호를 넣어 주세요'); $('#snap-phone').focus(); return null; }
  return { n: $('#snap-name').value.trim() || '이름 없음', p: phone, photo: app.snapPhoto, src: 'snap' };
}
function bindSnap() {
  $('#snap-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    app.snapPhoto = await shrinkImage(f, 720);
    const img = $('#snap-img');
    img.src = app.snapPhoto;
    img.hidden = false;
    $('#snap-label').hidden = true;
    $('#snap-phone').focus();
  });
  $('#snap-img').addEventListener('click', () => $('#snap-file').click());
  $('#snap-phone').addEventListener('input', (e) => { e.target.value = formatPhone(e.target.value); });
  $('#btn-snap-sms').addEventListener('click', () => {
    const entry = snapEntry();
    if (!entry) return;
    addToBook(entry);
    $('#sent-title').textContent = entry.n + '님을 명함첩에 저장했어요';
    $('#sent-sub').textContent = '문자앱이 열리면 전송 버튼만 누르면 돼요';
    show('sent');
    setTimeout(() => openSms(entry.p, $('#snap-msg').value), 250);
  });
  $('#btn-snap-share').addEventListener('click', () => {
    const entry = snapEntry();
    if (!entry) return;
    addToBook(entry);
    const me = getMe();
    const done = () => {
      $('#sent-title').textContent = entry.n + '님을 명함첩에 저장했어요';
      $('#sent-sub').textContent = '공유창에서 받을 사람을 골랐는지 확인해 주세요';
      show('sent');
    };
    if (!shareCache.full) { prepareShareFiles(me, myUrl()).then(() => openShareSheet(shareCache.fullUrl, 'unsupported')); return; }
    shareFileNow(shareCache.full, me.n + ' 명함', $('#snap-msg').value).then((r) => {
      if (r === 'unsupported' || r === 'fail') openShareSheet(shareCache.fullUrl, r);
      else if (r === 'shared') done();
    });
  });
  $('#btn-sent-again').addEventListener('click', () => show('snap'));
}

/* ---------- 6. 명함첩 ---------- */
function renderBook() {
  const list = $('#book-list');
  const book = getBook();
  if (!book.length) {
    list.innerHTML = '<div class="empty">아직 받은 명함이 없어요.<br>상대 명함을 찍어 보내거나,<br>받은 명함 링크에서 [내 명함첩에 저장]을 눌러 보세요.</div>';
    return;
  }
  list.innerHTML = book.map((b) => {
    const sub = [b.c, b.t].filter(Boolean).join(' · ') || b.p || '';
    const meta = [b.ev, timeLabel(b.at)].filter(Boolean).join(' · ');
    const av = b.photo ? '<img src="' + esc(b.photo) + '" alt="">' : esc((b.n || '?').charAt(0));
    const link = b.url ? '<a href="' + esc(b.url) + '">명함</a>' : '';
    const call = b.p ? '<a href="tel:' + esc(b.p.replace(/[^\d+]/g, '')) + '">전화</a>' : '';
    return '<div class="book-item"><span class="av">' + av + '</span>' +
      '<span class="info"><b>' + esc(b.n) + '</b><span>' + esc(sub) + '</span><span>' + esc(meta) + '</span></span>' +
      '<span class="row" style="gap:6px">' + call + link +
      '<button class="mini" data-del="' + esc(b.id) + '" aria-label="' + esc(b.n) + ' 삭제">삭제</button></span></div>';
  }).join('');
  $all('[data-del]', list).forEach((btn) => btn.addEventListener('click', () => {
    removeFromBook(btn.getAttribute('data-del'));
    renderBook();
  }));
}

/* ---------- 시작 ---------- */
function init() {
  bindForm();
  bindHome();
  bindSnap();
  bindShareSheet();
  $('#btn-style-next').addEventListener('click', openForm);
  $all('[data-go]').forEach((b) => b.addEventListener('click', () => show(b.getAttribute('data-go'))));

  const me = getMe();
  if (me) { const fixed = cleanCard(me); setMe(fixed); app.pickedDesign = fixed.s; app.pickedColor = fixed.k; show('home'); }
  else { renderStylePick(); show('style'); }

  // 글꼴이 늦게 내려오면 다시 그리기
  ensureFonts().then(() => {
    if (!$('#v-style').hidden) renderStylePick();
    if (!$('#v-form').hidden) drawFormPreview();
    if (!$('#v-home').hidden) renderHome();
  });
}
document.addEventListener('DOMContentLoaded', init);
