/**
 * @file Bộ điều khiển nhân vật: di chuyển, lướt né, đòn chém, chiêu, đỡ đòn, linh lực, dính độc và cửa nhận sát thương duy nhất (`receiveHit`).
 * Điều khiển `CharacterAnimator` và rig; nhận ý định từ `InputManager`, chỉ số từ `StatSheet`, và bị `CombatSystem` gọi khi trúng đòn.
 * `perks` giữ luật riêng mà thẻ Cơ Duyên đổi được (giá lướt, giảm sát thương lúc máu thấp, sát thương thêm lên tinh anh và của phản ứng hệ, giá máu để tung chiêu chưa hồi).
 * `revive` cho sống lại khi Thiên Nghịch Châu quay ngược thời gian; thẻ Bất Diệt đứng dậy ngay tại chỗ qua `onLethal`.
 */
import { NO_BODY_PERKS, type BodyPerks } from '../systems/BodyTree';
import * as THREE from 'three';
import {
  ANIMATION_TIMING,
  CHARACTER_PRESETS,
  DASH,
  DEBUG_HIT,
  GUARD,
  HP_REGEN,
  type CharacterPreset,
  type CharacterState,
  type CharacterSubState,
  type PresetId,
  type TriggerAction,
} from '../../data/characterConfig';
import { HORDE_COMBAT } from '../../data/enemies';
import type { DamageElement } from '../../data/elements';
import { BAGUA_STRIKE } from '../../data/baguaStrike';
import { DRAGON_PALM } from '../../data/dragonPalm';
import { SWORD_STRIKE } from '../../data/swordStrike';
import { FREEZE_SPELL } from '../../data/freezeSpell';
import { RAIN_SPELL } from '../../data/rainSpell';
import { SKIN_Q, SOUL_BANNER } from '../../data/skinSkills';
import { REVIVE_GUARD } from '../../data/upgrades';
import { HEAL_BONUS_CAP } from '../../data/stats';
import { isAimedSpell, isSpell, SPELL_IDS, SPELLS, spellTime, type SpellDefinition, SPOT_FORWARD, SPOT_MARGIN, type SpellId } from '../../data/spells';
import { PLAYER_POISON } from '../../data/afflictions';
import { SPECIAL_SKILL_IDS, type AimedSpecialId, type SpecialSkillId } from '../../data/skills';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { CharacterIntent } from '../core/InputManager';
import { fillRecord } from '../core/records';
import { DamageOverTime } from '../entities/DamageOverTime';
import { CharacterAnimator, type CastKind } from './CharacterAnimator';
import { ModularCharacterRig } from './ModularCharacterRig';

/** Va chạm với thế giới, dùng cho mọi thứ biết đi. `ArenaBuilder` triển khai interface này. */
export interface CollisionWorld {
  /** Đẩy một hình tròn ra khỏi vật cản, sửa trực tiếp trên `position`. */
  resolveCircle(position: THREE.Vector3, radius: number): void;
  /** Nửa bề ngang của phần sân đi lại được. Nhỏ lại khi rào của boss khép. */
  readonly halfSize: number;
}

export interface IncomingHit {
  damage: number;
  /** Hướng nạn nhân bị đẩy trên mặt sàn. Bên nhận tự chuẩn hoá. */
  directionX: number;
  directionZ: number;
  knockback: number;
  /** Sát thương đã chốt, như phần trăm máu: không nhân thêm khi quái đang nhận thêm sát thương. */
  isFixed?: boolean;
  /** Đòn nhẹ lặp theo nhịp, như vùng cháy trên sàn: không để lại hiệu ứng bất lợi dù nguồn của nó mang hệ, và không làm quái khựng. */
  noAffliction?: boolean;
  /** Hệ của riêng đòn này, thay cho hệ suy từ nguồn. Dùng cho nguồn mang nhiều hệ như Ngũ Hành Đại Trận. */
  element?: DamageElement;
  /** Sát thương dư âm, như máu mất dần vì cháy: không khựng, không nháy, không hiện số, và cũng không để lại hiệu ứng. */
  isLingering?: boolean;
  /**
   * Đòn không né được: bất tử nhờ lướt hay dịch chuyển cũng trúng, chỉ đỡ hoàn hảo mới thoát. Không thì cạn linh lực và choáng chừng
   * này giây; đỡ thường thì không mất máu.
   */
  crush?: number;
  /** Đòn `crush` vẫn gây máu dù đang đỡ thường. */
  pierces?: boolean;
  /** Đỡ không chặn được, như vũng dưới chân: chỉ đi khỏi hoặc lướt mới thoát. Trận đang dựng vẫn giữ nguyên, không tốn linh lực. */
  isUnblockable?: boolean;
  /** Trúng mà không đỡ thì bị giữ chân chừng này giây: không đi và không lướt được, vẫn chém và đỡ được. */
  root?: number;
  /** Trúng mà không đỡ thì đi chậm chừng này giây, xem `HORDE_COMBAT.slowFactor`. */
  slow?: number;
  /** Người chơi trúng mà không đỡ thì dính độc, xem `PLAYER_POISON`. */
  poisons?: boolean;
  /** Đòn của boss hoặc tinh anh: bớt theo `bossReduce`. */
  isFromMajor?: boolean;
}

/** Luật riêng mà thẻ Cơ Duyên đổi được trong một ván. `BoonSystem` ghi, `resetPerks` đưa về gốc. */
export interface PlayerPerks {
  /** Linh lực của một cú lướt ngắn. */
  dashCost: number;
  /** Máu dưới phần này của máu tối đa thì nhận ít hơn `lowHpReduction` sát thương. 0 là không có. */
  lowHpBelow: number;
  lowHpReduction: number;
  /** Phần sát thương cộng thêm lên tinh anh và boss. */
  eliteBane: number;
  /** Phần sát thương cộng thêm của phản ứng giữa hai hệ. */
  resonance: number;
  /** Phần máu tối đa phải trả để tung chiêu chưa hồi. 0 là không được. */
  bloodCost: number;
}

const BASE_PERKS: Readonly<PlayerPerks> = { dashCost: DASH.cost, lowHpBelow: 0, lowHpReduction: 0, eliteBane: 0, resonance: 0, bloodCost: 0 };

/** `PERFECT_BLOCK` là đỡ đúng lúc vừa dựng trận; animation vẫn là BLOCK_IMPACT. `CRUSHED` là trúng đòn có `crush` mà không đỡ hoàn hảo. */
export type HitResult = 'HIT' | 'CRUSHED' | 'BLOCK_IMPACT' | 'PERFECT_BLOCK' | 'IGNORED';

