/* 받는 사람이 여는 웹명함 (card.html) */
'use strict';

let card = null;

function samePhone(a, b) { return !!a && !!b && a.replace(/\D/g, '') === b.replace(/\D/g, ''); }

function drawCardView() {
  drawCard($('#card-canvas'), card, { url: cardUrl(card) }); // QR → 이 명함 페이지
  $('#card-canvas').setAttribute('aria-label', card.n + ' 명함 · ' + [card.c, card.t, card.p].filter(Boolean).join(' · '));
}
function renderCard() {
  drawCardView();
  ensureFonts().then(drawCardView); // 글꼴이 늦게 오면 다시 그림
  $('#sr-name').textContent = card.n + ' 명함';
  const th = themeOf(card);
  document.title = card.n + ' 명함 · 마이비지니스카드';
  const hero = $('#hero');
  hero.style.background = th.bg;
  hero.style.color = th.fg;
  if (th.border) hero.style.border = '1px solid ' + th.border;
  if (th.design === 'band') hero.style.borderTop = '14px solid ' + th.col.c;
  $('#hero-deco').style.background = th.design === 'band' ? mixHex(th.col.c, '#FFFFFF', 0.1) : th.deco;
  $('#hero-name').style.color = th.design === 'minimal' ? th.col.ink : th.fg;
  const badge = $('#hero-badge'); // 로고 자리 (지금은 HTML에서 주석 처리됨)
  if (badge) {
    badge.style.background = th.fg;
    badge.style.color = th.bg;
    badge.textContent = card.n.charAt(0);
  }
  $('#hero-name').textContent = card.n;
  const role = $('#hero-role');
  role.textContent = [card.c, card.t].filter(Boolean).join(' · ');
  role.style.color = th.sub;
  const intro = $('#hero-intro');
  intro.textContent = card.i || '';
  intro.hidden = !card.i;
  intro.style.color = th.sub;

  const rows = [];
  if (card.p) rows.push('<div><span class="k">휴대폰</span><span class="row" style="gap:10px"><a class="v" style="padding:0;border:0;min-height:0" href="tel:' + esc(card.p.replace(/[^\d+]/g, '')) + '">' + esc(card.p) + '</a><button class="mini-copy" id="btn-copy-inline" aria-label="전화번호 복사">복사</button></span></div>');
  if (card.e) rows.push('<a href="mailto:' + esc(card.e) + '"><span class="k">이메일</span><span class="v">' + esc(card.e) + '</span></a>');
  if (card.p) rows.push('<a href="' + esc(smsHref(card.p, '')) + '"><span class="k">문자 보내기</span><span class="v">›</span></a>');
  $('#info-list').innerHTML = rows.join('');

  $('#reply-title').textContent = card.n + '님께 내 명함 보내기';
  $('#r-agree-text').textContent = '입력한 정보를 ' + card.n + '님에게 문자로 전달하는 데 동의해요.';
  $('#btn-reply-send').textContent = card.n + '님께 문자로 보내기';

  const me = getMe();
  const isMine = me && samePhone(me.p, card.p);
  $('#own-note').hidden = !isMine;
  $('#btn-reply-open').textContent = isMine ? '내 명함 화면으로' : (me ? '내 명함 보내기' : '나도 명함 만들어 보내기');
  // 이미 내 명함이 있는 사람: 받은 명함을 명함첩에 넣을 수 있음
  $('#btn-add-book').hidden = !me || isMine;
  if (me && !isMine) {
    // 회신 폼에 내 정보 미리 채우기
    $('#r-n').value = me.n || ''; $('#r-p').value = me.p || ''; $('#r-c').value = me.c || ''; $('#r-t').value = me.t || '';
  }
}

