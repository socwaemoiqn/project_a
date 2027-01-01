/**
 * @file State machine của nhân vật: chọn trạng thái theo `STATE_PRIORITY`, đếm thời gian, phát sự kiện trúng đòn và tạo `Pose` từng frame.
 * Không có Three.js. `CharacterController` điều khiển, `ModularCharacterRig` áp tư thế; thời lượng ở characterConfig.ts.
 */
import {
  ANIMATION_TIMING,
  STATE_PRIORITY,
  type CharacterState,
  type CharacterSubState,
  type SpriteSheetData,
} from '../../data/characterConfig';
import { isSpell, SPELLS, type SpellId } from '../../data/spells';
import { POSE_KEYS, REST_POSE, type Pose } from './ModularCharacterRig';

/**
 * Các chiêu dùng chung trạng thái CAST_SKILL: `slam` nện xuống đất, `sword` bổ kiếm xuống, `palm` đẩy chưởng về phía trước, `bagua` giơ
 * vũ khí và giữ nguyên thế đó cho tới `releaseHold`, rồi mới nện xuống, `freeze` và `rain` dùng chung động tác với `slam`.
 * Chiêu trong spells.ts dùng động tác của `palm` hoặc `slam`, tuỳ `gesture`.
 */
export type CastKind = 'slam' | 'sword' | 'palm' | 'bagua' | 'freeze' | 'rain' | SpellId;

const isThrust = (kind: CastKind): boolean => kind === 'palm' || (isSpell(kind) && SPELLS[kind].gesture === 'thrust');

export interface AnimatorEvents {
  /** Cú vung chạm mục tiêu. `step` là 0 với nhát chém xuống và 1 với nhát chém lên. */
  onHitFrame(step: 0 | 1): void;
  /** `bagua` đã vận xong và bắt đầu giữ thế. */
  onCastHold(): void;
  onSkillRelease(kind: CastKind): void;
  /** Một bàn chân chạm đất. `foot` là -1 với chân trái và 1 với chân phải. */
  onFootstep(foot: -1 | 1): void;
  onStateChange(state: CharacterState, subState: CharacterSubState, previous: CharacterState): void;
  onComboChange(count: number): void;
}

export type HitReaction = 'HIT' | 'BLOCK_IMPACT';

type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const easeOut: Ease = (t) => 1 - (1 - t) ** 3;
const easeIn: Ease = (t) => t * t;
const easeInOut: Ease = (t) => t * t * (3 - 2 * t);

interface Keyframe {
  at: number;
  pose: Readonly<Pose>;
  /** Hàm easing dùng để đi tới keyframe này. */
  ease: Ease;
}

const key = (at: number, ease: Ease, pose: Partial<Pose> = {}): Keyframe => ({
  at,
  ease,
  pose: { ...REST_POSE, ...pose },
});

const DOWN_SLASH_END: Partial<Pose> = {
  hipsX: 4, torso: -0.2, head: 0.06, legLeft: -0.42, legRight: 0.34, scaleX: 1.04, scaleY: 0.95,
  weaponX: 16, weaponY: 3, weapon: -1.75, shieldX: -11, shieldY: 6, cape: -0.4,
};
const UP_SLASH_END: Partial<Pose> = {
  hipsX: 4, torso: 0.13, head: 0.05, legLeft: -0.34, legRight: 0.3, scaleX: 0.97, scaleY: 1.06,
  weaponX: 10, weaponY: 20, weapon: 0.75, shieldX: -11, shieldY: 8, cape: -0.28,
};
const SLAM: Partial<Pose> = {
  hipsX: 3, torso: -0.24, head: -0.04, legLength: 0.78, legLeft: -0.42, legRight: 0.42, scaleX: 1.07, scaleY: 0.91,
  weaponX: 16, weaponY: 4, weapon: -1.6, shieldX: -13, shieldY: 9, cape: 0.2, capeScale: 0.9,
};
const RAISED: Partial<Pose> = {
  hipsY: 1.5, torso: 0.08, head: 0.12, scaleX: 0.98, scaleY: 1.05,
  weaponX: 9, weaponY: 22, weapon: 0.05, shieldX: -13, shieldY: 12, shield: 0.25, cape: -0.3,
};

