/**
 * @file Trạng thái của một con quái hoặc boss: máu, di chuyển, khựng, bị định thân, đòn riêng, các giai đoạn nổi giận và tư thế.
 * Nằm trong `ObjectPool`. `SpawnSystem` cập nhật, `CombatSystem` gây sát thương, `EnemyAttackSystem` cho ra đòn, `EnemyRenderer` vẽ. Số liệu ở enemies.json.
 * Boss đã nổi giận thì đòn đang ra không bị choáng hay định thân ngắt (`isRaging`).
 * `repel` là cú đẩy lùi của Thiên Nghịch Châu. `makeFinale` biến một tinh anh thành tinh anh cuối và cộng phần mạnh thêm.
 */
import * as THREE from 'three';
import { PULL_RANKS, ROOT } from '../../data/afflictions';
import { CHAMPIONS, FINALE_BOOST, type ChampionId } from '../../data/champions';
import { ENEMIES, ENEMY_HEALTH_BAR, HORDE, HORDE_COMBAT, MIN_FUSE, type EnemyDefinition, type EnemyFrenzy, type EnemyId, type EnemyPhase, type EnemySpecial } from '../../data/enemies';
import { SURVIVAL } from '../../data/stages';
import { SERPENT_MOVES } from '../../data/serpentDragon';
import type { IncomingHit } from '../character/CharacterController';
import type { ObjectPool, Poolable } from '../core/ObjectPool';
import type { CombatTarget } from '../systems/CombatSystem';
import type { PowerScale } from '../systems/DifficultySystem';
import { Afflictions } from './Afflictions';
import type { SerpentFlight } from './SerpentFlight';

const KNOCKBACK_DAMPING = 7;
/** Nháy sáng khi trúng đòn, tắt dần trong chừng này giây. */
const FLASH_TIME = 0.15;
/** Nghỉ chừng này giây rồi mới nháy tiếp, để bị đánh dồn dập vẫn thấy từng nhịp. Đòn kết liễu thì luôn nháy. */
const FLASH_GAP = 0.05;
const DEATH_TIME = 0.38;
/** Con bỏ chạy (`flees`) nhảy đi lâu hơn lúc tan biến, để người chơi kịp thấy. */
const FLEE_TIME = 0.9;
const LUNGE_TIME = 0.28;
/** Giữ dáng đáp đất bao lâu sau cú lao hoặc cú dậm. */
const LANDING_TIME = 0.28;
/** Khoảng cách ngang tối thiểu để đổi hướng mặt, tránh lật qua lật lại khi đứng thẳng trên dưới người chơi. */
const FACING_DEADZONE = 0.2;
/** Tốc độ bẻ lái. Lớn hơn thì đổi hướng gắt hơn. */
const STEER_RESPONSE = 7;
/** Boss rơi từ độ cao này xuống trong chừng này giây. */
const DROP = { height: 9, time: 0.55 } as const;
/** Con đạp kiếm bay xuống thì lâu hơn và hãm dần, và khi bỏ chạy thì bay về phía sau sân với tốc độ này. */
const SWORD_RIDE = { drop: 1.5, flee: 11 } as const;
/**
 * Quái ngoài sân đổi phía lách khi bị kéo ngược mạnh hơn phần này của tốc độ. Vừa chạm nhà thì chọn ngay phía gần đích; đang
 * vòng dở thì phải bị kéo rất mạnh mới đổi, vì nhà rộng nên qua khỏi giữa là đích kéo ngược lại.
 */
const DETOUR = { choose: 0.05, change: 0.7, memory: 0.3 } as const;
/** Nghỉ chừng này giây sau tiếng gầm rồi mới ra đòn. */
const ROAR_REST = 0.4;
const NO_SPECIALS: readonly EnemySpecial[] = [];
/** Độ nháy trắng lúc vừa trúng đòn. Con đứng vững bị đánh liên tục, nên nháy nhẹ hơn để vẫn thấy rõ hình. */
const HIT_FLASH = { normal: 0.8, steadfast: 0.42 } as const;

/**
 * Dáng của một kiểu đòn riêng, cộng thêm vào `lift`, `roll`, `squash`, `flash` mỗi frame.
 * `t` là phần đã qua của thời gian lấy đà, 0..1.
 */
export type SpecialPose = (enemy: Enemy, special: EnemySpecial, t: number) => void;

/**
 * Một con quái trong bầy: di chuyển, nhận đòn và chết. Không sở hữu mesh; `EnemyRenderer` đọc các trường
 * hiển thị (`frameTime`, `lift`, `roll`, `squash`, `flash`, `dissolve`) và vẽ cả bầy bằng instancing. Được dùng lại qua
 * `ObjectPool`, nên `spawn` phải đặt lại mọi trường.
 */
export class Enemy implements CombatTarget, Poolable {
  poolIndex = -1;
  readonly position = new THREE.Vector3();
  id: EnemyId = 'am_hon';
  definition: EnemyDefinition = ENEMIES.am_hon;
  /** Đã vào trong sân. Từ lúc này quái bị tường giữ lại như người chơi. */
  isInside = false;

  /** Bị đồng loại phía trước chắn đến mức nào, 0..1. `SpawnSystem` tính lại mỗi frame, dùng cho bước sau. */
  crowding = 0;
  /** Nhân với tốc độ đi, không tính đòn lao. `SpawnSystem` ghi mỗi frame theo `HordeCondition` và `afflictions`. */
  pace = 1;
  /** Nhân thêm vào tốc độ chạy, đứng riêng vì `pace` bị ghi lại mỗi bước. Mưa của Tâm ma dùng. */
  haste = 1;
  /** Hiệu ứng bất lợi đang dính. */
  readonly afflictions = new Afflictions();

