// 同棲、何日もつ？: 文言（日英）。出来事の文は core.js
window.DS_DATA = (function () {
  const T = (ja, en) => ({ ja, en })
  const NAME = { m: T('ユウト', 'Yuto'), f: T('ミサキ', 'Misaki') }
  // 早送りの間に流れる一行。{p} は相手の名前
  const CHORE = [T('夕飯', 'Dinner'), T('皿洗い', 'Dishes'), T('洗濯', 'Laundry'), T('ゴミ出し', 'Trash'), T('風呂掃除', 'Bathroom'), T('買い出し', 'Groceries'), T('トイレ掃除', 'Toilet'), T('掃除機', 'Vacuuming')]
  const PAY = [T('スーパー代', 'Groceries'), T('電気代', 'Electricity'), T('ネット代', 'Internet'), T('日用品', 'Supplies'), T('外食', 'Eating out')]
  const HINT = {
    zubora: [T('脱いだ靴下がソファの上にある', 'Socks left on the sofa again'), T('{p}が「あとでやる」と言った（今週3回目）', '{p} said "I will do it later" (third time this week)'), T('洗濯物が乾いたままカゴに3日', 'Dry laundry in the basket for three days')],
    kirei: [T('{p}が排水口まで掃除していた', '{p} scrubbed even the drain'), T('{p}がリモコンを並べ直した', '{p} realigned the remotes'), T('{p}「洗剤、詰め替えといたよ」', '{p}: "I refilled the detergent"')],
    futsu: [T('{p}が玄関の靴をそろえた', '{p} lined up the shoes'), T('{p}がゴミ袋を新しくしていた', '{p} put in a new trash bag')],
    rouhi: [T('{p}宛ての段ボールが届いた（今週3個目）', 'A box arrived for {p} (third this week)'), T('{p}「これ、セールだったから」', '{p}: "It was on sale"'), T('{p}がまた新しい鍋を買った', '{p} bought yet another pot')],
    kenyaku: [T('{p}がこまめに電気を消している', '{p} keeps switching off lights'), T('{p}のポイントカードが7枚ある', '{p} carries seven point cards'), T('{p}「お茶は水筒で持っていく」', '{p}: "I bring tea in a flask"')],
  }
  const SIGN = {
    pt1: [T('{p}のため息が増えた', '{p} sighs more often'), T('{p}の返事が「うん」だけ', '{p} only answers "yeah"'), T('{p}が実家の話をした', '{p} talked about home'), T('{p}が先に寝た', '{p} went to bed first')],
    pt2: [T('{p}がスマホで部屋の物件を見ていた', '{p} was browsing apartments'), T('{p}の荷物が少し減った気がする', '{p}\'s things seem fewer'), T('{p}が「疲れた」と3回言った', '{p} said "tired" three times')],
    me1: [T('あなた：寝ても疲れがとれない', 'You: sleep does not fix it'), T('あなた：休みの日、何もしたくない', 'You: no energy on days off'), T('あなた：つい「別に」と言ってしまった', 'You: "Whatever" slipped out')],
    me2: [T('あなた：通勤電車で泣きそうになった', 'You: almost cried on the train'), T('あなた：一人暮らしの部屋を検索した', 'You: searched studio apartments')],
    cold: [T('会話が「ご飯なに？」だけ', 'All you say is "What is for dinner?"'), T('同じ部屋で別々の動画を見ている', 'Same room, different videos')],
    warm: [T('二人で同じドラマにハマった', 'You both got hooked on the same drama'), T('{p}が帰りにプリンを買ってきた', '{p} brought home pudding'), T('二人で鍋をした', 'Hot pot night together'), T('{p}が寝言であなたを呼んだ', '{p} said your name in their sleep')],
  }
  // 世間の目（言う人・一言）。同じ事でも性別で言われ方が変わる
  const WORLD = {
    mPayLess: T('友達「男なのに{p}に払わせてんの？」', 'Friend: "A man letting {p} pay?"'),
    mPayMore: T('友達「お前ばっかり払ってない？ 財布扱いされてるぞ」', 'Friend: "You always pay. You are the wallet"'),
    mHouse: T('同僚「家のことまでやってんの？尻に敷かれてるな」', 'Coworker: "Doing chores too? Whipped"'),
    mHouseLess: T('SNS「家事しない男、ありえない」', 'Online: "Men who skip chores? No way"'),
    mAny: T('親「で、結婚はいつ？」', 'Parent: "So when is the wedding?"'),
    fHouseLess: T('親「女の子なんだから料理くらいしなさい」', 'Parent: "You are a girl. At least cook"'),
    fPayMore: T('友達「なんで{p}に払わせないの？」', 'Friend: "Why are you not making {p} pay?"'),
    fHouse: T('親「家のことばっかりで、仕事は大丈夫なの？」', 'Parent: "All that housework. Is work okay?"'),
    fPayLess: T('SNS「割り勘できない女、ありえない」', 'Online: "Women who will not split? No way"'),
    fAny: T('親戚「子どもはまだ？」', 'Relative: "No kids yet?"'),
  }
  // pos: 写真の縦の切り取り位置（0=上・1=下）。tint: 写真に重ねる色。同じ写真から場面を出し分ける
  const ENDS = {
    marry: { img: 'end_ring', pos: 0.5, ja: '結婚', en: 'Married', line: T('指輪は、{p}の指にぴったりだった', 'The ring fit {p} perfectly') },
    notyet: { img: 'end_stay', pos: 0.96, ja: 'もう少し考えたい', en: 'Not yet', line: T('{p}「……もう少しだけ、考えさせて」', '{p}: "...Give me a little more time"'),
      by: { love: { line: T('{p}「好きだよ。でも、まだ決めきれない」', '{p}: "I love you. I just cannot decide yet"') },
        me: { line: T('{p}「あなた、疲れ切った顔してる。まず休もう」', '{p}: "You look worn out. Rest first"') },
        pt: { line: T('{p}「いま、{I}に余裕がなくて……ごめん」', '{p}: "I have no room in my head right now... sorry"') } } },
    stay: { img: 'end_stay', pos: 0.55, ja: 'このまま同棲', en: 'Still together', line: T('来年も、同じ部屋で', 'Same flat, another year') },
    apart: { img: 'end_letter', pos: 0.3, ja: '円満に解消', en: 'Parted kindly', line: T('二人とも、少しほっとした顔をしていた', 'You both looked a little relieved') },
    letter: { img: 'end_letter', pos: 0.85, ja: '置き手紙', en: 'A note on the table', line: T('朝起きたら、テーブルに合鍵と手紙があった', 'In the morning: a key and a note on the table') },
    burnout: { img: 'end_burnout', pos: 0.5, ja: '擦り切れ', en: 'Burned out', line: T('あなたは、そっとスーツケースを閉じた', 'You quietly zipped up your suitcase') },
    breakup: { img: 'end_letter', pos: 0.85, tint: 'rgba(15,18,30,.38)', ja: '大喧嘩で破局', en: 'Broke up', line: T('最後の喧嘩は、靴下の向きだった', 'The last fight was about socks'),
      by: { refuse: { ja: '破局', line: T('{p}「ごめん。その言葉は、もう受け取れない」', '{p}: "Sorry. I cannot take those words anymore"') },
        cold: { ja: '破局', line: T('{p}「来年もこのまま、は……無理かな」', '{p}: "Another year like this... I cannot"') } } },
  }
  const TRAIT = { zubora: T('ずぼら', 'messy'), kirei: T('きれい好き', 'a neat freak'), rouhi: T('浪費家', 'a big spender'), kenyaku: T('倹約家', 'frugal') }
  // 結果に出す、相手の見えなかった性格
  function traitLine(tidy, spend) {
    const a = TRAIT[tidy], b = TRAIT[spend]
    if (!a && !b) return T('{p}は、家事もお金もごく普通の人だった', '{p} was perfectly average about chores and money')
    if (a && b) return T(`{p}は${a.ja}で${b.ja}だった`, `{p} was ${a.en} and ${b.en}`)
    const x = a || b
    return T(`{p}は${x.ja}だった`, `{p} was ${x.en}`)
  }
  // 結末の名前・一行（理由つき）
  function endInfo(end, why) {
    const E = ENDS[end], v = E.by && why && E.by[why]
    return { img: E.img, pos: E.pos, tint: E.tint || '', ja: (v && v.ja) || E.ja, en: (v && v.en) || E.en, line: (v && v.line) || E.line }
  }
  const UI = {
    ja: {
      t1: '同棲、', t2: '何日もつ？', sub: '家事とお金、どっちが持つ？ 1年分の毎日を早送りで見る', start: '同棲をはじめる', howto: '遊び方', close: '閉じる', load: '部屋を片付けています',
      how: ['最初に、二人の性別と、家事とお金をあなたが何割持つかを決める', '毎日が早送りで流れる。ときどき出来事が起きて、どうするか選ぶ', '背負いすぎるとあなたが擦り切れる。相手に寄せすぎると相手が出ていく', '相手の限界は見えない。ため息や返事の短さで読む', '約束した分担は、相手の性格で少しずつずれていく。話し合いの日に直せる', '1年もったら、最後の選択'],
      note: '登場する人物は架空です', setupT: '同棲のきまり', you: 'あなた', them: '相手', male: '男', female: '女', house: '家事', money: 'お金', youHold: 'あなたが持つ', wari: n => `${n}割`, go: 'このきまりで住みはじめる',
      dayN: n => `${n}日目`, date: (mo, d) => `${mo}月${d}日`, gauge: 'あなたの余裕', split: (a, b) => `家事 あなた${a}割 ／ お金 あなた${b}割`, fast: '早送り', world: '世間の目',
      endDays: n => `同棲 ${n}日`, promise: '約束', actual: '実際', memories: '思い出', again: 'もう一回', post: 'Xでポスト', youWere: (a, b) => `あなた（${a}）と${b}`,
      share: (n, end, a, b) => `同棲、何日もつ？で${n}日、結末は「${end}」でした。家事は約束${a}割、実際${b}割。 #同棲何日もつ #同棲シミュレーター`,
      saved: '画像を保存しました。Xの投稿に添えてください', chooseHint: 'どうする？', credit: '音: StarNinjas・rubberduck・Kenney（CC0）、Wikimedia Commons（Public domain）',
    },
    en: {
      t1: 'Living Together:', t2: 'How Long?', sub: 'Chores and money. Who carries what? Watch a year fly by', start: 'Move in', howto: 'How to play', close: 'Close', load: 'Tidying up the flat',
      how: ['First pick both genders and how much of the chores and money you carry', 'Days fly by. Now and then something happens and you choose', 'Carry too much and you burn out. Push too much on them and they leave', 'You cannot see their limit. Read the sighs and short answers', 'The split you promised drifts with their habits. Fix it on talk days', 'Last a year, and you face one final choice'],
      note: 'Everyone here is fictional', setupT: 'House Rules', you: 'You', them: 'Partner', male: 'Man', female: 'Woman', house: 'Chores', money: 'Money', youHold: 'you carry', wari: n => `${n * 10}%`, go: 'Move in with these rules',
      dayN: n => `Day ${n}`, date: (mo, d) => `${['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][mo]} ${d}`, gauge: 'Your energy', split: (a, b) => `Chores: you ${a * 10}% / Money: you ${b * 10}%`, fast: 'Faster', world: 'The world says',
      endDays: n => `${n} days together`, promise: 'Promised', actual: 'Actually', memories: 'Moments', again: 'Again', post: 'Post on X', youWere: (a, b) => `You (${a}) and ${b}`,
      share: (n, end, a, b) => `Living Together: How Long? ${n} days, ending: "${end}". Chores promised ${a * 10}%, actually ${b * 10}%. #同棲何日もつ #同棲シミュレーター #LivingTogether #cohabitation`,
      saved: 'Image saved. Attach it to your post on X', chooseHint: 'What do you do?', credit: 'Sound: StarNinjas, rubberduck, Kenney (CC0), Wikimedia Commons (public domain)',
    },
  }
  return { NAME, CHORE, PAY, HINT, SIGN, WORLD, ENDS, UI, traitLine, endInfo }
})()
