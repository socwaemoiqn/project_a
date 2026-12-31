/**
 * @file Kiểu dữ liệu và khuôn kiểm tra của quái và boss, cùng các hằng số chung của bầy (`HORDE`, `HORDE_COMBAT`, `PHASE_DEFAULTS`).
 * Đòn mới của quái con (thay đòn cũ) ở trường `upgrade` (bản ghép sẵn là `UPGRADED_ENEMIES`), chỉ dùng ở ải có `hasUpgradedMoves`.
 * Số liệu từng con nằm ở enemies.json, kể cả bóng Tâm ma (`tam_ma`), boss chỉ ra trong trận đấu riêng. Được dùng bởi `Enemy`, `SpawnSystem`, `EnemyAttackSystem`, `BossSystem` và `DifficultySystem`.
 */
import { DAMAGE_ELEMENTS, type DamageElement } from './elements';
import { RANK_GROWTH, WAVE_RULES, type EnemyRank } from './difficulty';
import raw from './enemies.json';
import { SPELL_IDS } from './spells';
import {
  anyListOf, atLeastZero, color, count, descendingBy, flag, listOf, loadData, object, oneOf, optional, positive, ratio, text, variants,
} from '../schema/dataSchema';

/**
 * Chỉ số gốc của Yêu Ma và luật chiến đấu của bầy. Độ khó theo đợt nằm ở `difficulty.ts`. Thời gian tính bằng giây, khoảng cách
 * theo đơn vị world.
 *
 * Số liệu từng con nằm trong `enemies.json`. File này khai báo ý nghĩa từng trường và khuôn để kiểm tra lúc nạp.
 */

/** Mã của từng loại Yêu Ma, lấy từ `enemies.json`: Âm Hồn, Yêu Lang, Thạch Ma, Độc Chu, Đệ tử ngoại môn, Khôi lỗi gỗ, Triệu Khôi, Yêu Lang Vương, Cửu U Yêu Vương, Thanh Mộc Giao Long và Tâm Ma. */
/** Boss Chương 2 chưa có đòn và hình riêng: mượn của một boss đang có. Làm đòn riêng thì chuyển con đó vào enemies.json. */
export type EnemyId = keyof typeof raw.enemies;
/** Boss không ra theo đợt mà do `BossSystem` thả, xem `STAGES`. */
export type BossId = Extract<EnemyId, 'yeu_lang_vuong' | 'trieu_khoi' | 'cuu_u_yeu_vuong' | 'thanh_moc_giao_long' | 'tam_ma' | 'dang_le' | 'thon_hon_thu' | 'dang_hoa_nguyen'>;
/** Quái ra theo đợt. Màn nào có con nào thì khai báo ở `enemies` trong `STAGES`. */
export type MinionId = Exclude<EnemyId, BossId>;

const ROARS = ['bossRoar', 'serpentRoar'] as const;
/** Tiếng gầm lúc ra sân, nổi giận và chết, là tên trong `AudioSFX`. */
export type RoarSound = (typeof ROARS)[number];

const SOUNDS = ['pounce', 'quake', 'bossDash', 'bloodShot', 'spit', 'serpentRoar', 'thunder', 'blink'] as const;

/** Tiếng khi tung đòn, là tên trong `AudioSFX`. */
export type AttackSound = (typeof SOUNDS)[number];

/** Hình riêng của một đòn: đạn (`water`, `swordQi`, `arrow`) hoặc hiệu ứng lúc ra đòn. `sword` là phi kiếm của `BossSwordArt`, đổi hình `bolt`, `nova`, `barrage` và `pounce`. Bỏ trống là dùng hình chung. */
export const MOVE_ART_IDS = ['water', 'swordQi', 'arrow', 'fireRain', 'talisman', 'spin', 'rock', 'claw', 'venom', 'soul', 'sword',
  'chain', 'sabre', 'spear', 'net', 'darkBolt', 'ironBall', 'blood', 'mist', 'ghostFire', 'bone'] as const;
export type MoveArtId = (typeof MOVE_ART_IDS)[number];

interface SpecialBase {
  art?: MoveArtId;
  /** Ra xong thì chừng này giây sau mới tới lượt lại, còn trong lúc đó bị bỏ qua khi xoay vòng. */
  recharge?: number;
  /** Cả trận chỉ ra một lần, như tuyệt kỹ lúc gần cạn máu. */
  once?: boolean;
  /** Khoảng cách tới người chơi để bắt đầu ra đòn. */
  minRange: number;
  /** Trong JSON bỏ trống là ở đâu cũng ra đòn được. */
  maxRange: number;
  /** Thời gian lấy đà, cũng là thời gian cảnh báo đỏ trên sàn. */
  windup: number;
  /** Của mỗi lần trúng; với `nova` và `bolt` là của mỗi viên đạn. */
  damage: number;
  knockback: number;
  /** Nghỉ bao lâu giữa hai lần ra đòn của cùng một con. */
  cooldown: number;
  /**
   * Bị choáng từ chừng này giây trở lên thì đòn bị ngắt. Chém thường chỉ làm khựng `HORDE_COMBAT.stagger` giây, nên
   * lớn hơn mức đó thì phải đỡ đòn mới ngắt được, và từ 1 trở lên thì phải đỡ hoàn hảo.
   */
  breakStun: number;
  /** Đòn lớn: được ưu tiên lượt ra đòn, và có tiếng báo trước. */
  isMajor?: boolean;
  /**
   * Hai đòn có cờ này không bao giờ chồng lên nhau, kể cả của hai con khác nhau, tính cả đạn còn đang bay. Dành cho đòn phủ
   * rộng, để người chơi luôn còn chỗ né. Phải chờ thì con quái cứ áp sát, tới lúc trống mới ra đòn.
   */
  isExclusive?: boolean;
  /** Tuyệt kỹ: HUD báo khi giai đoạn mở đầu bằng đòn này, và Định Thân Thuật không giữ được giữa chừng. */
  isUltimate?: boolean;
  sound: AttackSound;
  /** Màn hình rung bao nhiêu khi tung đòn, 0..1. Bỏ trống là không rung. */
  shake?: number;
}

/** Lao thẳng. `leap` là bật nhảy vồ tới, `charge` là húc sát đất, cuốn theo bụi. */
interface PounceShape {
  kind: 'pounce';
  style: 'leap' | 'charge';
  speed: number;
  distance: number;
  /** Lao liền chừng này lần, giữa hai lần ngắm lại. Bỏ trống là một lần. */
  repeat?: number;
  /** Ngắm lại bao lâu trước lần lao kế, cũng là thời gian cảnh báo của lần đó. */
  regroup?: number;
  /** Lao xong để lại vệt máu cháy dọc đường trong chừng này giây (`SwordTrenches`), đứng vào mất `scorchDamage`. */
  scorch?: number;
  scorchDamage?: number;
  /** Đáp xuống thì toả vũng độc bán kính `poolRadius`, giữ `poolTime` giây, mỗi nhịp mất `poolDamage` (`VenomPools`). */
  poolRadius?: number;
  poolTime?: number;
  poolDamage?: number;
}