/** Hệ số lấy từ `StatSheet`. Bên ngoài giữ object này và gọi `refreshModifiers` sau khi đổi. */
export interface CharacterModifiers {
  readonly moveSpeed: number;
  readonly maxHp: number;
  readonly cooldown: number;
  readonly regen: number;
  /** Phần sát thương của boss và tinh anh được bớt, 0..1. */
  readonly bossReduce: number;
  /** Phần máu hồi được thêm, chưa trừ `healCut` của ải và chưa cắt trần. */
  readonly healing: number;
  /** Tốc độ hồi linh lực. */
  readonly spirit: number;
  /** Nhân vào linh lực tối đa. */
  readonly maxSpirit: number;
  /** Tỉ lệ bỏ qua cả đòn, 0..1. */
  readonly dodge: number;
  /** Sát thương nhận vào chỉ còn 1 / (1 + chỉ số). */
  readonly finalReduce: number;
}

/** Vừa dính độc, vừa mất máu một nhịp, hoặc vừa hết độc. */
export type PoisonEvent = 'start' | 'tick' | 'end';

/** Các phản ứng phía game. Engine nối chúng với VFX, âm thanh, camera và UI. */
export interface CharacterHooks {
  /** Nhát chém vừa tới lúc trúng đòn, theo hướng đã chuẩn hoá trên mặt sàn. */
  onAttack(step: 0 | 1, aimX: number, aimZ: number): void;
  /** Vừa bắt đầu vận một chiêu. */
  onCast(kind: CastKind): void;
  onSlam(aimX: number, aimZ: number): void;
  /** Nhất Kiếm Trảm và Giáng Long Chưởng vừa tung ra, theo hướng đã chuẩn hoá trên mặt sàn. */
  onSwordStrike(aimX: number, aimZ: number): void;
  onDragonPalm(aimX: number, aimZ: number): void;
  /** Bát Hoang Lục Hợp đã vận xong: bên ngoài dời nhân vật bằng `blinkTo`, rồi gọi `finishBagua`. */
  onBaguaStart(): void;
  /** Vừa nện xuống tâm trận bát quái. */
  onBaguaBlast(): void;
  /** Định Thân Thuật vừa tung ra. */
  onFreeze(): void;
  /** Hoán Vũ vừa tung ra. */
  onRain(): void;
  /** Một chiêu trong `SPELLS` vừa tung ra, theo hướng đã chuẩn hoá. Chiêu nổ quanh người thì bỏ qua hướng. */
  onSpell(id: SpellId, aimX: number, aimZ: number): void;
  /** Vừa bắt đầu lướt. */
  onDash(): void;
  onFootstep(foot: -1 | 1): void;
  onStateChange(state: CharacterState, subState: CharacterSubState, previous: CharacterState): void;
  onComboChange(count: number): void;
  onHpChange(hp: number, maxHp: number): void;
  /** `damage` là sát thương thật sau khi trừ phần đỡ được. */
  onHit(result: Exclude<HitResult, 'IGNORED'>, hit: IncomingHit, damage: number): void;
  onPoison(event: PoisonEvent): void;
  /** Vừa né được cả một đòn. */
  onDodge(): void;
  /** Linh lực vừa cạn, trận hộ thân vỡ. */
  onGuardBreak(): void;
  /** Vừa cạn máu. Từ đây không nhận sát thương và không hồi máu nữa, cho tới khi `setPreset`. */
  onDeath(): void;
  /** Sắp gục: trả về phần máu tối đa để đứng dậy (thẻ Bất Diệt), 0 thì chết. */
  onLethal(): number;
  /** False khi có thẻ chặn mọi nguồn hồi máu (Phệ Linh). */
  canHeal(): boolean;
  /** Phần Tăng hồi máu bị ải đang chơi trừ đi. */
  healCut(): number;
}

/** Động tác của từng kỹ năng đặc biệt. */
const CAST_KINDS: Readonly<Record<SpecialSkillId, CastKind>> = {
  slam: 'slam', sword: 'sword', dragon: 'palm', bagua: 'bagua', freeze: 'freeze', rain: 'rain', fireSnake: 'fireSnake', iceSpikes: 'iceSpikes',
  vines: 'vines', mountainSeal: 'mountainSeal', soulSeal: 'soulSeal',
};

const AIMED_IDS: readonly AimedSpecialId[] = ['sword', 'dragon', ...SPELL_IDS.filter(isAimedSpell)];
const isAimed = (id: SpecialSkillId): id is AimedSpecialId => (AIMED_IDS as readonly SpecialSkillId[]).includes(id);

/** Thời gian nút MOVE và BLOCK của inspector giữ trạng thái, tính bằng giây. */
const FORCED_MOVE_TIME = 1.2;
const FORCED_BLOCK_TIME = 1.2;
const KNOCKBACK_DAMPING = 9;
/** Quãng lướt được chia thành các bước không dài hơn mức này, để không xuyên qua cột. */
const DASH_STEP = 0.2;
/** Input ngang phải vượt mức này mới đổi hướng mặt, để đi gần thẳng lên xuống không bị lật qua lật lại. */
const FACING_DEADZONE = 0.2;
/** Mức nhỏ hơn dùng đúng lúc ra đòn hoặc tung chiêu, vì khi đó hướng ngang là chủ ý ngắm. */
const AIM_DEADZONE = 0.05;

/**
 * Biến ý định thành chuyển động, chiến đấu và animation cho một nhân vật. Bất kỳ
 * {@link CharacterIntent} nào cũng điều khiển được, nên người chơi và AI sau này dùng chung lớp này.
 */
export class CharacterController {
  readonly rig: ModularCharacterRig;
  readonly animator: CharacterAnimator;
  /** Vị trí trên sàn. Chính là vector của `rig.root.position`, không phải bản sao. */
  readonly position: THREE.Vector3;
  /** Chế độ thử: cạn máu thì đầy lại chứ không chết. */
  isImmortal = false;
  /** Đang có lớp cương khí chặn đòn kế tiếp (thẻ Hộ Thể Cương Khí). `BoonAttacks` tụ và vẽ. */
  aegis = false;