  /** Cạn máu thì đầy lại chứ không chết. Chỉ Phòng thử bật. */
  isUndying = false;
  /** Không tự đi và không ra đòn. Chỉ Phòng thử bật. */
  isIdle = false;
  /** Hồn nô đang bị hút: không tự đi và không gây sát thương, chỉ bị kéo (`SoulRiteSystem`). */
  isThrall = false;
  /** Đang chui dưới đất (đòn `burrow`): không trúng đòn, không chen với ai. */
  isBuried = false;
  /** Số quái đã nuốt (đòn `soulMaw`), đòn `soulRing` dùng rồi về 0. */
  swallowed = 0;

  facing: 1 | -1 = 1;
  frameTime = 0;
  /** Độ cao của bàn chân so với mặt sàn. */
  lift = 0;
  /** Độ nghiêng, radian. Dương là chúi về phía hướng mặt. */
  roll = 0;
  /** Bị ép dẹt bao nhiêu, 0..1. */
  squash = 0;
  /** Dương là nháy trắng khi trúng đòn, âm là ánh đỏ khi lấy đà ra đòn riêng. */
  flash = 0;
  /** Phần hình đã tan biến, 0..1. */
  dissolve = 0;
  /** Hình to gấp mấy lần bình thường, tính cả tinh anh và lúc nổi giận. */
  size = 1;
  /** Khác null thì con này là tinh anh: có viền sáng, thanh máu luôn hiện và rơi rương. */
  championId: ChampionId | null = null;
  /** Tinh anh cuối của trận ngắn: hạ nó là thắng, và nó không thả rương. */
  isFinale = false;
  /** Thuộc toán truy sát: Cực Cảnh không đụng tới. */
  isHunter = false;
  /** Phần sát thương con này thật sự mất; dưới 1 là con không hạ được (trận trụ đủ giờ). */
  damageShare = 1;
  /** Số đòn đã trúng. Boss không hạ được dừng ở sàn máu, nên muốn biết vừa trúng đòn thì nhìn số này. */
  hitCount = 0;
  /** Số giây thanh máu trên đầu còn hiện, 0 là ẩn. */
  healthBarTime = 0;

  /** Đòn riêng đang ở bước nào. `EnemyAttackSystem` điều khiển, xem `EnemyDefinition.specials`. */
  specialPhase: 'NONE' | 'WINDUP' | 'ACTIVE' = 'NONE';
  specialTime = 0;
  /** Hướng và gốc của đòn riêng, khoá từ lúc bắt đầu lấy đà. */
  aimX = 1;
  aimZ = 0;
  aimOriginX = 0;
  aimOriginZ = 0;
  /** Chỗ người chơi đứng lúc bắt đầu lấy đà, cho đòn đánh vào một điểm. */
  aimSpotX = 0;
  aimSpotZ = 0;
  /** Quãng lao thật sự, đã cắt ngắn nếu chạm tường. */
  aimDistance = 0;

  /** Sát thương lúc sinh ra, và hệ số riêng trong lúc tung tuyệt kỹ (`FrenzySystem` ghi). */
  private baseDamage = 1;
  frenzyDamage = 1;
  /** Tốc độ chạy của con này, đã nhân hệ số của hạng. */
  private moveSpeed = 1;
  /** Nhân vào thời gian hồi của mọi đòn riêng. Dưới 1 chỉ ở tinh anh cuối. */
  private cooldownScale = 1;

  /** Tăng sau mỗi lần `spawn`, để nơi giữ tham chiếu biết đây có còn là con cũ không. */
  life = 0;
  /** Số giai đoạn trong `EnemyDefinition.phases` đã bước vào. 0 là còn ở giai đoạn đầu. */
  phaseIndex = 0;
  /** Đếm nhịp bốc lửa, do `EnemyAuraSystem` dùng. */
  emberTime = 0;

  /** Tuyệt kỹ tối thượng đang chờ ra sau tiếng gầm. `FrenzySystem` nhận rồi xoá. */
  pendingFrenzy: EnemyFrenzy | null = null;
  /** Đang tung tuyệt kỹ: đứng tại chỗ, không bị choáng, và chỉ `FrenzySystem` cho ra đòn. */
  isFrenzied = false;

  /**
   * Đường bay và chỗ của cả thân, với con thân dài (`EnemyDefinition.isSerpent`). `SerpentBossSystem` gắn vào lúc nó ra sân và dời
   * `position` theo cái đầu; null với mọi con khác.
   */
  serpent: SerpentFlight | null = null;

  /** Số giây còn giữ dáng đáp đất. */
  private landingTime = 0;
  private finishedKind: EnemySpecial['kind'] | null = null;
  private finishedTime = 0;
  /** `size` lúc mới sinh ra. */
  private baseSize = 1;
  /** Các đòn đang có. Lúc nổi giận là bản đã tăng tốc, xem `hasten`. */
  private specials = NO_SPECIALS;
  /** Số giây còn lại của tiếng gầm lúc nổi giận. */
  private roarTime = 0;
  private pose: SpecialPose | null = null;
  /** Tốc độ của cú lao đang diễn ra, 0 là không lao. */
  private chargeSpeed = 0;
  private specialIndex = 0;
  /** Âm là đã sẵn sàng và đang chờ tới lượt. */
  private specialCooldown = 0;
  /** Số giây còn lại trước khi đòn có `recharge` được ra lại. */
  private recharge = 0;
  private hp = 0;
  private fullHp = 0;
  /** Số giây còn lại trước khi chạm đất. Chỉ boss mới rơi từ trên trời xuống. */
  private dropTime = 0;
  private dropFor = 1;
  private stunTime = 0;
  /** Số giây còn bị định thân, và cả quãng lúc bắt đầu. */
  private frozenTime = 0;
  private frozenFor = 1;
  /** Lần đứng yên này là do hệ Thủy đóng băng, không phải Định Thân Thuật. */
  private isIceHold = false;
  /** Số giây còn bị giữ chân, và còn bao lâu nữa mới giữ lại được. */
  private rootTime = 0;
  private rootRest = 0;
  private attackCooldown = 0;
  private flashTime = 0;
  /** Còn chừng này giây mới được nháy tiếp. */
  private flashWait = 0;
  private lungeTime = 0;
  /** Âm khi còn sống, ngược lại là số giây kể từ lúc chết. */
  private deathTime = -1;
  private phase = 0;
  private readonly velocity = new THREE.Vector2();
  private readonly knockback = new THREE.Vector2();
  /** Hướng lách khi bị cột chặn chính diện. */
  private detour: 1 | -1 = 1;
  /** Số giây kể từ lần cuối phải lách. */
  private sinceDetour: number = DETOUR.memory;