/** Cắm ba lá bùa quanh người chơi thành tam giác cạnh ngoại tiếp `radius`; sau `fuse` giây sét giáng cả tam giác. */
interface TalismansShape {
  kind: 'talismans';
  radius: number;
  /** Bề dày của viền bùa, cũng là phần lấn ra ngoài tam giác vẫn bị trúng. */
  width: number;
  fuse: number;
}

/** Bay vút lên rồi bổ nhào xuống chỗ đã ngắm trong `duration` giây, nổ trong bán kính `radius`. */
interface SwoopShape {
  kind: 'swoop';
  duration: number;
  radius: number;
}

/** Gai xương mọc lan theo đường thẳng dài `length` rộng `width`, lan hết đường trong `travel` giây. */
interface SpikesShape {
  kind: 'spikes';
  length: number;
  width: number;
  travel: number;
}

/** Tự nổ quanh chỗ đứng rồi biến mất, không rơi gì. Giết trước khi lấy đà xong thì không nổ. */
interface BurstShape {
  kind: 'burst';
  radius: number;
}

/** Phun xuống chỗ người chơi đang đứng, để lại vũng độc `duration` giây (`VenomPools`). */
interface PoolShape {
  kind: 'pool';
  radius: number;
  duration: number;
}

/** Số vũng độc nhiều nhất trên sân cùng lúc; vũng mới đẩy vũng cũ nhất đi. */
export const VENOM_POOL = { max: 3 } as const;

/** Dậm đất quanh mình. */
interface SlamShape {
  kind: 'slam';
  radius: number;
}

/** Đạn toả đều ra mọi hướng, `volleys` loạt cách nhau `volleyGap` giây. Loạt sau xen vào khe của loạt trước. */
interface NovaShape {
  kind: 'nova';
  /** Bán kính vòng cảnh báo quanh chỗ đứng. */
  radius: number;
  /** Số viên mỗi loạt. */
  count: number;
  volleys: number;
  volleyGap: number;
  speed: number;
  range: number;
  /** Bán kính va chạm của một viên. */
  bulletRadius: number;
}

/** Bắn thẳng về phía người chơi, từ xa. Đường đạn được cảnh báo trước. Nhiều viên thì xoè thành hình quạt. */
interface BoltShape {
  kind: 'bolt';
  count: number;
  /** Góc của cả hình quạt, radian. Bỏ qua khi chỉ có một viên. */
  spread: number;
  speed: number;
  range: number;
  /** Bán kính va chạm của một viên. */
  bulletRadius: number;
  /** Trúng thì người chơi dính độc, xem `PLAYER_POISON`. */
  poisons?: boolean;
  /** Trúng thì người chơi đi chậm chừng này giây, xem `HORDE_COMBAT.slowFactor`. */
  slows?: number;
  /** Trúng thì người chơi bị giữ chân chừng này giây (`IncomingHit.root`). */
  roots?: number;
  /** Bay hết tầm thì quay về tay người ném, lượt về vẫn làm đau. */
  returns?: boolean;
  /** Vẽ xích nối từ con quái tới viên đạn. */
  tether?: boolean;
  /** Bắn `shots` lượt liền theo cùng hướng, cách nhau `interval` giây. Bỏ trống là một lượt. */
  shots?: number;
  interval?: number;
}

/**
 * Các vòng hiện lần lượt quanh người chơi rồi nổ, vòng đầu ngay dưới chân. Luôn chạy bộ né được khi quãng người chơi đi
 * trong `fuse` giây lớn hơn `scatter + radius`.
 */
interface BarrageShape {
  kind: 'barrage';
  /** Số vòng, cách nhau `interval` giây. */
  count: number;
  interval: number;
  /** Mỗi vòng cảnh báo trên sàn bao lâu rồi nổ. `windup` chỉ là lúc quái vận công, chưa có vòng nào. */
  fuse: number;
  radius: number;
  /** Từ vòng thứ hai, tâm lệch khỏi chỗ người chơi đang đứng tối đa chừng này. */
  scatter: number;
}

/**
 * Thất Tinh Kiếm Trận: khoá chân người chơi (vẫn đỡ được), dịch chuyển qua bảy sao Bắc Đẩu trong `travel` giây, mỗi sao cắm một kiếm, rồi hô tên
 * trận và sau `cue` giây bảy kiếm phóng tới. Chỉ đỡ hoàn hảo mới thoát, không thì mất máu và choáng `stun` giây. Đỡ được thì boss kiệt sức `exhaust` giây.
 */
interface SevenStarShape {
  kind: 'sevenStar';
  travel: number;
  cue: number;
  stun: number;
  exhaust: number;
  /** File tiếng hô trong public/assets/audio/, không kèm đuôi. Thiếu file thì chỉ hiện chữ. */
  voice: string;
}

/**
 * Cự Kiếm Khai Sơn: `strikes` nhát cách nhau `interval` giây, mỗi nhát báo một vệt dài `length` rộng `width` từ chỗ đứng qua chỗ người chơi trong
 * `fuse` giây rồi bổ xuống, để lại khe lửa `trail` giây. Xong đòn thì kiệt sức `exhaust` giây. `fuse` không nhanh lên theo giai đoạn.
 */
interface GreatSwordShape {
  kind: 'greatSword';
  strikes: number;
  interval: number;
  fuse: number;
  length: number;
  width: number;
  trail: number;
  trailDamage: number;
  exhaust: number;
}

/**
 * Dịch chuyển tức thời: thu người biến mất trong `windup` giây, hiện ra ngay bên kia người chơi cách `distance`, báo vòng `radius` quanh mình
 * trong `fuse` giây rồi chém. Đánh liền `strikes` lần, mỗi lần lại dịch chuyển. `fuse` không nhanh lên theo giai đoạn, để còn kịp phản xạ.
 */
interface BlinkShape {
  kind: 'blink';
  distance: number;
  radius: number;
  fuse: number;
  strikes: number;
}

/**
 * Gọi lôi kiếp: `count` tia thiên lôi cách nhau `interval` giây, tia đầu đúng chỗ người chơi, các tia sau lệch tối đa `scatter`. Sét do
 * `SkyStrikes` đánh (như Thiên Phạt), nên gọi xong thì con quái ra đòn khác ngay trong lúc sét còn đang giáng.
 */
interface ThunderShape {
  kind: 'thunder';
  count: number;
  interval: number;
  fuse: number;
  radius: number;
  scatter: number;
}

/**
 * Roi xương: báo một hình quạt góc `arc` quanh hướng người chơi, từ bán kính `inner` tới `radius`, rồi quét qua trong `sweepTime`
 * giây. `strikes` lớn hơn 1 thì sau mỗi nhát ngắm lại `regroup` giây và quét ngược chiều. Đứng sát người hoặc ngoài tầm roi thì an toàn.
 */
interface BoneWhipShape {
  kind: 'boneWhip';
  /** Sau các nhát quét là một nhát bổ dọc dài `slamLength`, rộng `slamWidth`, để lại hồn hoả cháy `burnTime` giây. `slamLength` 0 là không bổ. */
  slamLength: number;
  slamWidth: number;
  slamDamage: number;
  burnTime: number;
  burnDamage: number;
  radius: number;
  inner: number;
  arc: number;
  sweepTime: number;
  strikes: number;
  regroup: number;
}