  private config: CharacterPreset;
  private hp: number;
  /** Máu khiên còn lại (mốc 4 món Thương Hải). `SetBonusSystem` đặt và xoá. */
  ward = 0;
  /** HP tối đa ở lần `refreshModifiers` trước, để biết vừa tăng bao nhiêu. */
  private lastMaxHp: number;
  /** Phần máu tự hồi chưa đủ 1, để máu chỉ đổi theo từng điểm chứ không theo từng frame. */
  private regenerated = 0;
  private readonly poison = new DamageOverTime();
  private readonly poisonHit: IncomingHit = { damage: 0, directionX: 0, directionZ: 0, knockback: 0, isLingering: true };
  private invulnerable = 0;
  /** Thiên Nghịch Châu vừa quay ngược: chừng này giây nữa không nhận gì cả, kể cả đòn `crush` và sát thương theo nhịp. */
  private rewindGuard = 0;
  /** Chiêu đang che chở: bớt chừng này phần sát thương nhận vào, trong chừng này giây nữa. */
  private wardRatio = 0;
  private wardTime = 0;
  private attackBuffer = 0;
  /** Lần nhấn phím chiêu còn được nhớ trong chừng này giây. */
  private readonly castBuffers: Record<SpecialSkillId, number> = fillRecord(SPECIAL_SKILL_IDS, 0);
  /** Số giây còn lại trước khi tung được từng chiêu lần nữa, và cả quãng hồi của lần tung gần nhất. */
  private readonly rests: Record<SpecialSkillId, number> = fillRecord(SPECIAL_SKILL_IDS, 0);
  private readonly fullRests: Record<SpecialSkillId, number> = fillRecord(SPECIAL_SKILL_IDS, 1);
  /** Đang dịch chuyển quanh trận bát quái. Không nhận sát thương cho tới `finishBagua`. */
  private isBlinking = false;
  readonly perks: PlayerPerks = { ...BASE_PERKS };
  /** Luật riêng do thân thể Thể Tu. `RunFlow` đặt; khác `perks` là không bị xoá khi vào ván mới. */
  body: Readonly<BodyPerks> = NO_BODY_PERKS;
  private dashBuffer = 0;
  /** Số giây còn lại của cú lướt đang diễn ra. */
  private dashTime = 0;
  /** Số giây còn bị giữ chân. */
  private rootTime = 0;
  /** Số giây còn bị khoá chân, xem `pin`. */
  private pinTime = 0;
  /** Số giây còn bị đi chậm. */
  private slowTime = 0;
  private dashRest = 0;
  /** Số giây cú lướt còn kéo dài thêm được nếu vẫn giữ phím. */
  private dashStretch = 0;
  private readonly dashDirection = new THREE.Vector2();
  /** Hướng ngắm của `resolveAim` gần nhất, đã chuẩn hoá. */
  private readonly aim = new THREE.Vector2(1, 0);
  /** Chỗ ngắm trên sàn (x, z) của chiêu đánh vào một điểm, tính cùng lúc với `aim`. */
  private readonly spot = new THREE.Vector2();
  /** Hướng của nhát chém đang diễn ra, chốt lúc bắt đầu vung. */
  private readonly attackAim = new THREE.Vector2(1, 0);
  /** Linh lực tối đa: gốc `GUARD.max`, tu luyện cộng thêm. */
  private spiritCap: number = GUARD.max;
  /** Linh lực tối đa chưa nhân chỉ số `maxSpirit`: của cảnh giới và đan dược. */
  private spiritBase: number = GUARD.max;
  private spirit: number = GUARD.max;
  private isBroken = false;
  /** Số giây kể từ lúc dựng trận. Infinity khi lần dựng này không được tính đỡ hoàn hảo. */
  private blockAge = Infinity;
  /** Số giây kể từ lúc hạ trận. */
  private restTime = Infinity;
  /** Số giây linh lực còn ngừng hồi vì vừa lướt. */
  private spiritPause = 0;
  private forcedMove = 0;
  private forcedBlock = 0;
  private readonly velocity = new THREE.Vector2();
  private readonly knockback = new THREE.Vector2();

  constructor(
    assets: AssetRegistry,
    preset: PresetId,
    private readonly intent: CharacterIntent,
    private readonly world: CollisionWorld,
    private readonly hooks: CharacterHooks,
    private readonly modifiers: CharacterModifiers,
    /** False thì bấm phím của kỹ năng đặc biệt đó không có tác dụng. */
    private readonly canUse: (id: SpecialSkillId) => boolean,
  ) {
    this.config = CHARACTER_PRESETS[preset];
    this.hp = this.lastMaxHp = this.maxHp;
    this.rig = new ModularCharacterRig(assets, preset);
    this.position = this.rig.root.position;
    this.animator = new CharacterAnimator({
      onHitFrame: (step) => hooks.onAttack(step, this.attackAim.x, this.attackAim.y),
      onCastHold: () => {
        this.startRest('bagua', BAGUA_STRIKE.cooldown);
        this.isBlinking = true;
        this.velocity.set(0, 0);
        this.knockback.set(0, 0);
        hooks.onBaguaStart();
      },
      onSkillRelease: (kind) => {
        switch (kind) {
          case 'slam':
            this.startRest('slam', this.config.weapon.slam.cooldown);
            // Cắm phiên và phóng kiếm có hướng; hướng chốt đúng lúc tung.
            if (SKIN_Q[this.config.id] !== 'fist') this.takeSkinAim();
            hooks.onSlam(this.aim.x, this.aim.y);
            break;
          case 'sword':
            this.releaseAimed('sword', SWORD_STRIKE.cooldown);
            hooks.onSwordStrike(this.aim.x, this.aim.y);
            break;
          case 'palm':
            this.releaseAimed('dragon', DRAGON_PALM.cooldown);
            hooks.onDragonPalm(this.aim.x, this.aim.y);
            break;
          case 'bagua':
            hooks.onBaguaBlast();
            break;
          case 'freeze':
            this.startRest('freeze', FREEZE_SPELL.cooldown);
            hooks.onFreeze();
            break;
          case 'rain':
            // Hồi chiêu chỉ bắt đầu khi mưa tạnh, và tu vi không rút ngắn cơn mưa.
            this.startRest('rain', RAIN_SPELL.cooldown, RAIN_SPELL.duration);
            hooks.onRain();
            break;
          default:
            if (isAimedSpell(kind)) this.releaseAimed(kind, SPELLS[kind].cooldown);
            else this.startRest(kind, SPELLS[kind].cooldown);
            this.raiseWard(SPELLS[kind]);
            hooks.onSpell(kind, this.aim.x, this.aim.y);
        }
      },
      onFootstep: (foot) => hooks.onFootstep(foot),
      onStateChange: (state, sub, previous) => {
        if (state !== 'CAST_SKILL') this.isBlinking = false;
        if (state === 'BLOCK' && previous !== 'BLOCK') this.blockAge = this.restTime >= GUARD.perfectRearm ? 0 : Infinity;
        else if (previous === 'BLOCK' && state !== 'BLOCK') this.restTime = 0;
        hooks.onStateChange(state, sub, previous);
      },
      onComboChange: (count) => hooks.onComboChange(count),
    });
  }

  get preset(): CharacterPreset {
    return this.config;
  }
  get facing(): 1 | -1 {
    return this.rig.facing;
  }
  get currentHp(): number {
    return this.hp;
  }
  get isDead(): boolean {
    return this.hp <= 0;
  }
  get maxHp(): number {
    return Math.round(this.config.maxHp * this.modifiers.maxHp);
  }
  /** Tốc độ di chuyển tối đa sau khi tính tu vi. */
  private get topSpeed(): number {
    return this.config.moveSpeed * this.modifiers.moveSpeed;
  }