  get radius(): number {
    return this.definition.radius;
  }
  get isAlive(): boolean {
    return this.deathTime < 0;
  }
  /** Hiệu ứng chết đã xong, có thể trả về pool. */
  get isGone(): boolean {
    return this.deathTime >= (this.definition.flees ? FLEE_TIME : DEATH_TIME);
  }
  /** Máu còn lại và máu tối đa sau khi nhân độ khó. */
  get currentHp(): number {
    return Math.max(0, this.hp);
  }
  get maxHp(): number {
    return this.fullHp;
  }
  get isBoss(): boolean {
    return this.definition.rank === 'boss';
  }
  /** Boss hoặc tinh anh, gồm cả Thạch Ma. */
  get isMajorFoe(): boolean {
    return this.definition.rank !== 'minion' || this.championId !== null;
  }
  /** Nhân với mọi sát thương con này gây ra: lúc sinh ra, giai đoạn nổi giận và tuyệt kỹ. */
  get damageScale(): number {
    return this.baseDamage * this.frenzyDamage * (this.currentPhase?.damage ?? 1);
  }
  /** Boss đã nổi giận: đòn đang ra không gì ngắt được. */
  get isRaging(): boolean {
    return this.isBoss && this.phaseIndex > 0;
  }
  /** Xem `EnemyDefinition.isSteadfast`. */
  get isSteadfast(): boolean {
    return this.definition.isSteadfast === true;
  }
  /** Còn đang rơi từ trên trời xuống: chưa trúng đòn và chưa ra đòn. */
  get isDropping(): boolean {
    return this.dropTime > 0;
  }
  /** Phần quãng rơi đã xong, 0..1. */
  get dropProgress(): number {
    return 1 - this.dropTime / this.dropFor;
  }
  /** Đòn của người chơi chạm tới được: còn sống, và không phải đang ẩn hết dưới sàn. */
  get isTargetable(): boolean {
    return this.isAlive && !this.serpent?.isHidden && !this.isBuried;
  }
  /** Đi xuyên qua đồng loại, người chơi và cột: đang lao, hoặc đang bay. */
  get passesThrough(): boolean {
    return this.isCharging || this.serpent !== null || this.isBuried;
  }
  /** Tốc độ đi hiện tại, đã nhân mọi hệ số. */
  get travelSpeed(): number {
    return this.moveSpeed * this.pace * this.haste * this.phaseSpeed;
  }
  /** Hệ số tốc độ di chuyển của giai đoạn. `stride` bỏ qua lúc đang ra đòn, vì đường bay của rồng dùng tốc độ này cả trong đòn. */
  private get phaseSpeed(): number {
    const { currentPhase } = this;
    if (!currentPhase) return 1;
    return currentPhase.speed * (this.specialPhase === 'NONE' ? currentPhase.stride : 1);
  }
  /** Còn chừng này giây mới được ra đòn riêng tiếp. */
  get specialDelay(): number {
    return Math.max(0, this.specialCooldown);
  }
  /** Đã sẵn sàng ra đòn riêng được bao lâu, tính bằng giây. */
  get specialWait(): number {
    return Math.max(0, -this.specialCooldown);
  }
  /** Giai đoạn nổi giận đang diễn ra, undefined khi còn ở giai đoạn đầu. */
  get currentPhase(): EnemyPhase | undefined {
    return this.definition.phases?.[this.phaseIndex - 1];
  }
  /** Số giây còn lại của tiếng gầm. */
  get roarLeft(): number {
    return this.roarTime;
  }

  /** Đang gầm lúc nổi giận: đứng yên, không ra đòn và không nhận sát thương. */
  get isRoaring(): boolean {
    return this.roarTime > 0;
  }
  get specialList(): readonly EnemySpecial[] {
    return this.specials;
  }
  /** Đòn riêng sẽ dùng, hoặc đang dùng. */
  get special(): EnemySpecial | undefined {
    return this.specials[this.specialIndex];
  }
  get canAttack(): boolean {
    return this.isAlive && !this.isIdle && !this.isThrall && !this.isDropping && !this.isRoaring && !this.isFrozen && this.stunTime <= 0 && this.attackCooldown <= 0 && this.specialPhase === 'NONE';
  }
  get canUseSpecial(): boolean {
    return this.canAttack && this.isInside && this.specialCooldown <= 0 && !this.isFrenzied && !this.pendingFrenzy && !(this.isRooted && this.special?.kind === 'pounce');
  }
  get isStunned(): boolean {
    return this.stunTime > 0;
  }
  /** Đang bị giữ, do Định Thân Thuật hoặc đóng băng: đứng yên hẳn, không ra đòn và không bị đẩy lùi. */
  get isFrozen(): boolean {
    return this.frozenTime > 0;
  }
  /** Đang bị giữ vì đóng băng. Định Thân Thuật vẫn giữ đè lên được. */
  get isIced(): boolean {
    return this.isFrozen && this.isIceHold;
  }
  /** Đang bị giữ chân, xem `ROOT` trong afflictions.ts. */
  get isRooted(): boolean {
    return this.rootTime > 0;
  }
  /** Đồng loại không xô được: bị giữ yên hoặc bị giữ chân. */
  get isAnchored(): boolean {
    return this.isFrozen || this.isRooted;
  }
  /** Phần thời gian định thân còn lại, 0..1. */
  get frozenRatio(): number {
    return this.frozenTime / this.frozenFor;
  }
  /** Gần như đứng yên, nên không diễn bước chân. */
  get isStill(): boolean {
    return this.velocity.lengthSq() < 0.05;
  }
  /** Vừa đáp xuống sau cú lao hoặc cú dậm. Chỉ để chọn dáng, không ảnh hưởng luật chơi. */
  get isLanding(): boolean {
    return this.landingTime > 0;
  }
  /** Kiểu đòn vừa ra xong trọn vẹn, giữ trong `LANDING_TIME`. Chỉ để chọn dáng. */
  get finishedMove(): EnemySpecial['kind'] | null {
    return this.finishedTime > 0 ? this.finishedKind : null;
  }
  /** Đang lao tới: không chen với đồng loại và không bị người chơi đẩy ra. */
  get isCharging(): boolean {
    return this.chargeSpeed > 0;
  }