/**
 * Cắm cờ hồn: thêm `count` lá cờ quanh người chơi, cách `distance` (không quá `SOUL_FLAGS.max` lá trên sân). Cờ đánh vỡ được, máu là
 * `flagHp` phần máu tối đa của con quái. Cứ `interval` giây mỗi lá báo làn `fuse` giây rồi phun một viên hồn. `damage` là của viên đó.
 */
interface SoulFlagsShape {
  kind: 'soulFlags';
  count: number;
  distance: number;
  flagHp: number;
  interval: number;
  fuse: number;
  speed: number;
  range: number;
  bulletRadius: number;
  /** Xích nối các cờ kề nhau giăng ra sau `arm` giây; chạm vào mất `linkDamage`. Cờ tự tan sau `life` giây. */
  arm: number;
  linkDamage: number;
  life: number;
}

/**
 * Hút hồn: gọi `count` hồn nô (`soul`) ở vòng bán kính `ring` rồi kéo chúng về mình với tốc độ `pull`. Mỗi con tới nơi hồi `heal` phần
 * máu tối đa, cả lần không quá `healCap`. Diệt trước khi chúng tới. Sau `channel` giây con chưa tới thì thành quái thường.
 * Đòn này không gây sát thương, nên `damage` không dùng.
 */
interface SoulDrainShape {
  kind: 'soulDrain';
  soul: 'am_hon';
  count: number;
  ring: number;
  pull: number;
  channel: number;
  heal: number;
  healCap: number;
}

/**
 * Há miệng hút: trong `duration` giây kéo người chơi về mình `pull` đơn vị mỗi giây và quái thường nhanh gấp đôi (quái tới miệng thì bị
 * nuốt), rồi táp trong bán kính `radius`, `damage` là của cú táp. Ngoài tầm `reach` thì không bị hút. Chạy ngược ra hoặc lướt là thoát.
 */
interface SoulMawShape {
  kind: 'soulMaw';
  /** Táp xong một vòng chấn động bán kính `waveRadius` nổ ra sau `waveDelay` giây, chừa khe rộng `waveGap` radian. */
  waveRadius: number;
  waveDelay: number;
  waveGap: number;
  waveDamage: number;
  radius: number;
  reach: number;
  pull: number;
  duration: number;
}

/**
 * Vòng hồn: `count` viên hồn hiện thành vòng bán kính `radius` quanh người chơi rồi bay vào tâm, chừa một khe rộng `gap` radian để lách ra.
 * Đã nuốt quái (`soulMaw`) thì thêm một vòng nữa, cách `ringGap` giây, khe ở chỗ khác.
 */
interface SoulRingShape {
  kind: 'soulRing';
  /** Số vòng khép liên tiếp; khe mỗi vòng xoay đi một góc. Đã nuốt quái thì thêm một vòng. */
  rings: number;
  count: number;
  radius: number;
  gap: number;
  ringGap: number;
  speed: number;
  bulletRadius: number;
}

/**
 * Lặn đất: chui xuống trong `windup` giây (không trúng đòn được), đuổi ngầm theo người chơi `huntTime` giây với tốc độ `huntSpeed`, báo vòng
 * bán kính `radius` trong `fuse` giây rồi trồi lên. Làm liền `leaps` lần.
 */
interface BurrowShape {
  kind: 'burrow';
  huntTime: number;
  huntSpeed: number;
  fuse: number;
  radius: number;
  leaps: number;
}

/**
 * Câu hồn xích: phóng xích dài `range`, rộng `width` trong `flight` giây. Trúng thì kéo người chơi về còn cách `stop`, trong `dragTime` giây.
 * Đang lướt thì xích trượt qua.
 */
interface SoulHookShape {
  kind: 'soulHook';
  range: number;
  width: number;
  flight: number;
  dragTime: number;
  stop: number;
}

/**
 * Trời đổ: `waves` đợt, mỗi đợt nổ các ô xen kẽ trên lưới cách nhau `spacing`, bán kính `radius`, báo trước `fuse` giây. Đợt sau đổi ô,
 * nên chỗ an toàn đổi theo.
 */
interface SkyDevourShape {
  kind: 'skyDevour';
  waves: number;
  spacing: number;
  radius: number;
  fuse: number;
  /** Có bàn tay khổng lồ rơi xuống từng ô. */
  hands?: boolean;
}

/**
 * Tia Phệ Hồn: tụ cầu năng lượng trong `windup` giây rồi bắn tia dài `length`, rộng `width` trong `duration` giây, xoay theo người chơi
 * `turnRate` radian mỗi giây. Giữ đỡ thì không mất máu nhưng tốn `drain` linh lực mỗi giây.
 */
interface SoulBeamShape {
  kind: 'soulBeam';
  length: number;
  width: number;
  duration: number;
  turnRate: number;
  drain: number;
}

/** Giậm chân: cọc đá trồi dọc `rays` hướng toả đều, dài `length`, rộng `width`, chạy từ chân ra tới đầu trong `spread` giây. */
interface StoneSpikesShape {
  kind: 'stoneSpikes';
  rays: number;
  length: number;
  width: number;
  spread: number;
  /** Trúng thì chậm chừng này giây. Đòn khai `art: 'chain'` vẽ bằng xích thay cho cọc đá. */
  slows?: number;
}

/**
 * Cửu U Chưởng: bàn tay khổng lồ đập xuống chỗ người chơi (vòng `radius`), sóng lan ra tới `waveRadius` với `waveSpeed` mỗi giây
 * (lướt qua được, mất `waveDamage`), chỗ đập để lại hố làm chậm `slows` giây trong `poolTime` giây. Đập `slaps` lần, lần sau nhắm lại và rơi trong `gap` giây.
 */
interface GhostPalmShape {
  kind: 'ghostPalm';
  radius: number;
  slaps: number;
  gap: number;
  waveRadius: number;
  waveSpeed: number;
  /** Đập xong chừng này giây sóng mới bắt đầu lan, để kịp lùi ra. */
  waveDelay: number;
  waveDamage: number;
  poolTime: number;
  slows: number;
}

/**
 * Hồn Phiên quét: phất cờ qua nửa hình tròn bán kính `radius` phía người chơi, rồi `delay` giây sau quét nốt nửa kia.
 * Mỗi nhát để lại `pools` vũng khói độc.
 */
interface BannerSweepShape {
  kind: 'bannerSweep';
  radius: number;
  delay: number;
  pools: number;
  poolRadius: number;
  poolTime: number;
  poolDamage: number;
}

/**
 * Miệng khổng lồ giữa sân, bán kính `radius`, trong `duration` giây hút người chơi `pull` đơn vị mỗi giây; đứng trong miệng là bị cắn.
 * Cứ `rockInterval` giây một tảng đá rơi (vòng báo `rockRadius`, mất `rockDamage`).
 */
interface WorldMawShape {
  kind: 'worldMaw';
  radius: number;
  pull: number;
  duration: number;
  rockInterval: number;
  rockRadius: number;
  rockDamage: number;
}

