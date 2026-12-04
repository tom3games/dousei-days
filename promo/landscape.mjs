import '../mute-auto.mjs'
// X 用の横長（1920x1080）。縦を字幕なしで撮り直してから、真ん中に置いて左に題名・右に場面の字幕を足す。node promo/landscape.mjs
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { landscape } from '../../_shared/promo-landscape.mjs'
const ROOT = new URL('..', import.meta.url).pathname
const TMP = process.env.FRAMES || join(tmpdir(), 'dousei-land-' + Date.now())
execFileSync(process.execPath, ['promo/film.mjs'], { cwd: ROOT, env: { ...process.env, CLEAN: '1', FRAMES: TMP }, stdio: 'inherit' })
const segs = JSON.parse(readFileSync(join(TMP, 'segs.json'), 'utf8')), at = n => segs.find(s => s[0] === n)
const caps = [
  [0, at('タイプ判定')[2], '家事もお金も', 'テキトーに答える'],
  [at('タイプ判定')[2], at('住みはじめ〜皿')[2], 'あなたは', 'おおらか・まっすぐタイプ'],
  [at('住みはじめ〜皿')[2], at('記念日')[2], 'シンクに皿が溜まっても', '明日でいい'],
  [at('記念日')[2], at('大喧嘩')[2], '付き合って3年の記念日', 'コンビニのケーキ'],
  [at('大喧嘩')[2], at('結末')[2], '夜中2時の大喧嘩', '寝て済ませる'],
  [at('結末')[2], at('結末')[3], '180日目の朝', '置き手紙'],
]
const r = await landscape({ chromium, src: join(TMP, 'portrait.mp4'), out: join(homedir(), 'Desktop/バカゲー動画/dousei-days-x-1920x1080.mp4'), series: 'テキトーに同棲してみた', title: ['同棲、', '何日もつ？'], caps, url: 'tom3games.com/play/dousei-days/' })
console.log(JSON.stringify(r))