/** Thu chưởng về bên hông rồi đẩy thẳng ra trước, tay kia đưa vũ khí ra sau giữ thăng bằng. */
const PALM_CHARGE: Partial<Pose> = {
  hipsX: -3, torso: 0.16, head: -0.06, legLength: 0.84, legLeft: -0.3, legRight: 0.36, scaleX: 1.03, scaleY: 0.96,
  weaponX: -9, weaponY: 10, weapon: 0.9, shieldX: -9, shieldY: 5, shield: 0.3, shieldScale: 0.95, cape: 0.1,
};
const PALM_THRUST: Partial<Pose> = {
  hipsX: 5, lean: -0.08, torso: -0.16, head: 0.06, legLength: 0.82, legLeft: -0.5, legRight: 0.44, scaleX: 1.05, scaleY: 0.95,
  weaponX: -13, weaponY: 9, weapon: 1.35, shieldX: 19, shieldY: 11, shield: -0.1, shieldScale: 1.2, cape: -0.5,
};

const { channelEnd, releaseFrame } = ANIMATION_TIMING.cast;
/** Tiến trình lúc `bagua` giữ thế. Ngay trước khi vận xong, để trận pháp dưới chân vẫn sáng. */
const HOLD_AT = channelEnd * 0.97;

/** Các clip keyframe chạy một lần. Thêm một mục ở đây (và một trạng thái) để mở rộng bộ động tác. */
const CLIPS = {
  slashDown: [
    key(0, linear),
    key(0.22, easeOut, {
      hipsX: -1.5, torso: 0.16, head: 0.04, scaleY: 1.04, weaponX: 1, weaponY: 20, weapon: 1.15, shieldX: -5, cape: 0.05,
    }),
    key(0.48, easeInOut, DOWN_SLASH_END),
    key(0.62, linear, DOWN_SLASH_END),
    key(1, easeInOut),
  ],
  slashUp: [
    key(0, linear),
    key(0.22, easeOut, {
      hipsX: -1, torso: -0.16, legLength: 0.88, scaleX: 1.04, scaleY: 0.95, weaponX: 12, weaponY: 1, weapon: -2.3, shieldX: -6,
    }),
    key(0.48, easeInOut, UP_SLASH_END),
    key(0.62, linear, UP_SLASH_END),
    key(1, easeInOut),
  ],
  cast: [
    key(0, linear),
    key(0.2, easeOut, RAISED),
    key(channelEnd, linear, { ...RAISED, hipsY: 3, scaleY: 1.07, weaponY: 23.5 }),
    key(releaseFrame, easeIn, SLAM),
    key(0.8, linear, SLAM),
    key(1, easeInOut),
  ],
  palm: [
    key(0, linear),
    key(0.25, easeOut, PALM_CHARGE),
    key(channelEnd, linear, { ...PALM_CHARGE, hipsX: -4, torso: 0.2 }),
    key(releaseFrame, easeIn, PALM_THRUST),
    key(0.86, linear, PALM_THRUST),
    key(1, easeInOut),
  ],
  hit: [
    key(0, linear),
    key(0.22, easeOut, {
      hipsX: -3, lean: 0.2, torso: 0.22, head: 0.24, scaleX: 1.05, scaleY: 0.94, legLeft: 0.12, legRight: 0.4,
      weaponX: 15, weaponY: 9, weapon: -1.1, shieldX: -14, shieldY: 11, shield: 0.4, cape: 0.35,
    }),
    key(1, easeInOut),
  ],
} satisfies Record<string, readonly Keyframe[]>;

const BLOCK_POSE: Readonly<Pose> = {
  ...REST_POSE,
  legLength: 0.8, legLeft: -0.34, legRight: 0.34, torso: -0.07, head: -0.03, scaleX: 1.03, scaleY: 0.97,
  shieldX: 13, shieldY: 9, shield: -0.05, shieldScale: 1.15, weaponX: -9, weaponY: 6, weapon: 0.75, cape: -0.12,
};

/** Số giây chuyển mượt từ tư thế trước sang từng trạng thái. */
const BLEND_TIME: Readonly<Record<CharacterState, number>> = {
  IDLE: 0.13, MOVE: 0.1, ATTACK: 0.045, BLOCK: 0.08, HIT: 0.03, CAST_SKILL: 0.07,
};