/**
 * Vạn Hồn Phiên: boss ra giữa sân cắm cờ. `ritual` giây đầu có `arms` sợi xích quay quanh cờ (`armSpeed` radian mỗi giây, giữa chừng đổi chiều)
 * và quỷ thủ chộp chỗ người chơi mỗi `handInterval` giây. Sau đó `pillarCount` trụ hồn mọc lên, máu mỗi trụ bằng `pillarHp` phần máu boss, và cờ tụ
 * `fuse` giây rồi nổ toàn sân, mất `blastRatio` máu tối đa nếu còn đủ trụ. Vỡ hết trụ thì có vòng an toàn và boss choáng `stun` giây.
 * `damage` là sát thương của xích.
 */
interface SoulBannerShape {
  kind: 'soulBanner';
  arms: number;
  armSpeed: number;
  ritual: number;
  handInterval: number;
  handRadius: number;
  handDamage: number;
  pillarCount: number;
  pillarHp: number;
  fuse: number;
  blastRatio: number;
  stun: number;
  /** Trụ đứng cách tâm sân chừng này; bỏ trống thì theo mặc định. */
  pillarRing?: number;
  /** Cú nổ cuối báo bằng vòng vàng: đỡ hoàn hảo đúng lúc thì không mất máu, hụt thì choáng chừng này giây. */
  guardStun?: number;
}

/** Âm khí quanh người (`BossShroud`): số đầu hồn bay quanh ở giai đoạn đầu và giai đoạn sau, và trời tối đi bao nhiêu (0..1). */
export interface EnemyShroud {
  /** `soul`: đầu hồn tím và xích. `stone`: hồn màu ngọc, đá vỡ bay quanh. */
  style: 'soul' | 'stone';
  souls: number;
  phaseSouls: number;
  gloom: number;
}

/** Cờ hồn trên sân: nhiều nhất cùng lúc. */
export const SOUL_FLAGS = { max: 5 } as const;

/** Những chiêu của người chơi mà Tâm ma tung lại được. */
export const MIMIC_SPELL_IDS = ['sword', ...SPELL_IDS, 'dragon'] as const;
export type MimicSpellId = (typeof MIMIC_SPELL_IDS)[number];

/** Tung lại một chiêu của người chơi, xem `mimicSpecials`. Đòn này do `DuelSystem` ghép vào lúc vào trận, không viết trong JSON. */
interface MimicShape {
  kind: 'mimic';
  spell: MimicSpellId;
}

/**
 * Bàn Long Tỏa: bay vòng quanh người chơi trong lúc lấy đà, rồi khoá tâm vòng và siết thân thành tường. Hết `closeTime` thì nổ ở
 * giữa. Thân dài hữu hạn nên vòng luôn có khe hở giữa đầu và đuôi, hẹp dần khi siết.
 */
interface CoilShape {
  kind: 'coil';
  /** Bán kính vòng lúc bắt đầu và lúc siết xong. */
  radius: number;
  closeRadius: number;
  closeTime: number;
  blastRadius: number;
  /** Sau cú nổ giữa thì vành ngoài, từ `blastRadius` tới `ringRadius`, nổ tiếp sau `ringDelay` giây. */
  ringRadius: number;
  ringDelay: number;
}

/** Thần Long Bãi Vĩ: áp sát người chơi, khoá chỗ rồi quật đuôi quét một hình quạt rộng qua chỗ họ đứng. Đứng sát đầu rồng hoặc ngoài tầm đuôi thì an toàn. */
interface TailSweepShape {
  kind: 'tailSweep';
  /** Bao nhiêu giây cuối của `windup` là vùng quật đã khoá và hiện ra. Phần trước đó rồng áp sát, còn bám theo người chơi. */
  fuse: number;
  /** Góc của cả hình quạt, radian. */
  arc: number;
  /** Trong bán kính này quanh đầu rồng thì đuôi không quét tới. */
  safeRadius: number;
  sweepTime: number;
  /** Quật xong thì báo trước chừng này giây rồi quật ngược lại. */
  returnDelay: number;
}

/**
 * Tiềm Uyên: lặn xuống sàn trong lúc lấy đà, bóng đuổi theo người chơi `huntTime` giây rồi khoá chỗ, báo trước `fuse` giây và vọt
 * lên `leaps` lần liên tiếp, mỗi lần bay `leapTime` giây và xa tối đa `leapDistance`, nhắm vào chỗ người chơi sẽ tới sau `lead` giây nếu
 * cứ chạy tiếp. Chỗ vọt lên và mọi chỗ cắm xuống đều nổ.
 */
interface DiveShape {
  kind: 'dive';
  huntTime: number;
  fuse: number;
  radius: number;
  leapTime: number;
  leapDistance: number;
  leaps: number;
  lead: number;
}

/**
 * Long Uy Chấn Thiên: sóng gầm phủ cả sân, không né được, chỉ đỡ hoàn hảo mới thoát (xem `IncomingHit.crush`). Tiếng gầm bật ra lúc hết
 * `windup`, sóng tới người chơi sau `travel` giây. `EnemyAttackSystem` bỏ lượt đòn này khi linh lực còn dưới `minGuard`.
 */
interface GuardCrushShape {
  kind: 'guardCrush';
  travel: number;
  /** Choáng bao lâu khi không đỡ hoàn hảo. */
  stun: number;
  /** Phần linh lực, 0..1. */
  minGuard: number;
}

/**
 * Long Châu Dẫn Lôi: nhả Long Châu xuống gần người chơi, chạm sàn thì nổ trong `landRadius`. Rồng bay vòng bán kính `ring` quanh nó, và một tia sét
 * đi qua đầu rồng và Long Châu, dài từ mép này sang mép kia của sân, sẽ quét theo. Tia thứ hai cũng qua Long Châu nhưng quay ngược chiều, nên hai tia
 * luôn gặp nhau ở bốn hướng cố định: đứng ở đó thì cứ nửa vòng quay lướt một lần là qua cả hai. Nửa vòng (`π * ring / pace`) phải dài hơn hồi lướt.
 * Đánh vỡ Long Châu thì rồng choáng `stun` giây; không vỡ thì cuối đòn nó nổ.
 */
interface OrbLinkShape {
  kind: 'orbLink';
  landRadius: number;
  ring: number;
  /** Tốc độ bay của đầu rồng, quyết định tia sét quét nhanh hay chậm. */
  pace: number;
  /** Bay nhanh dần, tới cuối đòn thì nhanh gấp chừng này lần. */
  speedUp: number;
  /** Tia sét chỉ báo trước trong chừng này giây đầu, chưa gây sát thương. */
  arm: number;
  /** Từ lúc Long Châu chạm sàn tới lúc nổ. */
  duration: number;
  /** Nửa bề rộng của tia sét. */
  halfWidth: number;
  /** Trúng tia sét rồi thì chừng này giây sau mới trúng tiếp. */
  hitGap: number;
  /** Cứ `pulseGap` giây Long Châu phóng một vòng điện quanh nó, báo trước `pulseFuse` giây, để không ai đứng yên một chỗ mà chém. */
  pulseGap: number;
  pulseFuse: number;
  pulseRadius: number;
  /** Máu của Long Châu, là phần máu tối đa của con quái. */
  orbHp: number;
  stun: number;
  /** Cú nổ cuối đòn, báo trước `fuse` giây. */
  blastRadius: number;
  fuse: number;
}