  /** Sinh ra một tinh anh từ con quái gốc. `EnemyRenderer` chọn hình theo `championId`. */
  spawnChampion(id: ChampionId, x: number, z: number, scale: Readonly<PowerScale>): void {
    const { base, size, enemy } = CHAMPIONS[id];
    this.spawn(base, x, z, scale, enemy);
    this.championId = id;
    this.size = this.baseSize = size;
  }

  /** Đánh dấu tinh anh cuối và cộng `FINALE_BOOST`. Gọi một lần, ngay sau `spawnChampion`. */
  makeFinale(): void {
    const { hp, damage, speed, cooldown } = FINALE_BOOST;
    this.isFinale = true;
    this.hp = this.fullHp = this.fullHp * hp;
    this.baseDamage *= damage;
    this.moveSpeed *= speed;
    this.cooldownScale = cooldown;
    this.specialCooldown *= cooldown;
  }

  spawn(id: EnemyId, x: number, z: number, scale: Readonly<PowerScale>, definition = ENEMIES[id]): void {
    this.id = id;
    this.definition = definition;
    this.championId = null;
    this.isFinale = this.isHunter = false;
    this.damageShare = 1;
    this.position.set(x, 0, z);
    this.isInside = this.isUndying = this.isIdle = this.isThrall = this.isBuried = false;
    this.swallowed = 0;
    this.crowding = 0;
    this.facing = x > 0 ? -1 : 1;
    this.phase = Math.random() * Math.PI * 2;
    this.frameTime = Math.random() * 4;
    this.lift = this.definition.hover;
    this.roll = this.squash = this.flash = this.dissolve = 0;
    this.hp = this.fullHp = this.definition.maxHp * scale.hp;
    this.dropTime = this.roarTime = 0;
    this.serpent = null;
    this.life++;
    this.size = this.baseSize = 1;
    this.phaseIndex = this.emberTime = 0;
    this.specials = this.definition.specials ?? NO_SPECIALS;
    this.baseDamage = scale.damage;
    this.frenzyDamage = 1;
    this.moveSpeed = this.definition.moveSpeed * scale.speed;
    this.cooldownScale = 1;
    this.pendingFrenzy = null;
    this.isFrenzied = false;
    this.pace = 1;
    this.haste = 1;
    this.afflictions.clear();
    this.rootTime = this.rootRest = 0;
    this.frozenTime = this.stunTime = this.attackCooldown = this.flashTime = this.flashWait = this.lungeTime = this.healthBarTime = 0;
    this.deathTime = -1;
    this.specialPhase = 'NONE';
    this.specialTime = this.specialIndex = this.chargeSpeed = this.landingTime = this.finishedTime = this.recharge = 0;
    // Lệch nhau ngẫu nhiên, để cả tốp không sẵn sàng cùng lúc.
    this.specialCooldown = (this.special?.cooldown ?? 0) * Math.random();
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    this.detour = Math.random() < 0.5 ? 1 : -1;
    this.sinceDetour = DETOUR.memory;
  }

  /**
   * Biến con này thành cái bóng ra đòn thay cho `source` ngay tại chỗ nó đang đứng, để một con tung được nhiều đòn cùng lúc.
   * Cái bóng không nằm trong pool: không hiện hình, không di chuyển và không trúng đòn.
   */
  echo(source: Enemy, special: EnemySpecial): void {
    const { x, z } = source.position;
    this.spawn(source.id, x, z, { hp: 1, damage: source.damageScale, speed: 1 }, source.definition);
    this.facing = source.facing;
    this.specials = [special];
  }

  /** Chọn đòn kế tiếp trong những đòn đang có. */
  selectSpecial(special: EnemySpecial): void {
    this.specialIndex = Math.max(0, this.specials.indexOf(special));
  }

  /** Bắt đầu rơi từ trên trời xuống chỗ đang đứng. Gọi ngay sau `spawn`. */
  dropIn(): void {
    this.dropTime = this.dropFor = this.definition.isSerpent ? SERPENT_MOVES.arrival.time : this.definition.ridesSword ? SWORD_RIDE.drop : DROP.time;
    // Đứng yên một nhịp sau khi chạm đất, để người chơi kịp nhìn rõ rồi mới phải né.
    this.specialCooldown = this.dropTime + (this.special?.cooldown ?? 0);
    this.isInside = true;
  }