const BLOCK_RAISE_TIME = 0.12;
/** Bị choáng thì động tác trúng đòn đứng lại ở phần này cho tới gần hết. */
const STAGGER_HOLD = 0.5;
/** Rung khi đỡ trúng đòn, chỉ cho sprite sheet: biên độ (pixel hình vẽ) và tốc độ (radian mỗi giây). */
const SHEET_BLOCK_SHAKE = { amount: 1.6, speed: 85 };
/** Pha bước chân lúc bàn chân đầu tiên chạm đất. Frame đầu của MOVE bắt đầu đúng tại đây. */
const FOOTFALL_PHASE = Math.PI / 2;

function sampleClip(clip: readonly Keyframe[], t: number, out: Pose): void {
  let i = 1;
  while (i < clip.length - 1 && t > clip[i].at) i++;
  const a = clip[i - 1];
  const b = clip[i];
  const k = b.ease(Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))));
  for (const name of POSE_KEYS) out[name] = a.pose[name] + (b.pose[name] - a.pose[name]) * k;
}

/**
 * State machine của animation. Nó quyết định trạng thái nào được chạy (theo {@link STATE_PRIORITY}),
 * tính thời gian, phát các sự kiện animation và tạo ra một {@link Pose}. Nó không phụ thuộc
 * Three.js hay input, nên có thể viết unit test hoặc cho AI điều khiển.
 */
export class CharacterAnimator {
  readonly pose: Pose = { ...REST_POSE };
  /** Bố cục sprite sheet đang dùng, hoặc null với búp bê giấy. Quyết định nhịp chân và {@link spriteFrame}. */
  sheet: SpriteSheetData | null = null;

  private current: CharacterState = 'IDLE';
  private sub: CharacterSubState = 'NONE';
  /** Số giây từ khi trạng thái bắt đầu. */
  private time = 0;
  private impactTime = 0;
  private clock = 0;
  private walkPhase = 0;
  private speed = 0;
  private leanAmount = 0;
  private isBlockHeld = false;
  private hasFiredEvent = false;
  /** Lần trúng đòn này làm choáng bao lâu, 0 là chỉ khựng như thường. */
  private staggerTime = 0;
  private step: 0 | 1 = 1;
  private cast: CastKind = 'slam';
  private hold: 'NONE' | 'PENDING' | 'HOLDING' = 'NONE';
  private combo = 0;
  private comboTimer = 0;

  /** Số đòn đánh liên tiếp hiện tại, tính cả đòn đang ra. */
  get comboCount(): number {
    return this.combo;
  }
  private readonly from: Pose = { ...REST_POSE };
  private readonly target: Pose = { ...REST_POSE };

  constructor(private readonly events: AnimatorEvents) {}

  get state(): CharacterState {
    return this.current;
  }
  get subState(): CharacterSubState {
    return this.sub;
  }
  /** Chiêu đang dùng, chỉ có nghĩa trong CAST_SKILL. */
  get castKind(): CastKind {
    return this.cast;
  }

  /** Đang bị choáng, chưa làm gì được. */
  get isStaggered(): boolean {
    return this.current === 'HIT' && this.staggerTime > 0;
  }

  /** Tiến trình 0..1 của trạng thái hiện tại. Trạng thái lặp trả về vị trí trong chu kỳ. */
  get progress(): number {
    switch (this.current) {
      case 'IDLE':
        return (this.clock * IDLE_RATE) / (Math.PI * 2) % 1;
      case 'MOVE':
        return (this.walkPhase / (Math.PI * 2)) % 1;
      case 'BLOCK':
        return this.sub === 'BLOCK_IMPACT'
          ? this.impactTime / ANIMATION_TIMING.blockImpact.duration
          : Math.min(1, this.time / BLOCK_RAISE_TIME);
      case 'HIT': {
        const { duration } = ANIMATION_TIMING.hit;
        // Ngã ra, giữ nguyên dáng đó, rồi mới gượng dậy. Không choáng thì hai vế trùng nhau.
        const recovering = duration - (this.duration - this.time);
        return Math.min(1, Math.max(Math.min(this.time, duration * STAGGER_HOLD), recovering) / duration);
      }
      default:
        return Math.min(1, this.time / this.duration);
    }
  }