/**
 * Cửu Thiên Giáng Long: bay khuất vào mây, rồi cả thân lao cắt qua sân `passes` lượt theo các làn báo đỏ. Làn bám theo người chơi (đón trước `lead` giây),
 * và khoá lại khi còn `lock` giây nữa thì đầu rồng tới chỗ họ, đủ ngắn để đi bộ không kịp ra. Mỗi lượt báo trước `fuse` giây, lượt sau ngắn hơn (nhân `quicken`) và bay nhanh hơn. Lượt cuối đâm xuống giữa làn rồi nổ. Xong thì kiệt sức `rest` giây.
 * Lượt sau chỉ báo khi đầu rồng của lượt trước đã ra khỏi sân, nên `fuse` phải đủ cho phần thân còn lại bay ra và đầu lấy đà:
 * `(chiều dài thân + runUp) / speed`.
 */
interface SkyFallShape {
  kind: 'skyFall';
  passes: number;
  fuse: number;
  quicken: number;
  lock: number;
  /** Như `lock`, ở lượt cuối. Các lượt giữa ngắn dần đều. */
  lastLock: number;
  width: number;
  speed: number;
  lead: number;
  /** Mỗi lượt, trừ lượt cuối, để lại một vệt sét rộng `trailWidth` giữa làn tới hết đòn, tối đa `SCAR_COUNT` vệt cùng lúc. */
  trailWidth: number;
  trailDamage: number;
  /** Đứng trên vệt sét, kể cả đang đỡ, thì chừng này giây mới trúng một lần. */
  trailGap: number;
  /** Vòng nổ của cú đâm cuối, báo trước `crashFuse` giây từ lúc đầu rồng vào làn. */
  crashRadius: number;
  crashFuse: number;
  rest: number;
}

/**
 * Đòn riêng của một loại quái: `pounce` lao thẳng theo làn, `slam` dậm đất quanh mình, `nova` bắn đạn toả tròn, `bolt` bắn
 * thẳng về phía người chơi, `barrage` cho nổ các vòng quanh người chơi, `blink` dịch chuyển rồi chém, `thunder` gọi thiên lôi, `mimic` tung chiêu của người chơi. `coil`, `tailSweep`, `dive`, `guardCrush`, `orbLink` và `skyFall` chỉ dành cho con có `isSerpent`.
 */
export type EnemySpecial = SpecialBase & (PounceShape | SlamShape | NovaShape | BoltShape | BarrageShape | CoilShape | TailSweepShape | DiveShape | GuardCrushShape | OrbLinkShape | SkyFallShape | SevenStarShape | GreatSwordShape | BlinkShape | ThunderShape | MimicShape | BurstShape | PoolShape | BoneWhipShape | SoulFlagsShape | SoulDrainShape | SoulMawShape | SoulRingShape | BurrowShape | SoulHookShape | SkyDevourShape | SoulBeamShape | StoneSpikesShape | GhostPalmShape | BannerSweepShape | WorldMawShape | SoulBannerShape | TalismansShape | SwoopShape | SpikesShape);
export type SpecialKind = EnemySpecial['kind'];

/** Tuyệt kỹ tối thượng: ngay sau tiếng gầm, tung liên tục các đòn đang có, chọn ngẫu nhiên và cho chồng lên nhau. */
export interface EnemyFrenzy {
  /** Tung đòn trong bao lâu. Đòn ra sát lúc cuối vẫn diễn cho hết. */
  duration: number;
  /** Cứ chừng này giây ra một đòn. */
  beat: number;
  /** Nhân với sát thương của con quái trong lúc này, kể cả khi chạm vào người. */
  damage: number;
  /** Kiệt sức đứng yên bao lâu, tính từ lúc đòn cuối cùng kết thúc. */
  rest: number;
}

/**
 * Một giai đoạn sau của trận đấu: tụt xuống ngưỡng máu thì gầm lên rồi đánh dữ hơn, cho tới giai đoạn kế hoặc tới chết.
 * Trong JSON chỉ bắt buộc có `hpRatio`; trường nào vắng thì lấy từ `PHASE_DEFAULTS`.
 */
export interface EnemyPhase {
  /** Ngưỡng, là phần của máu tối đa. Không đòn nào đưa máu xuống dưới ngưỡng trước khi gầm xong. */
  hpRatio: number;
  /** Gầm bao lâu. Trong lúc đó đứng yên và không nhận sát thương. */
  roar: number;
  /** Tiếng gầm đẩy lùi người chơi đứng trong bán kính này, không gây sát thương. */
  pushRadius: number;
  push: number;
  /** Nhân với `moveSpeed` gốc, không cộng dồn với giai đoạn trước. */
  speed: number;
  /** Nhân thêm vào tốc độ di chuyển, chỉ lúc không ra đòn, nên không làm đòn nào nhanh lên. Không cộng dồn với giai đoạn trước. */
  stride: number;
  /** Nhân với mọi sát thương của con quái, kể cả khi chạm vào người. Không cộng dồn với giai đoạn trước. */
  damage: number;
  /** Nhân với `cooldown` gốc của mọi đòn riêng, không cộng dồn với giai đoạn trước. */
  cooldown: number;
  /** Thi triển nhanh gấp mấy lần: lấy đà, nhịp giữa các loạt đạn và các vòng nổ. Vòng nổ không ngắn hơn `MIN_FUSE`. */
  tempo: number;
  /** Đạn và cú lao bay nhanh gấp mấy lần. */
  flight: number;
  /** Hình to thêm bao nhiêu so với lúc đầu. Vùng va chạm không đổi. */
  growth: number;
  /** Ửng đỏ bao nhiêu, 0..1. */
  glow: number;
  /** Số hạt lửa bốc lên mỗi giây, lấy màu `color` của con quái. */
  embers: number;
  /** Nhập thể: người bốc yêu khí màu này, đất nứt quanh chân và một lá trấn phù bị xé. Xem `BossSwordArt`. */
  miasma?: number;
  /** Sân tối đi bao nhiêu, 0..1. */
  gloom?: number;
  /** Các đòn thêm vào sau những đòn đã có. Đòn đầu tiên ở đây được ra ngay sau tiếng gầm. */
  specials?: readonly EnemySpecial[];
  /** Có thì mở đầu giai đoạn này bằng tuyệt kỹ tối thượng. */
  frenzy?: EnemyFrenzy;
}

/** Bộ số chung của mọi giai đoạn nổi giận. Boss nào muốn khác thì ghi đè từng trường trong `phases` của nó. */
export const PHASE_DEFAULTS: Readonly<Omit<EnemyPhase, 'hpRatio' | 'specials' | 'frenzy'>> = {
  roar: 1.2, pushRadius: 7, push: 14, speed: 1.5, stride: 1, damage: 1, cooldown: 0.54, tempo: 1.5, flight: 1.5, growth: 0.14, glow: 0.2, embers: 20,
};

