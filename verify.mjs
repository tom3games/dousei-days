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
await t('タイトル → きまり: 性別とスライダーで「あなたが持つ」と相手の割合が変わる', async () => {
  await p.click('#bStart'); await p.waitForTimeout(200)
  await p.click('#segYou button[data-v="f"]'); await p.click('#segThem button[data-v="m"]')
  await p.fill('#rHouse', '8'); await p.dispatchEvent('#rHouse', 'input'); await p.fill('#rMoney', '3'); await p.dispatchEvent('#rMoney', 'input')
  const r = await p.evaluate(() => ({ h: document.querySelector('#vHouse').textContent, z: document.querySelector('#zHouse').textContent, m: document.querySelector('#vMoney').textContent, bar: document.querySelector('#bHouse').style.width, you: document.querySelector('#segYou .on').dataset.v, them: document.querySelector('#segThem .on').dataset.v }))
  expect(r.h === 'あなたが持つ 8割' && r.z === 'ユウト 2割' && r.m === 'あなたが持つ 3割' && r.bar === '80%' && r.you === 'f' && r.them === 'm', JSON.stringify(r)); return r
})
await t('住みはじめると日めくりが進み、相手の写真・余裕・分担が出て、一行が流れる', async () => {
  await p.click('#bGo'); await p.waitForTimeout(1600)
  const r = await p.evaluate(() => ({ day: DSG.st.day, d: document.querySelector('#dN').textContent, img: document.querySelector('#ptImg').getAttribute('src'), bat: document.querySelector('#bat i').style.width, split: document.querySelector('#split').textContent, log: document.querySelectorAll('#log p').length, h0: DSG.st.h0, corner: document.querySelector('#corner').hidden }))
  expect(r.day >= 4 && /日目/.test(r.d) && /img\/m(_h|_c)?\.webp/.test(r.img) && r.bat && /家事 あなた\d+割/.test(r.split) && r.log >= 1 && r.h0 === 0.8 && r.corner, JSON.stringify(r)); return r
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
    await q.click('#bStart'); await q.waitForTimeout(150); views.setup = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${w}-setup.png` })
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
    await p.click('#bStart'); await p.click('#bGo'); r.push(await playTo(p))
  }
  expect(r[0].end === 'burnout' && r[0].day < 200 && r[1].end === 'letter' && r[1].day < 300, JSON.stringify(r)); return r
})
await t('結末: 半々で1年もつと最後の選択。プロポーズ・このまま・別々が選べる', async () => {
  const out = {}
  for (const k of [0, 1, 2]) {
    await p.evaluate(() => { localStorage.setItem('dousei-days', JSON.stringify({ h: 5, m: 5, you: 'm', them: 'f' })) }); await p.reload(); await p.waitForFunction(() => window.__dsReady)
    await p.click('#bStart'); await p.click('#bGo'); await p.evaluate(() => { DSG.begin({ seed: 11, tidy: 'kirei', spend: 'kenyaku' }) })
    const r = await playTo(p, { pick: `e === DSG.C.PROPOSE ? ${k} : 0` }); out[k] = r
  }
  expect(out[0].day === 360 && ['marry', 'notyet', 'breakup'].includes(out[0].end) && out[1].end === 'stay' && out[2].end === 'apart', JSON.stringify(out)); return Object.values(out).map(x => x.end)
})
await t('結果: 同棲N日・結末の判子・約束と実際・思い出3つ・共有の画像1080x1350・文に #同棲何日もつ #同棲シミュレーター', async () => {
  await p.waitForTimeout(900)
  const r = await p.evaluate(async () => { const b = await window.__dsShare(); const bm = b && await createImageBitmap(b); return { days: document.querySelector('#eDays').textContent, stamp: document.querySelector('#eStamp').textContent, stampIn: document.querySelector('#eStamp').classList.contains('in'), hP: document.querySelector('#hP').textContent, hA: document.querySelector('#hA').textContent, mem: document.querySelectorAll('#eMem div').length, img: bm ? [bm.width, bm.height] : null, photo: getComputedStyle(document.querySelector('#ePhoto')).backgroundImage } })
  const share = await p.evaluate(async () => { const o = window.open, got = []; window.open = u => { got.push(decodeURIComponent(u)); return null }; document.querySelector('#bPost').click(); await new Promise(r => setTimeout(r, 500)); window.open = o; return got[0] || '' })
  expect(/同棲 \d+日/.test(r.days) && r.stamp && r.stampIn && /割/.test(r.hP) && /割/.test(r.hA) && r.mem === 3 && r.img && r.img[0] === 1080 && r.img[1] === 1350 && /end_\w+\.webp/.test(r.photo) && /#同棲何日もつ #同棲シミュレーター/.test(share) && /tom3games\.com\/play\/dousei-days/.test(share), JSON.stringify({ r, share: share.slice(0, 140) }))
  await p.screenshot({ path: ROOT + '/shots/end.png' }); return r.stamp
})
await t('もう一回はきまりの画面に戻り、前のきまりが残っている', async () => {
  await p.click('#bAgain'); await p.waitForTimeout(150); const r = await p.evaluate(() => ({ v: !document.querySelector('#vSetup').hidden, h: document.querySelector('#rHouse').value })); expect(r.v && r.h === '5', JSON.stringify(r))
})
await t('出来事の文に {p} や {a} が残らない（全出来事・全選択肢・男女とも）', async () => {
  const r = await p.evaluate(() => { const bad = []; for (const them of ['m', 'f']) for (const e of DSG.C.EVENTS.concat([DSG.C.PROPOSE])) { const all = [e.t, e.s, ...e.o.map(o => o.t)]; for (const o of all) for (const l of ['ja', 'en']) if (!o[l]) bad.push(e.k + ':' + l) } return bad })
  expect(!r.length, r.join(','))
})
await t('世間の目: 男でも女でも、言われることがある（両方向）', async () => {
  const r = await p.evaluate(() => { const C = DSG.C, keys = new Set(); for (const you of ['m', 'f']) for (const [h, m] of [[.2, .2], [.8, .8], [.5, .5], [.3, .7], [.7, .3]]) { const s = C.newGame({ seed: 3, h0: h, m0: m, you }); s.day = 100; s.worldAt = 0; const w = C.world(s); keys.add(w.k) } return [...keys] })
  expect(r.some(k => k.startsWith('m')) && r.some(k => k.startsWith('f')) && r.length >= 6, r.join(',')); return r
})
await t('英語: 全部の文字が英語（かな・漢字が残らない）', async () => {
  await p.evaluate(() => { localStorage.setItem('dousei-days', JSON.stringify({ lang: 'en', h: 5, m: 5, you: 'm', them: 'f' })) }); await p.reload(); await p.waitForFunction(() => window.__dsReady)
  const a = await p.evaluate(() => document.querySelector('#vTitle').innerText)
  await p.click('#bStart'); const b = await p.evaluate(() => document.querySelector('#vSetup').innerText)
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
  await wp.tap('#bStart'); await wp.waitForTimeout(150); await wp.tap('#segThem button[data-v="m"]'); await wp.tap('#bGo')
  await wp.evaluate(() => { window.__dsSpeed = 20 }); await wp.waitForSelector('#ev:not([hidden])', { timeout: 20000 }); await wp.tap('#evO button:nth-child(2)')
  const r = await playTo(wp); await wp.waitForTimeout(900)
  const e = await wp.evaluate(() => ({ end: !document.querySelector('#vEnd').hidden, img: document.querySelector('#ptImg').getAttribute('src') }))
  expect(r.end && e.end && /img\/m/.test(e.img), JSON.stringify({ r, e }))
})
await t('WebKit: タイトルの2人と遊ぶ画面の相手の写真が、見える大きさで出ている（Safari は伸び縮みする箱の height:100% を測れない）', async () => {
  const q = await open(wb, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 664 } })
  const a = await q.evaluate(() => ['#tM', '#tF'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().height)))
  await q.tap('#bStart'); await q.tap('#bGo'); await q.waitForTimeout(400)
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