  /** Tiến trình 0..1 của phần niệm chiêu, hoặc 0 khi không niệm. */
  get channel(): number {
    if (this.current !== 'CAST_SKILL' || this.progress >= channelEnd) return 0;
    return this.progress / channelEnd;
  }

  /**
   * Frame của sprite sheet cho thời điểm hiện tại. ATTACK, HIT và CAST_SKILL đi theo `progress`, nên hình
   * luôn khớp với lúc trúng đòn và tung chiêu dù đổi thời lượng trong ANIMATION_TIMING.
   */
  get spriteFrame(): number {
    if (!this.sheet) return 0;
    const { frames, fps } = this.sheet.animations[this.current];
    const last = frames.length - 1;
    let index: number;
    switch (this.current) {
      case 'IDLE':
      case 'BLOCK':
        index = Math.floor(this.time * fps) % frames.length;
        break;
      case 'MOVE':
        index = Math.floor((((this.walkPhase - FOOTFALL_PHASE) / (Math.PI * 2)) % 1) * frames.length);
        break;
      case 'CAST_SKILL':
        // Frame cuối là lúc tung chiêu; mọi frame trước đó chia đều cho phần niệm.
        index = this.progress < channelEnd ? Math.floor((this.progress / channelEnd) * last) : last;
        break;
      default:
        index = Math.floor(this.progress * frames.length);
    }
    return frames[Math.min(last, Math.max(0, index))];
  }

  /** Bắt đầu nhát chém kế tiếp. Trả về false nếu đang có trạng thái ưu tiên bằng hoặc cao hơn. */
  requestAttack(): boolean {
    if (!this.canEnter('ATTACK')) return false;
    // Sprite sheet chỉ vẽ nhát chém xuống, nên kiếm khí cũng luôn quét xuống.
    this.step = this.sheet || this.combo === 0 || this.step === 1 ? 0 : 1;
    this.setCombo(this.combo + 1);
    this.enter('ATTACK');
    return true;
  }

  requestCast(kind: CastKind): boolean {
    if (!this.canEnter('CAST_SKILL')) return false;
    this.cast = kind;
    this.enter('CAST_SKILL');
    if (kind === 'bagua') this.hold = 'PENDING';
    return true;
  }

  /** Thôi giữ thế, nện xuống. */
  releaseHold(): void {
    this.hold = 'NONE';
  }

  /** Báo phím đỡ có đang giữ không. Vào BLOCK ngay, hoặc ngay khi trạng thái ưu tiên cao hơn kết thúc. */
  setBlocking(isHeld: boolean): void {
    this.isBlockHeld = isHeld;
    if (isHeld && this.canEnter('BLOCK')) this.enter('BLOCK');
  }

  /**
   * Phản ứng khi bị đánh: BLOCK_IMPACT nếu đang đỡ, ngược lại là HIT và ngắt mọi trạng thái.
   * Bên gọi phải kiểm tra i-frame trước.
   */
  takeHit(): HitReaction {
    if (this.current === 'BLOCK') {
      this.impactTime = 0;
      this.setSubState('BLOCK_IMPACT');
      return 'BLOCK_IMPACT';
    }
    this.setCombo(0);
    this.staggerTime = 0;
    this.enter('HIT');
    return 'HIT';
  }

  /** Choáng `seconds` giây: ngắt mọi trạng thái, kể cả đang đỡ. */
  stagger(seconds: number): void {
    this.setCombo(0);
    this.staggerTime = seconds;
    this.enter('HIT');
  }

  /** Về IDLE ngay lập tức, bỏ qua ưu tiên (đổi preset, inspector). */
  reset(): void {
    this.isBlockHeld = false;
    this.setCombo(0);
    if (this.current !== 'IDLE') this.enter('IDLE');
  }

