window.__jsUp = true
;(function () {
  const D = window.DS_DATA, C = window.DS
  const $ = s => document.querySelector(s)
  const Q = new URLSearchParams(location.search)
  const KEY = 'dousei-days', SITE = 'https://tom3games.com/play/dousei-days/'
  let save = { lang: null, mute: false, you: 'm', them: 'f', h: 5, m: 5, my: {} }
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
  function muteIco() { for (const b of document.querySelectorAll('.bMute')) { b.style.opacity = Snd.muted ? 0.45 : 1; b.setAttribute('aria-pressed', Snd.muted ? 'true' : 'false') } }
  for (const b of document.querySelectorAll('.bMute')) b.onclick = () => { Snd.init(); Snd.setMute(!Snd.muted); save.mute = Snd.muted; store(); muteIco() }
  muteIco()

  // ---- 画像 ----
  const img = n => `img/a_${n}.webp`
  const IMGS = {}
  function load(n) { if (IMGS[n]) return IMGS[n]; const i = new Image(); const p = IMGS[n] = new Promise(ok => { i.onload = () => { p.done = true; ok(i) }; i.onerror = () => ok(null) }); i.src = img(n); return p }

  // ---- 言語・画面 ----
  const name = () => tx(D.NAME[st ? st.them : save.them])
  const fillP = s => s.replace(/\{p\}/g, name()).replace(/\{I\}/g, L === 'ja' ? ((st ? st.them : save.them) === 'm' ? '俺' : '私') : 'I')
  function applyLang() {
    const u = U(); document.documentElement.lang = L; $('#bLang').textContent = L === 'ja' ? 'EN' : 'JA'
    $('#t1').textContent = u.t1; $('#t2').textContent = u.t2; $('#tSub').textContent = u.sub; $('#bStart').textContent = u.start; $('#bHow').setAttribute('aria-label', u.howto); $('#tNote').textContent = u.note
    $('#qBack').textContent = u.qBack; $('#bGo').textContent = u.goType; $('#gLb').textContent = u.gauge; $('#bFastT').textContent = u.fast
    $('#bAgain').textContent = u.again; $('#bPost').setAttribute('aria-label', u.post); $('#thP').textContent = u.promise; $('#thA').textContent = u.actual; $('#tdH').textContent = u.house; $('#tdM').textContent = u.money
    $('#howT').textContent = u.howto; $('#howBtn').textContent = u.close; $('#howNote').textContent = u.note; $('#howCredit').textContent = u.credit; $('#loadT').textContent = u.load
    $('#howBody').innerHTML = ''; for (const s of u.how) { const li = document.createElement('li'); li.textContent = s; $('#howBody').appendChild(li) }
    document.title = L === 'ja' ? '同棲、何日もつ？ | 家事とお金の分担で1年を早送りする同棲シミュレーション' : 'Living Together: How Long?'
    if (!$('#vSetup').hidden) { if ($('#qType').hidden) renderQ(); else renderType() } if (st && !$('#vPlay').hidden) hud(); if (!$('#vEnd').hidden && st) renderEnd(true)
  }
  $('#bLang').onclick = () => { L = L === 'ja' ? 'en' : 'ja'; save.lang = L; store(); applyLang() }
  function show(v) { for (const id of ['vTitle', 'vSetup', 'vPlay', 'vEnd']) $('#' + id).hidden = id !== v; $('#corner').hidden = v === 'vPlay' || v === 'vSetup' }
  $('#tM').src = img('m'); $('#tF').src = img('f')

  // ---- 最初の一問一答 ----
  let qi = 0
  const QZ = () => D.QUIZ
  function renderQ() {
    const u = U(), q = QZ()[qi], n = QZ().length
    $('#qN').textContent = `${qi + 1} / ${n}`; $('#qBack').disabled = qi === 0
    $('#qDots').innerHTML = ''; for (let i = 0; i < n; i++) { const d = document.createElement('i'); if (i <= qi) d.className = 'on'; $('#qDots').appendChild(d) }
    $('#qQ').textContent = tx(q.q).replace(/\{p\}/g, tx(D.NAME[save.them]))
    const box = $('#qO'); box.innerHTML = ''
    q.o.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = tx(t); b.dataset.v = v; b.addEventListener('click', () => answer(q.k, v, b)); box.appendChild(b) })
    const c = $('#quiz'); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in')
  }
  let qLock = 0
  function answer(k, v, b) {
    if (performance.now() < qLock) return
    qLock = performance.now() + 260; sfx('paper', { vol: 0.4 }); b.classList.add('pick')
    if (k === 'you' || k === 'them') save[k] = v; else if (k === 'h' || k === 'm') save[k] = +v; else save.my[k] = v
    store()
    setTimeout(() => { if (qi < QZ().length - 1) { qi++; renderQ() } else showType() }, window.__dsFast ? 0 : 220)
  }
  $('#qBack').onclick = () => { if (qi > 0) { qi--; sfx('paper', { vol: 0.3 }); renderQ() } }
  const myNow = () => Object.assign({}, C.MY0, save.my)
  function renderType() {
    const u = U(), t = D.myType(myNow())
    $('#tyA').textContent = u.youAre
    // 「・」の後ろだけで折り返す（語の途中で切らない）
    const h = $('#tyN'); h.textContent = ''; tx(t.name).split('・').forEach((x, i) => { if (i) { h.appendChild(document.createTextNode('・')); h.appendChild(document.createElement('wbr')) } const sp = document.createElement('span'); sp.textContent = x; sp.style.whiteSpace = 'nowrap'; h.appendChild(sp) })
    $('#tyD').innerHTML = ''; for (const d of t.desc) { const li = document.createElement('li'); li.textContent = tx(d); $('#tyD').appendChild(li) }
  }
  function showType() {
    $('#quiz').hidden = true; $('#qType').hidden = false; renderType(); sfx('calm', { vol: 0.5 })
    const c = $('#qType'); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in')
  }
  function openQuiz() { qi = 0; $('#quiz').hidden = false; $('#qType').hidden = true; show('vSetup'); renderQ() }
  $('#bStart').onclick = () => { Snd.init(); ambOn(); sfx('key', { vol: 0.6 }); openQuiz() }
  $('#bHow').onclick = () => { $('#how').hidden = false }
  $('#howBtn').onclick = () => { $('#how').hidden = true }

  // ---- 1年を早送り ----
  let st = null, run = 0, acc = 0, lastT = 0, paused = false, fast = false, faceUntil = 0, faceK = 'n', faceEv = '', logs = [], holdUntil = 0, quietDay = 0, lockUntil = 0
  const START = new Date(2026, 3, 1)
  const dateOf = n => { const d = new Date(START); d.setDate(d.getDate() + n - 1); return [d.getMonth() + 1, d.getDate()] }
  function begin(o = {}) {
    run++; st = C.newGame({ seed: o.seed || ((Math.random() * 1e9) | 0), h0: o.h0 ?? save.h / 10, m0: o.m0 ?? save.m / 10, you: save.you, them: save.them, tidy: o.tidy, spend: o.spend, my: o.my || myNow() })
    logs = []; acc = 0; holdUntil = 0; quietDay = 0; lockUntil = 0; paused = false; faceK = 'n'; faceUntil = 0; fast = false; $('#bFast').classList.remove('on'); $('#bFast').setAttribute('aria-pressed', 'false')
    for (const k of FACES) load(st.them + (k === 'n' ? '' : '_' + k))
    for (const k of ['end_ring', 'end_letter', 'end_burnout', 'end_stay']) load(k)
    curFace = ''; curThem = ''; $('#ptOv').style.opacity = 0; $('#ptMove').className = ''
    $('#ev').hidden = true; show('vPlay'); hud(); renderLog()
    addLog(fillP(L === 'ja' ? '{p}と住みはじめた' : 'You moved in with {p}'), '')
    sfx('key', { vol: 0.7 }); lastT = performance.now()
  }
  $('#bGo').onclick = () => { sfx('paper', { vol: 0.5 }); begin() }
  $('#bFast').onclick = () => { fast = !fast; $('#bFast').classList.toggle('on', fast); $('#bFast').setAttribute('aria-pressed', fast ? 'true' : 'false'); sfx('paper', { vol: 0.3 }) }
  // ---- 相手の顔と動き ----
  const FACES = ['n', 'blink', 'talk', 'smile', 'angry', 'tired', 'sad', 'sick']
  // 古い印（h・c）は表情に読み替える。c は出来事ごとに怒り・悲しみ・疲れに分ける
  const ANGRY = ['dishes', 'rent', 'sleep', 'laundry', 'fight', 'sofa', 'phone']
  const SAD = ['anniv', 'kisei', 'friends', 'quit', 'ptCook', 'ptSorry', 'ptRent', 'meSick']
  const toFace = (k, ev) => k === 'h' ? 'smile' : k === 'c' ? (ev === 'ptSick' ? 'sick' : ANGRY.includes(ev) ? 'angry' : SAD.includes(ev) ? 'sad' : 'tired') : k || 'n'
  let curFace = '', curThem = ''
  const fsrc = k => img(curThem + (k === 'n' ? '' : '_' + k))
  const ready = k => IMGS[curThem + (k === 'n' ? '' : '_' + k)] && IMGS[curThem + (k === 'n' ? '' : '_' + k)].done
  function setFace(k) {
    if (!st) return
    if (curThem !== st.them) { curThem = st.them; curFace = '' }
    if (k === curFace) return
    const first = !curFace; curFace = k
    const a = $('#ptImg'), o = $('#ptOv'), src = fsrc(k)
    if (first) { a.src = src } else { o.src = src; o.style.opacity = 1; clearTimeout(setFace.t); setFace.t = setTimeout(() => { a.src = src; o.style.opacity = 0 }, 170) }
    const mv = $('#ptMove'); mv.classList.toggle('slump', k === 'tired'); mv.classList.toggle('droop', k === 'sad'); mv.classList.toggle('sway', k === 'sick')
    if (!first) react(k)
  }
  // 表情が変わった瞬間の動き
  function react(k) {
    const mv = $('#ptMove'), A = (f, d) => { try { mv.animate(f, { duration: d, easing: 'ease-out', composite: 'add' }) } catch (e) { try { mv.animate(f, { duration: d, easing: 'ease-out' }) } catch (e2) {} } }
    if (k === 'smile') A([{ transform: 'translateY(0)' }, { transform: 'translateY(-16px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], 520)
    else if (k === 'angry') A([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], 380)
    else if (k === 'sad' || k === 'tired') A([{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0)' }], 700)
    else A([{ transform: 'scale(1)' }, { transform: 'scale(1.015,.985)' }, { transform: 'scale(1)' }], 300)
  }
  // まばたき（ふつうの顔の時）と、しゃべる口（相手の台詞が出た時）。重ねの1枚を短く出す
  let blinkAt = 0, talkUntil = 0, talkT = 0
  function overlayTick(now) {
    if (!st || $('#vPlay').hidden) return
    const o = $('#ptOv')
    if (curFace !== 'n') return
    if (now < talkUntil) { const on = Math.floor((now - talkT) / 110) % 2 === 0; const want = on && ready('talk') ? fsrc('talk') : ''; if (want) { if (!o.src.endsWith(want)) o.src = want; o.style.transition = 'none'; o.style.opacity = 1 } else o.style.opacity = 0; return }
    if (now > blinkAt && ready('blink')) {
      o.style.transition = 'none'; o.src = fsrc('blink'); o.style.opacity = 1
      setTimeout(() => { if (curFace === 'n' && performance.now() >= talkUntil) o.style.opacity = 0; o.style.transition = '' }, 110)
      blinkAt = now + 2400 + Math.random() * 2800
    } else if (now > talkUntil && now > blinkAt - 2300 && o.style.opacity === '1' && o.src.endsWith('_talk.webp')) o.style.opacity = 0
  }
  function talk(ms) { talkT = performance.now(); talkUntil = talkT + (window.__dsFast ? 0 : ms) }
  const isTalk = s => /[「"]/.test(s) && s.indexOf(name()) === 0
  function face() {
    const k = performance.now() < faceUntil ? toFace(faceK, faceEv) : st.pt < 35 ? 'tired' : st.love < 35 ? 'sad' : st.love > 78 && st.pt > 60 ? 'smile' : 'n'
    setFace(k)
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
  // 早送りの間の一行。返すのは [文, 色, 止める長さ(ms), 相手の顔]。限界の合図・相手の癖・二人の空気は読める長さ止め、ふだんの家事とお金は流す
  function dailyLine() {
    if (st.day >= quietDay && Math.random() < 0.2) {
      const c = []
      const add = (arr, cls, hold, face, w) => { for (let i = 0; i < w; i++) c.push([tx(pick(arr)), cls, hold, face]) }
      if (st.pt < 22) add(D.SIGN.pt2, 's', 1500, 'c', 3); else if (st.pt < 42) add(D.SIGN.pt1, 's', 1500, 'c', 2)
      if (st.me < 22) add(D.SIGN.me2, 's', 1500, 'n', 3); else if (st.me < 42) add(D.SIGN.me1, 's', 1500, 'n', 2)
      if (st.love < 35) add(D.SIGN.cold, '', 1100, 'sad', 1)
      if (st.love > 78) add(D.SIGN.warm, '', 1100, 'h', 1)
      add(Math.random() < 0.55 ? D.HINT[st.tidy] : D.HINT[st.spend], '', 900, 'n', 1)
      const my = st.my, M = D.MINE
      if (my.voice === 'hold') add(M.hold, '', 900, 'n', 1)
      if (my.tidy === 'neat' && st.tidy === 'zubora') add(M.neatZ, '', 900, 'n', 1)
      if (my.tidy === 'loose' && st.tidy === 'kirei') add(M.looseK, '', 900, 'tired', 1)
      if (my.solo === '2') add(M.solo2, '', 900, 'n', 1)
      if (my.rely === 'no' && st.me < 50) add(M.relyNo, 's', 1200, 'n', 1)
      if (my.money === 'spend') add(M.spend, '', 900, 'n', 1)
      if (my.money === 'save' && st.spend === 'rouhi') add(M.saveR, '', 900, 'n', 1)
      const r = pick(c); quietDay = st.day + 9; return r
    }
    if (Math.random() < 0.3) {
      if (Math.random() < 0.55) { const c = pick(D.CHORE), you = Math.random() < st.h; return [L === 'ja' ? `${c.ja}：${you ? 'あなた' : '{p}'}` : `${c.en}: ${you ? 'you' : '{p}'}`, '', 0, null] }
      const p = pick(D.PAY), you = Math.random() < st.m, yen = (Math.floor(Math.random() * 60) + 8) * 100
      return [L === 'ja' ? `${p.ja} ¥${yen.toLocaleString()}：${you ? 'あなた' : '{p}'}` : `${p.en} ¥${yen.toLocaleString()}: ${you ? 'you' : '{p}'}`, '', 0, null]
    }
    return null
  }
  // 読ませたい一行のあいだ、日めくりを止める（早送りでも。検査の bot は止めない）
  const holdFor = ms => { if (!ms || window.__dsFast) return; holdUntil = performance.now() + ms / (window.__dsSpeed || 1) }
  const flashFace = k => { if (!k) return; faceK = k; faceEv = ''; faceUntil = performance.now() + 1800; face() }
  function oneDay() {
    const r = C.step(st)
    if (st.day % 2 === 0) sfx('flip', { vol: fast ? 0.12 : 0.2, rate: 1.1 + Math.random() * 0.3 })
    $('#day').classList.remove('flip'); void $('#day').offsetWidth; $('#day').classList.add('flip')
    if (r === 'end') { hud(); return finish() }
    if (r === 'event') { hud(); return openEvent() }
    const w = C.world(st)
    if (w) { logs.unshift({ s: fillP(tx(D.WORLD[w.k])), cls: 'w', k: U().world }); logs = logs.slice(0, 3); renderLog(); if (w.hit) flashBat(); holdFor(1600); flashFace('n') }
    else { const d = dailyLine(); if (d) { const t = fillP(d[0]); addLog(t, d[1]); holdFor(d[2]); flashFace(d[3]); if (isTalk(t)) talk(900) } }
    hud()
  }
  function flashBat() { const b = $('#bat'); b.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 220 }) }
  function loop(t) {
    requestAnimationFrame(loop)
    const dt = Math.min(0.25, (t - lastT) / 1000); lastT = t
    overlayTick(performance.now())
    if (!st || paused || st.end || $('#vPlay').hidden) return
    acc += dt * (window.__dsSpeed || 1)
    const per = fast ? 0.045 : 0.11
    let n = 0
    if (performance.now() < holdUntil) { acc = 0; return }
    while (acc >= per && !paused && !st.end && n++ < 40) { acc -= per; oneDay(); if (performance.now() < holdUntil) { acc = 0; break } }
    if (performance.now() > faceUntil && faceUntil) { faceUntil = 0; face() }
  }
  requestAnimationFrame(t => { lastT = t; loop(t) })

  // ---- 出来事 ----
  function openEvent() {
    paused = true; const e = st.ev, u = U(), [mo, d] = dateOf(st.day)
    sfx(e.k === 'fight' ? 'slam' : e.k === 'dishes' ? 'dish' : 'paper', { vol: 0.55 })
    $('#evDay').textContent = `${u.date(mo, d)} ・ ${u.dayN(st.day)}`
    $('#evT').textContent = fillP(tx(e.t))
    if (e.k === 'ptSick' || e.k === 'fight') { faceK = e.k === 'ptSick' ? 'sick' : 'angry'; faceEv = e.k; faceUntil = performance.now() + 60000; face() }
    $('#evS').textContent = fillP(tx(e.s)).replace('{a}', Math.round(st.h0 * 10)).replace('{b}', Math.round(st.h * 10)).replace('{A}', Math.round(st.h0 * 100)).replace('{B}', Math.round(st.h * 100))
    $('#evHint').textContent = u.chooseHint; $('#evHint').hidden = false
    const box = $('#evO'); box.innerHTML = ''; box.hidden = false; $('#evR').hidden = true
    e.o.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = fillP(tx(o.t)); b.addEventListener('click', () => pickOpt(i)); box.appendChild(b) })
    // 早送りを押していた指が選択肢に当たらないよう、開いてしばらくは押せない（見た目も薄くする）
    const lock = window.__dsFast ? 0 : 450; lockUntil = performance.now() + lock
    if (lock) { const bs = [...box.children], myEv = ++evRun; box.classList.add('lock'); bs.forEach(b => { b.disabled = true }); setTimeout(() => { if (evRun !== myEv) return; box.classList.remove('lock'); bs.forEach(b => { b.disabled = false }) }, lock) } else box.classList.remove('lock')
    $('#ev').hidden = false
  }
  let pickRun = 0, evRun = 0
  function pickOpt(i) {
    if (!st || !st.ev || $('#ev').hidden || !$('#evR').hidden || performance.now() < lockUntil) return
    const e = st.ev, myRun = run, id = ++pickRun
    const res = C.choose(st, i)
    sfx('paper', { vol: 0.5 })
    if (e === C.PROPOSE) { $('#ev').hidden = true; return finish() }
    faceK = res.fx.face || 'n'; faceEv = e.k; faceUntil = performance.now() + 2600; face()
    $('#evO').hidden = true; $('#evHint').hidden = true; $('#evR').hidden = false; $('#evR').textContent = fillP(tx(res.line)); if (isTalk($('#evR').textContent)) talk(1100)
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
  const avg = k => st.nd ? st[k + 'Sum'] / st.nd : st[k]
  const endInfo = () => D.endInfo(st.end, st.why)
  function renderEnd(relang) {
    const u = U(), E = endInfo()
    $('#ePhoto').style.backgroundImage = `url(${img(E.img)})`; $('#ePhoto').style.backgroundPosition = `center ${Math.round(E.pos * 100)}%`; $('#eTint').style.background = E.tint || 'none'
    $('#eStamp').textContent = E[L]; $('#eDays').textContent = u.endDays(st.day); $('#eLine').textContent = fillP(tx(E.line)); $('#eTrait').textContent = fillP(tx(D.traitLine(st.tidy, st.spend)))
    const w = x => u.wari(Math.round(x * 10))
    $('#hP').textContent = w(st.h0); $('#hA').textContent = w(avg('h')); $('#mP').textContent = w(st.m0); $('#mA').textContent = w(avg('m'))
    const mem = $('#eMem'); mem.innerHTML = ''
    const ps = st.picks.filter(p => p.k !== 'propose'); const show3 = ps.length > 3 ? [ps[0], ps[Math.floor(ps.length / 2)], ps[ps.length - 1]] : ps
    for (const p of show3) { const e = C.EVENTS.find(x => x.k === p.k); const div = document.createElement('div'); const b = document.createElement('b'); b.textContent = u.dayN(p.day); div.appendChild(b); div.appendChild(document.createTextNode(fillP(tx(e.t)) + (L === 'ja' ? '、' : ', ') + fillP(tx(e.o[p.i].t)))); mem.appendChild(div) }
    const s = $('#eStamp'); if (!relang) { s.classList.remove('in'); setTimeout(() => s.classList.add('in'), window.__dsFast ? 0 : 500) } else s.classList.add('in')
    shareP = makeShare()
  }
  $('#bAgain').onclick = () => { sfx('key', { vol: 0.5 }); openQuiz() }

  // ---- 共有（結末を1枚の画像に） ----
  let shareP = null
  // 置いた文字の箱を記録する（検査が、はみ出し・重なりを測る）
  let shareMeta = null
  async function makeShare() {
    const u = U(), E = endInfo(), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')
    const meta = { stamp: null, rows: [], texts: [] }
    try { await document.fonts.ready } catch (e) {}
    const F = (wt, px, fam) => `${wt} ${px}px "${fam || 'Zen Maru Gothic'}"`
    // 幅に収まる大きさまで下げて書く。置いた左右の端を返す
    const fitFill = (text, wt, px, fam, maxW, cx, y, color) => { let k = px; x.font = F(wt, k, fam); while (x.measureText(text).width > maxW && k > 18) { k -= 1; x.font = F(wt, k, fam) } const tw = x.measureText(text).width; x.fillStyle = color; x.textAlign = 'center'; x.fillText(text, cx, y); meta.texts.push({ x0: cx - tw / 2, x1: cx + tw / 2 }) }
    x.fillStyle = '#2a2522'; x.fillRect(0, 0, W, H)
    x.fillStyle = '#fbf6ea'; x.fillRect(40, 40, W - 80, H - 80)
    const bx = 70, by = 70, bw = W - 140, bh = 640
    const ph = await load(E.img)
    if (ph) { const s = Math.max(bw / ph.width, bh / ph.height), dw = ph.width * s, dh = ph.height * s; x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip(); x.drawImage(ph, bx + (bw - dw) / 2, by + (bh - dh) * E.pos, dw, dh); if (E.tint) { x.fillStyle = E.tint; x.fillRect(bx, by, bw, bh) } x.restore() }
    // 判子: 文字の幅を測って、写真の右下に収める
    const label = E[L], ang = -0.14, sh = 96
    let fs = 64; x.font = F(900, fs); while (x.measureText(label).width + 50 > 760 && fs > 28) { fs -= 2; x.font = F(900, fs) }
    const sw = x.measureText(label).width + 50, ex = sw / 2 * Math.cos(-ang) + sh / 2 * Math.sin(-ang), ey = sw / 2 * Math.sin(-ang) + sh / 2 * Math.cos(-ang)
    const cx = Math.min(W - 250, bx + bw - 16 - ex), cy = by + bh - 16 - ey
    meta.stamp = { x0: cx - ex, x1: cx + ex, y0: cy - ey, y1: cy + ey }
    x.save(); x.translate(cx, cy); x.rotate(ang); x.font = F(900, fs)
    x.fillStyle = 'rgba(251,246,234,.9)'; x.fillRect(-sw / 2, -sh / 2, sw, sh); x.strokeStyle = '#d2452f'; x.lineWidth = 8; x.strokeRect(-sw / 2, -sh / 2, sw, sh); x.fillStyle = '#d2452f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 0, 3); x.restore()
    x.textBaseline = 'alphabetic'
    fitFill(u.endDays(st.day), 900, 76, null, 900, W / 2, 820, '#2a2522')
    fitFill(fillP(tx(E.line)), 600, 38, 'Klee One', 900, W / 2, 880, '#4a3f38')
    fitFill(fillP(tx(D.traitLine(st.tidy, st.spend))), 600, 30, 'Klee One', 900, W / 2, 930, '#7a6a5c')
    const w = v => u.wari(Math.round(v * 10))
    // 表の1行: 項目・約束・「実際」・赤い数字を左から並べ、全部の幅を測って重ならないように収める
    const row = (y, lab, pr, ac) => {
      const gap = 30; let k = 1, ws
      const measure = () => { x.font = F(700, 34 * k); const a = x.measureText(lab).width, b = x.measureText(`${u.promise} ${pr}`).width, d = x.measureText(u.actual).width; x.font = F(900, 46 * k); return [a, b, d, x.measureText(ac).width] }
      ws = measure(); while (ws.reduce((p, q) => p + q, 0) + gap * 3 > 900 && k > 0.5) { k -= 0.04; ws = measure() }
      let sx = (W - (ws.reduce((p, q) => p + q, 0) + gap * 3)) / 2; const r = []
      x.textAlign = 'left'
      ;[[lab, 700, '#6b5b50', 34], [`${u.promise} ${pr}`, 700, '#6b5b50', 34], [u.actual, 700, '#6b5b50', 34], [ac, 900, '#d2452f', 46]].forEach(([t, wt, col, px], i) => { x.font = F(wt, px * k); x.fillStyle = col; x.fillText(t, sx, y + (i === 3 ? 2 : 0)); r.push({ x0: sx, x1: sx + ws[i] }); sx += ws[i] + gap })
      meta.rows.push(r)
    }
    row(1010, u.house, w(st.h0), w(avg('h'))); row(1080, u.money, w(st.m0), w(avg('m')))
    fitFill(L === 'ja' ? '同棲、何日もつ？' : 'Living Together: How Long?', 900, 44, null, 900, W / 2, 1200, '#2a2522')
    fitFill('tom3games.com', 500, 28, null, 900, W / 2, 1250, '#7a6a5c')
    shareMeta = meta
    return new Promise(ok => c.toBlob(b => ok(b), 'image/jpeg', 0.9))
  }
  window.__dsShare = () => shareP
  $('#bPost').onclick = async () => {
    const u = U(), E = endInfo(), text = u.share(st.day, E[L], Math.round(st.h0 * 10), Math.round(avg('h') * 10)), blob = await shareP
    if (window.TM) try { TM.share('x') } catch (e) {}
    if (blob && navigator.share && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
      try { const f = new File([blob], 'dousei-days.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: text + ' ' + SITE }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    }
    if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dousei-days.jpg'; a.click(); toast(u.saved) }
    window.open('https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SITE), '_blank', 'noopener')
  }
  function toast(s) { const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => { t.hidden = true }, 2600) }

  // ---- 検査用 ----
  window.DSG = { toast, fillP, setThem: t => { st.them = t }, get st() { return st }, get shareMeta() { return shareMeta }, makeShare, D, C, played, begin, pickOpt, finish, get paused() { return paused }, setLang: l => { L = l; applyLang() }, show }

  // ---- 読み込み ----
  applyLang(); show('vTitle')
  const need = ['room', 'm', 'f']; let got = 0
  const hide = () => { const l = $('#loading'); if (!l || l.dataset.off) return; l.dataset.off = 1; l.style.opacity = 0; setTimeout(() => { l.style.display = 'none' }, 360); window.__dsReady = true }
  need.forEach(n => load(n).then(() => { got++; $('#loadBar i').style.width = got / need.length * 100 + '%'; if (got >= need.length) hide() }))
  setTimeout(hide, 12000)
})()
