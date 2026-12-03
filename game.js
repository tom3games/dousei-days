window.__jsUp = true
;(function () {
  const D = window.DS_DATA, C = window.DS
  const $ = s => document.querySelector(s)
  const Q = new URLSearchParams(location.search)
  const KEY = 'dousei-days', SITE = 'https://tom3games.com/play/dousei-days/'
  let save = { lang: null, mute: false, you: 'm', them: 'f', h: 5, m: 5 }
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)) } catch (e) {} }
  let L = Q.get('lang') || save.lang || ((navigator.language || 'ja').startsWith('ja') ? 'ja' : 'en'); if (L !== 'en') L = 'ja'
  const U = () => D.UI[L]
  const tx = o => (o ? (o[L] ?? o.ja) : '')
  const pick = a => a[Math.floor(Math.random() * a.length)]
  if (/Twitter/i.test(navigator.userAgent) || Q.get('inapp') === 'x') document.documentElement.style.setProperty('--inapp-bot', '52px')

  // ---- 音 ----
  Snd.muted = !!save.mute
  const S = 'snd/'
  Snd.def({
    flip: [S + '10-book-page-flips_book_flips_-_starninjas_book_flip.2.mp3', S + '10-book-page-flips_book_flips_-_starninjas_book_flip.5.mp3', S + '10-book-page-flips_book_flips_-_starninjas_book_flip.8.mp3'],
    dish: S + '100-cc0-sfx_100-CC0-SFX_0_dishes_02.mp3', door: S + '100-cc0-sfx_100-CC0-SFX_0_door_close_02.mp3', slam: S + '100-cc0-sfx_100-CC0-SFX_0_slam_03.mp3',
    key: S + '100-cc0-sfx_100-CC0-SFX_0_key_open_01.mp3', paper: S + '100-cc0-sfx_100-CC0-SFX_0_paper_02.mp3',
    happy: S + '85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_PIZZA_jingles_PIZZA07.mp3', calm: S + '85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_SAX_jingles_SAX03.mp3',
    sax: S + '85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_SAX_jingles_SAX07.mp3', sad: S + '85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_STEEL_jingles_STEEL05.mp3',
  })
  const played = {}
  function sfx(n, o) { played[n] = (played[n] || 0) + 1; try { return Snd.play(n, o) } catch (e) { return null } }
  const ambOn = () => { try { Snd.init(); Snd.loop('amb', S + 'commons_fridge_Inside_of_refrigerator.mp3', 0.12, 0.8); Snd.loop('clock', S + 'commons_clock_LA2_kitchen_clock.mp3', 0.1, 0.8) } catch (e) {} }
  function muteIco() { $('#bMute').style.opacity = Snd.muted ? 0.45 : 1; $('#bMute').setAttribute('aria-pressed', Snd.muted ? 'true' : 'false') }
  $('#bMute').onclick = () => { Snd.init(); Snd.setMute(!Snd.muted); save.mute = Snd.muted; store(); muteIco() }
  muteIco()

  // ---- 画像 ----
  const img = n => `img/${n}.webp`
  const IMGS = {}
  function load(n) { if (IMGS[n]) return IMGS[n]; const i = new Image(); IMGS[n] = new Promise(ok => { i.onload = () => ok(i); i.onerror = () => ok(null) }); i.src = img(n); return IMGS[n] }

  // ---- 言語・画面 ----
  const name = () => tx(D.NAME[st ? st.them : save.them])
  const fillP = s => s.replace(/\{p\}/g, name())
  function applyLang() {
    const u = U(); document.documentElement.lang = L; $('#bLang').textContent = L === 'ja' ? 'EN' : 'JA'
    $('#t1').textContent = u.t1; $('#t2').textContent = u.t2; $('#tSub').textContent = u.sub; $('#bStart').textContent = u.start; $('#bHow').setAttribute('aria-label', u.howto); $('#tNote').textContent = u.note
    $('#sT').textContent = u.setupT; $('#lYou').textContent = u.you; $('#lThem').textContent = u.them; $('#lHouse').textContent = u.house; $('#lMoney').textContent = u.money
    document.querySelectorAll('.seg button').forEach(b => { b.textContent = b.dataset.v === 'm' ? u.male : u.female })
    $('#bGo').textContent = u.go; $('#gLb').textContent = u.gauge; $('#bFastT').textContent = u.fast
    $('#bAgain').textContent = u.again; $('#bPost').setAttribute('aria-label', u.post); $('#thP').textContent = u.promise; $('#thA').textContent = u.actual; $('#tdH').textContent = u.house; $('#tdM').textContent = u.money
    $('#howT').textContent = u.howto; $('#howBtn').textContent = u.close; $('#howNote').textContent = u.note; $('#loadT').textContent = u.load
    $('#howBody').innerHTML = ''; for (const s of u.how) { const li = document.createElement('li'); li.textContent = s; $('#howBody').appendChild(li) }
    document.title = L === 'ja' ? '同棲、何日もつ？ | 家事とお金の分担で1年を早送りする同棲シミュレーション' : 'Living Together: How Long?'
    renderSetup(); if (st && !$('#vPlay').hidden) hud(); if (!$('#vEnd').hidden && st) renderEnd(true)
  }
  $('#bLang').onclick = () => { L = L === 'ja' ? 'en' : 'ja'; save.lang = L; store(); applyLang() }
  function show(v) { for (const id of ['vTitle', 'vSetup', 'vPlay', 'vEnd']) $('#' + id).hidden = id !== v; $('#corner').hidden = v === 'vPlay' || v === 'vSetup' }
  $('#tM').src = img('m'); $('#tF').src = img('f')

  // ---- きまり ----
  function renderSetup() {
    const u = U()
    for (const [seg, k] of [['#segYou', 'you'], ['#segThem', 'them']]) document.querySelectorAll(seg + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === save[k]))
    for (const [k, id] of [['h', 'House'], ['m', 'Money']]) {
      const v = save[k]; $('#r' + id).value = v; $('#v' + id).textContent = `${u.youHold} ${u.wari(v)}`; $('#b' + id).style.width = v * 10 + '%'
      $('#a' + id).textContent = `${u.you} ${u.wari(v)}`; $('#z' + id).textContent = `${tx(D.NAME[save.them])} ${u.wari(10 - v)}`
    }
  }
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { sfx('paper', { vol: 0.4 }); save[b.parentElement.id === 'segYou' ? 'you' : 'them'] = b.dataset.v; store(); renderSetup() }))
  for (const [k, id] of [['h', 'House'], ['m', 'Money']]) $('#r' + id).addEventListener('input', e => { save[k] = +e.target.value; store(); renderSetup() })
  $('#bStart').onclick = () => { Snd.init(); ambOn(); sfx('key', { vol: 0.6 }); show('vSetup'); renderSetup() }
  $('#bHow').onclick = () => { $('#how').hidden = false }
  $('#howBtn').onclick = () => { $('#how').hidden = true }

  // ---- 1年を早送り ----
  let st = null, run = 0, acc = 0, lastT = 0, paused = false, fast = false, faceUntil = 0, faceK = 'n', logs = []
  const START = new Date(2026, 3, 1)
  const dateOf = n => { const d = new Date(START); d.setDate(d.getDate() + n - 1); return [d.getMonth() + 1, d.getDate()] }
  function begin(o = {}) {
    run++; st = C.newGame({ seed: o.seed || ((Math.random() * 1e9) | 0), h0: save.h / 10, m0: save.m / 10, you: save.you, them: save.them, tidy: o.tidy, spend: o.spend })
    logs = []; acc = 0; paused = false; faceK = 'n'; faceUntil = 0; fast = false; $('#bFast').classList.remove('on'); $('#bFast').setAttribute('aria-pressed', 'false')
    for (const k of ['', '_h', '_c']) load(st.them + k)
    for (const k of ['end_ring', 'end_letter', 'end_burnout', 'end_stay']) load(k)
    $('#ev').hidden = true; show('vPlay'); hud(); renderLog()
    addLog(fillP(L === 'ja' ? '{p}と住みはじめた' : 'You moved in with {p}'), '')
    sfx('key', { vol: 0.7 }); lastT = performance.now()
  }
  $('#bGo').onclick = () => { sfx('paper', { vol: 0.5 }); begin() }
  $('#bFast').onclick = () => { fast = !fast; $('#bFast').classList.toggle('on', fast); $('#bFast').setAttribute('aria-pressed', fast ? 'true' : 'false'); sfx('paper', { vol: 0.3 }) }
  function face() {
    const k = performance.now() < faceUntil ? faceK : st.pt > 62 ? 'h' : st.pt < 30 || st.love < 30 ? 'c' : 'n'
    const src = img(st.them + (k === 'n' ? '' : '_' + k)); if (!$('#ptImg').src.endsWith(src)) $('#ptImg').src = src
  }
  function hud() {
    const u = U(), [mo, d] = dateOf(Math.max(1, st.day))
    $('#dMo').textContent = L === 'ja' ? `${mo}月` : u.date(mo, d).split(' ')[0]; $('#dD').textContent = d; $('#dN').textContent = u.dayN(Math.max(1, st.day))
    const me = Math.round(st.me); $('#gV').textContent = me + '%'; $('#bat i').style.width = me + '%'; $('#bat').className = me < 25 ? 'crit' : me < 50 ? 'low' : ''
    $('#split').textContent = u.split(Math.round(st.h * 10), Math.round(st.m * 10)); face()
  }
  function addLog(s, cls) { logs.unshift({ s, cls }); logs = logs.slice(0, 3); renderLog() }
  function renderLog() {
    const box = $('#log'); box.innerHTML = ''
    for (const l of logs) { const p = document.createElement('p'); if (l.cls) p.className = l.cls; if (l.k) { const k = document.createElement('span'); k.className = 'k'; k.textContent = l.k; p.appendChild(k) } p.appendChild(document.createTextNode(l.s)); box.appendChild(p) }
  }
  // 早送りの間の一行。限界の合図を優先し、次に相手の癖、ふだんは家事とお金
  function dailyLine() {
    const r = Math.random()
    if (st.pt < 22 && r < 0.5) return [tx(pick(D.SIGN.pt2)), 's']
    if (st.pt < 42 && r < 0.4) return [tx(pick(D.SIGN.pt1)), 's']
    if (st.me < 22 && r < 0.5) return [tx(pick(D.SIGN.me2)), 's']
    if (st.me < 42 && r < 0.35) return [tx(pick(D.SIGN.me1)), 's']
    if (st.love < 35 && r < 0.3) return [tx(pick(D.SIGN.cold)), '']
    if (st.love > 78 && r < 0.2) return [tx(pick(D.SIGN.warm)), '']
    if (r < 0.32) return [tx(pick(Math.random() < 0.55 ? D.HINT[st.tidy] : D.HINT[st.spend])), '']
    if (r < 0.75) { const c = pick(D.CHORE), you = Math.random() < st.h; return [L === 'ja' ? `${c.ja}：${you ? 'あなた' : '{p}'}` : `${c.en}: ${you ? 'you' : '{p}'}`, ''] }
    const p = pick(D.PAY), you = Math.random() < st.m, yen = (Math.floor(Math.random() * 60) + 8) * 100
    return [L === 'ja' ? `${p.ja} ¥${yen.toLocaleString()}：${you ? 'あなた' : '{p}'}` : `${p.en} ¥${yen.toLocaleString()}: ${you ? 'you' : '{p}'}`, '']
  }
  function oneDay() {
    const r = C.step(st)
    if (st.day % 2 === 0) sfx('flip', { vol: fast ? 0.12 : 0.2, rate: 1.1 + Math.random() * 0.3 })
    $('#day').classList.remove('flip'); void $('#day').offsetWidth; $('#day').classList.add('flip')
    if (r === 'end') { hud(); return finish() }
    if (r === 'event') { hud(); return openEvent() }
    const w = C.world(st)
    if (w) { logs.unshift({ s: fillP(tx(D.WORLD[w.k])), cls: 'w', k: U().world }); logs = logs.slice(0, 3); renderLog(); if (w.hit) flashBat() }
    else if (Math.random() < 0.42) { const [s, c] = dailyLine(); addLog(fillP(s), c) }
    hud()
  }
  function flashBat() { const b = $('#bat'); b.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 220 }) }
  function loop(t) {
    requestAnimationFrame(loop)
    const dt = Math.min(0.25, (t - lastT) / 1000); lastT = t
    if (!st || paused || st.end || $('#vPlay').hidden) return
    acc += dt * (window.__dsSpeed || 1)
    const per = fast ? 0.045 : 0.11
    let n = 0
    while (acc >= per && !paused && !st.end && n++ < 40) { acc -= per; oneDay() }
    if (performance.now() > faceUntil && faceUntil) { faceUntil = 0; face() }
  }
  requestAnimationFrame(t => { lastT = t; loop(t) })

  // ---- 出来事 ----
  function openEvent() {
    paused = true; const e = st.ev, u = U(), [mo, d] = dateOf(st.day)
    sfx(e.k === 'fight' ? 'slam' : e.k === 'dishes' ? 'dish' : 'paper', { vol: 0.55 })
    $('#evDay').textContent = `${u.date(mo, d)} ・ ${u.dayN(st.day)}`
    $('#evT').textContent = fillP(tx(e.t))
    $('#evS').textContent = fillP(tx(e.s)).replace('{a}', Math.round(st.h0 * 10)).replace('{b}', Math.round(st.h * 10))
    $('#evHint').textContent = u.chooseHint; $('#evHint').hidden = false
    const box = $('#evO'); box.innerHTML = ''; box.hidden = false; $('#evR').hidden = true
    e.o.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = fillP(tx(o.t)); b.addEventListener('click', () => pickOpt(i)); box.appendChild(b) })
    $('#ev').hidden = false
  }
  let pickRun = 0
  function pickOpt(i) {
    if (!st || !st.ev || $('#ev').hidden || !$('#evR').hidden) return
    const e = st.ev, myRun = run, id = ++pickRun
    const res = C.choose(st, i)
    sfx('paper', { vol: 0.5 })
    if (e === C.PROPOSE) { $('#ev').hidden = true; return finish() }
    faceK = res.fx.face || 'n'; faceUntil = performance.now() + 2600; face()
    $('#evO').hidden = true; $('#evHint').hidden = true; $('#evR').hidden = false; $('#evR').textContent = fillP(tx(res.line))
    addLog(fillP(tx(e.t)) + (L === 'ja' ? '：' : ': ') + fillP(tx(e.o[i].t)), '')
    hud()
    const go = () => { if (run !== myRun || pickRun !== id || $('#ev').hidden) return; $('#ev').hidden = true; if (st.end) return finish(); paused = false; lastT = performance.now() }
    setTimeout(go, window.__dsFast ? 30 : 2100)
    $('#evR').onclick = go
  }

  // ---- 結末 ----
  function finish() {
    paused = true; $('#ev').hidden = true; const myRun = run, end = st.end
    sfx(end === 'marry' ? 'happy' : end === 'stay' || end === 'notyet' ? 'calm' : end === 'breakup' ? 'slam' : 'door', { vol: 0.7 })
    $('#flash').style.opacity = 0.85
    setTimeout(() => { if (run !== myRun) return; $('#flash').style.opacity = 0; show('vEnd'); renderEnd(); if (end !== 'marry' && end !== 'stay' && end !== 'notyet') sfx('sad', { vol: 0.6 }); else if (end === 'marry') sfx('sax', { vol: 0.6, delay: 0.3 }) }, window.__dsFast ? 20 : 650)
  }
  const avg = k => st.day ? st[k + 'Sum'] / st.day : st[k]
  function renderEnd(relang) {
    const u = U(), E = D.ENDS[st.end]
    $('#ePhoto').style.backgroundImage = `url(${img(E.img)})`
    $('#eStamp').textContent = E[L]; $('#eDays').textContent = u.endDays(st.day); $('#eLine').textContent = fillP(tx(E.line))
    const w = x => u.wari(Math.round(x * 10))
    $('#hP').textContent = w(st.h0); $('#hA').textContent = w(avg('h')); $('#mP').textContent = w(st.m0); $('#mA').textContent = w(avg('m'))
    const mem = $('#eMem'); mem.innerHTML = ''
    const ps = st.picks.filter(p => p.k !== 'propose'); const show3 = ps.length > 3 ? [ps[0], ps[Math.floor(ps.length / 2)], ps[ps.length - 1]] : ps
    for (const p of show3) { const e = C.EVENTS.find(x => x.k === p.k); const div = document.createElement('div'); const b = document.createElement('b'); b.textContent = u.dayN(p.day); div.appendChild(b); div.appendChild(document.createTextNode(fillP(tx(e.t)) + (L === 'ja' ? '、' : ', ') + fillP(tx(e.o[p.i].t)))); mem.appendChild(div) }
    const s = $('#eStamp'); if (!relang) { s.classList.remove('in'); setTimeout(() => s.classList.add('in'), window.__dsFast ? 0 : 500) } else s.classList.add('in')
    shareP = makeShare()
  }
  $('#bAgain').onclick = () => { sfx('key', { vol: 0.5 }); show('vSetup'); renderSetup() }

  // ---- 共有（結末を1枚の画像に） ----
  let shareP = null
  async function makeShare() {
    const u = U(), E = D.ENDS[st.end], W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')
    try { await document.fonts.ready } catch (e) {}
    x.fillStyle = '#2a2522'; x.fillRect(0, 0, W, H)
    x.fillStyle = '#fbf6ea'; x.fillRect(40, 40, W - 80, H - 80)
    const ph = await load(E.img); if (ph) { const bx = 70, by = 70, bw = W - 140, bh = 640, s = Math.max(bw / ph.width, bh / ph.height); x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip(); x.drawImage(ph, bx + (bw - ph.width * s) / 2, by + (bh - ph.height * s) / 2, ph.width * s, ph.height * s); x.restore() }
    x.save(); x.translate(W - 250, 640); x.rotate(-0.14); x.font = '900 64px "Zen Maru Gothic"'; const sw = x.measureText(E[L]).width + 50
    x.fillStyle = 'rgba(251,246,234,.9)'; x.fillRect(-sw / 2, -50, sw, 96); x.strokeStyle = '#d2452f'; x.lineWidth = 8; x.strokeRect(-sw / 2, -50, sw, 96); x.fillStyle = '#d2452f'; x.textAlign = 'center'; x.fillText(E[L], 0, 22); x.restore()
    x.textAlign = 'center'; x.fillStyle = '#2a2522'; x.font = '900 76px "Zen Maru Gothic"'; x.fillText(u.endDays(st.day), W / 2, 820)
    x.font = '600 38px "Klee One"'; x.fillStyle = '#4a3f38'; x.fillText(fillP(tx(E.line)), W / 2, 885)
    const w = v => u.wari(Math.round(v * 10))
    x.font = '700 34px "Zen Maru Gothic"'; x.fillStyle = '#6b5b50'; x.fillText(`${u.house}　${u.promise} ${w(st.h0)}　${u.actual}`, W / 2 - 60, 990); x.fillStyle = '#d2452f'; x.font = '900 46px "Zen Maru Gothic"'; x.fillText(w(avg('h')), W / 2 + 250, 992)
    x.font = '700 34px "Zen Maru Gothic"'; x.fillStyle = '#6b5b50'; x.fillText(`${u.money}　${u.promise} ${w(st.m0)}　${u.actual}`, W / 2 - 60, 1060); x.fillStyle = '#d2452f'; x.font = '900 46px "Zen Maru Gothic"'; x.fillText(w(avg('m')), W / 2 + 250, 1062)
    x.fillStyle = '#2a2522'; x.font = '900 44px "Zen Maru Gothic"'; x.fillText(L === 'ja' ? '同棲、何日もつ？' : 'Living Together: How Long?', W / 2, 1200)
    x.font = '500 28px "Zen Maru Gothic"'; x.fillStyle = '#7a6a5c'; x.fillText('tom3games.com', W / 2, 1250)
    return new Promise(ok => c.toBlob(b => ok(b), 'image/jpeg', 0.9))
  }
  window.__dsShare = () => shareP
  $('#bPost').onclick = async () => {
    const u = U(), E = D.ENDS[st.end], text = u.share(st.day, E[L], Math.round(st.h0 * 10), Math.round(avg('h') * 10)), blob = await shareP
    if (window.TM) try { TM.share('x') } catch (e) {}
    if (blob && navigator.share && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
      try { const f = new File([blob], 'dousei-days.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: text + ' ' + SITE }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    }
    if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dousei-days.jpg'; a.click(); toast(u.saved) }
    window.open('https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SITE), '_blank', 'noopener')
  }
  function toast(s) { const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => { t.hidden = true }, 2600) }

  // ---- 検査用 ----
  window.DSG = { get st() { return st }, D, C, played, begin, pickOpt, finish, get paused() { return paused }, setLang: l => { L = l; applyLang() }, show }

  // ---- 読み込み ----
  applyLang(); show('vTitle')
  const need = ['room', 'm', 'f']; let got = 0
  const hide = () => { const l = $('#loading'); if (!l || l.dataset.off) return; l.dataset.off = 1; l.style.opacity = 0; setTimeout(() => { l.style.display = 'none' }, 360); window.__dsReady = true }
  need.forEach(n => load(n).then(() => { got++; $('#loadBar i').style.width = got / need.length * 100 + '%'; if (got >= need.length) hide() }))
  setTimeout(hide, 12000)
})()