/** Dù thi triển nhanh đến đâu, vòng nổ của `barrage` vẫn cảnh báo ít nhất chừng này giây, để người chậm nhất chạy bộ kịp ra ngoài. */
export const MIN_FUSE = 0.8;

export interface EnemyDefinition {
  maxHp: number;
  /** Đơn vị world mỗi giây. Tốc độ của người chơi là 4 đến 4.6. */
  moveSpeed: number;
  /** Dừng lại khi còn cách người chơi chừng này, để đánh từ xa. Bỏ trống là áp sát. Bị áp sát thì không lùi. */
  keepDistance?: number;
  /**
   * Đòn đang tới lượt đã sẵn sàng quá chừng này giây mà người chơi vẫn ở xa hơn `maxRange` thì bỏ, sang đòn kế. Bỏ trống là cứ đuổi
   * tới khi vào tầm.
   */
  patience?: number;
  /** Bán kính va chạm trên mặt sàn. */
  radius: number;
  /** Hạng quyết định máu và sát thương tăng nhanh hay chậm theo đợt. */
  rank: EnemyRank;
  /**
   * `from` là mức áp lực bắt đầu xuất hiện (0 là mở màn, xem `PRESSURE` trong `difficulty.ts`), `share` là phần ngân
   * sách của đợt. Bỏ trống thì không tự ra theo đợt.
   */
  spawn?: { from: number; share: number };
  /** 0 là chạm vào người không mất máu, chỉ đòn riêng mới gây sát thương. */
  contactDamage: number;
  /** Lực đẩy lùi người chơi khi chạm trúng. */
  contactKnockback: number;
  /** Nghỉ bao lâu giữa hai lần chạm gây sát thương của cùng một con. */
  attackInterval: number;
  /** 0 là bị đẩy lùi hoàn toàn, 1 là không thể bị đẩy. */
  knockbackResistance: number;
  /**
   * Đứng vững: trúng đòn không khựng và chỉ nháy nhẹ, và người chơi mới là bên bị đẩy ra khi chen vào nhau. Dành cho con
   * bị đánh liên tục, vì kỹ năng thường đánh dày hơn thời gian khựng nên nếu không nó sẽ đứng im cả trận.
   */
  isSteadfast?: boolean;
  /** Hạ gục thì không tan biến mà nhảy vọt đi mất, cho kẻ địch là người còn quay lại sau này. */
  shroud?: EnemyShroud;
  flees?: boolean;
  /** Đạp phi kiếm bay xuống lúc ra sân, và ngự kiếm chạy về phía sau sân khi bỏ chạy. */
  ridesSword?: boolean;
  /** Không nhận gì từ các nguồn sát thương này (mã kỹ năng), kể cả bản tối thượng và hiệu ứng ăn theo. Khác miễn nhiễm cả hệ ở `elements`. */
  immuneSources?: readonly string[];
  /** Thân dài bay lượn: `SerpentFlight` lái, trúng đòn trên cả thân, chỉ cái đầu gây sát thương khi chạm. Đường bay ở serpentDragon.ts. */
  isSerpent?: boolean;
  /** Thuộc hệ nào: quyết định bị hệ nào khắc và miễn nhiễm hệ nào, xem elements.ts. */
  elements: readonly DamageElement[];
  /** Bỏ trống là `bossRoar`. */
  roar?: RoarSound;
  /** Khi chen nhau, con nặng hơn đẩy con nhẹ ra. */
  mass: number;
  /** Độ cao bay lơ lửng so với mặt sàn. 0 là đi bộ. */
  hover: number;
  /** Tự phát sáng bao nhiêu, 0..1, để hình không bị chìm vào nền tối. */
  glow: number;
  /** Số frame mỗi giây khi đi hết tốc độ. */
  animationFps: number;
  /** Màu tia sáng khi bị tiêu diệt. */
  color: number;
  /** Các đòn riêng, dùng lần lượt rồi quay lại từ đầu. Bỏ trống thì chỉ gây sát thương khi chạm vào người. */
  specials?: readonly EnemySpecial[];
  /** Chỉ quái con dùng, xem `UPGRADED_ENEMIES`. Tinh anh mượn con này không được hưởng. */
  upgrade?: EnemyUpgrade;
  /** Phát sáng báo trước là con sẽ tự nổ. Chỉ có ở bản trong `UPGRADED_ENEMIES`. */
  isVolatile?: boolean;
  /** Các giai đoạn sau, ngưỡng máu giảm dần. Bỏ trống là chỉ có một giai đoạn. Con nào cũng dùng được, không riêng boss. */
  phases?: readonly EnemyPhase[];
}

/** Đòn mới ở những ải có `hasUpgradedMoves`, thay hẳn đòn cũ của con quái. */
export interface EnemyUpgrade {
  /** Phần số con được đổi đòn, 0..1. Bỏ trống là mọi con. */
  share?: number;
  /** Con được đổi đòn thì phát sáng để nhận ra (`EnemyAuraSystem`). */
  isVolatile?: boolean;
  specials: readonly EnemySpecial[];
}

/** Các trường mọi kiểu đòn đều có. */
const base = {
  minRange: atLeastZero, maxRange: optional(positive, Infinity), windup: positive, damage: positive, knockback: atLeastZero,
  cooldown: positive, breakStun: atLeastZero, isMajor: optional(flag), isExclusive: optional(flag), isUltimate: optional(flag), art: optional(oneOf(...MOVE_ART_IDS)), recharge: optional(positive), sound: oneOf(...SOUNDS), shake: optional(ratio), once: optional(flag),
};

