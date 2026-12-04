// 同棲、何日もつ？ の分布。node sim.mjs [回数]
import './core.js'
const DS = globalThis.DS, N = +(process.argv[2] || 400)
const PLAY = {
  first: s => 0, last: s => s.ev.o.length - 1, rand: s => Math.floor(s.r() * s.ev.o.length),
  // 読む人: 自分の余裕が少なければ自分を守る選択、相手の合図が出ていれば相手を助ける選択（ここでは中身を見て選ぶ）
  read: s => { const e = s.ev; if (e === DS.PROPOSE) return 0; let best = 0, bv = -1e9; e.o.forEach((o, i) => { const fx = typeof o.fx === 'function' ? o.fx(Object.assign(Object.create(s), { r: () => 0.5 })) : o.fx; const v = (fx.love || 0) * 1.2 + (fx.me || 0) * (s.me < 40 ? 2 : 0.6) + (fx.pt || 0) * (s.pt < 40 ? 2 : 0.6) - Math.abs((s.h + (fx.h || 0)) - 0.5) * 40; if (v > bv) { bv = v; best = i } }); return best },
}
PLAY.smart = s => { const e = s.ev; if (e === DS.PROPOSE) return 0; if (e.talk) return Math.abs(s.h - s.h0) > 0.08 || Math.abs(s.m - s.m0) > 0.08 ? (e.k === 'talk2' ? 2 : 0) : 1
  let best = 0, bv = -1e9; e.o.forEach((o, i) => { const fx = typeof o.fx === 'function' ? o.fx(Object.assign(Object.create(s), { lastRoll: 0.6 })) : o.fx; const me = s.me + (fx.me || 0), pt = s.pt + (fx.pt || 0); const v = Math.min(me, pt) * 0.8 + (s.love + (fx.love || 0)) * 0.7 + (me + pt) * 0.1; if (v > bv) { bv = v; best = i } }); return best }
// 冷たい人: 仲と相手の余裕が一番減る選択ばかり。最後は「このまま」（stay）
PLAY.cold = s => { const e = s.ev; if (e === DS.PROPOSE) return 1; let best = 0, bv = 1e9; e.o.forEach((o, i) => { const fx = typeof o.fx === 'function' ? o.fx(Object.assign(Object.create(s), { lastRoll: 0.9 })) : o.fx; const v = (fx.love || 0) * 1.2 + (fx.pt || 0) * 0.5; if (v < bv) { bv = v; best = i } }); return best }
// 冷たい人でも最後はプロポーズする
PLAY.coldP = s => s.ev === DS.PROPOSE ? 0 : PLAY.cold(s)
// 気分で選ぶ人: 6割は目先でやさしい選択（1つ目）、4割は適当
PLAY.mood = s => s.ev === DS.PROPOSE ? (s.love > 55 ? 0 : 1) : (s.r() < 0.6 ? 0 : Math.floor(s.r() * s.ev.o.length))
const SHARES = { '5:5': [0.5, 0.5], '8:8': [0.8, 0.8], '2:2': [0.2, 0.2], '7:3': [0.7, 0.3], '3:7': [0.3, 0.7], '10:10': [1, 1] }
for (const [sn, [h0, m0]] of Object.entries(SHARES)) for (const [pn, f] of Object.entries(PLAY)) {
  const ends = {}; let days = 0, reach = 0
  for (let i = 1; i <= N; i++) {
    const s = DS.newGame({ seed: i * 7919, h0, m0 })
    for (let g = 0; g < 2000; g++) { const r = DS.step(s); if (r === 'end') break; if (r === 'event') DS.choose(s, f(s)); else DS.world(s); if (s.end) break }
    const ek = s.end + (s.why ? ':' + s.why : ''); ends[ek] = (ends[ek] || 0) + 1; days += s.day; if (s.day >= DS.N.DAYS) reach++
  }
  console.log(sn.padEnd(6), pn.padEnd(6), 'avg', Math.round(days / N), 'reach360', Math.round(reach / N * 100) + '%', JSON.stringify(Object.fromEntries(Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v / N * 100)]))))
}
// あなたの性格（最初の質問）ごと: 5:5・気分で選ぶ人・ほかの答えはくじ。1つの答えだけで結末が決まりすぎていないか見る
if (process.argv[3] === 'my') {
  const OPT = { tidy: ['neat', 'mid', 'loose'], money: ['save', 'mid', 'spend'], voice: ['direct', 'calm', 'hold'], solo: ['0', '1', '2'], mend: ['sorry', 'wait', 'skip'], rely: ['yes', 'mid', 'no'] }
  for (const [k, vs] of Object.entries(OPT)) for (const v of vs) {
    const ends = {}
    for (let i = 1; i <= N; i++) {
      const rr = DS.rng(i * 31), my = {}; for (const [k2, v2] of Object.entries(OPT)) my[k2] = v2[Math.floor(rr() * 3)]; my[k] = v
      const s = DS.newGame({ seed: i * 7919, h0: 0.5, m0: 0.5, my })
      for (let g = 0; g < 2000; g++) { const r = DS.step(s); if (r === 'end') break; if (r === 'event') DS.choose(s, (process.argv[4] === 'rand' ? PLAY.rand : PLAY.mood)(s)); else DS.world(s); if (s.end) break }
      const ek = s.end; ends[ek] = (ends[ek] || 0) + 1
    }
    console.log('my', k.padEnd(5), v.padEnd(6), JSON.stringify(Object.fromEntries(Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v / N * 100)]))))
  }
}
