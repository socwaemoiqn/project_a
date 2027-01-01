/**
 * @file Chữ của trang Cẩm Nang (hướng dẫn chơi cho người mới), tiếng Việt và tiếng Anh. locale.ts gắn vào `Strings.wiki`.
 * Tên kỹ năng, quái, ải, thẻ và các số liệu không chép ở đây: trang lấy thẳng từ locale.ts và các file dữ liệu.
 * Dùng bởi các component trong src/components/wiki/.
 */

export type WikiSectionId = 'start' | 'controls' | 'battle' | 'skills' | 'elements' | 'foes' | 'growth' | 'tips';

export interface WikiStrings {
  /** Tên trang, cũng là nhãn nút ở menu. */
  title: string;
  contents: string;
  heroLine: string;
  heroText: string;
  heroStart: string;
  sections: Record<WikiSectionId, { name: string; lead: string }>;
  steps: readonly { title: string; text: string }[];
  keyHint: string;
  mouse: string;
  loopTitle: string;
  loop: readonly { title: string; text: string }[];
  survivalTitle: string;
  survival: readonly { title: string; text: string }[];
  cardsTitle: string;
  cards: readonly { title: string; text: string }[];
  pactTitle: string;
  /** `{limit}` là số Thẻ Nghịch Thiên nhiều nhất trong một trận. */
  pactText: string;
  chestsTitle: string;
  chestsNote: string;
  itemsTitle: string;
  items: { dan_duoc: string; tu_linh_phu: string };
  boonTitle: string;
  /** `{chance}` là khả năng gặp ở mỗi mốc. */
  boonText: string;
  specialTab: string;
  skillTab: string;
  passiveTab: string;
  specialIntro: string;
  /** `{base}` là số ô kỹ năng thường lúc mới chơi: số mang vào màn và cũng là số học được trong ván. */
  skillIntro: string;
  passiveIntro: string;
  cooldown: string;
  /** `{seconds}` là số giây. */
  seconds: string;
  damage: string;
  howToGet: string;
  atStart: string;
  alwaysOn: string;
  levelColumn: string;
  ultimateNeeds: string;
  /** `{max}` là cấp tối đa, `{amount}` là phần thay đổi mỗi cấp. */
  passiveLine: string;
  wheelHint: string;
  beats: string;
  beatenBy: string;
  outsideWheel: string;
  outsideText: string;
  reactionsTitle: string;
  fiveText: string;
  maxLevel: string;
  minutes: string;
  /** Thay `minutes` và `bossHeading` ở trận ngắn, ải không có boss mà kết bằng tinh anh cuối. */
  minutesFinale: string;
  finaleHeading: string;
  spoiler: string;
  spoilerShow: string;
  bossHeading: string;
  realmTitle: string;
  stonesTitle: string;
  stoneSources: { minion: string; elite: string; champion: string; boss: string };
  /** `{percent}` là phần thưởng thêm khi thắng. */
  victoryBonus: string;
  layerColumn: string;
  costColumn: string;
  bonusColumn: string;
  foundationTitle: string;
  /** `{fuse}` là số gốc để ghép, `{price}` là giá đan, `{realm}` là bậc tu luyện cần có để độ kiếp. */
  foundationCards: readonly { title: string; text: string }[];
  gradesTitle: string;
  gradeHits: string;
  gradeWinOnly: string;
  /** `{count}` là số đòn nhiều nhất được trúng. */
  gradeMaxHits: string;
  gradeHerb: string;
  herbsTitle: string;
  faqTitle: string;
  faq: readonly { question: string; answer: string }[];
  tipsTitle: string;
}

