import './mute-auto.mjs'
// SNS 用の画像 og.png（1200x630）。node og.mjs
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 6399, srv = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, PORT: String(PORT) } }); await new Promise(r => setTimeout(r, 500))
const R = '/'
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } })
import { writeFileSync } from 'node:fs'
const F = '/private/tmp/claude-501/-Users-tomoki-Desktop-tmk-hub/33efed27-6b21-4a94-9d81-07e3504be97f/scratchpad/ds-og.html'.replace('/private/tmp/claude-501/-Users-tomoki-Desktop-tmk-hub/33efed27-6b21-4a94-9d81-07e3504be97f/scratchpad', import.meta.dirname + '/shots')
writeFileSync(F, `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=Zen+Maru+Gothic:wght@700;900&display=block" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:'Zen Maru Gothic';background:#2a2522}
.bg{position:absolute;inset:0;background:url(${R}img/a_room.webp) center 60%/cover;filter:brightness(.62) saturate(.9)}
.pair{position:absolute;left:30px;bottom:0;height:600px;display:flex;align-items:flex-end}
.pair img{height:560px;filter:drop-shadow(0 14px 20px rgba(0,0,0,.5))}.pair img+img{margin-left:-120px;height:540px}
.cal{position:absolute;right:56px;top:46px;width:520px;background:#fbf6ea;border-radius:6px;box-shadow:0 16px 36px rgba(0,0,0,.5);transform:rotate(2deg);text-align:center}
.ring{height:34px;background:#d2452f;border-radius:6px 6px 0 0;display:flex;justify-content:center;gap:120px;align-items:center}.ring i{width:16px;height:16px;border-radius:50%;background:#2a2522}
.d{font-weight:900;font-size:120px;line-height:1;color:#2a2522;margin-top:14px}.d small{font-size:36px;margin-left:8px}
h1{font-weight:900;font-size:56px;white-space:nowrap;line-height:1.05;color:#d2452f;margin:4px 0 6px}
p{font:600 26px/1.4 'Klee One';color:#4a3f38;padding:0 20px 24px}
.st{position:absolute;font-weight:900;font-size:46px;padding:4px 20px;border:6px solid;border-radius:10px;background:rgba(251,246,234,.92)}
.s1{right:330px;bottom:46px;color:#d2452f;transform:rotate(-10deg)}.s2{right:60px;bottom:64px;color:#2f5f8a;transform:rotate(7deg)}
</style><div class="bg"></div><div class="pair"><img src="${R}img/a_m_smile.webp"><img src="${R}img/a_f_tired.webp"></div>
<div class="cal"><div class="ring"><i></i><i></i></div><div class="d">237<small>日目</small></div><h1>同棲、何日もつ？</h1><p>家事とお金、どっちが持つ？</p></div>
<div class="st s1">結婚？</div><div class="st s2">置き手紙？</div>`)
await p.goto(`http://localhost:${PORT}/shots/ds-og.html`)
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500)
await p.screenshot({ path: import.meta.dirname + '/og.png' }); await b.close(); srv.kill(); console.log('og.png')