  /** Màu của chiêu đang vận. */
  get castColor(): number {
    const { castKind } = this.animator;
    switch (castKind) {
      case 'sword':
        return SWORD_STRIKE.color;
      case 'palm':
        return DRAGON_PALM.color;
      case 'bagua':
        return BAGUA_STRIKE.color;
      case 'slam':
        return this.config.weapon.slam.color;
      case 'freeze':
        return FREEZE_SPELL.color;
      case 'rain':
        return RAIN_SPELL.color;
      default:
        return SPELLS[castKind].color;
    }
  }

  /** Hồi chiêu của một kỹ năng đặc biệt: số giây còn lại, 0 là sẵn sàng. */
  cooldownOf(id: SpecialSkillId): number {
    return this.rests[id];
  }
  /** Phần hồi chiêu còn lại, 0..1. */
  cooldownRatioOf(id: SpecialSkillId): number {
    return this.rests[id] / this.fullRests[id];
  }
  /** Đang thi triển Bát Hoang Lục Hợp, từ lúc vận chiêu tới lúc đứng dậy. */
  get isCastingBagua(): boolean {
    return this.animator.state === 'CAST_SKILL' && this.animator.castKind === 'bagua';
  }
  /** Đang tung chiêu đặc biệt: trúng đòn vẫn mất máu nhưng không khựng và không bị đẩy lùi. */
  private get isUnstoppable(): boolean {
    return this.isRampaging || (this.animator.state === 'CAST_SKILL' && this.animator.castKind !== 'slam');
  }

  /** Hồi xong mọi chiêu đặc biệt. */
  resetSpecials(): void {
    for (const id of SPECIAL_SKILL_IDS) this.rests[id] = 0;
  }
  /** Vận tốc đang chạy trên mặt sàn, đơn vị mỗi giây. */
  get heading(): Readonly<THREE.Vector2> {
    return this.velocity;
  }
  /** Đang choáng vì một đòn có `crush`. */
  get isStunned(): boolean {
    return this.animator.isStaggered;
  }
  /** Số giây còn lại trước khi lướt được lần nữa. */
  get dashCooldown(): number {
    return this.dashRest;
  }
  get isDashing(): boolean {
    return this.dashTime > 0;
  }

  /** Tốc độ nhát chém, Cực Cảnh đẩy lên trên 1. */
  haste = 1;
  /** Đang Cực Cảnh: trúng đòn vẫn mất máu nhưng không khựng và không bị đẩy lùi. */
  isRampaging = false;
  private hasDodged = false;

  /** Đúng ở lần gọi đầu trong một lần lướt, để một đòn kéo dài không tính né nhiều lần. */
  claimDodge(): boolean {
    if (this.hasDodged) return false;
    this.hasDodged = true;
    return true;
  }
  /** Đang bị Bát Hoang Lục Hợp dời qua các góc của trận. */
  get isTeleporting(): boolean {
    return this.isBlinking;
  }
  /** Hướng chiêu này sẽ bay nếu tung ra lúc này. Null khi không vận chiêu đó. */
  aimOf(id: AimedSpecialId): Readonly<THREE.Vector2> | null {
    return this.isAiming(id) ? this.aim : null;
  }
  /** Chỗ trên sàn mà chiêu đánh vào một điểm đang ngắm, hoặc vừa chốt lúc tung ra. */
  get aimSpot(): Readonly<THREE.Vector2> {
    return this.spot;
  }
  private isAiming(id: AimedSpecialId): boolean {
    return this.animator.castKind === CAST_KINDS[id] && this.animator.channel > 0;
  }
  /** Linh lực còn lại, 0..1. */
  get guardRatio(): number {
    return this.spirit / this.spiritCap;
  }
  get maxSpirit(): number {
    return this.spiritCap;
  }
  get baseMaxSpirit(): number {
    return this.spiritBase;
  }
  /** Đổi mức gốc của linh lực tối đa, giữ nguyên phần trăm đang còn. Giá lướt và đỡ là điểm cố định; hồi và ngưỡng dựng lại trận tính theo phần trăm. */
  setMaxSpirit(value: number): void {
    this.spiritBase = value;
    this.applySpiritCap();
  }

  private applySpiritCap(): void {
    const cap = this.spiritBase * this.modifiers.maxSpirit;
    this.spirit *= cap / this.spiritCap;
    this.spiritCap = cap;
  }
  /** Trận đã vỡ và chưa dựng lại được. */
  get isGuardBroken(): boolean {
    return this.isBroken;
  }

  /** Đổi ngoại hình và chỉ số. Hồi đầy HP, linh lực và chiêu, bỏ mọi đà đang có, rồi về IDLE. */
  setPreset(preset: PresetId): void {
    this.config = CHARACTER_PRESETS[preset];
    this.rig.setPreset(preset);
    this.clearForced();
    this.animator.reset();
    this.refreshSpecials();
    this.dashRest = this.dashTime = this.dashStretch = this.spiritPause = 0;
    this.invulnerable = this.rewindGuard = this.wardTime = this.rootTime = this.pinTime = this.slowTime = 0;
    this.isBlinking = false;
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    this.refillGuard();
    this.curePoison();
    this.regenerated = 0;
    this.lastMaxHp = this.maxHp;
    this.setHp(this.maxHp);
  }

  /** Mọi kỹ năng đặc biệt hồi xong ngay. */
  refreshSpecials(): void {
    for (const id of SPECIAL_SKILL_IDS) this.rests[id] = 0;
  }

  /** Gọi sau khi đổi một nguồn chỉ số. HP tối đa tăng bao nhiêu thì hồi bấy nhiêu. */
  refreshModifiers(): void {
    this.applySpiritCap();
    const gained = this.maxHp - this.lastMaxHp;
    this.lastMaxHp = this.maxHp;
    this.setHp(Math.min(this.maxHp, this.hp + Math.max(0, gained)));
  }

  /**
   * @param ratio phần HP tối đa được hồi, 0..1
   * @param isPickup máu từ vật phẩm nhặt trên sân, không bị Phệ Linh chặn
   * @returns số HP thật sự hồi được, 0 khi máu đang đầy
   */
  heal(ratio: number, isPickup = false): number {
    if (this.isDead || (!isPickup && !this.hooks.canHeal())) return 0;
    const bonus = Math.max(-1, Math.min(HEAL_BONUS_CAP, this.modifiers.healing - this.hooks.healCut()));
    const gained = Math.min(this.maxHp - this.hp, this.maxHp * ratio * (1 + bonus));
    if (gained > 0) this.setHp(this.hp + gained);
    return gained;
  }

  /**
   * Dịch chuyển tức thì tới một điểm trên sàn, quay mặt về phía `lookX`. Rơi vào cột thì bị đẩy ra cạnh cột.
   */
  blinkTo(x: number, z: number, lookX: number): void {
    this.position.set(x, 0, z);
    this.world.resolveCircle(this.position, this.config.radius);
    this.face(lookX - x, AIM_DEADZONE);
  }

