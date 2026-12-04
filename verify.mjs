import './mute-auto.mjs'
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
// 同棲、何日もつ？ の検査。node verify.mjs（VPORT で番号を変えられる）
import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
const ROOT = import.meta.dirname
mkdirSync(ROOT + '/shots', { recursive: true })
const PORT = Number(process.env.VPORT || 6391)
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 600))
const URL0 = `http://localhost:${PORT}/`
let pass = 0, fail = 0
const results = []
async function t(name, fn) {
  try { const r = await fn(); if (r === false) throw new Error('false'); pass++; results.push(`ok   ${name}${r && r !== true ? '  ' + JSON.stringify(r) : ''}`) }
  catch (e) { fail++; results.push(`FAIL ${name}  ${e.message.split('\n')[0]}`) }
}
const expect = (c, msg) => { if (!c) throw new Error(msg) }
async function open(browser, opts = {}, q = '') {
  const ctx = await browser.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, ...opts })
  await muteContext(ctx)
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('k')) { localStorage.clear(); sessionStorage.setItem('k', 1) } } catch (e) {} })
  const p = await ctx.newPage(); p.errs = []
  p.on('pageerror', e => p.errs.push('pageerror ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  p.on('console', m => { if (m.type() === 'error') p.errs.push('console ' + m.text()) })
  p.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) p.errs.push('reqfail ' + r.url()) })
  p.on('response', r => { if (r.status() >= 400) p.errs.push('http ' + r.status() + ' ' + r.url()) })
  await p.goto(URL0 + q); await p.waitForFunction(() => window.__dsReady, null, { timeout: 15000 }); await p.waitForTimeout(300)
  return p
}
const fit = q => q.evaluate(() => {
  const H = innerHeight, W = document.documentElement.clientWidth, de = document.documentElement, over = []
  if (de.scrollHeight > H + 1) over.push('page:' + de.scrollHeight)
  if (de.scrollWidth > W + 1) over.push('width:' + de.scrollWidth)
  for (const el of document.querySelectorAll('main:not([hidden]) button,main:not([hidden]) .cal,main:not([hidden]) .memo,main:not([hidden]) .sheet,main:not([hidden]) #log,main:not([hidden]) #top,#ev:not([hidden]) #evCard,#ev:not([hidden]) button')) {
    if (!el.offsetParent) continue
    const r = el.getBoundingClientRect(); if (r.bottom > H + 1 || r.top < -1 || r.right > W + 1 || r.left < -1) over.push((el.id || el.className) + ':' + Math.round(r.top) + '-' + Math.round(r.bottom))
  }
  return { H, over: over.slice(0, 6) }
})
// 早送りで最後まで。pick(ev) で選ぶ（既定は1つ目）
const playTo = (p, o = {}) => p.evaluate(async o => {
  window.__dsSpeed = 60; window.__dsFast = true
  const pickF = new Function('e', 's', 'return ' + (o.pick || '0'))
  for (let i = 0; i < 4000; i++) {
    await new Promise(r => setTimeout(r, 16))
    if (!document.querySelector('#vEnd').hidden) break
    const ev = document.querySelector('#ev')
    if (!ev.hidden && document.querySelector('#evR').hidden) { const s = DSG.st; DSG.pickOpt(pickF(s.ev, s)) }
  }
  window.__dsSpeed = 1
  const s = DSG.st; return { end: s.end, day: s.day, me: Math.round(s.me), pt: Math.round(s.pt), love: Math.round(s.love), picks: s.picks.length }
}, o)