  /**
   * @param speed tốc độ hiện tại theo tỉ lệ so với tối đa, 0..1
   * @param sideways phần chuyển động theo chiều ngang màn hình, 0..1; quyết định độ nghiêng người
   */
  update(dt: number, speed: number, sideways: number): void {
    this.clock += dt;
    this.time += dt;
    this.speed = speed;
    this.leanAmount += (sideways * speed - this.leanAmount) * (1 - Math.exp(-12 * dt));

    if (this.current !== 'ATTACK' && this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.setCombo(0);
    }

    this.advanceState(dt);
    this.advanceWalk(dt);

    this.samplePose(this.target);
    const blend = easeInOut(Math.min(1, this.time / BLEND_TIME[this.current]));
    for (const name of POSE_KEYS) {
      this.pose[name] = this.from[name] + (this.target[name] - this.from[name]) * blend;
    }
  }

  private get duration(): number {
    switch (this.current) {
      case 'ATTACK':
        return ANIMATION_TIMING.attack.duration;
      case 'CAST_SKILL':
        return ANIMATION_TIMING.cast.duration;
      case 'HIT':
        return Math.max(ANIMATION_TIMING.hit.duration, this.staggerTime);
      default:
        return Infinity;
    }
  }

  private canEnter(next: CharacterState): boolean {
    return STATE_PRIORITY[next] > STATE_PRIORITY[this.current];
  }

  private enter(next: CharacterState): void {
    const previous = this.current;
    this.current = next;
    this.sub = 'NONE';
    this.time = 0;
    this.hasFiredEvent = false;
    this.hold = 'NONE';
    // Lùi một chút để bước đầu tiên cũng phát sự kiện chạm đất.
    if (this.sheet && next === 'MOVE') this.walkPhase = FOOTFALL_PHASE - 1e-4;
    Object.assign(this.from, this.pose);
    this.events.onStateChange(next, 'NONE', previous);
  }

  private setSubState(sub: CharacterSubState): void {
    this.sub = sub;
    this.events.onStateChange(this.current, sub, this.current);
  }

  private setCombo(count: number): void {
    this.comboTimer = ANIMATION_TIMING.comboWindow;
    if (count === this.combo) return;
    this.combo = count;
    this.events.onComboChange(count);
  }

  private advanceState(dt: number): void {
    const { attack, cast, blockImpact } = ANIMATION_TIMING;
    switch (this.current) {
      case 'ATTACK':
        if (!this.hasFiredEvent && this.progress >= attack.hitFrame) {
          this.hasFiredEvent = true;
          this.events.onHitFrame(this.step);
        }
        break;
      case 'CAST_SKILL':
        if (this.hold !== 'NONE' && this.progress >= HOLD_AT) {
          this.time = HOLD_AT * cast.duration;
          if (this.hold === 'PENDING') {
            this.hold = 'HOLDING';
            this.events.onCastHold();
          }
          return;
        }
        if (!this.hasFiredEvent && this.progress >= cast.releaseFrame) {
          this.hasFiredEvent = true;
          this.events.onSkillRelease(this.cast);
        }
        break;
      case 'BLOCK':
        if (this.sub === 'BLOCK_IMPACT') {
          this.impactTime += dt;
          if (this.impactTime >= blockImpact.duration) this.setSubState('NONE');
        }
        if (this.sub === 'NONE' && !this.isBlockHeld) this.enter(this.locomotion);
        return;
      case 'IDLE':
      case 'MOVE':
        if (this.locomotion !== this.current) this.enter(this.locomotion);
        return;
    }
    if (this.time >= this.duration) {
      this.comboTimer = ANIMATION_TIMING.comboWindow;
      this.enter(this.isBlockHeld ? 'BLOCK' : this.locomotion);
    }
  }

  private get locomotion(): CharacterState {
    return this.speed > 0.05 ? 'MOVE' : 'IDLE';
  }

  /** Chân tiếp tục bước trong MOVE và bước chậm hơn khi vừa đi vừa giơ khiên. */
  private advanceWalk(dt: number): void {
    if (this.current !== 'MOVE' && this.current !== 'BLOCK') return;
    if (this.speed <= 0.05) return;
    const before = Math.floor(this.walkPhase / Math.PI - 0.5);
    this.walkPhase += dt * this.walkRate;
    const after = Math.floor(this.walkPhase / Math.PI - 0.5);
    // Bàn chân chạm đất mỗi khi hai chân dang rộng nhất.
    if (after !== before) this.events.onFootstep(after % 2 === 0 ? 1 : -1);
  }