  /** Hết phần dịch chuyển của Bát Hoang Lục Hợp: nện xuống ngay tại chỗ đang đứng. */
  finishBagua(): void {
    this.isBlinking = false;
    this.invulnerable = Math.max(this.invulnerable, BAGUA_STRIKE.invulnerable);
    this.animator.releaseHold();
  }

  /**
   * Sống lại ở chỗ `(x, z)` sau khi ngã xuống (Thiên Nghịch Châu). Chiêu đang vận và độc bị bỏ, hồi chiêu giữ nguyên.
   * @param hpRatio phần máu tối đa có lại
   * @param guard số giây bất tử
   */
  revive(x: number, z: number, hpRatio: number, guard: number): void {
    this.clearForced();
    // Phím bấm dồn lúc sắp chết không được thành chiêu ngay khi sống lại.
    this.clearBuffers();
    this.animator.reset();
    this.isBlinking = false;
    this.dashTime = this.dashStretch = this.spiritPause = this.rootTime = this.slowTime = 0;
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    this.refillGuard();
    this.curePoison();
    this.rewindGuard = guard;
    this.invulnerable = Math.max(this.config.iFrames, guard);
    this.setHp(Math.ceil(this.maxHp * hpRatio));
    this.blinkTo(x, z, x + this.facing);
    this.rig.flash();
  }

  /** Đẩy lùi mà không gây sát thương và không ngắt động tác. Đang tung chiêu đặc biệt hoặc đang lướt thì đứng vững. */
  pushBack(directionX: number, directionZ: number, force: number): void {
    if (this.isBlinking || this.isDead || this.isDashing || this.isUnstoppable) return;
    const length = Math.hypot(directionX, directionZ) || 1;
    this.knockback.set((directionX / length) * force, (directionZ / length) * force);
  }

  /** Bị hút: dời đi một quãng nhỏ mỗi frame, không ngắt động tác. Đang lướt, dịch chuyển hay đã gục thì đứng vững. */
  drag(dx: number, dz: number): void {
    if (this.isBlinking || this.isDead || this.isDashing) return;
    this.position.x += dx;
    this.position.z += dz;
    this.world.resolveCircle(this.position, this.config.radius);
  }

  /**
   * Đỡ một luồng liên tục (tia năng lượng): đang giữ đỡ thì tốn `drain` linh lực và không mất máu. Cạn linh lực thì trận vỡ như thường.
   * @returns false khi không đỡ
   */
  holdAgainst(drain: number): boolean {
    if (this.isDead || this.animator.state !== 'BLOCK') return false;
    this.drainGuard(drain * (1 - this.body.guardDrain));
    return true;
  }

  /** Lướt hồi ngay, mọi chiêu bớt chừng này giây hồi. */
  quicken(seconds: number): void {
    this.dashRest = 0;
    for (const id of SPECIAL_SKILL_IDS) this.rests[id] = Math.max(0, this.rests[id] - seconds);
  }

  /** Phóng to cả người, vòng dưới chân và bóng. Chỉ đổi hình, không đổi tầm đánh. */
  setBodyScale(scale: number): void {
    this.rig.root.scale.setScalar(scale);
  }

  resetPerks(): void {
    Object.assign(this.perks, BASE_PERKS);
    this.aegis = false;
  }

  /**
   * Khoá chân trong tối đa `seconds` giây: không đi, lướt, đánh hay tung chiêu, chỉ còn đỡ. Bỏ động tác đang làm và hồi đầy linh lực,
   * để lúc nào cũng đỡ được, và lần giơ đỡ đầu tiên tính là đỡ mới.
   */
  pin(seconds: number): void {
    if (this.isDead) return;
    this.clearForced();
    this.animator.reset();
    this.dashTime = this.dashStretch = this.dashBuffer = this.attackBuffer = 0;
    this.velocity.set(0, 0);
    this.knockback.set(0, 0);
    this.refillGuard();
    this.restTime = GUARD.perfectRearm;
    this.pinTime = seconds;
  }

  unpin(): void {
    this.pinTime = 0;
  }

  /** Áp một đòn đánh lên nhân vật này. Đây là cửa vào duy nhất của mọi sát thương. */
  receiveHit(hit: IncomingHit): HitResult {
    if (this.isDead || this.rewindGuard > 0) return 'IGNORED';
    if (hit.isLingering) return this.drainHp(hit.damage * this.majorGuard(hit));
    // Cương khí chặn trọn một đòn đáng lẽ trúng. Đang đỡ thì để thế đỡ lo, không phí lớp khiên.
    if (this.aegis && this.animator.state !== 'BLOCK' && (hit.crush || (this.invulnerable <= 0 && !this.isBlinking))) {
      this.aegis = false;
      this.invulnerable = this.config.iFrames;
      return 'IGNORED';
    }
    if (hit.crush) {
      if (this.animator.state !== 'BLOCK' || this.blockAge > GUARD.perfectWindow) return this.crush(hit, hit.crush);
    } else if (this.invulnerable > 0 || this.isBlinking) {
      return 'IGNORED';
    } else if (this.modifiers.dodge > 0 && Math.random() < this.modifiers.dodge) {
      // Né xong được nghỉ như vừa trúng đòn, nếu không con quái đánh lại ngay khung hình sau.
      this.invulnerable = this.config.iFrames;
      this.hooks.onDodge();
      return 'IGNORED';
    }
    const isArmored = this.isUnstoppable;
    const isThrough = hit.isUnblockable === true && this.animator.state === 'BLOCK';
    const isBlocked = !isArmored && !isThrough && this.animator.takeHit() === 'BLOCK_IMPACT';
    const isPerfect = isBlocked && this.blockAge <= GUARD.perfectWindow;
    const result = isPerfect ? 'PERFECT_BLOCK' : isBlocked ? 'BLOCK_IMPACT' : 'HIT';
    const damage = (isPerfect ? 0 : isBlocked ? hit.damage * (1 - this.config.blockReduction) : hit.damage) * this.exposure * this.majorGuard(hit);
    const length = Math.hypot(hit.directionX, hit.directionZ) || 1;
    const push = isArmored ? 0 : hit.knockback * (isBlocked ? 0.35 : 1) * (1 - this.body.knockback);
    this.knockback.set((hit.directionX / length) * push, (hit.directionZ / length) * push);
    if (!isBlocked) {
      this.invulnerable = this.config.iFrames;
      this.clearBuffers();
      this.rig.flash();
    }
    // Mỗi lần dựng trận chỉ có một cú đỡ hoàn hảo.
    if (isPerfect) {
      this.blockAge = Infinity;
      this.spirit = Math.min(this.spiritCap, this.spirit + this.body.parryRefund);
    }
    this.setHp(this.survive(this.hp - this.soak(damage)));
    this.hooks.onHit(result, hit, damage);
    if (this.isDead) {
      this.curePoison();
      // Ngã xuống thì chiêu đang vận cũng phải dừng, để không tung ra sau khi chết.
      if (isArmored) this.animator.takeHit();
      this.hooks.onDeath();
      return result;
    }
    if (result === 'BLOCK_IMPACT') this.drainGuard((GUARD.hitCost + hit.damage * GUARD.hitCostPerDamage) * (1 - this.body.guardDrain));
    if (result === 'HIT' && hit.poisons) this.envenom(damage);
    if (result === 'HIT' && hit.slow) this.slowTime = hit.slow;
    if (result === 'HIT' && hit.root) {
      this.rootTime = hit.root;
      this.dashTime = this.dashStretch = 0;
      this.velocity.set(0, 0);
    }
    return result;
  }