  receiveHit(hit: IncomingHit): boolean {
    if (!this.isTargetable || this.isDropping || this.isRoaring) return false;
    this.hitCount++;
    this.hp -= hit.damage * this.damageShare;
    if (this.damageShare < 1) this.hp = Math.max(this.hp, this.fullHp * SURVIVAL.hpFloor);
    const next = this.definition.phases?.[this.phaseIndex];
    if (next && this.hp <= this.fullHp * next.hpRatio) {
      // Một đòn quá mạnh cũng không được bỏ qua giai đoạn nào.
      this.hp = this.fullHp * next.hpRatio;
      this.enterPhase(next);
    }
    if (this.isUndying && this.hp <= 0) this.hp = this.fullHp;
    if (hit.isLingering ? this.hp <= 0 : this.flashWait === 0 || this.hp <= 0) {
      this.flashTime = FLASH_TIME;
      this.flashWait = FLASH_TIME + FLASH_GAP;
    }
    // Cú choáng của đỡ hoàn hảo không gây sát thương, nên không hiện thanh máu.
    if (hit.damage > 0 && !this.isBoss) this.healthBarTime = ENEMY_HEALTH_BAR.time;
    if (hit.isLingering) {
      if (this.hp <= 0) this.vanish();
      return true;
    }
    if (!this.isSteadfast && !hit.noAffliction) this.stun(HORDE_COMBAT.stagger);
    const length = Math.hypot(hit.directionX, hit.directionZ);
    const push = hit.knockback * (1 - this.definition.knockbackResistance);
    // Đòn nhẹ, như vết cháy, không được xoá lực đẩy còn lại của đòn mạnh vừa trúng.
    if (push >= this.knockback.length()) {
      // Trùng vị trí với nguồn đòn thì không có hướng; văng về phía sau lưng.
      this.knockback.set(
        length > 0.001 ? (hit.directionX / length) * push : -this.facing * push,
        length > 0.001 ? (hit.directionZ / length) * push : 0,
      );
    }
    if (this.hp <= 0) this.vanish();
    return true;
  }

  /**
   * Làm choáng ít nhất `seconds` giây: đứng khựng và không gây sát thương. Boss đã nổi giận đang ra đòn thì bỏ qua.
   * @param isForced choáng do chính cơ chế của boss (vỡ Long Châu, kiệt sức sau đòn), luôn có tác dụng
   */
  stun(seconds: number, isForced = false): void {
    if (this.isFrenzied || (!isForced && this.isRaging && this.specialPhase !== 'NONE')) return;
    this.stunTime = Math.max(this.stunTime, seconds);
    const { special } = this;
    if (special && this.specialPhase !== 'NONE' && seconds >= special.breakStun) {
      this.endSpecial();
      // Đòn bị ngắt thì không diễn dáng thu đòn.
      this.finishedTime = 0;
    }
  }

  /**
   * Đứng yên hẳn trong `seconds` giây và bỏ đòn đang ra, kể cả con đứng vững. Con đang rơi xuống, đang gầm, đang tung
   * tuyệt kỹ, hay boss đã nổi giận đang ra đòn thì không giữ được.
   * @param isIce do hệ Thủy đóng băng, xem `isIced`. Không thay được lần giữ đang có
   * @returns false nếu không giữ được
   */
  freeze(seconds: number, isIce = false): boolean {
    if (isIce && this.isFrozen) return false;
    if (!this.isTargetable || this.isDropping || this.isRoaring || this.isFrenzied || this.pendingFrenzy || this.serpent?.isDiving) return false;
    if (this.specialPhase !== 'NONE') {
      if (this.isRaging || this.special?.kind === 'guardCrush' || this.special?.isUltimate) return false;
      this.endSpecial();
    }
    this.frozenTime = this.frozenFor = seconds;
    this.isIceHold = isIce;
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    return true;
  }

  unfreeze(): void {
    this.frozenTime = 0;
  }

  /**
   * Giữ chân trong `seconds` giây. Cú lao đang ra thì bị bỏ.
   * @returns false nếu hạng này không giữ được, hoặc vừa bị giữ xong
   */
  root(seconds: number): boolean {
    if (this.rootRest > 0 || !ROOT.ranks.includes(this.definition.rank) || this.serpent) return false;
    if (!this.isTargetable || this.isDropping || this.isRoaring) return false;
    if (this.specialPhase !== 'NONE' && this.special?.kind === 'pounce') this.endSpecial();
    this.rootTime = seconds;
    this.rootRest = seconds + ROOT.rest;
    return true;
  }

  /**
   * Bị kéo về (x, z) một quãng trong `seconds` giây. Chỉ là lực đẩy như khi trúng đòn, nên tường, cột và đồng loại vẫn cản được.
   * @param distance quãng kéo, không bao giờ quá tâm
   */
  pull(x: number, z: number, distance: number, seconds: number): void {
    if (!PULL_RANKS.includes(this.definition.rank) || this.isSteadfast || this.serpent || this.isAnchored) return;
    if (!this.isTargetable || this.isDropping || this.isRoaring) return;
    const dx = x - this.position.x;
    const dz = z - this.position.z;
    const away = Math.hypot(dx, dz);
    if (away < 0.05) return;
    // Lực giảm dần theo `KNOCKBACK_DAMPING`, nên tính ngược ra lực đầu để đi đủ quãng trong chừng ấy giây.
    const speed = (Math.min(distance, away) * KNOCKBACK_DAMPING) / (1 - Math.exp(-KNOCKBACK_DAMPING * seconds));
    this.knockback.set((dx / away) * speed, (dz / away) * speed);
  }