/** Khuôn của một đòn riêng, dùng chung với champions.json. */
export const SPECIAL = variants<EnemySpecial, 'kind'>('kind', {
  pounce: object<SpecialBase & PounceShape>({
    ...base, kind: oneOf('pounce'), style: oneOf('leap', 'charge'), speed: positive, distance: positive, repeat: optional(count), regroup: optional(positive),
    scorch: optional(positive), scorchDamage: optional(positive), poolRadius: optional(positive), poolTime: optional(positive), poolDamage: optional(positive),
  }),
  burst: object<SpecialBase & BurstShape>({ ...base, kind: oneOf('burst'), radius: positive }),
  pool: object<SpecialBase & PoolShape>({ ...base, kind: oneOf('pool'), radius: positive, duration: positive }),
  slam: object<SpecialBase & SlamShape>({ ...base, kind: oneOf('slam'), radius: positive }),
  nova: object<SpecialBase & NovaShape>({
    ...base, kind: oneOf('nova'), radius: positive, count, volleys: count, volleyGap: positive, speed: positive,
    range: positive, bulletRadius: positive,
  }),
  bolt: object<SpecialBase & BoltShape>({
    ...base, kind: oneOf('bolt'), count, spread: atLeastZero, speed: positive, range: positive, bulletRadius: positive, poisons: optional(flag),
    slows: optional(positive), roots: optional(positive), returns: optional(flag), tether: optional(flag), shots: optional(count), interval: optional(positive),
  }),
  talismans: object<SpecialBase & TalismansShape>({ ...base, kind: oneOf('talismans'), radius: positive, width: positive, fuse: positive }),
  swoop: object<SpecialBase & SwoopShape>({ ...base, kind: oneOf('swoop'), duration: positive, radius: positive }),
  spikes: object<SpecialBase & SpikesShape>({ ...base, kind: oneOf('spikes'), length: positive, width: positive, travel: positive }),
  barrage: object<SpecialBase & BarrageShape>({
    ...base, kind: oneOf('barrage'), count, interval: positive, fuse: positive, radius: positive, scatter: atLeastZero,
  }),
  coil: object<SpecialBase & CoilShape>({
    ...base, kind: oneOf('coil'), radius: positive, closeRadius: positive, closeTime: positive, blastRadius: positive,
    ringRadius: positive, ringDelay: positive,
  }),
  tailSweep: object<SpecialBase & TailSweepShape>({
    ...base, kind: oneOf('tailSweep'), fuse: positive, arc: positive, safeRadius: atLeastZero, sweepTime: positive, returnDelay: positive,
  }),
  dive: object<SpecialBase & DiveShape>({
    ...base, kind: oneOf('dive'), huntTime: positive, fuse: positive, radius: positive, leapTime: positive, leapDistance: positive,
    leaps: count, lead: atLeastZero,
  }),
  guardCrush: object<SpecialBase & GuardCrushShape>({
    ...base, kind: oneOf('guardCrush'), travel: positive, stun: positive, minGuard: ratio,
  }),
  orbLink: object<SpecialBase & OrbLinkShape>({
    ...base, kind: oneOf('orbLink'), landRadius: positive, ring: positive, pace: positive, speedUp: positive, arm: positive, duration: positive,
    halfWidth: positive, hitGap: positive, pulseGap: positive, pulseFuse: positive, pulseRadius: positive, orbHp: ratio, stun: positive, blastRadius: positive, fuse: positive,
  }),
  sevenStar: object<SpecialBase & SevenStarShape>({ ...base, kind: oneOf('sevenStar'), travel: positive, cue: positive, stun: positive, exhaust: positive, voice: text }),
  greatSword: object<SpecialBase & GreatSwordShape>({
    ...base, kind: oneOf('greatSword'), strikes: count, interval: positive, fuse: positive, length: positive, width: positive, trail: positive,
    trailDamage: positive, exhaust: positive,
  }),
  blink: object<SpecialBase & BlinkShape>({ ...base, kind: oneOf('blink'), distance: atLeastZero, radius: positive, fuse: positive, strikes: count }),
  thunder: object<SpecialBase & ThunderShape>({
    ...base, kind: oneOf('thunder'), count, interval: positive, fuse: positive, radius: positive, scatter: atLeastZero,
  }),
  mimic: object<SpecialBase & MimicShape>({ ...base, kind: oneOf('mimic'), spell: oneOf(...MIMIC_SPELL_IDS) }),
  boneWhip: object<SpecialBase & BoneWhipShape>({
    ...base, kind: oneOf('boneWhip'), slamLength: atLeastZero, slamWidth: positive, slamDamage: positive, burnTime: positive, burnDamage: positive, radius: positive, inner: atLeastZero, arc: positive, sweepTime: positive, strikes: count, regroup: positive,
  }),
  soulFlags: object<SpecialBase & SoulFlagsShape>({
    ...base, kind: oneOf('soulFlags'), arm: positive, linkDamage: positive, life: positive, count, distance: positive, flagHp: ratio, interval: positive, fuse: positive, speed: positive,
    range: positive, bulletRadius: positive,
  }),
  soulDrain: object<SpecialBase & SoulDrainShape>({
    ...base, kind: oneOf('soulDrain'), soul: oneOf('am_hon'), count, ring: positive, pull: positive, channel: positive, heal: ratio, healCap: ratio,
  }),
  soulMaw: object<SpecialBase & SoulMawShape>({ ...base, kind: oneOf('soulMaw'), waveRadius: positive, waveDelay: positive, waveGap: positive, waveDamage: positive, radius: positive, reach: positive, pull: positive, duration: positive }),
  soulRing: object<SpecialBase & SoulRingShape>({
    ...base, kind: oneOf('soulRing'), rings: count, count, radius: positive, gap: positive, ringGap: positive, speed: positive, bulletRadius: positive,
  }),
  burrow: object<SpecialBase & BurrowShape>({
    ...base, kind: oneOf('burrow'), huntTime: positive, huntSpeed: positive, fuse: positive, radius: positive, leaps: count,
  }),
  soulHook: object<SpecialBase & SoulHookShape>({
    ...base, kind: oneOf('soulHook'), range: positive, width: positive, flight: positive, dragTime: positive, stop: positive,
  }),
  soulBeam: object<SpecialBase & SoulBeamShape>({
    ...base, kind: oneOf('soulBeam'), length: positive, width: positive, duration: positive, turnRate: positive, drain: positive,
  }),
  stoneSpikes: object<SpecialBase & StoneSpikesShape>({ ...base, kind: oneOf('stoneSpikes'), rays: count, length: positive, width: positive, spread: positive, slows: optional(positive) }),
  worldMaw: object<SpecialBase & WorldMawShape>({
    ...base, kind: oneOf('worldMaw'), radius: positive, pull: positive, duration: positive, rockInterval: positive, rockRadius: positive, rockDamage: positive,
  }),
  soulBanner: object<SpecialBase & SoulBannerShape>({
    ...base, kind: oneOf('soulBanner'), arms: count, armSpeed: positive, ritual: positive, handInterval: positive, handRadius: positive, handDamage: positive,
    pillarCount: count, pillarHp: positive, fuse: positive, blastRatio: ratio, stun: positive, pillarRing: optional(positive), guardStun: optional(positive),
  }),
  skyDevour: object<SpecialBase & SkyDevourShape>({ ...base, kind: oneOf('skyDevour'), waves: count, spacing: positive, radius: positive, fuse: positive, hands: optional(flag) }),
  ghostPalm: object<SpecialBase & GhostPalmShape>({
    ...base, kind: oneOf('ghostPalm'), radius: positive, slaps: count, gap: positive, waveRadius: positive, waveSpeed: positive, waveDelay: positive, waveDamage: positive, poolTime: positive, slows: positive,
  }),
  bannerSweep: object<SpecialBase & BannerSweepShape>({ ...base, kind: oneOf('bannerSweep'), radius: positive, delay: positive, pools: count, poolRadius: positive, poolTime: positive, poolDamage: positive }),
  skyFall: object<SpecialBase & SkyFallShape>({
    ...base, kind: oneOf('skyFall'), passes: count, fuse: positive, quicken: ratio, lock: positive, lastLock: positive, width: positive, speed: positive, lead: atLeastZero,
    trailWidth: positive, trailDamage: positive, trailGap: positive, crashRadius: positive, crashFuse: positive, rest: positive,
  }),
});