  /** Máu còn lại sau một đòn: cạn thì chế độ thử đầy lại, thẻ sống lại cho đứng dậy và bất tử một lúc. */
  /** Khiên đỡ trước máu. Trả về phần sát thương lọt qua. */
  private soak(damage: number): number {
    const soaked = Math.min(this.ward, damage);
    this.ward -= soaked;
    return damage - soaked;
  }

  private survive(next: number): number {
    if (next > 0) return next;
    if (this.isImmortal) return this.maxHp;
    const ratio = this.hooks.onLethal();
    if (ratio <= 0) return 0;
    this.rewindGuard = REVIVE_GUARD;
    this.curePoison();
    return Math.ceil(this.maxHp * ratio);
  }

  /** Phần sát thương còn lại sau khi trừ phần chiêu đang che chở và thẻ giữ mạng lúc máu thấp. */
  private get exposure(): number {
    const { lowHpBelow, lowHpReduction } = this.perks;
    const guard = this.hp < this.maxHp * lowHpBelow ? 1 - lowHpReduction : 1;
    return ((this.wardTime > 0 ? 1 - this.wardRatio : 1) * guard) / (1 + this.modifiers.finalReduce);
  }

  /** Phần còn lại của đòn boss hoặc tinh anh sau `bossReduce`, tính riêng với `finalReduce`. */
  private majorGuard(hit: IncomingHit): number {
    return hit.isFromMajor ? 1 - this.modifiers.bossReduce : 1;
  }

  /** Vừa tung một chiêu. Chiêu có `guard` thì che chở cho tới khi mọi nhịp của nó đã xong. */
  private raiseWard(spell: SpellDefinition): void {
    if (!spell.guard) return;
    this.wardRatio = spell.guard;
    this.wardTime = spellTime(spell);
  }

  /** Mất máu dần: không khựng, không ngắt chiêu, không cho bất tử, và luôn chừa lại một chút máu. */
  private drainHp(damage: number): HitResult {
    const lost = Math.min(damage, this.hp - 1);
    if (lost <= 0) return 'IGNORED';
    this.setHp(this.hp - lost);
    return 'HIT';
  }

  /** Đòn yếu hơn không thay được độc đang có. */
  private envenom(damage: number): void {
    const { ratio, seconds, interval } = PLAYER_POISON;
    const each = (damage * ratio * interval) / seconds;
    const wasActive = this.poison.isActive;
    if (wasActive && each < this.poison.damage) return;
    this.poison.start(each, seconds, interval);
    if (!wasActive) this.hooks.onPoison('start');
  }

  /** Lướt, chết, hoặc về đầu ván thì hết độc. */
  private curePoison(): void {
    if (!this.poison.isActive) return;
    this.poison.clear();
    this.hooks.onPoison('end');
  }

  private updatePoison(dt: number): void {
    // Đang dịch chuyển trong trận bát quái thì không mất máu vì bất cứ thứ gì.
    if (!this.poison.isActive || this.isBlinking) return;
    this.poisonHit.damage = this.poison.advance(dt);
    if (this.poisonHit.damage > 0 && this.receiveHit(this.poisonHit) === 'HIT') this.hooks.onPoison('tick');
    if (!this.poison.isActive) this.hooks.onPoison('end');
  }

  /** Trúng đòn không né được: cạn linh lực và choáng. Bất tử tới hết choáng, để không mất thêm máu lúc không làm gì được. */
  private crush(hit: IncomingHit, stun: number): HitResult {
    const damage = this.animator.state === 'BLOCK' && !hit.pierces ? 0 : hit.damage * this.exposure * this.majorGuard(hit);
    this.clearForced();
    this.dashTime = this.dashStretch = 0;
    this.velocity.set(0, 0);
    const length = Math.hypot(hit.directionX, hit.directionZ) || 1;
    this.knockback.set(hit.directionX, hit.directionZ).multiplyScalar(hit.knockback / length);
    this.rig.flash();
    // Vào HIT cũng ngắt chiêu đang vận và phần dịch chuyển của Bát Hoang Lục Hợp.
    this.animator.stagger(stun);
    this.invulnerable = Math.max(stun, this.config.iFrames);
    this.spiritPause = stun;
    this.setHp(this.survive(this.hp - this.soak(damage)));
    this.hooks.onHit('CRUSHED', hit, damage);
    if (this.isDead) {
      this.curePoison();
      this.hooks.onDeath();
    } else this.drainGuard(this.spiritCap);
    return 'CRUSHED';
  }

  /** Chạy một trạng thái theo yêu cầu (inspector). Quy tắc ưu tiên vẫn áp dụng, còn hồi chiêu và linh lực thì bỏ qua. */
  trigger(action: TriggerAction): void {
    switch (action) {
      case 'IDLE':
        this.clearForced();
        this.velocity.set(0, 0);
        this.animator.reset();
        break;
      case 'MOVE':
        this.forcedBlock = 0;
        this.forcedMove = FORCED_MOVE_TIME;
        break;
      case 'ATTACK':
        this.forcedBlock = 0;
        this.attackBuffer = ANIMATION_TIMING.inputBuffer;
        break;
      case 'CAST_SKILL':
        this.rests.slam = 0;
        this.castBuffers.slam = ANIMATION_TIMING.inputBuffer;
        break;
      case 'BLOCK':
        this.refillGuard();
        this.forcedBlock = FORCED_BLOCK_TIME;
        break;
      case 'HIT':
        this.forcedBlock = 0;
        if (this.animator.state === 'BLOCK') this.animator.reset();
        this.receiveDebugHit();
        break;
      case 'BLOCK_IMPACT':
        this.refillGuard();
        this.forcedBlock = FORCED_BLOCK_TIME;
        this.animator.setBlocking(true);
        if (this.animator.state === 'BLOCK') {
          this.blockAge = Infinity;
          this.invulnerable = 0;
          this.receiveDebugHit();
        }
        break;
    }
  }