  /** Bị đẩy ra xa một điểm chừng `distance` đơn vị (Thiên Nghịch Châu). Boss và con đứng vững thì không xê dịch. */
  repel(x: number, z: number, distance: number): void {
    if (this.isSteadfast || this.serpent || this.isAnchored || !this.isTargetable) return;
    const dx = this.position.x - x;
    const dz = this.position.z - z;
    const away = Math.hypot(dx, dz) || 1;
    const speed = distance * KNOCKBACK_DAMPING;
    this.knockback.set((dx / away) * speed, (dz / away) * speed);
  }

  /** Bỏ lượt đòn này, để dành cho vòng sau. */
  skipSpecial(): void {
    this.specialIndex = (this.specialIndex + 1) % (this.specials.length || 1);
  }

  /** Khoá hướng, gốc và quãng lao của đòn về phía (targetX, targetZ). Đòn nhiều lần lao gọi lại giữa chừng. */
  aimAt(targetX: number, targetZ: number, limit: number, reach: number): void {
    // Người chơi nhỏ hơn nên đứng sát tường hơn được. Nhắm vào chỗ gần nhất mà quái tới được, nếu không con đang ở sát
    // tường sẽ thấy đường lao dài bằng 0.
    const dx = Math.min(limit, Math.max(-limit, targetX)) - this.position.x;
    const dz = Math.min(limit, Math.max(-limit, targetZ)) - this.position.z;
    const length = Math.hypot(dx, dz);
    this.aimX = length > 0.001 ? dx / length : this.facing;
    this.aimZ = length > 0.001 ? dz / length : 0;
    this.aimOriginX = this.position.x;
    this.aimOriginZ = this.position.z;
    this.aimSpotX = this.position.x + dx;
    this.aimSpotZ = this.position.z + dz;
    if (Math.abs(dx) > FACING_DEADZONE) this.facing = dx > 0 ? 1 : -1;
    this.aimDistance = Math.min(
      reach, distanceToEdge(this.position.x, this.aimX, limit), distanceToEdge(this.position.z, this.aimZ, limit),
    );
  }

  /**
   * Bắt đầu lấy đà. Hướng và gốc của đòn khoá từ đây.
   * @param limit đòn lao dừng lại ở cạnh này của sân, tính theo toạ độ tâm quái
   * @param reach quãng lao tối đa, 0 là đứng yên
   */
  beginSpecial(targetX: number, targetZ: number, limit: number, reach: number, pose: SpecialPose): void {
    this.aimAt(targetX, targetZ, limit, reach);
    this.pose = pose;
    this.specialPhase = 'WINDUP';
    this.specialTime = 0;
  }

  /**
   * Lấy đà xong, bắt đầu lao tới hoặc xả đạn.
   * @param chargeSpeed tốc độ lao theo hướng đã nhắm, 0 là đứng tại chỗ
   */
  launch(chargeSpeed = 0): void {
    this.chargeSpeed = chargeSpeed;
    this.specialPhase = 'ACTIVE';
    this.specialTime = 0;
  }

  /** Kết thúc hoặc ngắt đòn riêng, bắt đầu hồi và chuyển sang đòn kế. */
  endSpecial(): void {
    const ended = this.special;
    if (this.special?.kind === 'slam' || this.special?.kind === 'pounce') this.landingTime = LANDING_TIME;
    this.finishedKind = ended?.kind ?? null;
    this.finishedTime = LANDING_TIME;
    this.specialPhase = 'NONE';
    this.specialTime = this.chargeSpeed = 0;
    this.specialCooldown = (this.special?.cooldown ?? 0) * (this.currentPhase?.cooldown ?? 1) * this.cooldownScale;
    if (this.special?.recharge !== undefined) this.recharge = this.special.recharge * this.cooldownScale;
    this.specialIndex = (this.specialIndex + 1) % (this.specials.length || 1);
    if (this.recharge > 0 && this.special?.recharge) this.specialIndex = (this.specialIndex + 1) % this.specials.length;
    // Đòn chỉ ra một lần thì bỏ khỏi vòng xoay.
    if (ended?.once) {
      const next = this.special;
      this.specials = this.specials.filter((special) => special !== ended);
      this.specialIndex = Math.max(0, next ? this.specials.indexOf(next) : 0);
    }
  }

  /** Bỏ đòn đang ra và gầm lên. Đòn mới của giai đoạn này, nếu có, được dùng trước. Đòn cũ cũng nhanh lên theo giai đoạn. */
  /** Sang giai đoạn kế dù máu chưa tới ngưỡng, cho trận tính theo đồng hồ. Hết giai đoạn thì trả về false. */
  advancePhase(): boolean {
    const next = this.definition.phases?.[this.phaseIndex];
    if (!next) return false;
    this.enterPhase(next);
    return true;
  }

  private enterPhase(phase: EnemyPhase): void {
    const { roar, specials, frenzy } = phase;
    if (this.specialPhase !== 'NONE') this.endSpecial();
    this.phaseIndex++;
    // Gầm lên là hết choáng và thoát định thân, kể cả lúc đang kiệt sức sau tuyệt kỹ trước.
    this.stunTime = this.frozenTime = this.rootTime = 0;
    this.roarTime = roar;
    this.pendingFrenzy = frenzy ?? null;
    if (specials) this.specialIndex = this.specials.length;
    const { specials: first = NO_SPECIALS, phases = [] } = this.definition;
    const added = phases.slice(0, this.phaseIndex).flatMap((entered) => entered.specials ?? NO_SPECIALS);
    this.specials = [...first, ...added].map((special) => hasten(special, phase));
    this.specialCooldown = roar + ROAR_REST;
  }

  /** Hồi một phần máu tối đa (hút hồn). Giai đoạn đã vào thì không lùi lại. */
  heal(share: number): void {
    if (this.isAlive) this.hp = Math.min(this.fullHp, this.hp + this.fullHp * share);
  }

  /** Tan biến, dù còn máu hay không. */
  vanish(): void {
    if (this.isAlive) this.deathTime = this.healthBarTime = 0;
  }