  /** Tốc độ bước chân, radian mỗi giây; một vòng là hai bước. */
  private get walkRate(): number {
    if (!this.sheet || this.current !== 'MOVE') return 5 + 8.5 * this.speed;
    // Chạy hết tốc độ thì đúng fps của sheet; nghiêng nhẹ cần điều khiển thì chậm lại một chút.
    const { frames, fps } = this.sheet.animations.MOVE;
    return ((Math.PI * 2 * fps) / frames.length) * (0.6 + 0.4 * this.speed);
  }

  private samplePose(out: Pose): void {
    switch (this.current) {
      case 'IDLE':
        this.sampleIdle(out);
        break;
      case 'MOVE':
        this.sampleMove(out);
        break;
      case 'ATTACK':
        sampleClip(this.step === 0 ? CLIPS.slashDown : CLIPS.slashUp, this.progress, out);
        break;
      case 'CAST_SKILL':
        sampleClip(isThrust(this.cast) ? CLIPS.palm : CLIPS.cast, this.progress, out);
        if (this.channel > 0) {
          out.cape += Math.sin(this.clock * 28) * 0.07;
          out.weaponX += Math.sin(this.clock * 55) * 0.35 * this.channel;
        }
        break;
      case 'HIT':
        sampleClip(CLIPS.hit, this.progress, out);
        break;
      case 'BLOCK':
        this.sampleBlock(out);
        break;
    }
  }

  private sampleIdle(out: Pose): void {
    Object.assign(out, REST_POSE);
    const t = this.clock * IDLE_RATE;
    const breath = Math.sin(t);
    out.scaleY += breath * 0.025;
    out.scaleX -= breath * 0.018;
    out.headY += Math.sin(t - 0.6) * 0.7;
    out.head += Math.sin(t * 0.5) * 0.02;
    out.weaponY += Math.sin(t - 0.4) * 0.9;
    out.weapon += Math.sin(t - 0.8) * 0.045;
    out.shieldY += Math.sin(t - 0.5) * 0.7;
    out.cape += Math.sin(t * 0.7) * 0.05;
  }

  private sampleMove(out: Pose): void {
    Object.assign(out, REST_POSE);
    const swing = Math.sin(this.walkPhase);
    const lift = Math.abs(Math.cos(this.walkPhase));
    out.legLeft = swing * 0.62;
    out.legRight = -swing * 0.62;
    out.hipsY = lift * 2 - 0.8;
    out.lean = -0.05 - 0.1 * this.leanAmount;
    out.scaleY = 0.98 + lift * 0.035;
    out.headY = lift * 0.6;
    out.head = 0.05 * this.leanAmount;
    out.cape = -0.22 - 0.38 * this.leanAmount + Math.sin(this.walkPhase * 2) * 0.08;
    out.capeScale = 0.96;
    out.weapon = -0.55 + swing * 0.14;
    out.weaponX += swing * 1.6;
    out.shieldX -= swing * 1.4;
    out.shieldY += lift * 0.8;
  }

  private sampleBlock(out: Pose): void {
    Object.assign(out, BLOCK_POSE);
    if (this.speed > 0.05) {
      const swing = Math.sin(this.walkPhase) * 0.24;
      out.legLeft += swing;
      out.legRight -= swing;
    } else {
      out.scaleY += Math.sin(this.clock * 4) * 0.008;
    }
    if (this.sub === 'BLOCK_IMPACT') {
      const recoil = (1 - this.progress) ** 2;
      out.shieldX -= 7 * recoil;
      out.shield += 0.3 * recoil;
      out.torso += 0.2 * recoil;
      out.hipsX -= 3 * recoil;
      out.head += 0.12 * recoil;
      out.cape += 0.3 * recoil;
      if (this.sheet) out.hipsX += Math.sin(this.impactTime * SHEET_BLOCK_SHAKE.speed) * SHEET_BLOCK_SHAKE.amount * recoil;
    }
  }
}

/** Tốc độ nhịp thở, radian mỗi giây. */
const IDLE_RATE = 2.8;