function copyPhone() {
  if (!card.p) return;
  if (copyTextSync(card.p)) {
    toast('전화번호를 복사했어요');
    $('#copy-fallback').hidden = true;
    return;
  }
  navigator.clipboard && navigator.clipboard.writeText(card.p).then(() => toast('전화번호를 복사했어요'), () => {
    $('#copy-fallback-num').textContent = card.p;
    $('#copy-fallback').hidden = false;
    $('#copy-fallback').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  if (!navigator.clipboard) { $('#copy-fallback-num').textContent = card.p; $('#copy-fallback').hidden = false; }
}

/* 명함 이미지 저장: 안드로이드는 바로 파일 저장, iPhone은 공유창의 [이미지 저장], 안 되면 길게 눌러 저장 */
function showImageBox(msg) {
  if (!shareCache.fullUrl) return;
  $('#img-box-img').src = shareCache.fullUrl;
  $('#img-box-msg').innerHTML = msg || '이미지를 <b>길게 눌러</b> 저장하세요';
  $('#img-box').hidden = false;
  setTimeout(() => $('#img-box').scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
}
/* 카톡 안 브라우저는 이미지 파일 저장을 막아 둠 → 저장만 크롬/사파리로 넘겨서 저장 */
function saveUrl() {
  const u = new URL(location.href);
  u.searchParams.set('save', '1');
  return u.toString();
}
function saveImage() {
  if (isKakaoInApp()) {
    toast('크롬/사파리에서 저장할게요');
    location.href = openExternalHref(saveUrl());
    return;
  }
  if (!shareCache.full) { prepareShareFiles(card, cardUrl(card)).then(() => showImageBox()); return; }
  const name = cardFileName(card, 'png');
  if (isAndroid()) {
    downloadBlob(shareCache.full, name);
    toast('명함 이미지를 저장했어요 (갤러리·다운로드 폴더)');
    return;
  }
  // iPhone 등: 공유창에서 [이미지 저장]
  shareFileNow(shareCache.full, card.n + ' 명함', '').then((r) => {
    if (r === 'shared') toast('저장했어요');
    else if (r === 'unsupported' || r === 'fail') showImageBox('이미지를 <b>길게 눌러</b> [사진 앱에 저장]을 누르세요');
  });
}

function bind() {
  $('#btn-copy-phone').addEventListener('click', copyPhone);
  const inline = $('#btn-copy-inline');
  if (inline) inline.addEventListener('click', copyPhone);
  if (!card.p) $('#btn-copy-phone').hidden = true;
  if ($('#btn-save')) $('#btn-save').addEventListener('click', () => {
    downloadVcf(card, location.href);
    const n = $('#saved-note');
    n.hidden = false;
    n.textContent = (isIOS()
      ? '연락처 화면이 뜨면 [새로운 연락처 생성]을 눌러 주세요.'
      : '내려받은 연락처 파일을 열고 [저장]을 눌러 주세요.')
      + (isKakaoInApp() ? ' 카톡 안에서 저장이 안 되면 위 휴대폰 번호를 눌러 전화 앱에서 [연락처에 추가]를 눌러 주세요.' : '');
    $('#btn-save').textContent = '연락처 파일 다시 받기';
  });

  // 내 명함도 보내기: 앱으로 이동 (명함이 없으면 첫 화면, 있으면 내 명함 화면). 받은 명함은 명함첩에 저장
  $('#btn-reply-open').addEventListener('click', () => {
    const me = getMe();
    if (!(me && samePhone(me.p, card.p))) addToBook({ n: card.n, p: card.p, c: card.c, t: card.t, url: location.href, src: 'link' });
    location.href = 'index.html';
  });
  /* 예전 방식(이 페이지 아래에서 세 칸 입력 후 문자 회신)은 사용 안 함
  $('#btn-reply-open').addEventListener('click', () => {
    $('#reply').hidden = false;
    $('#btn-reply-open').hidden = true;
    setTimeout(() => $('#reply').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    if (!$('#r-n').value) $('#r-n').focus();
  });
  */

  $('#r-p').addEventListener('input', (e) => { e.target.value = formatPhone(e.target.value); });
  $('#r-agree').addEventListener('change', (e) => { $('#btn-reply-send').disabled = !e.target.checked; });

  $('#btn-reply-send').addEventListener('click', () => {
    const prev = getMe() || {};
    const mine = cleanCard({ n: $('#r-n').value, p: formatPhone($('#r-p').value), c: $('#r-c').value, t: $('#r-t').value, s: prev.s || 'classic', k: prev.k || 'violet' });
    if (!mine.n) { toast('이름을 넣어 주세요'); $('#r-n').focus(); return; }
    if ((mine.p || '').replace(/\D/g, '').length < 10) { toast('휴대폰 번호를 확인해 주세요'); $('#r-p').focus(); return; }
    const existing = getMe();
    if (!existing) setMe(mine);
    addToBook({ n: card.n, p: card.p, c: card.c, t: card.t, url: location.href, src: 'link' });
    const body = '안녕하세요, 방금 명함 받은 ' + mine.n + '입니다. 제 명함이에요: ' + cardUrl(existing || mine);
    $('#reply').hidden = true;
    $('#replied').hidden = false;
    $('#replied-note').textContent = card.n + '님 번호로 문자앱을 열었어요. 전송 버튼만 누르면 돼요.' + (existing ? '' : ' 방금 입력한 정보로 내 명함도 만들어 뒀어요.');
    openSms(card.p, body);
  });

  $('#btn-add-book').addEventListener('click', () => {
    addToBook({ n: card.n, p: card.p, c: card.c, t: card.t, url: location.href, src: 'link' });
    $('#btn-add-book').textContent = '명함첩에 저장했어요';
    $('#btn-add-book').disabled = true;
  });

  prepareShareFiles(card, cardUrl(card)); // 미리 만들어 두기
  $('#btn-save-img').addEventListener('click', saveImage);
  $('#save-sheet-go').addEventListener('click', () => {
    shareFileNow(shareCache.full, card.n + ' 명함', '').then((r) => {
      $('#save-sheet').hidden = true;
      if (r === 'shared') toast('저장했어요');
      else if (r === 'unsupported' || r === 'fail') showImageBox('이미지를 <b>길게 눌러</b> [사진 앱에 저장]을 누르세요');
    });
  });
  $('#save-sheet-close').addEventListener('click', () => { $('#save-sheet').hidden = true; });
}

function init() {
  card = cardFromHash();
  if (!card) { $('#v-bad').hidden = false; return; }
  $('#v-card').hidden = false;
  /* 바깥 브라우저 전환은 다음 단계에서 적용 (지금은 카톡 안에서만 사용)
  if (isKakaoInApp()) {
    $('#kakao-note').hidden = false;
    $('#kakao-open-ext').href = openExternalHref(location.href);
  }
  */
  renderCard();
  bind();
  autoSaveFromKakao();
}
/* 카톡에서 [저장]을 눌러 넘어온 경우(?save=1): 갤럭시는 바로 저장, 아이폰은 [사진에 저장] 한 번 더 */
function autoSaveFromKakao() {
  const u = new URL(location.href);
  if (u.searchParams.get('save') !== '1' || isKakaoInApp()) return;
  u.searchParams.delete('save');
  history.replaceState(null, '', u.toString());
  prepareShareFiles(card, cardUrl(card)).then(() => {
    if (isAndroid()) {
      downloadBlob(shareCache.full, cardFileName(card, 'png'));
      toast('명함 이미지를 저장했어요 (갤러리·다운로드 폴더)');
      return;
    }
    $('#save-sheet-img').src = shareCache.fullUrl;
    $('#save-sheet').hidden = false;
  });
}
document.addEventListener('DOMContentLoaded', init);
window.addEventListener('hashchange', () => location.reload());