  /** Vừa chạm trúng người chơi: chồm tới và bắt đầu nghỉ. */
  startAttackCooldown(): void {
    this.attackCooldown = this.definition.attackInterval;
    this.lungeTime = LUNGE_TIME;
  }

  /** Đứng tại chỗ trong cảnh boss xuất hiện: chỉ rơi xuống và cử động, đồng hồ ra đòn không chạy. */
  settle(dt: number): void {
    if (this.isDropping) this.specialCooldown -= dt;
    this.dropTime = Math.max(0, this.dropTime - dt);
    this.velocity.set(0, 0);
    this.updateVisuals(dt, 0);
  }

  /**
   * Đi thẳng tới mục tiêu. Tách bầy và va chạm với sân do `SpawnSystem` xử lý sau bước này.
   * @param reach khoảng cách tâm đến tâm mà quái dừng lại
   */
  steer(dt: number, targetX: number, targetZ: number, reach: number): void {
    if (this.isAlive && this.isFrozen) {
      // Mọi đồng hồ của con này cũng dừng theo.
      this.frozenTime = Math.max(0, this.frozenTime - dt);
      this.knockback.set(0, 0);
      return;
    }
    this.stunTime = Math.max(0, this.stunTime - dt);
    this.rootTime = Math.max(0, this.rootTime - dt);
    this.rootRest = Math.max(0, this.rootRest - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.specialCooldown -= dt;
    this.dropTime = Math.max(0, this.dropTime - dt);
    this.sinceDetour += dt;
    this.roarTime = Math.max(0, this.roarTime - dt);
    this.recharge = Math.max(0, this.recharge - dt);
    if (this.serpent) {
      this.velocity.set(0, 0);
      this.knockback.set(0, 0);
      return;
    }
    const dx = targetX - this.position.x;
    const dz = targetZ - this.position.z;
    const distance = Math.hypot(dx, dz);
    const canMove = this.isAlive && !this.isIdle && !this.isThrall && !this.isDropping && !this.isRoaring && !this.isRooted && this.stunTime <= 0 && this.specialPhase === 'NONE' && !this.isFrenzied;
    if (this.isAlive && this.isCharging) {
      this.velocity.set(this.aimX * this.chargeSpeed, this.aimZ * this.chargeSpeed);
      this.position.x += this.velocity.x * dt;
      this.position.z += this.velocity.y * dt;
      this.knockback.set(0, 0);
      return;
    }

    let speed = 0;
    if (canMove && distance > reach) {
      speed = this.moveSpeed * this.pace * this.haste * (this.isInside ? 1 : HORDE.approachBoost);
      speed *= this.phaseSpeed;
      speed *= 1 - HORDE.queueSlowdown * this.crowding;
    }
    const response = 1 - Math.exp(-STEER_RESPONSE * dt);
    const scale = distance > 0.001 ? speed / distance : 0;
    this.velocity.x += (dx * scale - this.velocity.x) * response;
    this.velocity.y += (dz * scale - this.velocity.y) * response;
    if (!canMove) this.velocity.set(0, 0);
    if (this.isRooted) this.knockback.set(0, 0);
    this.position.x += (this.velocity.x + this.knockback.x) * dt;
    this.position.z += (this.velocity.y + this.knockback.y) * dt;
    this.knockback.multiplyScalar(Math.exp(-KNOCKBACK_DAMPING * dt));
    if (canMove && Math.abs(dx) > FACING_DEADZONE) this.facing = dx > 0 ? 1 : -1;
  }

  /**
   * Lách dọc theo mặt vật cản vừa đẩy quái ra, để không kẹt sau cột hoặc nhà.
   * @param normalX,normalZ vector đẩy ra khỏi vật cản, độ dài bất kỳ
   */
  slideAlong(dt: number, normalX: number, normalZ: number): void {
    const length = Math.hypot(normalX, normalZ);
    if (length < 1e-5 || this.isAnchored || this.stunTime > 0 || this.specialPhase !== 'NONE') return;
    const tangentX = -normalZ / length;
    const tangentZ = normalX / length;
    const along = tangentX * this.velocity.x + tangentZ * this.velocity.y;
    // Đang trượt rõ về một phía thì giữ phía đó; đâm thẳng vào cột thì theo hướng lách đã chọn.
    const speed = this.moveSpeed * this.pace * this.haste * (this.isInside ? 1 : HORDE.approachBoost);
    const threshold = this.isInside ? 0.3 : this.sinceDetour < DETOUR.memory ? DETOUR.change : DETOUR.choose;
    if (Math.abs(along) > speed * threshold) this.detour = along > 0 ? 1 : -1;
    this.sinceDetour = 0;
    const step = speed * dt * this.detour;
    this.position.x += tangentX * step;
    this.position.z += tangentZ * step;
  }

  /** Lấy đà thì ửng đỏ dần. Phần dáng riêng của từng kiểu đòn nằm ở `pose`. */
  private poseSpecial(special: EnemySpecial): void {
    const t = Math.min(1, this.specialTime / special.windup);
    if (this.specialPhase === 'WINDUP') {
      if (this.isSteadfast) this.flash = -0.1 - 0.25 * t;
      else if (this.flash === 0) this.flash = -0.25 - 0.35 * t;
    }
    this.pose?.(this, special, t);
  }

  /** To dần lên trong lúc gầm, và giữ ánh đỏ cho tới chết. */
  private posePhase({ growth, glow }: EnemyPhase, dt: number): void {
    this.size += (this.baseSize * (1 + growth) - this.size) * (1 - Math.exp(-5 * dt));
    if (this.flash === 0) this.flash = -glow;
    if (!this.isRoaring) return;
    const tremble = Math.sin(this.roarTime * 45);
    this.flash = -0.45 - 0.2 * tremble;
    this.roll = -0.1 + tremble * 0.025;
    this.squash = -0.1;
  }

  /** Vươn người và rung lên trong lúc tung tuyệt kỹ. */
  private poseFrenzy(): void {
    this.flash = -0.45;
    this.squash = -0.1;
    this.roll = Math.sin(this.phase * 14) * 0.03;
  }

  /** @param ground độ cao quái phải nhấc chân lên, ví dụ khi nhảy qua tường */
  updateVisuals(dt: number, ground: number): void {
    const isHeld = this.isAlive && this.isFrozen;
    const { hover, animationFps } = this.definition;
    const pace = Math.min(1.6, this.velocity.length() / this.moveSpeed);
    this.frameTime += dt * animationFps * (this.isAlive && !isHeld ? 0.35 + 0.65 * pace : 0);
    if (!isHeld) this.phase += dt * 3;
    if (!isHeld) this.landingTime = Math.max(0, this.landingTime - dt);
    if (!isHeld) this.finishedTime = Math.max(0, this.finishedTime - dt);
    this.flashTime = Math.max(0, this.flashTime - dt);
    this.flashWait = Math.max(0, this.flashWait - dt);
    this.lungeTime = Math.max(0, this.lungeTime - dt);
    this.healthBarTime = Math.max(0, this.healthBarTime - dt);

    const lunge = Math.sin((this.lungeTime / LUNGE_TIME) * Math.PI);
    const flash = this.flashTime / FLASH_TIME;
    const recoil = this.isSteadfast || isHeld ? 0 : flash;
    this.lift = ground + (hover > 0 ? hover + Math.sin(this.phase) * 0.07 : 0) + lunge * 0.12;
    this.roll = lunge * 0.35 - recoil * 0.22;
    this.squash = recoil * 0.18;
    this.flash = flash * HIT_FLASH[this.isSteadfast ? 'steadfast' : 'normal'];
    // Bình phương để rơi càng lúc càng nhanh.
    // Đạp kiếm thì lướt xuống nhanh rồi hãm dần.
    if (this.isDropping) this.lift += DROP.height * (this.definition.ridesSword ? (1 - this.dropProgress) ** 2 : 1 - this.dropProgress ** 2);
    const { special, currentPhase } = this;
    if (currentPhase) this.posePhase(currentPhase, dt);
    if (this.isAlive && special && this.specialPhase !== 'NONE') this.poseSpecial(special);
    else if (this.isAlive && this.isFrenzied) this.poseFrenzy();
    if (!this.isAlive) {
      this.deathTime += dt;
      const { flees, ridesSword } = this.definition;
      const t = Math.min(1, this.deathTime / (flees ? FLEE_TIME : DEATH_TIME));
      // Bỏ chạy thì nhún rồi vọt lên cao và chỉ mờ đi ở cuối.
      this.dissolve = flees ? t ** 4 : t;
      if (flees && ridesSword) {
        this.lift += 0.3 + t * 2;
        this.position.z -= SWORD_RIDE.flee * t * dt;
      } else {
        this.lift += flees ? t * t * 7 : t * 0.35;
        this.squash = flees ? -Math.sin(t * Math.PI) * 0.25 : -t * 0.2; // Kéo dài lên khi tan thành khói.
      }
    }
  }
}

/** Pool đã kín thì cho một con quái thường tan biến, để boss hoặc tinh anh có chỗ. Phải chờ nó tan xong rồi thử lại. */
export function makeRoom({ active }: ObjectPool<Enemy>): void {
  if (active.every((enemy) => enemy.isAlive)) active.find((enemy) => !enemy.isBoss && !enemy.championId)?.vanish();
}

/** Bản nhanh hơn của một đòn, theo `tempo` và `flight` của giai đoạn. Không đổi số đạn, tầm hay sát thương. */
function hasten(special: EnemySpecial, { tempo, flight }: EnemyPhase): EnemySpecial {
  const windup = special.windup / tempo;
  switch (special.kind) {
    // Chiêu mượn của người chơi giữ nguyên nhịp: vùng của chúng rộng, nhanh hơn nữa thì đi bộ không kịp ra.
    case 'mimic':
      return special;
    case 'pounce':
      return { ...special, windup, speed: special.speed * flight };
    case 'bolt':
      return { ...special, windup, speed: special.speed * flight };
    case 'nova':
      return { ...special, windup, speed: special.speed * flight, volleyGap: special.volleyGap / tempo };
    case 'barrage':
    case 'thunder':
      return {
        ...special, windup, interval: special.interval / tempo, fuse: Math.max(Math.min(special.fuse, MIN_FUSE), special.fuse / tempo),
      };
    case 'slam':
    case 'sevenStar':
    case 'greatSword':
    case 'burst':
    case 'pool':
    case 'blink':
    case 'coil':
    case 'tailSweep':
    case 'dive':
    case 'guardCrush':
    case 'orbLink':
    case 'skyFall':
    case 'boneWhip':
    case 'soulFlags':
    case 'soulDrain':
    case 'soulMaw':
    case 'soulRing':
    case 'burrow':
    case 'soulHook':
    case 'skyDevour':
    case 'soulBeam':
    case 'stoneSpikes':
    case 'ghostPalm':
    case 'bannerSweep':
    case 'worldMaw':
    case 'soulBanner':
    case 'talismans':
    case 'swoop':
    case 'spikes':
      return { ...special, windup };
  }
}

/** Đi theo `direction` thì còn bao xa tới cạnh sân `limit`, trên một trục. */
function distanceToEdge(from: number, direction: number, limit: number): number {
  return Math.abs(direction) < 1e-4 ? Infinity : Math.max(0, (limit * Math.sign(direction) - from) / direction);
}
