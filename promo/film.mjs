import '../mute-auto.mjs'   // ブラウザでは音を出さない。音は記録して ffmpeg で後から重ねる
// X 投稿用の縦長プレイ動画（1080x1920・30fps・H.264＋AAC）。node promo/film.mjs
// 筋: 家事もお金もテキトーに答える → タイプ判定 → 皿を「明日でいい」→ 記念日にコンビニのケーキ → 大喧嘩は寝る → 180日目で置き手紙
// 選ぶのは毎回いちばん下（テキトーな方）。種 248 で上の出来事が順に出る。ゲームのファイルは変えない（開始の種だけ配信の写しで差し替え）
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve, open, Recorder, mix, encode, inspect, stills } from '../../_shared/promo-film.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const SLUG = 'dousei-days', SEED = +(process.env.SEED || 248), CLEAN = !!process.env.CLEAN   // CLEAN=1: 字幕と締めを焼かない（横長に組む用）
const TMP = process.env.FRAMES || join(tmpdir(), `${SLUG}-frames-${Date.now()}`)
const OUT_DIR = join(homedir(), 'Desktop/バカゲー動画'); mkdirSync(OUT_DIR, { recursive: true })

const srv = await serve(ROOT, { 'game.js': [["sfx('paper', { vol: 0.5 }); begin() }", "sfx('paper', { vol: 0.5 }); begin({ seed: window.__seed }) }"]] })
const { b, p, errs } = await open({ chromium, port: srv.port, path: '/', ready: '__dsReady', gpu: false })
await p.evaluate(sd => {
  window.__seed = sd
  const F = window.__film
  F.hookSnd(); F.on()
  const st = document.createElement('style')
  st.textContent = '.__tap{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(20,20,20,.55);pointer-events:none;z-index:99999;animation:__tp .38s ease-out forwards}@keyframes __tp{from{transform:scale(.5);opacity:1}to{transform:scale(1.25);opacity:0}}#tmSupport,#affBox{display:none!important}'
  document.head.appendChild(st)
  const tapEl = el => { if (!el) return; const r = el.getBoundingClientRect(); const d = document.createElement('div'); d.className = '__tap'; d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px'; document.body.appendChild(d); window.setTimeout(() => d.remove(), 420) }
  const $ = s => document.querySelector(s), vis = s => { const e = $(s); return !!e && !e.hidden && e.getClientRects().length > 0 }
  // テキトーな答え（男→女・家事も家賃も相手が少し多め・床に服の山・給料は使う・その場で言う・一人の時間・喧嘩は無かったことに・疲れたと言えない）
  const ANS = { you: 'm', them: 'f', h: '4', m: '4', tidy: 'loose', money: 'spend', voice: 'direct', solo: '2', mend: 'skip', rely: 'no' }
  F.sc = { key: '', wait: 0 }
  F.bot = () => {
    const S = F.sc
    const go = (key, wait, fn) => { if (S.key !== key) { S.key = key; S.wait = wait } if (S.wait-- > 0) return; fn(); S.key = '' }
    if (vis('#vTitle')) return go('title', 40, () => { tapEl($('#bStart')); $('#bStart').click() })
    if (vis('#quiz')) {
      const qi = +$('#qN').textContent.split('/')[0] - 1, q = DSG.D.QUIZ[qi]
      return go('q' + qi, qi === 0 ? 26 : 22, () => { const bt = [...document.querySelectorAll('#qO button')].find(x => x.dataset.v === ANS[q.k]); tapEl(bt); bt.click() })
    }
    if (vis('#qType')) return go('type', 80, () => { tapEl($('#bGo')); $('#bGo').click() })
    if (vis('#ev') && vis('#evO') && !$('#evO').classList.contains('lock')) {
      const bs = [...document.querySelectorAll('#evO button')]
      return go('ev' + DSG.st.picks.length, 40, () => { const bt = bs[bs.length - 1]; tapEl(bt); bt.click() })
    }
  }
  F.cap = (txt, top) => { let c = $('#__cap'); if (!txt) { c && c.remove(); return } if (!c) { c = document.createElement('div'); c.id = '__cap'; document.body.appendChild(c) } c.innerHTML = txt; c.style.cssText = `position:fixed;left:16px;right:16px;top:${top};z-index:99998;text-align:center;font:900 24px 'Zen Maru Gothic',sans-serif;color:#fff;background:rgba(30,24,22,.82);padding:10px 12px;border-radius:12px;pointer-events:none;line-height:1.35` }
}, SEED)

const tick = (F, a) => {
  F.bot()
  const st = window.DSG && DSG.st
  if (F.cid !== a.id) { F.cid = a.id; F.cn = 0 } F.cn++
  const $ = s => document.querySelector(s), vis = s => { const e = $(s); return !!e && !e.hidden && e.getClientRects().length > 0 }
  return !!(0, eval)('(function(st,F,$,vis){const N=n=>F.cn>=n;return ' + a.cond + '})')(st, F, $, vis)
}
const rec = new Recorder(p, TMP)
const segs = []; let sid = 0
const seg = async (name, cond, o = {}) => { const id = ++sid; const t0 = rec.sec; await rec.run(tick, { max: 30 * (o.max || 60), ff: !!o.ff, arg: { cond, id } }); segs.push([name, o.ff ? 'ff' : 'rec', +t0.toFixed(2), +rec.sec.toFixed(2)]); console.log(name, rec.sec.toFixed(2)) }

if (!CLEAN) await p.evaluate(() => window.__film.cap('家事もお金も<br>テキトーに答えて同棲した結果', '44%'))
await seg('題名', 'vis("#quiz")', { max: 4 })
if (!CLEAN) await p.evaluate(() => window.__film.cap('家事もお金も<br>テキトーに答えて同棲した結果', '3%'))
await seg('質問1〜4', '+$("#qN").textContent.split("/")[0]>=5', { max: 8 })
await p.evaluate(() => window.__film.cap(''))
await seg('ff 質問', 'vis("#qType")', { ff: true, max: 20 })
await seg('タイプ判定', 'vis("#vPlay")', { max: 6 })
await seg('住みはじめ〜皿', 'st && st.picks.length>=1 && !vis("#ev") && N(10)', { max: 20 })
await seg('ff 記念日まで', 'st && st.ev && st.ev.k==="anniv" && vis("#evO")', { ff: true, max: 120 })
await seg('記念日', 'st.picks.length>=5 && !vis("#ev") && N(6)', { max: 12 })
await seg('ff 喧嘩まで', 'st.ev && st.ev.k==="fight" && vis("#evO")', { ff: true, max: 120 })
await seg('大喧嘩', 'st.picks.length>=6 && !vis("#ev") && N(6)', { max: 12 })
await seg('ff 結末の直前', 'st.end', { ff: true, max: 200 })
await seg('結末', 'vis("#vEnd") && N(150)', { max: 10 })
if (!CLEAN) await p.evaluate(() => { const c = document.createElement('div'); c.textContent = '同棲、何日もつ？'; c.style.cssText = "position:fixed;left:0;right:0;top:40%;z-index:99998;text-align:center;font:900 46px 'Zen Maru Gothic',sans-serif;color:#fff;-webkit-text-stroke:3px #2a2522;paint-order:stroke;text-shadow:0 4px 0 rgba(0,0,0,.4);pointer-events:none"; document.body.appendChild(c); const d = document.createElement('div'); d.textContent = 'tom3games.com'; d.style.cssText = "position:fixed;left:0;right:0;top:49%;z-index:99998;text-align:center;font:900 22px 'Zen Maru Gothic',sans-serif;color:#fff;-webkit-text-stroke:2px #2a2522;paint-order:stroke;pointer-events:none"; document.body.appendChild(d); const v = document.createElement('div'); v.style.cssText = 'position:fixed;inset:0;z-index:99997;background:rgba(20,16,14,.86)'; document.body.appendChild(v) })
if (!CLEAN) await seg('題名の一枚', 'N(48)', { max: 3 })
console.log(JSON.stringify(segs)); if (CLEAN) (await import('node:fs')).writeFileSync(join(TMP, 'segs.json'), JSON.stringify(segs))
const log = await p.evaluate(() => ({ rec: window.__film.rec, gains: window.__film.gains, end: DSG.st.end, day: DSG.st.day, picks: DSG.st.picks.map(x => x.k + ':' + x.i) }))
console.log(JSON.stringify({ end: log.end, day: log.day, picks: log.picks }), errs)
await b.close(); srv.close()
const dur = rec.sec
const wav = join(TMP, 'mix.wav'), out = CLEAN ? join(TMP, 'portrait.mp4') : join(OUT_DIR, `${SLUG}-x-1080x1920.mp4`)
mix({ rec: log.rec, gains: log.gains, dur, root: ROOT, out: wav })
encode({ frames: TMP, wav, out })
console.log(JSON.stringify({ out, info: inspect(out), stills: stills(out, [1, 4, 8, 12, dur / 2, dur - 5, dur - 0.8], join(TMP, 'still')) }, null, 1))