  update(dt: number, camera: THREE.Camera): void {
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.rewindGuard = Math.max(0, this.rewindGuard - dt);
    this.wardTime = Math.max(0, this.wardTime - dt);
    for (const id of SPECIAL_SKILL_IDS) this.rests[id] = Math.max(0, this.rests[id] - dt);
    this.dashRest = Math.max(0, this.dashRest - dt);
    this.updatePoison(dt);
    this.regenerate(dt);
    this.updateGuard(dt);
    this.readActions(dt);

    let moveX = this.intent.moveX;
    let moveZ = this.intent.moveZ;
    if (this.forcedMove > 0) {
      this.forcedMove -= dt;
      if (moveX === 0 && moveZ === 0) moveX = this.facing;
    }
    this.rootTime = Math.max(0, this.rootTime - dt);
    this.pinTime = Math.max(0, this.pinTime - dt);
    this.slowTime = Math.max(0, this.slowTime - dt);
    if (this.rootTime > 0 || this.pinTime > 0) moveX = moveZ = 0;

    const { state } = this.animator;
    const isTurnLocked = state === 'ATTACK' || state === 'HIT' || state === 'CAST_SKILL';
    if (!isTurnLocked) this.face(moveX, FACING_DEADZONE);
    for (const id of AIMED_IDS) if (this.isAiming(id)) this.takeAim(id);

    if (this.dashTime > 0) {
      this.advanceDash(dt);
    } else {
      this.hasDodged = false;
      const maxSpeed = this.topSpeed * this.moveFactor(state) * (this.slowTime > 0 ? HORDE_COMBAT.slowFactor : 1);
      const response = 1 - Math.exp(-16 * dt);
      this.velocity.x += (moveX * maxSpeed - this.velocity.x) * response;
      this.velocity.y += (moveZ * maxSpeed - this.velocity.y) * response;
      this.position.x += (this.velocity.x + this.knockback.x) * dt;
      this.position.z += (this.velocity.y + this.knockback.y) * dt;
      this.knockback.multiplyScalar(Math.exp(-KNOCKBACK_DAMPING * dt));
      this.world.resolveCircle(this.position, this.config.radius);
    }

    const speed = this.velocity.length();
    const sideways = speed > 0.01 ? Math.abs(this.velocity.x) / speed : 0;
    this.animator.sheet = this.rig.sheetData;
    this.animator.update(state === 'ATTACK' ? dt * this.haste : dt, Math.min(1, speed / this.topSpeed), sideways);
    this.rig.setGlow(this.animator.channel, this.castColor);
    this.rig.applyPose(this.animator.pose);
    this.rig.setSheetFrame(this.animator.spriteFrame);
    this.rig.update(dt, camera);
  }

  dispose(): void {
    this.rig.dispose();
  }

  private readActions(dt: number): void {
    if (this.intent.consume('attack')) this.attackBuffer = ANIMATION_TIMING.inputBuffer;
    for (const id of SPECIAL_SKILL_IDS) {
      if (this.intent.consume(id) && this.canUse(id)) this.castBuffers[id] = ANIMATION_TIMING.inputBuffer;
    }
    if (this.intent.consume('dash')) this.dashBuffer = ANIMATION_TIMING.inputBuffer;
    if (this.dashBuffer > 0 && this.canDash && this.pinTime <= 0) this.startDash();
    this.dashBuffer -= dt;

    this.forcedBlock = Math.max(0, this.forcedBlock - dt);
    // Đang lướt thì chưa làm gì khác. Lần nhấn vẫn được nhớ, nên đòn ra ngay khi lướt xong.
    if (this.dashTime > 0) {
      this.animator.setBlocking(false);
      return;
    }
    this.animator.setBlocking(!this.isBroken && (this.intent.blockHeld || this.forcedBlock > 0));

    // Đang bị khoá chân: các phím khác đã đọc ở trên bị bỏ, chỉ còn đỡ.
    if (this.pinTime > 0) {
      this.attackBuffer = this.dashBuffer = 0;
      for (const id of SPECIAL_SKILL_IDS) this.castBuffers[id] = 0;
      return;
    }

    for (const id of SPECIAL_SKILL_IDS) this.tryCast(id);
    if ((this.attackBuffer > 0 || this.intent.attackHeld) && this.animator.requestAttack()) {
      this.attackBuffer = 0;
      this.face(this.attackAim.copy(this.resolveAim('attack')).x, AIM_DEADZONE);
    }
    for (const id of SPECIAL_SKILL_IDS) this.castBuffers[id] -= dt;
    this.attackBuffer -= dt;
  }

  /** Bắt đầu vận chiêu nếu vừa bấm phím, đã hồi xong và không bận động tác khác. */
  private tryCast(id: SpecialSkillId): void {
    if (this.castBuffers[id] <= 0) return;
    // Chưa hồi thì chỉ tung được bằng máu (Huyết Chú), và không bao giờ tự giết mình.
    const price = this.rests[id] > 0 ? this.maxHp * this.perks.bloodCost : 0;
    if (this.rests[id] > 0 && (price <= 0 || this.currentHp <= price)) return;
    if (!this.animator.requestCast(CAST_KINDS[id])) return;
    this.castBuffers[id] = 0;
    if (price > 0) this.setHp(this.currentHp - price);
    if (id === 'slam' && SKIN_Q[this.config.id] === 'fist') this.face(this.intent.moveX, AIM_DEADZONE);
    else if (id === 'slam') this.takeSkinAim();
    else if (isAimed(id)) this.takeAim(id);
    this.hooks.onCast(CAST_KINDS[id]);
  }

  /** @param delay số giây cộng thêm trước quãng hồi, không bị tu vi rút ngắn */
  private startRest(id: SpecialSkillId, cooldown: number, delay = 0): void {
    this.rests[id] = this.fullRests[id] = delay + cooldown * this.modifiers.cooldown;
  }

  /** Hướng của một đòn: về phía con trỏ nếu ngắm bằng chuột, không thì theo hướng đang đi, đứng yên thì theo hướng mặt. */
  private resolveAim(action: 'attack' | 'slam' | AimedSpecialId): THREE.Vector2 {
    const { intent, aim } = this;
    if (intent.readAim(action, this.position, aim)) return aim;
    const { moveX, moveZ } = intent;
    const length = Math.hypot(moveX, moveZ);
    return length > 0.01 ? aim.set(moveX / length, moveZ / length) : aim.set(this.facing, 0);
  }

  /** Chiêu Q có hướng của skin: quay mặt theo hướng ngắm, và tính chỗ cắm nếu là phiên. */
  private takeSkinAim(): void {
    const { x, y } = this.resolveAim('slam');
    this.face(x, AIM_DEADZONE);
    if (SKIN_Q[this.config.id] === 'banner') this.resolveSpot('slam', SOUL_BANNER.range, x, y);
  }

  /** Hướng của chiêu chốt vào `aim` đúng lúc tung ra. */
  private releaseAimed(id: AimedSpecialId, cooldown: number): void {
    this.startRest(id, cooldown);
    this.takeAim(id);
  }

  /** Quay mặt theo hướng ngắm của chiêu, và tính chỗ ngắm nếu chiêu đánh vào một điểm. */
  private takeAim(id: AimedSpecialId): void {
    const { x, y } = this.resolveAim(id);
    this.face(x, AIM_DEADZONE);
    const spell = isSpell(id) ? SPELLS[id] : null;
    if (spell?.aim === 'point') this.resolveSpot(id, spell.range, x, y);
  }