export const WIKI_VI: WikiStrings = {
  title: 'Cẩm Nang',
  contents: 'Mục lục',
  heroLine: 'Nhập đạo cẩm nang',
  heroText: 'Bạn là Vương Lâm, một thiếu niên phàm nhân bước vào đường tu tiên. Cuốn cẩm nang này chỉ cách sống sót qua bầy yêu ma, hạ boss và ngày một mạnh hơn.',
  heroStart: 'Bắt đầu đọc',
  sections: {
    start: { name: 'Nhập môn', lead: 'Năm bước cho lần chơi đầu tiên.' },
    controls: { name: 'Điều khiển', lead: 'Trỏ hoặc bấm vào một phím để xem nó làm gì.' },
    battle: { name: 'Trong trận', lead: 'Sống sót, lên cấp, chọn đúng thẻ, rồi hạ boss.' },
    skills: { name: 'Công pháp', lead: 'Chiêu bấm phím, kỹ năng tự đánh và tu vi.' },
    elements: { name: 'Ngũ hành', lead: 'Đánh đúng hệ khắc thì đau hơn và để lại hiệu ứng.' },
    foes: { name: 'Ải và yêu ma', lead: 'Biết trước kẻ địch đánh thế nào và sợ gì.' },
    growth: { name: 'Tu luyện', lead: 'Linh Thạch kiếm trong trận, đổi thành sức mạnh giữ mãi.' },
    tips: { name: 'Bí quyết', lead: 'Những điều người chơi mới hay ước được biết sớm.' },
  },
  steps: [
    { title: 'Xem phim mở đầu, về thôn', text: 'Bấm Bắt đầu ở menu. Trong thôn, đi tới gặp cha để nghe chuyện. Mũi tên trên sàn chỉ đường.' },
    { title: 'Ra cổng thôn', text: 'Cổng ở phía bắc dẫn vào Rừng gần thôn, ải đầu tiên.' },
    { title: 'Di chuyển và để kỹ năng tự đánh', text: 'Lên cấp lần đầu hãy chọn một kỹ năng thường. Nó tự đánh, việc của bạn là chạy, né và nhặt Linh Khí.' },
    { title: 'Tung chiêu đúng lúc', text: 'Q dùng được ngay. E và R tự mở khi đạt đủ cấp trong trận.' },
    { title: 'Hạ boss, đem Linh Thạch về tu luyện', text: 'Thắng ải để mở ải mới và chiêu mới. Về thôn bấm C để tu luyện. Cổng thôn sẽ khoá, từ đó đi ải bằng truyền tống trận giữa thôn.' },
  ],
  keyHint: 'Trỏ vào một phím đang sáng.',
  mouse: 'Chuột',
  loopTitle: 'Vòng chơi của một trận',
  loop: [
    { title: 'Diệt yêu ma', text: 'Yêu ma kéo tới theo đợt, càng về sau càng mạnh.' },
    { title: 'Nhặt Linh Khí', text: 'Lại gần là viên Linh Khí tự bay về.' },
    { title: 'Lên cấp', text: 'Mỗi cấp được một lượt chọn trong ba thẻ. Về sau các lượt được gom lại, bấm F để chọn sớm.' },
    { title: 'Hạ boss', text: 'Hết thời gian của ải thì boss giáng lâm và rào trận pháp khép sân.' },
  ],
  survivalTitle: 'Giữ mạng',
  survival: [
    { title: 'Vòng đỏ là chạy', text: 'Vùng đỏ trên sàn báo đòn sắp đánh xuống. Ra khỏi đó trước khi nó đầy.' },
    { title: 'Vòng vàng là đỡ', text: 'Đòn này không né được. Bấm đỡ đúng lúc vòng vàng khít vào chân.' },
    { title: 'Lướt né', text: 'Trong lúc lướt bạn bất tử. Lướt và đỡ dùng chung linh lực, ngừng một lúc thì tự hồi.' },
    { title: 'Đỡ hoàn hảo', text: 'Đỡ đúng lúc đòn tới thì không mất máu, yêu ma choáng và đạn bay ngược lại.' },
    { title: 'Thiên Nghịch Châu', text: 'Mở khi thắng ải đầu. Ngã xuống lần đầu trong ván thì được quay ngược thời gian, đổi lại mất Linh Thạch, tỉ lệ rơi đồ và kỷ lục. Ở Rừng gần thôn bậc Thường, ván dùng châu được tối đa 2 sao; mọi trường hợp khác tối đa 1 sao.' },
    { title: 'Truy nã (ải 5 tới 7)', text: 'Đằng gia săn ngươi: thanh Truy nã đầy dần khi hạ quái. Đầy thì 2 thủ lĩnh cùng 6 gia tướng kéo tới (Cực Cảnh không đụng được), hạ cả 2 thủ lĩnh thì có Linh Thạch, Huyền Tinh, linh dược và có khi cả đan phương.' },
  ],
  cardsTitle: 'Chọn thẻ',
  cards: [
    { title: 'Thẻ kỹ năng', text: 'Học kỹ năng mới hoặc nâng cấp kỹ năng đang có. Đạt cấp tối đa và có tu vi đi kèm thì lên dạng tối thượng.' },
    { title: 'Thẻ tu vi', text: 'Tăng chỉ số tới hết trận: sát thương, máu, tốc độ, tầm hút, hồi chiêu, hồi máu.' },
    { title: 'Thẻ Nghịch Thiên', text: 'Rất mạnh nhưng phải trả giá, và mỗi thẻ kéo thêm một bậc Thiên Phạt đánh sét xuống bạn.' },
    { title: 'Đổi hoặc bỏ qua', text: 'Phím C đổi thẻ, phím X bỏ qua để hồi máu. Số lượt trong mỗi trận có hạn.' },
  ],
  chestsTitle: 'Rương từ tinh anh',
  chestsNote: 'Rương nâng kỹ năng đang có hoặc cho bất kỳ tu vi nào, kể cả tu vi chưa lấy. Dạng tối thượng được ưu tiên. Rương không dạy kỹ năng mới.',
  itemsTitle: 'Vật phẩm rơi',
  items: { dan_duoc: 'Đan dược: hồi một phần máu.', tu_linh_phu: 'Tụ linh phù: hút mọi Linh Khí trên sân.' },
  pactTitle: 'Thẻ Nghịch Thiên',
  pactText: 'Thỉnh thoảng xuất hiện trong bảng lên cấp. Mỗi trận lấy nhiều nhất {limit} thẻ.',
  boonTitle: 'Cơ Duyên',
  boonText: 'Thẻ đổi lối chơi, giữ tới hết trận. Vài mốc trong ải có {chance} khả năng gặp. Thẻ càng mạnh thì yêu ma càng đông và trâu.',
  specialTab: 'Chiêu',
  skillTab: 'Kỹ năng thường',
  passiveTab: 'Tu vi',
  specialIntro: 'Q luôn có sẵn. E và R là hai chiêu bạn chọn mang theo ở bảng Chọn Ải.',
  skillIntro: 'Tự đánh, không cần bấm. Lúc đầu có {base} ô: chọn trước {base} kỹ năng cho mỗi ải (phải chọn đủ {base} mới vào được) và học được tối đa bấy nhiêu trong trận. Hạ Thạch Ma Vương mở ô thứ 5, hạ Thanh Mộc Giao Long mở ô thứ 6.',
  passiveIntro: 'Chỉ số cộng thêm trong trận. Một số tu vi còn là chìa khoá mở dạng tối thượng.',
  cooldown: 'Hồi chiêu',
  seconds: '{seconds} giây',
  damage: 'Sát thương',
  howToGet: 'Cách mở',
  atStart: 'Có sẵn từ đầu',
  alwaysOn: 'Luôn có ở phím Q',
  levelColumn: 'Cấp',
  ultimateNeeds: 'Tối thượng cần tu vi',
  passiveLine: 'Mỗi cấp {amount}, tối đa {max} cấp',
  wheelHint: 'Bấm vào một hệ.',
  beats: 'Khắc',
  beatenBy: 'Bị khắc bởi',
  outsideWheel: 'Ba hệ ngoài vòng',
  outsideText: 'Lôi, Quang, Ám không khắc ai và không bị ai khắc. Boss và tinh anh mang hệ nào trong ba hệ này thì miễn nhiễm hệ đó.',
  reactionsTitle: 'Hai hệ gặp nhau',
  fiveText: 'Học đủ kỹ năng thường của Kim, Mộc, Thủy, Hỏa, Thổ thì một trận năm cánh tự nổ quanh bạn, mỗi cánh một hệ. Hồi chiêu theo hệ thấp nhất: cấp 1 đến 5 là {seconds} giây, tối thượng {last} giây. Bất Khuất Quyền thành Ngũ Hành Quyền: tầm rộng thêm {reach}%, để lại cả năm hiệu ứng.',
  maxLevel: 'Cấp tối đa',
  minutes: '{minutes} phút rồi gặp boss',
  minutesFinale: '{minutes} phút rồi gặp tinh anh cuối',
  finaleHeading: 'Tinh anh cuối ải',
  spoiler: 'Có tiết lộ nội dung',
  spoilerShow: 'Bấm để xem',
  bossHeading: 'Boss cuối ải',
  realmTitle: 'Cảnh giới Ngưng Khí',
  stonesTitle: 'Kiếm Linh Thạch',
  stoneSources: { minion: 'Quái thường', elite: 'Quái lớn', champion: 'Tinh anh', boss: 'Boss' },
  victoryBonus: 'Thắng ải được thêm {percent} Linh Thạch. Bỏ ván giữa chừng thì không có.',
  layerColumn: 'Tầng',
  costColumn: 'Linh Thạch cần',
  bonusColumn: 'Sát thương và máu cộng',
  foundationTitle: 'Đột phá Trúc Cơ',
  foundationCards: [
    { title: 'Linh dược', text: 'Mỗi lần thắng ải Hậu sơn (hạ Cửu U Yêu Vương) được một gốc. Ở thôn bấm B mở túi đồ, ghép {fuse} gốc thành một gốc cấp trên.' },
    { title: 'Thương Các', text: 'Gian hàng trong thôn, tới gần bấm F. Trúc Cơ Đan giá {price} Linh Thạch, chỉ cần một viên cho lần đột phá đầu.' },
    { title: 'Độ kiếp', text: 'Tu luyện tới {realm} rồi ra đài bế quan dẫn thiên lôi, sau đó đánh Tâm ma. Càng trúng ít đòn, phẩm đạt được càng cao.' },
    { title: 'Đột phá', text: 'Cũng ở đài bế quan. Tốn một linh dược đúng cấp với phẩm, lần đầu thêm một viên đan. Sau này đạt phẩm cao hơn thì đột phá tiếp để nâng.' },
  ],
  gradesTitle: 'Bốn phẩm Trúc Cơ',
  gradeHits: 'Tâm ma: được trúng',
  gradeWinOnly: 'Chỉ cần thắng',
  gradeMaxHits: 'Tối đa {count} đòn',
  gradeHerb: 'Linh dược cần',
  herbsTitle: 'Tỉ lệ linh dược Cửu U Yêu Vương rơi',
  faqTitle: 'Hỏi đáp',
  faq: [
    { question: 'Sao E và R chưa bấm được?', answer: 'Hai ô này tự mở khi nhân vật đạt đủ cấp trong trận.' },
    { question: 'Chiêu và kỹ năng mới lấy ở đâu?', answer: 'Hạ tinh anh lần đầu và thắng ải. Hạ tinh anh rồi thua ván vẫn được tính.' },
    { question: 'Luyện tập để làm gì?', answer: 'Thử mọi kỹ năng kể cả chưa mở. Không có Linh Thạch, kỷ lục hay mở khoá.' },
    { question: 'Tiến trình có được lưu không?', answer: 'Có, lưu trong trình duyệt theo từng ô lưu. Xoá dữ liệu trình duyệt là mất.' },
  ],
  tipsTitle: 'Mẹo trong trận',
};

