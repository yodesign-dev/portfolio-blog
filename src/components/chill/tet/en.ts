// Bản tiếng Anh của thiệp Tết và Xin quẻ (phương án A, bản gọn, chữ duyệt 29/12/2026).
// - Câu tiếng Việt nằm ở wishes.ts, loc.ts, que-nguon.ts, tuvi.ts, chot.ts. Thêm câu bên đó thì thêm ở đây;
//   thiếu bản Anh thì hiện câu tiếng Việt, không vỡ.
// - Lá số tiếng Anh bỏ cưới hỏi, làm nhà, xuất hành, Can Chi, nạp âm và tên hạn; điểm sao tính y như bản Việt.
// - Chữ giao diện không nằm đây: xem tr('Việt', 'Anh') ngay tại chỗ dùng (lang.ts).
import type {Lang} from '../i18n'
import type {ChotText} from './chot'
import {LOCS, type LocIcon, type LocTier} from './loc'
import type {TetThemeId} from './themes'
import {type AspectKey, type Element, type Fortune} from './tuvi'
import type {TetGroup, TetWish} from './wishes'

const WISH_EN: Record<string, string> = {
  gd1: 'Mom and Dad, I wish you good health, sound sleep, a hot pot of tea every morning and a house full of happy noise.',
  gd2: 'This Goat year, I just want you to laugh more than you worry. Leave the worrying to me.',
  gd3: 'Wishing you a peaceful, easy year, and all of us around the same table again at the end of it.',
  gd4: 'I was away all year, so I came home with just one wish: you two stay well, and the whole family is happy.',
  gd5: 'May you live to a hundred, still quick on your feet at the flower market, still telling the old stories in full.',
  gd6: 'Wishing you a strong and healthy year, a garden full of flowers, and a full house every Tết.',
  gd7: "Happy New Year, Mom and Dad! I'm on dish duty this Tết. Your only job is to sit back and say the food was great.",
  gd8: 'This year, please worry about me a little less, and save that time for trips, long walks and tea with your friends.',
  gd9: 'Less kitchen time for Mom, fewer late-night news shows for Dad, and a calm, quiet year for all of us.',
  gd10: 'Wishing you a Year of the Goat where everything goes your way: good food, deep sleep and grandchildren all around.',
  gd11: "Health and peace to our whole family. Whatever comes up, let's sit down and talk it over. That's all we need.",

  ny1: "New year, and I'd still pick you. Wherever this Goat year takes us, let's go together.",
  ny2: 'I wish you a peaceful year with plenty of laughing. And when something gets heavy, let me carry half.',
  ny3: 'May your year be less busy and less tiring, with one very lazy afternoon saved for me at our usual café.',
  ny4: "Thank you for being next to me last year. For the new one, I'd like another three hundred and sixty-five days, please.",
  ny5: "I'm not good with pretty words. I just hope you eat well, sleep enough, and find me there every time you look over.",
  ny6: 'May everything come easily to you this year. The hardest part is missing me, and you have my permission to do that daily.',
  ny7: "Wishing you a gentle year, my love. Near or far tonight, we're still counting down together.",
  ny8: 'May everything you eat this year be delicious. I\'ll pick the place, so nobody has to say "anything\'s fine".',
  ny9: 'Good health, smooth work, and a heart that stays right where it is: next to mine.',
  ny10: 'I wish you a year of small joys: a good cup of coffee, a good song, and someone always waiting for you to come home.',
  ny11: 'New Year wish: may you text back as fast as when we first met. No more leaving me on read, okay?',

  bb1: 'May this be your G.O.A.T. year: hard things sort themselves out, and easy things finish early.',
  bb2: 'Stay strong as an ox, stay happy, and please, this year, let "I\'m almost there" be true.',
  bb3: 'Wishing you a light and easy year: just enough sun, just enough rain, and a reason to smile every day.',
  bb4: 'Here\'s to us: still all here, still too loud, still arguing over where to eat and ending up at hotpot anyway.',
  bb5: 'May you be steady as a mountain goat this year: over every slope, up to every peak.',
  bb6: 'May money pour in like a river and drip out like phin coffee.',
  bb7: 'May you sleep enough, eat on time, and have one familiar corner where sitting alone never feels lonely.',
  bb8: 'Less scrolling at midnight this year, and more long, slow coffees with friends.',
  bb9: "I hope your year is full of happy stories to tell. For the sad ones, text me. I'll listen.",
  bb10: 'May you meet kind people everywhere, get lucky at everything, and get extra boba every single time.',
  bb11: "First plan of the year: coffee with you. We can stay for hours or say nothing at all, as long as we're at the same table.",

  dn1: 'Wishing you good health, smooth work, and projects that all land on time without a single late night.',
  dn2: 'May deadlines learn to move back, meetings learn to end early, and after-hours messages learn to stay quiet.',
  dn3: 'May every plan run smoothly this Goat year, and may you enjoy the whole holiday without one work call.',
  dn4: 'Happy New Year! May you lead this team a long way, and still be smiling at 5 p.m. on a Friday.',
  dn5: 'I hope you learn a lot and do a lot this year, and still shut the laptop on time to go home to the people you love.',
  dn6: 'May work go well this year, and may every idea you have get approved in the first round.',
  dn7: 'May the whole year feel like the office party, and may the first day back feel like we never left.',
  dn8: 'Wishing everyone a tidy desk, a clear head, and a morning coffee that is always strong enough.',
  dn9: 'Here\'s to a year with no urgent emails at midnight, only good news at nine in the morning.',
  dn10: 'May we climb this year\'s targets like mountain goats, and reach the top with energy left to go out and play.',
  dn11: "Thank you for a year of getting through all those meetings together. Here's to still being a great team.",

  ae1: 'Wishing you good health and smooth work this year, and a little less picking on me, please.',
  ae2: "Be happier and healthier this year, and stay the first person I call whenever something happens.",
  ae3: "May school, work and everything else go your way. If anything ever goes wrong, come home. I'm still here.",
  ae4: 'Have a safe and peaceful year. When you are far away, remember to eat properly and call Mom and Dad.',
  ae5: 'May we keep fighting over the best slice of bánh chưng this year, just like when we were kids.',
  ae6: 'May everything go your way this Goat year, with a warm home and all of us back together every Tết.',
  ae7: 'May this year be easy on you: straight roads, and people who are glad to see you wherever you go.',
  ae8: 'Fewer late nights this year, no coffee after ten, and a lot more fun than last year.',
  ae9: 'May everything you try this year work out. And about my lucky money: a small raise would be nice.',
  ae10: "We may all be in different cities this year, but it's still one pot of bánh chưng, one table and one home.",
  ae11: 'All good things to you this year. And thank you for looking after all of us, more than you ever let on.',

  nh1: 'Good health and good luck to everyone here, and may we all manage to meet up at least once this year. Everyone. Same day.',
  nh2: 'Have a G.O.A.T. year, everyone: steady money, and more good news than unread messages.',
  nh3: 'Wishing us fewer deadlines, more coffee, and at least one really great trip each.',
  nh4: 'Peace to all of us this year: full tables at every meal, and a way home for whoever is far away.',
  nh5: 'May this group stay exactly as loud as before, only with thicker wallets.',
  nh6: 'To the whole team: smooth projects, a happy boss, easy clients, and bonuses that arrive on time.',
  nh7: 'Hello, class! May everyone have a joy of their own this year, and still remember to say happy Tết to each other.',
  nh8: 'Good health and steady moods to everyone here, and at least one piece of good news each to brag about in this chat.',
  nh9: 'A warm year for our family: grandparents well, parents happy, and the kids doing fine at school.',
  nh10: "Open your fortune, everyone! Let's see who is the luckiest one this year.",
}

