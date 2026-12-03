// 同棲、何日もつ？: 中身（画面に依らない。node でも動く・globalThis.DS）
// 1日ごとに家事とお金の実際の分担が相手の性格でずれ、二人の「余裕」と「仲」が動く。ときどき出来事が起きて選ぶ
;(function (root) {
  const T = (ja, en) => ({ ja, en })
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x))
  const N = {
    DAYS: 365, PROPOSE: 360,
    BASE: 0.585, K: 1.2, LOAD_H: 0.9, LOAD_M: 0.45, UNF_H: 1.6, UNF_M: 0.8, SLACK: 0.06,
    LOVE_DECAY: 0.02, LOVE_LOW: 0.08, LOVE_UP: 0.03,
    MARRY_LOVE: 60, KEEP_LOVE: 40,
  }
  // 相手の性格（見えない）。家事のずれと、お金のずれ
  const TIDY = { zubora: 0.0012, futsu: 0.0003, kirei: -0.0009 }
  const SPEND = { rouhi: 0.0006, futsu: 0.0001, kenyaku: -0.0005 }

  // 出来事。from〜to のどこかで1回。o: 選択肢（t: ボタン・r: その後の一行・fx: 効き目。関数なら状態を見て決める）
  // {p} は相手の名前。me=あなたの余裕・pt=相手の余裕・love=仲・h=家事のあなたの割合・m=お金のあなたの割合・face=相手の顔
  const EVENTS = [
    { k: 'dishes', from: 4, to: 10, t: T('シンクに皿が溜まっている', 'Dishes are piling up'), s: T('二人とも見て見ぬふりをして3日目', 'Day three of both of you pretending not to see'),
      o: [{ t: T('黙って洗う', 'Quietly wash them'), r: T('{p}「あ、ありがと」', '{p}: "Oh, thanks"'), fx: { me: -3, pt: 2, h: 0.05, face: 'h' } },
        { t: T('「洗って」と頼む', 'Ask {p} to wash up'), r: T('{p}「……今やろうと思ってた」', '{p}: "...I was about to"'), fx: { love: -3, pt: -3, h: -0.03, face: 'c' } },
        { t: T('明日でいい', 'Tomorrow is fine'), r: T('次の日、皿が倍になった', 'Next day, twice the dishes'), fx: s => ({ me: -2, pt: s.tidy === 'kirei' ? -7 : 0, love: -2, face: s.tidy === 'kirei' ? 'c' : 'n' }) }] },
    { k: 'rent', from: 24, to: 34, t: T('家賃の振込日', 'Rent day'), s: T('今月はちょっと苦しい', 'Money is a bit tight this month'),
      o: [{ t: T('決めた通りに払う', 'Pay as agreed'), r: T('いつも通り', 'Same as always'), fx: { face: 'n' } },
        { t: T('今月は多めに出す', 'Cover more this month'), r: T('{p}「助かる……」', '{p}: "That helps..."'), fx: { m: 0.08, me: -4, love: 4, face: 'h' } },
        { t: T('「今月きつい」と言う', 'Say "I am short"'), r: T('{p}「……先月もそれ言ってなかった？」', '{p}: "...Did you not say that last month?"'), fx: { m: -0.08, pt: -5, love: -3, face: 'c' } }] },
    { k: 'ptSick', from: 38, to: 70, t: T('{p}が熱を出した', '{p} has a fever'), s: T('38度5分。朝から動けない', '38.5°C. Cannot get up'),
      o: [{ t: T('仕事を休んで看病する', 'Take the day off to nurse'), r: T('おかゆを作った。{p}「……ありがと」', 'You made rice porridge. {p}: "...Thank you"'), fx: { me: -8, pt: 12, love: 10, h: 0.03, face: 'h' } },
        { t: T('薬とポカリを置いて出勤', 'Leave medicine and a drink, go to work'), r: T('夜、空のペットボトルが2本あった', 'At night, two empty bottles'), fx: { me: -2, pt: 4, love: 3, face: 'n' } },
        { t: T('うつらないよう別の部屋で寝る', 'Sleep in the other room'), r: T('{p}「……一人で寝込むの、さみしいね」', '{p}: "...It is lonely, being sick alone"'), fx: { pt: -3, love: -7, face: 'c' } }] },
    { k: 'sleep', from: 58, to: 95, t: T('寝る時間がずれてきた', 'Your bedtimes drift apart'), s: T('{p}は1時まで動画、あなたは6時起き', '{p} watches videos until 1 a.m., you get up at 6'),
      o: [{ t: T('{p}に合わせて起きている', 'Stay up with {p}'), r: T('毎朝、目が開かない', 'Every morning, you cannot open your eyes'), fx: { me: -7, love: 4, face: 'h' } },
        { t: T('先に寝る', 'Go to bed first'), r: T('{p}がイヤホンをするようになった', '{p} started using earphones'), fx: { me: 2, love: -2, face: 'n' } },
        { t: T('「部屋の電気は消して」と言う', 'Ask them to turn the light off'), r: T('{p}「……はいはい」', '{p}: "...Yeah, yeah"'), fx: { pt: -4, me: 3, love: -3, face: 'c' } }] },
    { k: 'laundry', from: 48, to: 110, t: T('洗濯物のたたみ方で喧嘩', 'A fight about folding laundry'), s: T('{p}「タオルは三つ折りって言ったよね？」', '{p}: "I said fold towels in thirds, right?"'),
      o: [{ t: T('{p}のやり方に合わせる', 'Do it their way'), r: T('三つ折りを覚えた', 'You learned the three-fold'), fx: { me: -5, pt: 3, love: 2, face: 'h' } },
        { t: T('自分のやり方を通す', 'Stick to your way'), r: T('{p}が黙ってたたみ直した', '{p} silently refolded them'), fx: { pt: -6, love: -4, h: -0.02, face: 'c' } },
        { t: T('「もう、たたまなくてよくない？」', '"Why fold at all?"'), r: s => s.lastRoll < 0.5 ? T('二人で笑った。カゴから直接着る生活が始まった', 'You both laughed. Clothes straight from the basket now') : T('{p}「そういうとこだよ」', '{p}: "That is exactly the problem"'), fx: s => s.lastRoll < 0.5 ? { love: 6, me: 2, pt: 2, face: 'h' } : { love: -6, pt: -3, face: 'c' } }] },
    { k: 'talk1', from: 74, to: 80, talk: true, t: T('家事の話し合い', 'A talk about chores'), s: T('約束はあなたが{a}割。今は{b}割', 'You promised {a}0%. Now you do {b}0%'),
      o: [{ t: T('分担表を作り直す', 'Remake the chore chart'), r: T('冷蔵庫の表が新しくなった', 'A new chart on the fridge'), fx: s => ({ h: s.h0 - s.h, love: Math.abs(s.h - s.h0) > 0.12 ? -4 : 0, me: s.h > s.h0 ? 5 : -2, pt: s.h < s.h0 ? 5 : -2, face: 'n' }) },
        { t: T('今のままでいい', 'Keep it as is'), r: T('話し合いは5分で終わった', 'The talk was over in five minutes'), fx: { face: 'n' } },
        { t: T('家事代行を月2回頼む', 'Hire a cleaner twice a month'), r: T('部屋はきれい。財布は薄い', 'Clean flat. Thin wallets'), fx: s => ({ h: (0.5 - s.h) * 0.5, me: 6, pt: 6, m: 0.02, love: 2, face: 'h' }) }] },
    { k: 'anniv', from: 92, to: 120, t: T('付き合って3年の記念日', 'Your third anniversary'), s: T('{p}がそわそわしている', '{p} seems restless'),
      o: [{ t: T('いいレストランを予約する', 'Book a nice restaurant'), r: T('{p}「覚えててくれたんだ」', '{p}: "You remembered"'), fx: { m: 0.05, me: -3, love: 9, pt: 5, face: 'h' } },
        { t: T('手料理でお祝い', 'Cook a special dinner'), r: T('ちょっと焦げた。{p}は全部食べた', 'A little burnt. {p} ate it all'), fx: { h: 0.03, me: -2, love: 7, pt: 4, face: 'h' } },
        { t: T('コンビニのケーキを2つ', 'Two convenience-store cakes'), r: T('{p}「……うん、おいしいね」', '{p}: "...Yeah, it is good"'), fx: { love: -5, pt: -3, face: 'c' } }] },
    { k: 'fight', from: 112, to: 160, t: T('夜中2時、大喧嘩', 'A huge fight at 2 a.m.'), s: T('きっかけは「言い方」', 'It started with "the way you said it"'),
      o: [{ t: T('先に謝る', 'Apologize first'), r: T('{p}「……私も言いすぎた」', '{p}: "...I went too far too"'), fx: { me: -6, love: 6, pt: 3, face: 'n' } },
        { t: T('朝まで話し合う', 'Talk until morning'), r: s => s.love > 45 ? T('朝日の中で、二人で笑った', 'You laughed together at sunrise') : T('朝、どちらも口をきかなかった', 'Neither of you spoke in the morning'), fx: s => s.love > 45 ? { me: -4, pt: -4, love: 10, face: 'h' } : { me: -6, pt: -6, love: -8, face: 'c' } },
        { t: T('寝る（明日に回す）', 'Sleep on it'), r: T('朝、{p}はもう出かけていた', 'In the morning, {p} had already left'), fx: { love: -7, pt: -3, face: 'c' } }] },
    { k: 'meSick', from: 128, to: 175, t: T('あなたが風邪をひいた', 'You caught a cold'), s: T('喉が痛い。体が重い', 'Sore throat. Heavy body'),
      o: [{ t: T('「大丈夫」と言って家事もやる', 'Say "I am fine" and do chores'), r: T('3日長引いた', 'It dragged on three days longer'), fx: { me: -10, h: 0.03, face: 'n' } },
        { t: T('素直に{p}に甘える', 'Let {p} take care of you'), r: s => s.pt > 40 ? T('{p}がうどんを作ってくれた', '{p} made you udon') : T('{p}「……私も疲れてるんだけど」', '{p}: "...I am tired too, you know"'), fx: s => s.pt > 40 ? { me: 8, pt: -4, love: 6, face: 'h' } : { me: 3, pt: -8, love: -4, face: 'c' } },
        { t: T('実家に帰って寝る', 'Go back to your parents to rest'), r: T('{p}「家のこと、一人でやったよ」', '{p}: "I did all the housework alone"'), fx: { me: 9, pt: -6, love: -3, face: 'c' } }] },
    { k: 'sofa', from: 150, to: 195, t: T('ソファを買い替えたい', 'Time for a new sofa'), s: T('{p}が12万円のソファを見つけてきた', '{p} found a 120,000 yen sofa'),
      o: [{ t: T('割り勘で買う', 'Split it'), r: T('座り心地は最高', 'Very comfy'), fx: { me: 2, pt: 2, love: 2, face: 'h' } },
        { t: T('自分が出す', 'You pay'), r: T('{p}「え、いいの？」', '{p}: "Wait, really?"'), fx: { m: 0.07, me: -4, love: 5, face: 'h' } },
        { t: T('「今のでよくない？」', '"The old one is fine"'), r: T('{p}はスマホの画面をそっと閉じた', '{p} quietly closed the shopping tab'), fx: { pt: -5, love: -3, face: 'c' } }] },
    { k: 'friends', from: 168, to: 215, t: T('{p}が友達を家に呼びたい', '{p} wants friends over'), s: T('土曜の夜、6人', 'Saturday night, six people'),
      o: [{ t: T('いいよ。料理も作る', 'Sure. You will cook'), r: T('{p}の友達に「いい人だね」と言われた', 'Their friends said you are a keeper'), fx: { me: -6, h: 0.02, love: 6, pt: 5, face: 'h' } },
        { t: T('いいよ。自分は出かける', 'Sure. You will go out'), r: T('帰ったら、グラスが12個シンクにあった', 'You came home to 12 glasses in the sink'), fx: { me: -2, love: 1, face: 'n' } },
        { t: T('家は二人の場所にしたい', 'Home is for the two of you'), r: T('{p}「……分かった」', '{p}: "...Fine"'), fx: { pt: -6, love: -4, face: 'c' } }] },
    { k: 'talk2', from: 196, to: 204, talk: true, t: T('2回目の家事の話し合い', 'Second talk about chores'), s: T('約束はあなたが{a}割。今は{b}割', 'You promised {a}0%. Now you do {b}0%'),
      o: [{ t: T('分担表を作り直す', 'Remake the chore chart'), r: T('冷蔵庫の表が2枚目になった', 'The fridge chart is now version two'), fx: s => ({ h: s.h0 - s.h, love: Math.abs(s.h - s.h0) > 0.12 ? -5 : 0, me: s.h > s.h0 ? 5 : -2, pt: s.h < s.h0 ? 5 : -2, face: 'n' }) },
        { t: T('今のままでいい', 'Keep it as is'), r: T('冷蔵庫の表は黄ばんできた', 'The fridge chart is turning yellow'), fx: { face: 'n' } },
        { t: T('お金の分け方も見直す', 'Rethink the money too'), r: T('家計簿アプリを入れた。3日で開かなくなった', 'You installed a budgeting app. Gave up in three days'), fx: s => ({ m: s.m0 - s.m, h: (s.h0 - s.h) * 0.5, love: -2, face: 'n' }) }] },
    { k: 'quit', from: 205, to: 255, t: T('{p}が仕事を辞めたい', '{p} wants to quit their job'), s: T('{p}「もう限界かも」', '{p}: "I think I have hit my limit"'),
      o: [{ t: T('応援する。しばらく家賃は持つ', 'Support it. You cover rent for a while'), r: T('{p}の顔色が戻ってきた', 'Color returned to {p}\'s face'), fx: { m: 0.15, me: -7, pt: 14, love: 9, face: 'h' } },
        { t: T('次を決めてからにしよう', 'Find the next job first'), r: T('{p}「……そうだよね」', '{p}: "...Yeah, you are right"'), fx: { pt: -7, love: -3, face: 'c' } },
        { t: T('一緒に転職サイトを見る', 'Look at job sites together'), r: T('夜中まで求人を見た', 'You browsed listings till late'), fx: { me: -3, pt: 5, love: 5, face: 'n' } }] },
    { k: 'kisei', from: 262, to: 274, t: T('年末、{p}の実家へ帰省', 'New Year at {p}\'s parents\''), s: T('3泊4日。{p}の親戚が12人', 'Four days. Twelve relatives'),
      o: [{ t: T('行く。手土産も選ぶ', 'Go, with a nice gift'), r: T('{p}の母「いい人連れてきたね」', 'Their mom: "You brought a good one"'), fx: { me: -7, love: 7, pt: 4, face: 'h' } },
        { t: T('1泊だけ行く', 'Go for one night'), r: T('{p}「まあ、来てくれただけで」', '{p}: "Well, at least you came"'), fx: { me: -3, love: 2, face: 'n' } },
        { t: T('仕事と言って断る', 'Say you have work'), r: T('{p}の母から「次は来てね」とだけLINE', 'Their mom texted: "Come next time"'), fx: { me: 2, love: -7, pt: -3, face: 'c' } }] },
    { k: 'trip', from: 225, to: 300, t: T('連休の予定', 'A long weekend'), s: T('{p}「どこか行きたいね」', '{p}: "Let us go somewhere"'),
      o: [{ t: T('温泉を予約する', 'Book a hot spring trip'), r: T('二人とも、寝顔が子どもだった', 'You both slept like kids'), fx: { me: 10, pt: 10, love: 7, m: 0.03, face: 'h' } },
        { t: T('家でゴロゴロする', 'Stay home and laze'), r: T('連休が溶けた', 'The holiday melted away'), fx: { me: 5, pt: 3, love: -1, face: 'n' } },
        { t: T('たまった家事を片付ける', 'Catch up on chores'), r: T('換気扇がピカピカになった', 'The kitchen fan is spotless'), fx: s => ({ me: -4, pt: s.tidy === 'kirei' ? 6 : -2, love: s.tidy === 'kirei' ? 4 : -3, face: s.tidy === 'kirei' ? 'h' : 'c' }) }] },
    { k: 'phone', from: 280, to: 330, t: T('{p}のスマホが光った', '{p}\'s phone lit up'), s: T('通知に「元」の文字が見えた', 'You glimpsed the word "ex" in a notification'),
      o: [{ t: T('気にしない', 'Let it go'), r: T('ただの同窓会の連絡だった（後で知った）', 'Just a reunion notice (you found out later)'), fx: { me: -3, face: 'n' } },
        { t: T('「誰から？」と聞く', 'Ask who it was'), r: T('{p}「同窓会の幹事。見る？」', '{p}: "The reunion host. Want to see?"'), fx: { love: 1, face: 'n' } },
        { t: T('寝ている間に見る', 'Check it while they sleep'), r: T('ばれた', 'You got caught'), fx: { love: -14, pt: -8, face: 'c' } }] },
  ]
  const PROPOSE = { k: 'propose', t: T('同棲して1年', 'One year together'), s: T('この先、どうする？', 'What comes next?'),
    o: [{ t: T('プロポーズする', 'Propose'), end: 'propose' }, { t: T('来年もこのままで', 'Keep things as they are'), end: 'stay' }, { t: T('別々に暮らそうと言う', 'Suggest living apart'), end: 'apart' }] }

  function newGame(o = {}) {
    const r = rng(o.seed || 1), pick = a => a[Math.floor(r() * a.length)]
    const tidy = o.tidy || pick(Object.keys(TIDY)), spend = o.spend || pick(Object.keys(SPEND))
    // 出来事は16のうち12。時期はくじ
    const pool = EVENTS.filter(e => !e.talk), talks = EVENTS.filter(e => e.talk)
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[pool[i], pool[j]] = [pool[j], pool[i]] }
    const chosen = pool.slice(0, 10).concat(talks).map(e => ({ e, day: e.from + Math.floor(r() * (e.to - e.from + 1)) })).sort((a, b) => a.day - b.day)
    for (let i = 1; i < chosen.length; i++) if (chosen[i].day <= chosen[i - 1].day + 3) chosen[i].day = chosen[i - 1].day + 4
    const h0 = cl(o.h0 ?? 0.5, 0, 1), m0 = cl(o.m0 ?? 0.5, 0, 1)
    return { r, day: 0, me: 100, pt: 100, love: 72, h: h0, m: m0, h0, m0, tidy, spend, you: o.you || 'm', them: o.them || 'f',
      queue: chosen, picks: [], end: null, worldAt: 30 + Math.floor(r() * 20), lastRoll: 0, hSum: 0, mSum: 0 }
  }
  // 1日進める。戻り値: 'event'（今日は出来事）・'end'・null
  function step(s) {
    if (s.end) return 'end'
    s.day++
    const nz = () => (s.r() - 0.5) * 0.002
    s.h = cl(s.h + TIDY[s.tidy] + nz(), 0.05, 0.95); s.m = cl(s.m + SPEND[s.spend] + nz(), 0.05, 0.95)
    s.hSum += s.h; s.mSum += s.m
    const loadMe = s.h * N.LOAD_H + s.m * N.LOAD_M, loadPt = (1 - s.h) * N.LOAD_H + (1 - s.m) * N.LOAD_M
    const unfMe = Math.max(0, s.h - s.h0 - N.SLACK) * N.UNF_H + Math.max(0, s.m - s.m0 - N.SLACK) * N.UNF_M
    const unfPt = Math.max(0, s.h0 - s.h - N.SLACK) * N.UNF_H + Math.max(0, s.m0 - s.m - N.SLACK) * N.UNF_M
    // 背負う量の2乗で削れる（半々ならほぼ減らない・8割持つと4か月で尽きる）
    s.me = cl(s.me + N.BASE - N.K * loadMe * loadMe - unfMe, 0, 100); s.pt = cl(s.pt + N.BASE - N.K * loadPt * loadPt - unfPt, 0, 100)
    s.love = cl(s.love - N.LOVE_DECAY - (s.me < 30 || s.pt < 30 ? N.LOVE_LOW : 0) + (s.me > 70 && s.pt > 70 ? N.LOVE_UP : 0), 0, 100)
    if (checkEnd(s)) return 'end'
    if (s.day >= N.PROPOSE) { s.ev = PROPOSE; return 'event' }
    const q = s.queue[0]; if (q && q.day <= s.day) { s.queue.shift(); s.ev = q.e; return 'event' }
    return null
  }
  function checkEnd(s) {
    if (s.me <= 0) s.end = 'burnout'
    else if (s.pt <= 0) s.end = 'letter'
    else if (s.love <= 0) s.end = 'breakup'
    return !!s.end
  }
  // 出来事で選ぶ。戻り値: { line, fx }
  function choose(s, i) {
    const e = s.ev, o = e.o[i]; s.ev = null
    if (e === PROPOSE) {
      if (o.end === 'propose') s.end = s.love >= N.MARRY_LOVE && s.me >= 20 && s.pt >= 20 ? 'marry' : s.love >= N.KEEP_LOVE ? 'notyet' : 'breakup'
      else s.end = o.end
      s.picks.push({ day: s.day, k: e.k, i }); return { line: null, fx: {} }
    }
    s.lastRoll = s.r()
    const fx = typeof o.fx === 'function' ? o.fx(s) : o.fx
    const line = typeof o.r === 'function' ? o.r(s) : o.r
    if (fx.me) s.me = cl(s.me + fx.me, 0, 100); if (fx.pt) s.pt = cl(s.pt + fx.pt, 0, 100); if (fx.love) s.love = cl(s.love + fx.love, 0, 100)
    if (fx.h) s.h = cl(s.h + fx.h, 0.05, 0.95); if (fx.m) s.m = cl(s.m + fx.m, 0.05, 0.95)
    s.picks.push({ day: s.day, k: e.k, i })
    checkEnd(s)
    return { line, fx }
  }
  // 世間の目（性別で言われることが変わる。どちらにも言われる）。返すのはキー
  function world(s) {
    if (s.day < s.worldAt) return null
    s.worldAt = s.day + 38 + Math.floor(s.r() * 25)
    const k = s.you === 'm'
      ? (s.m < 0.45 ? 'mPayLess' : s.m > 0.62 ? 'mPayMore' : s.h > 0.6 ? 'mHouse' : s.h < 0.4 ? 'mHouseLess' : 'mAny')
      : (s.h < 0.4 ? 'fHouseLess' : s.m > 0.6 ? 'fPayMore' : s.h > 0.6 ? 'fHouse' : s.m < 0.4 ? 'fPayLess' : 'fAny')
    const hit = { mPayLess: -4, mPayMore: 0, mHouse: -2, mHouseLess: -2, mAny: -1, fHouseLess: -4, fPayMore: -3, fHouse: 0, fPayLess: -2, fAny: -1 }[k]
    s.me = cl(s.me + hit, 0, 100)
    return { k, hit }
  }
  root.DS = { N, EVENTS, PROPOSE, TIDY, SPEND, rng, newGame, step, choose, world, checkEnd }
})(typeof window !== 'undefined' ? window : globalThis)