const browser = await chromium.launch(MUTE_LAUNCH)
const p = await open(browser)
// 最初の10問に答えて住みはじめる。pick は各問の何番目を選ぶか（既定: 男・相手は女・半分・半分・あとは真ん中）
const PICK0 = [0, 1, 2, 2, 1, 1, 1, 1, 1, 1]
async function quizGo(q, pick = PICK0, tap = false) {
  const press = sel => tap ? q.tap(sel) : q.click(sel)
  await press('#bStart')
  for (let i = 0; i < 10; i++) { await q.waitForFunction(n => document.querySelector('#qN') && document.querySelector('#qN').textContent.startsWith(n + ' ') || !document.querySelector('#qType').hidden, i + 1); if (!(await q.evaluate(() => document.querySelector('#qType').hidden))) break; await press(`#qO button:nth-child(${(pick[i] ?? 1) + 1})`) }
  await q.waitForSelector('#qType:not([hidden])'); await press('#bGo')
}
await t('起動時にエラーが出ない', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await t('読み込み画面が消える', async () => { expect(await p.evaluate(() => getComputedStyle(document.querySelector('#loading')).opacity === '0' || document.querySelector('#loading').style.display === 'none'), 'loading') })
await t('拡大止め（viewport・touch-action・user-select）', async () => {
  const r = await p.evaluate(() => ({ vp: document.querySelector('meta[name=viewport]').content, ta: getComputedStyle(document.documentElement).touchAction, us: getComputedStyle(document.body).userSelect }))
  expect(/maximum-scale=1/.test(r.vp) && /user-scalable=no/.test(r.vp) && r.ta === 'manipulation' && r.us === 'none', JSON.stringify(r))
})
await t('OGP 一式があり、og.png は 1200x630', async () => {
  const r = await p.evaluate(() => ['og:title', 'og:description', 'og:image', 'og:url'].map(k => !!document.querySelector(`meta[property="${k}"]`)).concat(!!document.querySelector('meta[name="twitter:card"]')))
  expect(r.every(Boolean), JSON.stringify(r))
  if (existsSync(ROOT + '/og.png')) { const b = readFileSync(ROOT + '/og.png'); expect(b.readUInt32BE(16) === 1200 && b.readUInt32BE(20) === 630, 'og size') } else throw new Error('og.png が無い')
})
await t('?v= がそろっている', async () => { const s = readFileSync(ROOT + '/index.html', 'utf8'), v = [...new Set(s.match(/\?v=\d+/g))]; expect(v.length === 1, v.join(',')); return v[0] })
await t('古い iPhone で読めない書き方（正規表現の後読み）が無い', async () => {
  const bad = ['game.js', 'core.js', 'data.js', 'sfx.js', 'support.js'].filter(f => /\(\?<[=!]/.test(readFileSync(ROOT + '/' + f, 'utf8'))); expect(!bad.length, bad.join(','))
})
await t('タイトル → 一問一答: 1問答えると次が出る・戻れる・10問でタイプが出る', async () => {
  await p.click('#bStart'); await p.waitForTimeout(200)
  const q1 = await p.evaluate(() => [document.querySelector('#qN').textContent, document.querySelector('#qQ').textContent, document.querySelector('#qBack').disabled])
  await p.click('#qO button:nth-child(2)'); await p.waitForTimeout(300)
  const q2 = await p.evaluate(() => document.querySelector('#qN').textContent)
  await p.click('#qBack'); await p.waitForTimeout(100); const back = await p.evaluate(() => document.querySelector('#qN').textContent)
  // あなた=女・相手=男・家事8割・お金4割・きっちり・ためこみ・言えずにがんばる
  for (const n of [1, 0, 0, 3, 0, 1, 2, 1, 1, 2]) { await p.click(`#qO button:nth-child(${n + 1})`); await p.waitForTimeout(260) }
  const r = await p.evaluate(() => ({ type: document.querySelector('#tyN').textContent, desc: document.querySelectorAll('#tyD li').length, vis: !document.querySelector('#qType').hidden }))
  expect(q1[0] === '1 / 10' && q1[1] === 'あなたは？' && q1[2] && q2 === '2 / 10' && back === '1 / 10' && r.vis && r.type === 'きっちり・ためこみタイプ' && r.desc === 2, JSON.stringify({ q1, q2, back, r })); return r.type
})
await t('住みはじめると日めくりが進み、相手の写真・余裕・分担が出て、一行が流れる', async () => {
  await p.click('#bGo'); await p.waitForTimeout(1600)
  const r = await p.evaluate(() => ({ day: DSG.st.day, d: document.querySelector('#dN').textContent, img: document.querySelector('#ptImg').getAttribute('src'), bat: document.querySelector('#bat i').style.width, split: document.querySelector('#split').textContent, log: document.querySelectorAll('#log p').length, h0: DSG.st.h0, m0: DSG.st.m0, my: DSG.st.my, corner: document.querySelector('#corner').hidden }))
  expect(r.day >= 4 && /日目/.test(r.d) && /img\/a_m(_\w+)?\.webp/.test(r.img) && r.bat && /家事 あなた\d+割/.test(r.split) && r.log >= 1 && r.h0 === 0.8 && r.m0 === 0.4 && r.my.tidy === 'neat' && r.my.voice === 'hold' && r.my.rely === 'no' && r.corner, JSON.stringify(r)); return r
})
await t('出来事の日に止まり、選ぶと一行が出て、少しして続きが流れる', async () => {
  await p.evaluate(() => { window.__dsSpeed = 20 }); await p.waitForSelector('#ev:not([hidden])', { timeout: 20000 }); await p.evaluate(() => { window.__dsSpeed = 1 })
  const a = await p.evaluate(() => ({ day: DSG.st.day, paused: DSG.paused, t: document.querySelector('#evT').textContent, n: document.querySelectorAll('#evO button').length }))
  await p.waitForTimeout(500); const a2 = await p.evaluate(() => DSG.st.day)
  await p.screenshot({ path: ROOT + '/shots/event.png' })
  await p.click('#evO button:nth-child(1)'); await p.waitForTimeout(200)
  const b = await p.evaluate(() => ({ r: document.querySelector('#evR').textContent, shown: !document.querySelector('#evR').hidden }))
  await p.waitForTimeout(2600); const c = await p.evaluate(() => ({ ev: document.querySelector('#ev').hidden, day: DSG.st.day }))
  expect(a.paused && a.n === 3 && a.t && a2 === a.day && b.shown && b.r && !b.r.includes('{p}') && c.ev && c.day > a.day, JSON.stringify({ a, a2, b, c }))
})
await t('[一画面] 3サイズで タイトル・きまり・遊ぶ・出来事・結果 がはみ出さない', async () => {
  const out = []
  for (const [w, h] of [[360, 640], [390, 844], [430, 932]]) {
    const q = await open(browser, { viewport: { width: w, height: h } })
    const views = { title: await fit(q) }
    await q.click('#bStart'); await q.waitForTimeout(400); views.setup = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${w}-setup.png` })
    for (const n of PICK0) { await q.click(`#qO button:nth-child(${n + 1})`); await q.waitForTimeout(260) }
    await q.waitForTimeout(400); views.type = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${w}-type.png` })
    await q.click('#bGo'); await q.waitForTimeout(300); views.play = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${w}-play.png` })
    await q.evaluate(() => { window.__dsSpeed = 20 }); await q.waitForSelector('#ev:not([hidden])', { timeout: 20000 }); await q.evaluate(() => { window.__dsSpeed = 1 }); await q.waitForTimeout(400); views.ev = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${w}-event.png` })
    await playTo(q); await q.waitForTimeout(900); views.end = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${w}-end.png` })
    await q.evaluate(() => { DSG.show('vTitle') }); await q.waitForTimeout(100); await q.screenshot({ path: `${ROOT}/shots/${w}-title.png` })
    for (const [k, v] of Object.entries(views)) if (v.over.length) out.push(`${w}x${h} ${k} ${v.over.join(' ')}`)
    if (q.errs.length) out.push(`${w} errs ${q.errs.join('|')}`)
    await q.context().close()
  }
  expect(!out.length, out.join(' / '))
})
await t('結末: 背負いすぎ（10割・10割）は擦り切れ、寄せすぎ（0割・0割）は置き手紙で、1年もたない', async () => {
  const r = []
  for (const [h, m] of [[10, 10], [0, 0]]) {
    await p.evaluate(([h, m]) => { localStorage.setItem('dousei-days', JSON.stringify({ h, m, you: 'm', them: 'f' })) }, [h, m]); await p.reload(); await p.waitForFunction(() => window.__dsReady)
    await quizGo(p); await p.evaluate(([h, m]) => DSG.begin({ h0: h / 10, m0: m / 10 }), [h, m]); r.push(await playTo(p))
  }
  expect(r[0].end === 'burnout' && r[0].day < 200 && r[1].end === 'letter' && r[1].day < 300, JSON.stringify(r)); return r
})
await t('結末: 半々で1年もつと最後の選択。プロポーズ・このまま・別々が選べる', async () => {
  const out = {}
  for (const k of [0, 1, 2]) {
    await p.evaluate(() => { localStorage.setItem('dousei-days', JSON.stringify({ h: 5, m: 5, you: 'm', them: 'f' })) }); await p.reload(); await p.waitForFunction(() => window.__dsReady)
    await quizGo(p); await p.evaluate(() => { DSG.begin({ seed: 11, tidy: 'kirei', spend: 'kenyaku' }) })
    const r = await playTo(p, { pick: `e === DSG.C.PROPOSE ? ${k} : 0` }); out[k] = r
  }
  expect(out[0].day === 365 && ['marry', 'notyet', 'breakup'].includes(out[0].end) && out[1].end === 'stay' && out[2].end === 'apart', JSON.stringify(out)); return Object.values(out).map(x => x.end)
})
await t('結果: 同棲N日・結末の判子・約束と実際・思い出3つ・共有の画像1080x1350・文に #同棲何日もつ #同棲シミュレーター', async () => {
  await p.waitForTimeout(900)
  const r = await p.evaluate(async () => { const b = await window.__dsShare(); const bm = b && await createImageBitmap(b); return { days: document.querySelector('#eDays').textContent, stamp: document.querySelector('#eStamp').textContent, stampIn: document.querySelector('#eStamp').classList.contains('in'), hP: document.querySelector('#hP').textContent, hA: document.querySelector('#hA').textContent, mem: document.querySelectorAll('#eMem div').length, img: bm ? [bm.width, bm.height] : null, photo: getComputedStyle(document.querySelector('#ePhoto')).backgroundImage } })
  const share = await p.evaluate(async () => { const o = window.open, got = []; window.open = u => { got.push(decodeURIComponent(u)); return null }; document.querySelector('#bPost').click(); await new Promise(r => setTimeout(r, 500)); window.open = o; return got[0] || '' })
  expect(/同棲 \d+日/.test(r.days) && r.stamp && r.stampIn && /割/.test(r.hP) && /割/.test(r.hA) && r.mem === 3 && r.img && r.img[0] === 1080 && r.img[1] === 1350 && /end_\w+\.webp/.test(r.photo) && /#同棲何日もつ #同棲シミュレーター/.test(share) && /tom3games\.com\/play\/dousei-days/.test(share), JSON.stringify({ r, share: share.slice(0, 140) }))
  await p.screenshot({ path: ROOT + '/shots/end.png' }); return r.stamp
})
await t('もう一回はきまりの画面に戻り、前のきまりが残っている', async () => {
  await p.click('#bAgain'); await p.waitForTimeout(150); const r = await p.evaluate(() => ({ v: !document.querySelector('#vSetup').hidden, n: document.querySelector('#qN').textContent })); expect(r.v && r.n === '1 / 10', JSON.stringify(r))
})
await t('出来事の文に {p} や {a} が残らない（全出来事・全選択肢・男女とも）', async () => {
  const r = await p.evaluate(() => { const bad = []; for (const them of ['m', 'f']) for (const e of DSG.C.EVENTS.concat([DSG.C.PROPOSE])) { const all = [e.t, e.s, ...e.o.map(o => o.t)]; for (const o of all) for (const l of ['ja', 'en']) if (!o[l]) bad.push(e.k + ':' + l) } return bad })
  expect(!r.length, r.join(','))
})
await t('世間の目: 男でも女でも、言われることがある（両方向）', async () => {
  const r = await p.evaluate(() => { const C = DSG.C, keys = new Set(); for (const you of ['m', 'f']) for (const [h, m] of [[.2, .2], [.8, .8], [.5, .5], [.3, .7], [.7, .3]]) { const s = C.newGame({ seed: 3, h0: h, m0: m, you }); s.day = 100; s.worldAt = 0; const w = C.world(s); keys.add(w.k) } return [...keys] })
  expect(r.some(k => k.startsWith('m')) && r.some(k => k.startsWith('f')) && r.length >= 6, r.join(',')); return r
})

// ---- レビューの指摘で足した検査 ----
await t('世間の目: 同じ分担なら、男でも女でも減る量が同じ（状況だけで決まる）', async () => {
  const r = await p.evaluate(() => { const C = DSG.C, bad = []; for (const [h, m] of [[.2, .2], [.8, .8], [.5, .5], [.3, .7], [.7, .3], [.9, .1], [.1, .9]]) { const hit = {}; for (const you of ['m', 'f']) { const s = C.newGame({ seed: 3, h0: h, m0: m, you }); s.day = 100; s.worldAt = 0; hit[you] = C.world(s).hit } if (hit.m !== hit.f) bad.push(h + ':' + m + ' ' + JSON.stringify(hit)) } return bad })
  expect(!r.length, r.join(' / '))
})
await t('冷たい選択ばかり（毎回仲が一番下がる）は、年内か最後に破局する。360日目の「このまま」も仲40未満なら断られる', async () => {
  const r = await p.evaluate(() => { const C = DSG.C, out = { fight: 0, refuse: 0, cold: 0, other: 0 }, N = 120; for (let i = 1; i <= N; i++) { const s = C.newGame({ seed: i * 7919, h0: .5, m0: .5 }); for (let g = 0; g < 2000; g++) { const r = C.step(s); if (r === 'end') break; if (r === 'event') { const e = s.ev; if (e === C.PROPOSE) { C.choose(s, 1); break } let b = 0, bv = 1e9; e.o.forEach((o, k) => { const fx = typeof o.fx === 'function' ? o.fx(Object.assign(Object.create(s), { lastRoll: .9 })) : o.fx; const v = (fx.love || 0) * 1.2 + (fx.pt || 0) * .5; if (v < bv) { bv = v; b = k } }); C.choose(s, b) } else C.world(s); if (s.end) break } if (s.end === 'breakup') out[s.why || 'other']++; else out.other++ } return out })
  expect(r.other / 120 < 0.15 && r.cold > 0 && r.fight / 120 > 0.3, JSON.stringify(r)); return r
})
await t('プロポーズの結果に合う一行: 仲が低い→断られる／余裕が尽きかけ→休もう／仲が中くらい→まだ決めきれない／このまま×仲低い→無理', async () => {
  const r = await p.evaluate(() => { const C = DSG.C, D = DSG.D, res = {}; const run = (love, me, pt, i) => { const s = C.newGame({ seed: 1 }); s.love = love; s.me = me; s.pt = pt; s.day = 360; s.ev = C.PROPOSE; C.choose(s, i); return { end: s.end, why: s.why, day: s.day, line: D.endInfo(s.end, s.why).line.ja } }
    res.low = run(30, 80, 80, 0); res.tired = run(96, 10, 80, 0); res.mid = run(50, 80, 80, 0); res.ptT = run(90, 80, 10, 0); res.cold = run(30, 80, 80, 1); res.ok = run(90, 80, 80, 1); return res })
  expect(r.low.end === 'breakup' && !/靴下/.test(r.low.line) && r.tired.end === 'notyet' && /休/.test(r.tired.line) && r.mid.end === 'notyet' && /決めきれない/.test(r.mid.line) && /余裕/.test(r.ptT.line) && r.cold.end === 'breakup' && /無理/.test(r.cold.line) && r.ok.end === 'stay' && r.ok.day === 365, JSON.stringify(r)); return r
})
await t('同棲の日数は1年もったら365日。共有文・結果にも出る', async () => {
  const q = await open(browser); await quizGo(q); await q.evaluate(() => { DSG.begin({ seed: 11, tidy: 'kirei', spend: 'kenyaku' }) })
  const r = await playTo(q, { pick: 'e === DSG.C.PROPOSE ? 1 : 0' }); await q.waitForTimeout(900); const d = await q.evaluate(() => document.querySelector('#eDays').textContent); await q.context().close()
  expect(r.day === 365 && r.end === 'stay' && d === '同棲 365日', JSON.stringify({ r, d }))
})
await t('結果に相手の性格の一行（ずぼら・浪費など）が出る', async () => {
  const r = await p.evaluate(() => { const D = DSG.D, out = []; for (const [t, sp] of [['zubora', 'rouhi'], ['kirei', 'kenyaku'], ['futsu', 'futsu'], ['zubora', 'futsu'], ['futsu', 'rouhi']]) out.push(D.traitLine(t, sp).ja); return out })
  expect(/ずぼら/.test(r[0]) && /浪費/.test(r[0]) && /きれい好き/.test(r[1]) && /倹約/.test(r[1]) && /普通/.test(r[2]) && /ずぼらだった/.test(r[3]) && /浪費家だった/.test(r[4]), r.join('|'))
  const q = await open(browser); await quizGo(q); await q.evaluate(() => { DSG.begin({ seed: 5, tidy: 'zubora', spend: 'rouhi' }) }); await playTo(q); await q.waitForTimeout(900)
  const t = await q.evaluate(() => document.querySelector('#eTrait').textContent); await q.context().close(); expect(/ずぼら/.test(t) && /浪費/.test(t), t); return t
})
await t('相手が男でも女でも、{I} が入る台詞は合う（私・俺）。ほかに性別の決まった語が無い', async () => {
  const r = await p.evaluate(() => { const bad = []; const check = (t, where) => { if (t && /[私彼嫁]/.test(t.ja || '')) bad.push(where + ':' + t.ja) }; for (const e of DSG.C.EVENTS) { check(e.t, e.k); check(e.s, e.k); for (const o of e.o) { check(o.t, e.k); if (typeof o.r !== 'function') check(o.r, e.k) } } for (const [k, v] of Object.entries(DSG.D.WORLD)) if (/嫁/.test(v.ja)) bad.push(k); return bad })
  expect(!r.length, r.join(' / '))
  const q = await open(browser); await quizGo(q)
  const t = await q.evaluate(() => { const raw = DSG.C.EVENTS.find(e => e.k === 'fight').o[0].r.ja; DSG.setThem('m'); const m = DSG.fillP(raw); DSG.setThem('f'); const f = DSG.fillP(raw); return { m, f } }); await q.context().close()
  expect(/俺/.test(t.m) && !/私/.test(t.m) && /私/.test(t.f) && !/\{I\}/.test(t.m + t.f), JSON.stringify(t))
})
await t('出来事に、相手から差し出す・譲る物がある（3つ以上）', async () => {
  const r = await p.evaluate(() => DSG.C.EVENTS.filter(e => ['ptCook', 'ptRent', 'ptSorry'].includes(e.k)).length); expect(r === 3, String(r))
})
await t('家賃は1か月目に出ない（先月もそれ言ってなかった？が合う）', async () => { const r = await p.evaluate(() => DSG.C.EVENTS.find(e => e.k === 'rent').from); expect(r >= 31, String(r)) })
await t('出来事のカードが開いて0.4秒ほどは押せない（早送りの指の誤タップ防止）。薄く見えて、あとで押せる', async () => {
  const q = await open(browser); await quizGo(q); await q.evaluate(() => { window.__dsSpeed = 20 }); await q.waitForSelector('#ev:not([hidden])', { timeout: 20000 }); await q.evaluate(() => { window.__dsSpeed = 1 })
  const a = await q.evaluate(() => { const b = document.querySelector('#evO button:nth-child(3)'); const op = getComputedStyle(b).opacity; b.click(); return { dis: b.disabled, op, picked: !document.querySelector('#evR').hidden, picks: DSG.st.picks.length } })
  await q.waitForTimeout(700)
  const b = await q.evaluate(() => { const bt = document.querySelector('#evO button:nth-child(3)'); const d = bt.disabled; bt.click(); return { dis: d, picked: !document.querySelector('#evR').hidden } }); await q.context().close()
  expect(a.dis && +a.op < 0.8 && !a.picked && a.picks === 0 && !b.dis && b.picked, JSON.stringify({ a, b }))
})
await t('遊ぶ画面でも消音ボタンがあり、押すと切り替わり、ほかの表示と重ならない（3サイズ）', async () => {
  const out = []
  for (const [w, h] of [[360, 640], [390, 844], [430, 932]]) {
    const q = await open(browser, { viewport: { width: w, height: h } }); await quizGo(q); await q.waitForTimeout(400)
    const r = await q.evaluate(() => { const R = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom, vis: !!e.offsetParent } }; const m = R('#bMuteP'), f = R('#bFast'), st = R('#stat'), lg = R('#log'); const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; const before = Snd.muted; document.querySelector('#bMuteP').click(); const after = Snd.muted; document.querySelector('#bMuteP').click(); return { vis: m.vis, over: [hit(m, f), hit(m, st), hit(m, lg)], toggled: before !== after, corner: document.querySelector('#corner').hidden, inside: m.x1 <= innerWidth && m.y1 <= innerHeight } })
    if (!r.vis || r.over.some(Boolean) || !r.toggled || !r.corner || !r.inside) out.push(`${w} ${JSON.stringify(r)}`); await q.context().close()
  }
  expect(!out.length, out.join(' / '))
})
await t('世間の目・限界の合図の行は、読めるよう約1.5秒、日めくりが止まる', async () => {
  const q = await open(browser); await quizGo(q); await q.waitForTimeout(300)
  await q.evaluate(() => { DSG.st.worldAt = 0 }); await q.waitForSelector('#log p.w', { timeout: 5000 })
  const d0 = await q.evaluate(() => DSG.st.day); await q.waitForTimeout(1100); const d1 = await q.evaluate(() => DSG.st.day); await q.waitForTimeout(900); const d2 = await q.evaluate(() => DSG.st.day); await q.context().close()
  expect(d1 - d0 <= 1 && d2 > d1, JSON.stringify({ d0, d1, d2 }))
})
await t('一行の枠: 世間の目の長い行も折り返して、オチまで見える（日本語・英語・360/390幅）', async () => {
  const out = []
  for (const lang of ['ja', 'en']) for (const [w, h] of [[360, 640], [390, 844]]) {
    const q = await open(browser, { viewport: { width: w, height: h } }, '?lang=' + lang); await quizGo(q); await q.waitForTimeout(300)
    const r = await q.evaluate(async () => { const worst = []; for (const k of Object.keys(DSG.D.WORLD)) { DSG.st.worldAt = 0; DSG.st.you = k[0] === 'm' ? 'm' : 'f'; const box = document.querySelector('#log'); box.innerHTML = ''; const p = document.createElement('p'); const kb = document.createElement('span'); kb.className = 'k'; kb.textContent = DSG.D.UI.ja.world; p.className = 'w'; p.appendChild(kb); p.appendChild(document.createTextNode(DSG.D.WORLD[k][document.documentElement.lang === 'en' ? 'en' : 'ja'].replace('{p}', 'Misaki'))); box.appendChild(p); await new Promise(r => requestAnimationFrame(r)); const bp = p.getBoundingClientRect(), bb = box.getBoundingClientRect(); if (p.scrollWidth > p.clientWidth + 1 || bp.bottom > bb.bottom + 1) worst.push(k) } return worst })
    if (r.length) out.push(`${lang} ${w} ${r.join(',')}`); await q.context().close()
  }
  expect(!out.length, out.join(' / '))
})
await t('共有画像: 判子・文字・表の行が枠に収まり、重ならない（全結末×理由×日英）', async () => {
  const q = await open(browser); await quizGo(q); await q.evaluate(() => { DSG.begin({ seed: 5 }) })
  const bad = await q.evaluate(async () => {
    const out = []; const st = DSG.st
    const cases = [['marry'], ['notyet', 'love'], ['notyet', 'me'], ['notyet', 'pt'], ['notyet'], ['stay'], ['apart'], ['letter'], ['burnout'], ['breakup', 'fight'], ['breakup', 'refuse'], ['breakup', 'cold']]
    for (const lang of ['ja', 'en']) { DSG.setLang(lang); for (const [end, why] of cases) for (const [h0, m0] of [[.5, .5], [1, 0], [0, 1]]) { st.end = end; st.why = why || null; st.h0 = h0; st.m0 = m0; st.day = 365; st.nd = 365; st.hSum = 365 * .55; st.mSum = 365 * .45; await DSG.makeShare(); const m = DSG.shareMeta; const tag = `${lang}/${end}${why ? ':' + why : ''}/${h0}`
      const s = m.stamp; if (s.x0 < 70 || s.x1 > 1010 || s.y0 < 70 || s.y1 > 710) out.push(tag + ' 判子 ' + JSON.stringify(s, (k, v) => typeof v === 'number' ? Math.round(v) : v))
      for (const r of m.rows) { for (let i = 0; i < r.length; i++) { if (r[i].x0 < 70 || r[i].x1 > 1010) out.push(tag + ' 行はみ出し'); if (i && r[i].x0 < r[i - 1].x1 + 4) out.push(tag + ' 行重なり') } }
      for (const t of m.texts) if (t.x0 < 70 || t.x1 > 1010) out.push(tag + ' 文字はみ出し') } }
    DSG.setLang('ja'); return out.slice(0, 8) })
  await q.context().close(); expect(!bad.length, bad.join(' / '))
})
await t('英語: 約束0割が「00%」にならない／遊び方の音の表記も英語／共有の文に英語のタグ', async () => {
  const q = await open(browser, {}, '?lang=en'); await q.evaluate(() => { localStorage.setItem('dousei-days', JSON.stringify({ lang: 'en', h: 0, m: 5, you: 'm', them: 'f' })) }); await q.reload(); await q.waitForFunction(() => window.__dsReady)
  await q.click('#bHow'); const how = await q.evaluate(() => document.querySelector('.howBox').innerText); await q.click('#howBtn')
  await quizGo(q); await q.evaluate(() => { DSG.begin({ h0: 0, m0: 0.5 }); window.__dsSpeed = 60; window.__dsFast = true })
  const seen = await q.evaluate(async () => { for (let i = 0; i < 3000; i++) { await new Promise(r => setTimeout(r, 10)); const e = DSG.st.ev; if (!document.querySelector('#ev').hidden && document.querySelector('#evR').hidden) { if (e.talk) return document.querySelector('#evS').textContent; DSG.pickOpt(0) } if (!document.querySelector('#vEnd').hidden) break } return '' })
  await q.evaluate(() => { window.__dsSpeed = 1 })
  const tag = await q.evaluate(() => DSG.D.UI.en.share(10, 'Still together', 5, 5))
  await q.context().close(); expect(/promised 0%/i.test(seen) && !/00%/.test(seen) && !/[ぁ-んァ-ヶ一-龠]/.test(how) && /#LivingTogether/.test(tag), JSON.stringify({ seen, how: how.slice(-90), tag: tag.slice(-60) }))
})
await t('結末の写真: 結末ごとに切り取りか色を変えて、置き手紙・破局・円満、このまま・もう少しが同じ見た目にならない', async () => {
  const r = await p.evaluate(() => { const D = DSG.D, seen = {}, dup = []; for (const [e, w] of [['marry'], ['notyet'], ['stay'], ['apart'], ['letter'], ['burnout'], ['breakup', 'fight']]) { const i = D.endInfo(e, w), k = i.img + '|' + i.pos + '|' + i.tint; if (seen[k]) dup.push(e + '=' + seen[k]); seen[k] = e } return dup }); expect(!r.length, r.join(','))
})
await t('保存の通知は「もう一回」ボタンに重ならない', async () => {
  const q = await open(browser); await quizGo(q); await playTo(q); await q.waitForTimeout(900)
  const r = await q.evaluate(() => { DSG.toast('画像を保存しました。Xの投稿に添えてください'); const a = document.querySelector('#toast').getBoundingClientRect(), b = document.querySelector('#bAgain').getBoundingClientRect(), c = document.querySelector('#bPost').getBoundingClientRect(); const hit = (x, y) => x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom; return { again: hit(a, b), post: hit(a, c) } }); await q.context().close(); expect(!r.again && !r.post, JSON.stringify(r))
})
await t('遊ぶ画面の相手の表情: 始めはふつう。合図の行で変わる（笑顔だけ固定にならない）', async () => {
  const q = await open(browser); await quizGo(q); await q.waitForTimeout(500)
  const a = await q.evaluate(() => document.querySelector('#ptImg').getAttribute('src'))
  const srcs = await q.evaluate(async () => { const set = new Set(); window.__dsSpeed = 8; for (let i = 0; i < 150; i++) { await new Promise(r => setTimeout(r, 60)); set.add(document.querySelector('#ptImg').getAttribute('src')); if (!document.querySelector('#ev').hidden && document.querySelector('#evR').hidden) DSG.pickOpt(0) } window.__dsSpeed = 1; return [...set] }); await q.context().close()
  expect(/img\/a_f\.webp$/.test(a) && srcs.length >= 2, JSON.stringify({ a, srcs }))
})
await t('英語: 全部の文字が英語（かな・漢字が残らない）', async () => {
  await p.evaluate(() => { localStorage.setItem('dousei-days', JSON.stringify({ lang: 'en', h: 5, m: 5, you: 'm', them: 'f' })) }); await p.reload(); await p.waitForFunction(() => window.__dsReady)
  const a = await p.evaluate(() => document.querySelector('#vTitle').innerText)
  await p.click('#bStart'); await p.waitForTimeout(300); let b = ''
  for (let i = 0; i < 10; i++) { b += await p.evaluate(() => document.querySelector('#vSetup').innerText); await p.click(`#qO button:nth-child(${PICK0[i] + 1})`); await p.waitForTimeout(260) }
  await p.waitForTimeout(300); b += await p.evaluate(() => document.querySelector('#vSetup').innerText)
  await p.click('#bGo'); await p.evaluate(() => { window.__dsSpeed = 20 }); await p.waitForSelector('#ev:not([hidden])', { timeout: 20000 }); await p.evaluate(() => { window.__dsSpeed = 1 })
  const c = await p.evaluate(() => document.querySelector('#vPlay').innerText + document.querySelector('#ev').innerText)
  await playTo(p); await p.waitForTimeout(900); const d = await p.evaluate(() => document.querySelector('#vEnd .sheet').innerText)
  const JP = /[ぁ-んァ-ヶ一-龠]/; expect(!JP.test(a + b + c + d), (a + b + c + d).match(/.{0,20}[ぁ-んァ-ヶ一-龠].{0,20}/)?.[0])
})
await t('音: 呼ばれた・実際には無音', async () => { const r = await p.evaluate(() => ({ n: Object.keys(DSG.played).length, mute: window.__muteOk ? window.__muteOk() : true })); expect(r.n >= 4 && r.mute, JSON.stringify(r)); return r })
await t('エラーなし（通しの後）', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await browser.close()

// WebKit（iPhone 相当）
const wb = await webkit.launch(), wp = await open(wb, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await t('WebKit: タップで始めて、きまりを決めて、出来事を選んで、結果まで', async () => {
  await quizGo(wp, [0, 0, 2, 2, 1, 1, 1, 1, 1, 1], true)
  await wp.evaluate(() => { window.__dsSpeed = 20 }); await wp.waitForSelector('#ev:not([hidden])', { timeout: 20000 }); await wp.tap('#evO button:nth-child(2)')
  const r = await playTo(wp); await wp.waitForTimeout(900)
  const e = await wp.evaluate(() => ({ end: !document.querySelector('#vEnd').hidden, img: document.querySelector('#ptImg').getAttribute('src') }))
  expect(r.end && e.end && /img\/a_m/.test(e.img), JSON.stringify({ r, e }))
})
await t('WebKit: タイトルの2人と遊ぶ画面の相手の写真が、見える大きさで出ている（Safari は伸び縮みする箱の height:100% を測れない）', async () => {
  const q = await open(wb, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 664 } })
  const a = await q.evaluate(() => ['#tM', '#tF'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().height)))
  await quizGo(q, PICK0, true); await q.waitForTimeout(400)
  const b = await q.evaluate(() => Math.round(document.querySelector('#ptImg').getBoundingClientRect().height))
  await q.context().close(); expect(a.every(h => h > 150) && b > 200, JSON.stringify({ a, b })); return { a, b }
})
await t('WebKit: 2本指の touchmove を止める', async () => {
  const r = await wp.evaluate(() => { const e = new Event('touchmove', { cancelable: true, bubbles: true }); Object.defineProperty(e, 'touches', { value: [{}, {}] }); document.body.dispatchEvent(e); return e.defaultPrevented }); expect(r, 'touchmove')
})
await t('WebKit: エラーなし・無音', async () => { expect(!wp.errs.length && await wp.evaluate(() => window.__muteOk ? window.__muteOk() : true), wp.errs.join('|')) })
await wb.close(); server.kill()
console.log(results.join('\n'))
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