// 42 câu của Mướp: khoá là câu tiếng Việt trong loc.ts, sửa câu bên đó thì sửa khoá ở đây
const LOC_EN: Record<string, string> = {
  'Ví mỏng ra đi, ví dày ghé lại.': 'A thin wallet walks out, a fat one walks in.',
  'Năm nay tiền vào như nước, tiền ra nhỏ giọt.': 'Money pours in and only drips out this year.',
  'Có một khoản thưởng đang trên đường tới.': 'A bonus is already on its way to you.',
  'Mua gì cũng gặp đúng đợt giảm giá.': 'Whatever you buy, you catch it on sale.',
  'Việc gì bắt đầu trong tháng Giêng cũng suôn sẻ.': 'Anything you start in the first month goes smoothly.',
  'Có một tin vui nở đúng lúc bạn cần.': 'Good news blooms right when you need it.',
  'Năm nay toàn gặp đèn xanh.': 'All green lights this year.',
  'Ai gặp bạn đầu năm cũng cười.': 'Everyone who meets you this new year smiles.',
  'Nhà đông vui, bữa nào cũng có người gắp thức ăn cho.': 'A full, happy house, and someone always filling your bowl.',
  'Cả năm no đủ, vuông vức như bánh chưng.': 'A full year, solid and square like a bánh chưng.',
  'Có người nhà âm thầm tự hào về bạn.': 'Someone at home is quietly proud of you.',
  'Bổ dưa đỏ au: năm nay đỏ cả tình lẫn tiền.': 'The melon is bright red inside: lucky in love and money.',
  'Mùa hè này có một chuyến đi biển thật vui.': 'A really fun beach trip is waiting this summer.',
  'Chuyện khó cắt một nhát là gọn.': 'That tricky thing? One clean cut and it is done.',
  'Năm Mùi: việc gì cũng dê dàng.': "Year of the Goat: you're the G.O.A.T.",
  'Dốc nào cũng leo tới đỉnh, chậm mà chắc.': 'You reach the top of every hill, slow and steady.',
  'Có một người bạn mới hợp cạ như quen từ lâu.': 'A new friend who feels like an old one.',
  'Cỏ ở đâu cũng xanh, nhất là chỗ bạn đứng.': 'The grass is green everywhere, most of all where you stand.',
  'Tháng 3 có người mời bạn cà phê.': 'Someone will buy you a coffee in March.',
  'Có một buổi chiều thật rảnh, chỉ để ngồi nghe nhạc.': 'One truly free afternoon, just for music.',
  'Mỗi sáng đều có một ly ngon chờ sẵn.': 'A good cup is waiting for you every morning.',
  'Mướp giữ cho bạn một chỗ ngồi cạnh cửa sổ.': 'Mướp is saving you the seat by the window.',
  'Có một ý tưởng hay lóe lên lúc bạn ít ngờ nhất.': 'A bright idea arrives when you least expect it.',
  'Đi đâu cũng có người soi đường.': 'Wherever you go, someone lights the way.',
  'Đêm nào cũng ngủ ngon, sáng dậy thấy nhẹ tênh.': 'You sleep well every night and wake up light.',
  'Có một món quà bất ngờ từ người bạn không ngờ.': 'A surprise gift from someone you would never guess.',
  'Lì xì năm nay nhận nhiều hơn phát.': 'You get more lucky money than you give this year.',
  'Có người nhớ ngày vui của bạn mà không cần nhắc.': 'Someone remembers your big day without a reminder.',
  'Cây nhà trĩu quả: kế hoạch nào cũng ra kết quả.': 'A tree heavy with fruit: every plan pays off.',
  'Sức khỏe tròn trịa, căng tràn cả năm.': 'Round, glowing good health all year long.',
  'Năm nay ăn gì cũng ngon, ngủ gì cũng say.': 'Everything tastes good and every nap is deep this year.',
  'Có một ngày bạn được vỗ tay thật to.': 'One day this year, you get a big round of applause.',
  'Một mục tiêu ấp ủ lâu nay sẽ "bùm" thành công.': 'A goal you have kept for years finally goes off with a bang.',
  'Có một cuộc hẹn vui đến mức không muốn về.': 'A get-together so fun nobody wants to go home.',
  'Lương về đúng hẹn, tháng nào cũng vậy.': 'Payday lands on time, every single month.',
  'Năm nay việc gì làm cũng thấy vui.': 'Whatever you work on this year, you enjoy it.',
  'Tiền vào cửa trước, lộc vào cửa sau.': 'Money comes in the front door, luck comes in the back.',
  'Mười hai tháng, tháng nào cũng có tin vui.': 'Twelve months, and good news in every one.',
  'Điều bạn mong nhất năm nay sẽ thành thật.': 'The thing you want most this year comes true.',
  'Lộc to nhất năm đang chờ bạn mở.': 'The biggest luck of the year is waiting for you to open it.',
  'Năm của Dê, mà bạn là người hên nhất.': "It's the Goat's year, and you're the luckiest one in it.",
  'Đi đâu cũng gặp quý nhân, làm gì cũng có người đỡ.': 'Kind people wherever you go, a helping hand in all you do.',
}