  /** Chỗ ngắm: dưới con trỏ, không quá `range`; không ngắm bằng chuột thì lấy chỗ phía trước. Luôn nằm trong sân. */
  private resolveSpot(id: 'slam' | AimedSpecialId, range: number, aimX: number, aimZ: number): void {
    const { spot, position: { x, z } } = this;
    if (!this.intent.readSpot(id, spot)) spot.set(x + aimX * range * SPOT_FORWARD, z + aimZ * range * SPOT_FORWARD);
    const distance = Math.hypot(spot.x - x, spot.y - z);
    if (distance > range) spot.set(x + ((spot.x - x) / distance) * range, z + ((spot.y - z) / distance) * range);
    const limit = this.world.halfSize - SPOT_MARGIN;
    spot.set(THREE.MathUtils.clamp(spot.x, -limit, limit), THREE.MathUtils.clamp(spot.y, -limit, limit));
  }

  /** Lướt ngắt được đòn chém và thế đỡ, nhưng không ngắt được chiêu và lúc đang trúng đòn. Trận vỡ vẫn lướt được nếu đủ linh lực. */
  /** Linh lực một lần lướt tốn. */
  get dashCost(): number {
    return this.perks.dashCost * (1 - this.body.dashCost);
  }

  private get canDash(): boolean {
    const { state } = this.animator;
    return this.dashRest === 0 && this.rootTime === 0 && this.spirit >= this.dashCost && state !== 'HIT' && state !== 'CAST_SKILL';
  }

  /** Lướt theo hướng đang đi, hoặc theo hướng mặt khi đứng yên. */
  private startDash(): void {
    const { moveX, moveZ } = this.intent;
    const length = Math.hypot(moveX, moveZ);
    if (length > 0.01) this.dashDirection.set(moveX / length, moveZ / length);
    else this.dashDirection.set(this.facing, 0);
    this.animator.reset();
    this.clearForced();
    this.face(this.dashDirection.x, AIM_DEADZONE);
    this.dashTime = DASH.duration;
    this.dashStretch = DASH.duration * DASH.stretch;
    this.dashRest = DASH.cooldown * (1 - this.body.dashCooldown);
    this.spirit -= this.dashCost;
    this.spiritPause = GUARD.regenDelay;
    this.invulnerable = Math.max(this.invulnerable, DASH.invulnerable);
    this.knockback.set(0, 0);
    this.curePoison();
    this.hooks.onDash();
  }

  /** Hết quãng lướt ngắn mà vẫn giữ phím thì lướt tiếp, tới khi thả phím, hết phần kéo dài hoặc hết linh lực. */
  private stretchDash(seconds: number): void {
    const costPerSecond = DASH.stretchCost / (DASH.duration * DASH.stretch);
    const time = Math.min(seconds, this.dashStretch, this.spirit / costPerSecond);
    this.dashStretch -= time;
    this.dashTime += time;
    this.invulnerable += time;
    this.spirit = Math.max(0, this.spirit - time * costPerSecond);
  }

  private advanceDash(dt: number): void {
    if (!this.intent.dashHeld) this.dashStretch = 0;
    // Kéo dài trước một frame, để cú lướt không bị ngắt giữa chừng.
    if (this.dashTime <= dt) this.stretchDash(dt);
    const time = Math.min(dt, this.dashTime);
    this.dashTime -= time;
    const distance = (DASH.distance / DASH.duration) * time;
    const steps = Math.ceil(distance / DASH_STEP);
    for (let i = 0; i < steps; i++) {
      this.position.x += (this.dashDirection.x * distance) / steps;
      this.position.z += (this.dashDirection.y * distance) / steps;
      this.world.resolveCircle(this.position, this.config.radius);
    }
    // Lướt xong thì chạy tiếp ngay ở tốc độ tối đa.
    this.velocity.copy(this.dashDirection).multiplyScalar(this.topSpeed);
  }

  private regenerate(dt: number): void {
    if (this.isDead || this.hp >= this.maxHp) {
      this.regenerated = 0;
      return;
    }
    this.regenerated += HP_REGEN * this.modifiers.regen * dt;
    if (this.regenerated < 1) return;
    const gained = Math.floor(this.regenerated);
    this.regenerated -= gained;
    this.setHp(Math.min(this.maxHp, this.hp + gained));
  }

  private updateGuard(dt: number): void {
    this.spiritPause = Math.max(0, this.spiritPause - dt);
    if (this.animator.state === 'BLOCK') {
      this.blockAge += dt;
      this.drainGuard(GUARD.holdCost * (1 - this.body.guardDrain) * dt);
      return;
    }
    this.restTime += dt;
    if (this.restTime < GUARD.regenDelay || this.spiritPause > 0) return;
    const share = this.spiritCap / GUARD.max;
    this.spirit = Math.min(this.spiritCap, this.spirit + GUARD.regen * share * this.modifiers.spirit * dt);
    if (this.spirit >= GUARD.recoverAt * share) this.isBroken = false;
  }

  private drainGuard(amount: number): void {
    this.spirit = Math.max(0, this.spirit - amount);
    if (this.spirit > 0 || this.isBroken) return;
    this.isBroken = true;
    this.hooks.onGuardBreak();
  }

  private refillGuard(): void {
    this.spirit = this.spiritCap;
    this.isBroken = false;
  }

  private face(moveX: number, deadzone: number): void {
    if (Math.abs(moveX) > deadzone) this.rig.facing = moveX > 0 ? 1 : -1;
  }

  private moveFactor(state: CharacterState): number {
    switch (state) {
      case 'ATTACK':
        return this.config.attackMoveFactor;
      case 'BLOCK':
        return this.config.blockMoveFactor;
      case 'HIT':
      case 'CAST_SKILL':
        return 0;
      default:
        return 1;
    }
  }

  /** Đòn thử đến từ phía trước, nên nhân vật bị đẩy lùi về sau. Luôn chừa lại 1 máu, không giết người chơi. */
  private receiveDebugHit(): void {
    const damage = Math.min(DEBUG_HIT.damage, Math.max(0, this.hp - 1));
    this.receiveHit({ ...DEBUG_HIT, damage, directionX: -this.facing, directionZ: 0 });
  }

  private clearForced(): void {
    this.forcedMove = this.forcedBlock = 0;
    this.clearBuffers();
  }

  /** Quên mọi lần nhấn đang chờ. */
  private clearBuffers(): void {
    this.attackBuffer = this.dashBuffer = 0;
    for (const id of SPECIAL_SKILL_IDS) this.castBuffers[id] = 0;
  }

  private setHp(hp: number): void {
    this.hp = hp;
    this.hooks.onHpChange(hp, this.maxHp);
  }
}