const PHASE = object<EnemyPhase>({
  hpRatio: ratio, roar: optional(positive, PHASE_DEFAULTS.roar), pushRadius: optional(atLeastZero, PHASE_DEFAULTS.pushRadius),
  push: optional(atLeastZero, PHASE_DEFAULTS.push), speed: optional(positive, PHASE_DEFAULTS.speed),
  stride: optional(positive, PHASE_DEFAULTS.stride), damage: optional(positive, PHASE_DEFAULTS.damage),
  cooldown: optional(positive, PHASE_DEFAULTS.cooldown), growth: optional(atLeastZero, PHASE_DEFAULTS.growth),
  glow: optional(ratio, PHASE_DEFAULTS.glow), embers: optional(atLeastZero, PHASE_DEFAULTS.embers),
  specials: optional(listOf(SPECIAL)), miasma: optional(color), gloom: optional(ratio), tempo: optional(positive, PHASE_DEFAULTS.tempo), flight: optional(positive, PHASE_DEFAULTS.flight),
  frenzy: optional(object<EnemyFrenzy>({ duration: positive, beat: positive, damage: positive, rest: atLeastZero })),
});

const ENEMY = object<EnemyDefinition>({
  maxHp: positive, moveSpeed: positive, keepDistance: optional(positive), patience: optional(positive), radius: positive, rank: oneOf(...(Object.keys(RANK_GROWTH) as EnemyRank[])),
  spawn: optional(object<NonNullable<EnemyDefinition['spawn']>>({ from: atLeastZero, share: positive })),
  contactDamage: atLeastZero, contactKnockback: atLeastZero, attackInterval: positive, knockbackResistance: ratio,
  isSteadfast: optional(flag), isSerpent: optional(flag), flees: optional(flag), shroud: optional(object<EnemyShroud>({ style: oneOf('soul', 'stone'), souls: count, phaseSouls: count, gloom: ratio })), ridesSword: optional(flag), immuneSources: optional(listOf(oneOf('ngu_kiem'))), elements: anyListOf(oneOf(...DAMAGE_ELEMENTS)), roar: optional(oneOf(...ROARS)), mass: positive, hover: atLeastZero, glow: ratio, animationFps: positive, color,
  isVolatile: optional(flag), specials: optional(listOf(SPECIAL)), upgrade: optional(object<EnemyUpgrade>({ share: optional(ratio), isVolatile: optional(flag), specials: listOf(SPECIAL) })), phases: optional(descendingBy('hpRatio', PHASE)),
});

/** Đọc từ `enemies.json`. Sai khuôn thì ném lỗi ngay khi nạp, nên engine không bao giờ thấy số liệu hỏng. */
const LOADED: Readonly<Record<keyof typeof raw.enemies, EnemyDefinition>> = loadData('enemies.json', raw, 4, 'enemies', ENEMY);

export const ENEMIES: Readonly<Record<EnemyId, EnemyDefinition>> = LOADED;

export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];

/** Quái ở ải có `hasUpgradedMoves`: đòn trong `upgrade` thay đòn cũ. Con không có `upgrade` thì giữ nguyên. */
export const UPGRADED_ENEMIES = Object.fromEntries(ENEMY_IDS.map((id) => {
  const definition = ENEMIES[id];
  const { upgrade } = definition;
  if (!upgrade) return [id, definition];
  return [id, { ...definition, isVolatile: upgrade.isVolatile, specials: upgrade.specials }];
})) as Readonly<Record<EnemyId, EnemyDefinition>>;

/** Bán kính của con to nhất, để tìm trong lưới không bỏ sót con nào. */
export const MAX_ENEMY_RADIUS = Math.max(...ENEMY_IDS.map((id) => ENEMIES[id].radius));

/** Giới hạn và cách di chuyển của cả bầy. */
export const HORDE = {
  /** Số quái tối đa cùng lúc. Đầy thì đợt quái chờ có chỗ mới ra tiếp. */
  maxAlive: Math.round(220 * WAVE_RULES.quantity),
  /** Quái ra theo tốp, mỗi tốp tối đa chừng này con. Nhịp ra tốp do `WAVE_RULES` quyết định. */
  packSize: 5,
  /** Các con trong tốp toả ra quanh điểm xuất hiện trong bán kính này. */
  packSpread: 1.8,
  /** Khoảng nghỉ trước đợt đầu, và sau khi diệt sạch một đợt. */
  breather: 2,
  /** Khi còn ở ngoài sân, quái chạy nhanh gấp chừng này để không phải chờ lâu. */
  approachBoost: 2.2,
  /** Độ gắt khi tách hai con chồng nhau. Lớn hơn thì tách nhanh hơn nhưng dễ rung. */
  separation: 30,
  /** Bị con phía trước chắn thì đi chậm lại bao nhiêu, 0..1. Nhờ vậy vòng ngoài đứng chờ chứ không ép vòng trong. */
  queueSlowdown: 0.95,
  /** Số quái thả thêm bằng nút thử tải. */
  burst: 150,
} as const;

/** Thanh máu nhỏ trên đầu quái, hiện khi trúng đòn mà còn sống. Boss dùng thanh lớn trên HUD. */
export const ENEMY_HEALTH_BAR = {
  /** Hiện bao nhiêu giây sau lần trúng đòn gần nhất, tính cả `fade` giây mờ dần ở cuối. */
  time: 2,
  fade: 0.5,
  /** Bề rộng và bề cao theo đơn vị world. */
  minion: { width: 0.85, height: 0.13 },
  elite: { width: 1.4, height: 0.18 },
  /** Thanh của tinh anh luôn hiện. */
  champion: { width: 2.1, height: 0.24 },
} as const;

/** Luật va chạm giữa bầy quái và người chơi. */
export const HORDE_COMBAT = {
  /** Số đòn riêng (lao tới, dậm đất) diễn ra cùng lúc, và khoảng cách tối thiểu giữa hai lần bắt đầu. */
  maxSpecials: 4,
  specialGap: 0.7,
  /** Quái đứng cách người chơi trong khoảng này thì tính là chạm. */
  contactMargin: 0.14,
  /**
   * Sau khi trúng đòn, cả bầy không gây sát thương trong khoảng này. Phải dài hơn iFrames của preset, để người
   * chơi bị vây còn kịp đánh trả.
   */
  hitGrace: 1.1,
  /** Như trên, nhưng sau một lần đỡ thành công. */
  blockGrace: 0.35,
  /** Người chơi bị làm chậm (`slows`) chỉ còn chạy được chừng này phần tốc độ. Lướt không bị chậm. */
  slowFactor: 0.55,
  /** Quái khựng lại bao lâu khi trúng đòn của người chơi. */
  stagger: 0.10,
  /** Đỡ trúng đòn hất văng và làm choáng quái đứng quanh, nhưng không gây sát thương. */
  parry: { radius: 1.7, knockback: 9, stun: 0.7 },
  /** Như trên, khi đỡ hoàn hảo. */
  perfectParry: { radius: 2.4, knockback: 13, stun: 1.5 },
  /**
   * Phản đạn: đỡ hoàn hảo một viên đạn thì nó bay ngược về con đã bắn. `damage` và `speed` nhân với chỉ số gốc của viên
   * đạn, `hits` là trúng được bao nhiêu con dọc đường. Chỉ gây sát thương, không ngắt đòn.
   */
  reflect: { damage: 8, speed: 2.5, range: 24, hits: 3 },
} as const;