// 85 câu có nguồn (que-nguon.ts): [mấy chữ đầu của câu gốc, nghĩa tiếng Anh do quán dịch]. Câu gốc giữ nguyên, hiện ngay dưới
const NGUON_EN: [string, string][] = [
  ['Bỉ cực', 'When bad luck hits bottom, good luck comes around.'],
  ['Buôn gặp chầu', 'The trader hits market day, the angler finds the right spot.'],
  ['Cá khô', 'Even a dried fish can turn out to have roe.'],
  ['Có khó', 'It takes hard work to get anywhere.'],
  ['Có phước có phần', 'If luck has set a share aside for you, it is yours.'],
  ['Có phước làm quan', 'It takes luck to hold office, and nerve to get rich.'],
  ['Đại phú', 'Great wealth is up to heaven. A modest fortune is up to hard work.'],
  ['Đặng chì', 'You get the sinkers and the net too: one win brings another.'],
  ['Đất cũ', 'Old land is kind to newcomers.'],
  ['Gắng công', 'Keep grinding the iron, and one day it becomes a needle.'],
  ['Góp gió', 'Gather enough wind and you make a storm.'],
  ['Hoàng thiên', 'Heaven never lets down a good heart.'],
  ['Hữu xạ', 'Real musk needs no wind to spread its scent.'],
  ['Kiến tha', 'Ants carry a little at a time, and the nest fills up.'],
  ['Một trăm người bán', 'A hundred people selling, ten thousand people buying.'],
  ['Nhứt cử', 'One move, two wins.'],
  ['Nhứt nghệ tinh', 'Master one craft and it will carry you far.'],
  ['Ăn ở xởi lởi', 'Be generous, and heaven is generous back.'],
  ['Cát nhơn', 'Heaven looks after good people.'],
  ['Quen mặt', 'A familiar face sells more.'],
  ['Tiền hung', 'A rough start, a lucky ending.'],
  ['Trời có sanh', 'Heaven gives life, and heaven provides.'],
  ['Ái nhơn', 'Love others as you love yourself.'],
  ['Ăn kỉ', 'Eat slowly and you stay full longer.'],
  ['Ăn một đọi', 'Eat one bowl, speak one word: mean what you say.'],
  ['Ăn ngay', 'Live honestly and every ailment heals.'],
  ['Bà con xa', 'Relatives far away are no match for good neighbors.'],
  ['Bảy mươi', 'At seventy, you still learn from someone seventy-one.'],
  ['Các hữu', 'Everyone is good at something.'],
  ['Cần bất', 'Being busy is not as good as being focused.'],
  ['Cây có cội', 'Trees have roots, rivers have a source.'],
  ['Cây đa', 'The old banyan tree, the old ferry landing.'],
  ['Cây nhà', 'Fruit from our own tree, leaves from our own garden.'],
  ['Chẳng ngon', "Not tasty? At least it's hot. Not fancy? At least it's new."],
  ['Chèo xuôi', 'Row with the current and the paddle feels light.'],
  ['Chuông', 'A bell is silent until you ring it. A lamp is dim until you turn it up.'],
  ['Còn người', 'As long as we are here, what we lost can be earned again.'],
  ['Của một đồng', 'The gift costs a penny, the effort is worth gold.'],
  ['Dĩ hòa', 'Keeping the peace is worth the most.'],
  ['Đa đa', 'The more, the merrier.'],
  ['Độc mộc', 'One tree does not make a forest.'],
  ['Đông tay', 'Many hands beat one hard worker.'],
  ['Đông có mây', 'Clouds in the east, stars in the west: everyone is here.'],
  ['Hà địa', 'Talent can grow in any soil.'],
  ['Hữu danh', 'Fame has its riches. A day without trouble makes you a little immortal.'],
  ['Hữu duyên', 'If it is meant to be, you will meet from a thousand miles away.'],
  ['Khai quyển', 'Open a book and you always gain something.'],
  ['Khéo ăn', 'Eat wisely and you are full. Curl up well and you are warm.'],
  ['Khó có nhau', 'Better poor together than rich alone.'],
  ['Khôn ngoan', 'Being clever is no match for being honest.'],
  ['Lâm nhứt sự', 'Every new situation teaches you something.'],
  ['Một câu nhịn', 'One word held back is worth nine kind ones.'],
  ['Một mặt', 'Your face at the door beats ten gifts in the mail.'],
  ['Một miếng', 'One bite when you are hungry is worth a whole bowl when you are full.'],
  ['Ngư thủy', 'Fish and water, all in good company.'],
  ['Nhảy cao', 'Jumps high, kicks fast.'],
  ['Nhiều tay', 'With enough hands clapping, the dough comes together.'],
  ['Nhơn sanh', 'The best thing in life is doing what makes you happy.'],
  ['Nhứt sớm', 'Early is best, late is fine too. The thought still counts.'],
  ['Ôn cố', 'Go back over the old and you find something new.'],
  ['Ba mươi', 'Thirty years old, sixty people you know.'],
  ['Rậm người', 'Better a place thick with people than thick with weeds.'],
  ['Rít nhiều', 'A centipede has many legs, and you have many helpers.'],
  ['Tam ngu', 'Three fools together make one wise head.'],
  ['Tay làm', 'When your hands work, your mouth eats.'],
  ['Thanh xuất', 'Blue comes from indigo: the student outshines the teacher.'],
  ['Thỉ chung', 'The same at the end as at the beginning.'],
  ['Thối nhứt', 'Take one step back and the world opens up.'],
  ['Thú nào', 'Every pleasure is a pleasure in its own way.'],
  ['Thương nhau', 'When people care for each other, even a misspelled word reads right.'],
  ['Tích cốc', 'Store some grain for a hungry day.'],
  ['Tiền tài', 'Money is only dust. Kindness is worth its weight in gold.'],
  ['Trăm hay', 'Knowing a hundred ways is no match for a practiced hand.'],
  ['Vàng thật', 'Real gold is not afraid of fire.'],
  ['Vật khinh', 'The gift is light, the feeling is heavy.'],
  ['Xứ xứ', 'Every land has its heroes.'],
  ['Mặt nhìn mặt', 'Face to face, each one glows a little more,\nwith good wishes here and warm hellos there.'],
  ['Một nhà sum họp', 'One home, bamboo and apricot side by side,\na bond as deep as the sea, as long as the river.'],
  ['Chén đưa', 'This parting cup will remember today,\nand the glad one waits for this day next year!'],
  ['Vinh hoa', 'Good days make up for the dusty years,\nand love gains one more day of spring each day.'],
  ['Trông xem', 'Look, the whole family is here:\nFather still strong, Mother still bright.'],
  ['Tưởng bây giờ', 'Is this moment really now?\nEyes wide open, and it still feels like a dream!'],
  ['Một nhà về đến', 'The whole family arrives at last,\nand a feast is laid at once to welcome them.'],
  ['Một nhà phúc lộc', 'One house, with both blessings and fortune,\nrising step by step for a thousand years.'],
  ['Phong lưu', 'Who could match such ease and plenty?\nA garden of spring, remembered for all time.'],
]