export const WIKI_EN: WikiStrings = {
  title: 'Codex',
  contents: 'Contents',
  heroLine: 'A beginner’s codex',
  heroText: 'You are Wang Lin, a mortal youth stepping onto the path of cultivation. This codex shows how to survive the demon hordes, slay bosses and grow stronger.',
  heroStart: 'Start reading',
  sections: {
    start: { name: 'First steps', lead: 'Five steps for your first run.' },
    controls: { name: 'Controls', lead: 'Hover or press a key to see what it does.' },
    battle: { name: 'In battle', lead: 'Survive, level up, pick the right cards, then slay the boss.' },
    skills: { name: 'Arts', lead: 'Key arts, automatic skills and cultivation passives.' },
    elements: { name: 'Five elements', lead: 'Countering an element hits harder and leaves an effect.' },
    foes: { name: 'Stages and foes', lead: 'Know how enemies attack and what they fear.' },
    growth: { name: 'Cultivation', lead: 'Spirit Stones earned in battle become lasting power.' },
    tips: { name: 'Secrets', lead: 'Things new players wish they had known sooner.' },
  },
  steps: [
    { title: 'Watch the prologue, enter the village', text: 'Press Start on the menu. In the village, walk to your father. Arrows on the ground show the way.' },
    { title: 'Leave through the gate', text: 'The north gate leads into the Village Forest, the first stage.' },
    { title: 'Move and let skills attack', text: 'On your first level up, take a normal skill. It attacks by itself; you run, dodge and collect spirit energy.' },
    { title: 'Time your arts', text: 'Q works at once. E and R unlock on their own at higher run levels.' },
    { title: 'Slay the boss, cultivate', text: 'Winning opens new stages and arts. Back in the village, press C to cultivate. The gate then locks, so travel by the array in the village centre.' },
  ],
  keyHint: 'Hover a lit key.',
  mouse: 'Mouse',
  loopTitle: 'The loop of a run',
  loop: [
    { title: 'Slay demons', text: 'They come in waves and grow stronger over time.' },
    { title: 'Collect spirit energy', text: 'Orbs fly to you when you come close.' },
    { title: 'Level up', text: 'Each level grants one pick of three cards. Later picks are batched; press F to choose early.' },
    { title: 'Slay the boss', text: 'When the timer ends the boss descends and a barrier closes the arena.' },
  ],
  survivalTitle: 'Stay alive',
  survival: [
    { title: 'Red means run', text: 'A red zone marks an incoming hit. Leave before it fills.' },
    { title: 'Gold means block', text: 'This hit cannot be dodged. Block as the gold ring closes on your feet.' },
    { title: 'Dash', text: 'You are untouchable while dashing. Dash and block share spirit, which recovers when you rest.' },
    { title: 'Perfect block', text: 'Block right on impact to take no damage, stun the foe and reflect bullets.' },
    { title: 'Heaven-Defying Pearl', text: 'Unlocks after your first stage win. The first time you fall in a run you may rewind time, at a cost to Spirit Stones, drop rates and records. In the first stage on Normal a run that used the Pearl earns at most 2 stars; everywhere else at most 1.' },
    { title: 'Wanted (stages 5 to 7)', text: 'The Teng clan hunts you: the Wanted bar fills as you kill. When full, 2 hunt leaders and 6 clan guards arrive (immune to Extreme Realm); bring both leaders down for Spirit Stones, crystals, herbs and sometimes a pill recipe.' },
  ],
  cardsTitle: 'Choosing cards',
  cards: [
    { title: 'Skill cards', text: 'Learn a new skill or raise one you have. At max level, with its passive, it becomes ultimate.' },
    { title: 'Passive cards', text: 'Raise a stat for the rest of the run: damage, health, speed, pickup range, cooldown, regeneration.' },
    { title: 'Defiance cards', text: 'Very strong with a price, and each one adds a level of heavenly lightning against you.' },
    { title: 'Reroll or skip', text: 'C rerolls, X skips to heal. Both are limited per run.' },
  ],
  chestsTitle: 'Champion chests',
  chestsNote: 'A chest levels skills you own or grants any passive, including ones you have not taken. Ultimates come first. It never teaches a new skill.',
  itemsTitle: 'Dropped items',
  items: { dan_duoc: 'Elixir: restores some health.', tu_linh_phu: 'Gathering talisman: pulls in every spirit orb.' },
  pactTitle: 'Defiance cards',
  pactText: 'Sometimes offered at level up. At most {limit} per run.',
  boonTitle: 'Fortune',
  boonText: 'Cards that change how you play until the run ends. Certain moments have a {chance} chance to offer one. Stronger cards make foes more numerous and tougher.',
  specialTab: 'Arts',
  skillTab: 'Normal skills',
  passiveTab: 'Passives',
  specialIntro: 'Q is always yours. E and R are the two arts you bring, chosen on the stage screen.',
  skillIntro: 'They attack on their own. You start with {base} slots: pick {base} skills per stage (you need all {base} to enter) and learn up to that many in a run. Slaying the Stone Demon King opens slot 5, the Azure Flood Dragon opens slot 6.',
  passiveIntro: 'Bonus stats during a run. Some passives also unlock ultimate forms.',
  cooldown: 'Cooldown',
  seconds: '{seconds}s',
  damage: 'Damage',
  howToGet: 'How to unlock',
  atStart: 'Available from the start',
  alwaysOn: 'Always on Q',
  levelColumn: 'Level',
  ultimateNeeds: 'Ultimate needs',
  passiveLine: '{amount} per level, up to {max} levels',
  wheelHint: 'Press an element.',
  beats: 'Counters',
  beatenBy: 'Countered by',
  outsideWheel: 'Three outside the wheel',
  outsideText: 'Lightning, Light and Dark counter nothing. Bosses and champions of those elements are immune to their own.',
  reactionsTitle: 'When two elements meet',
  fiveText: 'Learn normal skills of Metal, Wood, Water, Fire and Earth, and a five-petal formation bursts around you, one element each. Its cooldown follows your weakest element: levels 1 to 5 give {seconds} s, ultimate {last} s. Unyielding Fist becomes the Five Elements Fist: {reach}% more reach, leaving all five effects.',
  maxLevel: 'Max level',
  minutes: '{minutes} minutes, then the boss',
  minutesFinale: '{minutes} minutes, then the final champion',
  finaleHeading: 'Final champion',
  spoiler: 'Contains spoilers',
  spoilerShow: 'Reveal',
  bossHeading: 'Stage boss',
  realmTitle: 'Qi Condensation',
  stonesTitle: 'Earning Spirit Stones',
  stoneSources: { minion: 'Demon', elite: 'Great demon', champion: 'Champion', boss: 'Boss' },
  victoryBonus: 'Winning adds {percent} more stones. Quitting a run pays nothing.',
  layerColumn: 'Layer',
  costColumn: 'Stones needed',
  bonusColumn: 'Damage and health bonus',
  foundationTitle: 'Breaking through to Foundation',
  foundationCards: [
    { title: 'Herbs', text: 'Each Back Mountain victory (slaying the Nether Demon King) drops one. Press B in the village to open your bag and fuse {fuse} into one of the next grade.' },
    { title: 'Trading Pavilion', text: 'The stall in the village; walk up and press F. A Foundation Pill costs {price} Spirit Stones, and you only need one for your first breakthrough.' },
    { title: 'Tribulation', text: 'Reach {realm}, then draw the lightning at the seclusion platform and fight your Inner Demon. The fewer hits you take, the higher the grade.' },
    { title: 'Breakthrough', text: 'Also at the platform. It costs one herb matching the grade, plus a pill the first time. Earn a higher grade later to upgrade.' },
  ],
  gradesTitle: 'The four grades',
  gradeHits: 'Inner Demon: hits allowed',
  gradeWinOnly: 'Just win',
  gradeMaxHits: 'At most {count}',
  gradeHerb: 'Herb needed',
  herbsTitle: 'Nether Demon King herb drop rates',
  faqTitle: 'Questions',
  faq: [
    { question: 'Why can’t I use E and R yet?', answer: 'Both slots open by themselves at higher run levels.' },
    { question: 'Where do new arts and skills come from?', answer: 'First champion kills and stage wins. A champion kill counts even if you then lose.' },
    { question: 'What is Practice for?', answer: 'Try every skill, even locked ones. No stones, records or unlocks.' },
    { question: 'Is progress saved?', answer: 'Yes, in this browser, per save slot. Clearing browser data removes it.' },
  ],
  tipsTitle: 'Battle tips',
};