// Con giáp, thứ tự như CHI. Việt Nam: Mão là mèo, Sửu là trâu
export const CHI_EN = ['Rat', 'Buffalo', 'Tiger', 'Cat', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig']
const CHI_NOTE_EN: Record<number, string> = {1: 'Ox in the Chinese zodiac', 3: 'Rabbit in the Chinese zodiac'}

const LAST = " It's also the last of your three bumpy years, so it gets lighter after this."
const EVEN = 'Neutral with the Goat: this year, you draw your own map.'
const BUMP = 'A little friction with the Goat: small bumps only, and one kind word smooths them over.'
const FRIEND = 'A good match for the Goat: more people help you than stand in your way.'
const TUOI_EN = [
  'Not the best match for the Goat: be careful with sweet talk, and check everything twice.',
  'Opposite the Goat: no rush on big changes, build one solid step at a time.',
  EVEN, FRIEND + LAST, BUMP, EVEN,
  "The Goat's best friend: a year of good handshakes.",
  "It's your year! Walk tall, just go slow and steady." + LAST,
  EVEN, EVEN, BUMP, FRIEND + LAST,
]

const MENH_EN: Record<Element, {name: string; text: string; colors: string}> = {
  Mộc: {name: 'Wood', text: 'Rain on a tree: a growing year. You reap what you plant.', colors: 'green, blue, black'},
  Kim: {name: 'Metal', text: 'Metal feeds water: you give a lot, so keep a share for yourself.', colors: 'white, metallic, earthy yellow'},
  Thủy: {name: 'Water', text: 'Water meets water: calm as a slow river.', colors: 'blue, black, white'},
  Hỏa: {name: 'Fire', text: 'Fire meets water: stay cool and you win.', colors: 'red, pink, purple, green'},
  Thổ: {name: 'Earth', text: 'Earth holds the water back: you run the game this year.', colors: 'yellow, brown, orange-red'},
}

// Cửu Diệu là chín thiên thể của chiêm tinh Ấn Độ, tiếng Anh có tên sẵn. Thứ tự như SAO
const SAO_EN: [string, string][] = [
  ['Rahu, the shadow star', 'keep your word and stay out of gossip. Be decent and it passes. Mướp is on guard.'],
  ['Saturn', 'lots of little errands. Settle each one clearly and all is calm.'],
  ['Mercury', 'fairly good money, just mind your words. Talk less, listen more, win.'],
  ['Venus', 'your wallet may run thin. Want something? Sleep on it. Still want it in the morning? Buy it.'],
  ['The Sun', 'a bright year, good for long trips and anything outdoors.'],
  ['Mars', 'quick to heat up, quick to clash. More tea than coffee, and speak one beat slower.'],
  ['Ketu, the tail star', 'small sad moments may drop by, but work far from home often brings luck.'],
  ['The Moon', 'a gentle year, kind to love and money, most of all in the second half.'],
  ['Jupiter', 'a good-hearted star: helpful people, and happy news at home or in your studies.'],
]

// Bát hạn: bỏ tên riêng, chỉ giữ lời nhắc. Thứ tự như HAN
const HAN_EN = [
  'Look after your health, and do not carry the big things alone.',
  'Easy to bump an arm or a knee, so slow down on the road.',
  'Small spending adds up. Hold your wallet a little tighter.',
  'Gossip sticks easily. Read the papers carefully before you sign.',
  'Money comes in and slips out. Do not invest just because everyone does.',
  'You may fret over little things. Finish one, then start the next.',
  'Stay away from vague paperwork. Be straight and it passes.',
  'Family may be far away. Call them a little more often.',
]

const ASPECT_EN: Record<AspectKey, {label: string; text: [string, string, string, string]; duoc: string; tranh: string; head: string}> = {
  cong: {
    label: 'Work',
    text: ['A year to hold your seat: no jumping yet, one solid step at a time.', 'Steady and safe: keep the pace, and pick up a side skill.', 'A clear road: keep at it and people notice. Good news may come late in the year.', 'A year to speed up: say yes to new things. The right people are watching.'],
    duoc: 'You get noticed, so say yes to new work', tranh: 'Changing jobs in a hurry',
    head: 'A year for work: keep going, and the right people will see.',
  },
  tai: {
    label: 'Money',
    text: ['A thin wallet: sleep on every purchase, and no big loans to anyone.', 'Enough, with a little left over. Write down what you spend and the wallet grows.', 'Good income, plus a surprise. Save some for next Tết.', 'Money in the front door, luck in the back. You will need a bigger piggy bank.'],
    duoc: 'Some extra money comes in, so save a part of it', tranh: 'Big loans and mood shopping',
    head: 'A year for your wallet: the luck is there, just look after it.',
  },
  tinh: {
    label: 'Love',
    text: ['Small mix-ups come easily: speak slowly, listen more, never text while angry.', 'Calm and quiet: one "how was your day?" a day keeps it warm.', 'Sweet at heart, happy at home. A regular weekend date earns extra points.', 'Love knocks on your door. Single? Open up. Together? Sweet as candied fruit.'],
    duoc: 'A calm home, and people you click with', tranh: 'Texting while angry',
    head: 'A year for your people: the ones you love are close, and home is happy.',
  },
  khoe: {
    label: 'Health',
    text: ['Mind your sleep and your arms and legs. An early check-up brings peace of mind.', 'Regular meals and sleep will do. A 20-minute walk a day is a gift to yourself.', 'You are fine. Just sleep enough and go easy on the bubble tea.', 'Strong as Mướp after a fish dinner: a good year to start a new sport.'],
    duoc: 'Plenty of energy, a good time to start a sport', tranh: 'Late nights and skipped breakfasts',
    head: 'A year for your health: eat and sleep on time, and luck finds you.',
  },
}
const HEAD_DEU_EN = 'Slow but sure: keep your pace and everything passes.'

const NEN_LAM_EN: Record<Element, string> = {
  Mộc: 'Start something new, plant a tree, learn one more skill.',
  Kim: 'Help people, but keep your own share. Open one more savings pot.',
  Thủy: 'Get out and about, make new friends, take a trip to the sea.',
  Hỏa: 'Drink tea, walk in the morning. Let your head cool before big decisions.',
  Thổ: 'Take the lead in group projects. Buy things that last.',
}
const WAIT = 'Sitting around waiting for luck. This year you have to go and get it.'
const PROMISE = 'Promising too many people at once.'
const FIGHT = 'Arguing back and forth, above all online.'
const NEN_TRANH_EN = [
  'Signing before you have read it, or trusting sweet talk too fast.',
  'Rushing a big change or a house move in the first half of the year.',
  WAIT, PROMISE, FIGHT, WAIT, PROMISE,
  'Rushing big things early on. In your own year, slow and steady.',
  WAIT, WAIT, FIGHT, PROMISE,
]

// Chỉ gieo quẻ, không nhập tuổi
const HEAD_TIER_EN: Record<LocTier, string> = {'binh-an': 'A gentle year: quiet, and it lasts.', cat: 'A smooth year: you reap what you plant.', 'dai-cat': 'A brilliant year: luck comes right to your hands.'}
const ICON_EN: Record<LocIcon, [string, string]> = {
  xu: ['Steady money', 'Mood shopping'],
  mai: ['New things take off', 'Waiting too long and missing the early chance'],
  'banh-chung': ['A full and happy home', 'Skipping family dinner because you are busy'],
  'dua-hau': ['Happy news and a trip far away', 'Letting tricky things drag on'],
  de: ['New friends you click with, slow and steady on the long road', 'Comparing yourself to others'],
  phin: ['Free afternoons well spent', 'Taking work into the night'],
  'long-den': ['Bright ideas, and someone to light the way', 'Being too shy to ask'],
  'li-xi': ['Surprise gifts, and someone thinking of you', 'Forgetting to say thank you'],
  quat: ['Plans that pay off, and round good health', 'Giving up halfway'],
  'phao-hoa': ['A day of applause, and a goal reached', 'Celebrating too early'],
}

export const GROUP_EN: Record<TetGroup, {label: string; hint: string; to: string}> = {
  'gia-dinh': {label: 'Family', hint: 'Parents, grandparents', to: 'your family'},
  'nguoi-yeu': {label: 'My love', hint: 'Your favorite person', to: 'your love'},
  'ban-be': {label: 'Friends', hint: 'Best friends, the old gang', to: 'a friend'},
  'dong-nghiep': {label: 'Coworkers', hint: 'Your boss, the whole team', to: 'a coworker'},
  'anh-em': {label: 'Siblings', hint: 'Brothers and sisters', to: 'a sibling'},
  'ca-nhom': {label: 'A group', hint: 'Group chat, everyone', to: 'a group'},
}

export const THEME_EN: Record<TetThemeId, {name: string; eyebrow: string}> = {
  dao: {name: 'Hanoi peach blossom', eyebrow: 'Spring · 2027'},
  'giao-thua': {name: "New Year's Eve", eyebrow: "New Year's Eve · Goat year"},
  mai: {name: 'Golden mai', eyebrow: 'First day of Tết · 2027'},
  'phong-bao': {name: 'Red envelope', eyebrow: 'New Year lucky money'},
  'la-dong': {name: 'Green leaves', eyebrow: 'Bánh chưng night'},
  'gach-bong': {name: 'Café tiles', eyebrow: 'Day six · Café reopens'},
}

export const wishText = (wish: TetWish, lang: Lang): string => (lang === 'en' && WISH_EN[wish.id]) || wish.text

export function locText(i: number, lang: Lang): string {
  const {text, src} = LOCS[i]
  if (lang === 'vi') return text
  return (src ? NGUON_EN.find(([start]) => text.startsWith(start))?.[1] : LOC_EN[text]) ?? text
}

// Lá số tiếng Anh: cùng khung Fortune nên tờ giấy dùng chung; cuoi, nha để null là không hiện
export function fortuneEn(f: Fortune): Fortune {
  const menh = MENH_EN[f.element]
  return {
    ...f,
    saoText: f.sao === null ? null : `${SAO_EN[f.sao][0]}: ${SAO_EN[f.sao][1]}`,
    han: f.hanSo === null ? null : HAN_EN[f.hanSo],
    tuoi: TUOI_EN[f.chi],
    menh: `${menh.name}. ${menh.text}`,
    colors: menh.colors,
    aspects: f.aspects.map((a) => ({...a, label: ASPECT_EN[a.key].label, text: ASPECT_EN[a.key].text[a.stars - 2]})),
    cuoi: null,
    nha: null,
    nenLam: NEN_LAM_EN[f.element],
    nenTranh: NEN_TRANH_EN[f.chi],
  }
}

export const tuoiMenhEn = (f: Fortune) => `Year of the ${CHI_EN[f.chi]}${CHI_NOTE_EN[f.chi] ? ` (${CHI_NOTE_EN[f.chi]})` : ''} · ${MENH_EN[f.element].name}`

// Tên sao ngắn cho ảnh khoe: "Rahu, the shadow star" → "Rahu"
export const saoShortEn = (sao: number) => SAO_EN[sao][0].split(',')[0]

const by = <K extends 'head' | 'duoc' | 'tranh'>(k: K) => Object.fromEntries(Object.entries(ASPECT_EN).map(([a, v]) => [a, v[k]])) as Record<AspectKey, string>
export const CHOT_EN: ChotText = {
  head: by('head'),
  headDeu: HEAD_DEU_EN,
  duoc: by('duoc'),
  tranh: by('tranh'),
  headTier: HEAD_TIER_EN,
  icon: ICON_EN,
  stars: (label, n) => `${label} ${n}/5`,
  mung1: () => null,
}
