/**
 * @file Đường bay của Thanh Mộc Giao Long: bay lượn quanh người chơi, từ mây sà xuống, và các động tác của từng đòn (cuộn vòng, áp sát rồi quật đuôi, lặn, vọt lên, dừng lại gầm, bay vòng quanh Long Châu, vút lên mây rồi lao cắt qua sân).
 * Cũng cho biết thân đang ở đâu để tính trúng đòn. Không có hình và không gây sát thương: `SerpentBossSystem` cập nhật, `serpentSpecials` ra lệnh, `SerpentDragon` vẽ theo.
 * Số liệu ở `SERPENT_DRAGON` và `SERPENT_MOVES` trong serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_AURA, SERPENT_DRAGON, SERPENT_MOVES } from '../../data/serpentDragon';
import { SerpentOrb } from './SerpentOrb';
import { SerpentScars } from './SerpentScars';
import { SerpentTrail } from './SerpentTrail';

/** Phần của sân mà đường bay cần: né cột, và biết mép sân. */
export interface FlightSpace {
  readonly halfSize: number;
  resolveCircle(position: THREE.Vector3, radius: number): void;
}

/** Chỗ của mục tiêu gần nơi ra đòn nhất, và mục tiêu dày bao nhiêu ở đó. */
export interface Contact {
  x: number;
  z: number;
  /** Âm là không chạm tới được. */
  radius: number;
}

/** Hình quạt quanh một hướng, giống `Strike.arc`. */
interface Arc {
  readonly halfAngle: number;
  readonly aimX: number;
  readonly aimZ: number;
}

/**
 * `ORBIT` bay lượn bình thường, `ARRIVE` từ mây sà xuống, `COIL` bay vòng quanh một tâm, `RUSH` áp sát người chơi, `WHIP` đứng tại chỗ quật đuôi, `PLUNGE`
 * chúi xuống sàn, `HUNT` đuổi theo dưới sàn, `LEAP` vọt lên thành vòng cung, `SINK` kéo nốt thân xuống sau cú vọt, `REAR` gần như dừng
 * lại, ngẩng đầu dồn lực để gầm, `TETHER` bay vòng quanh Long Châu, `ASCEND` bay vút lên mây, `STRAFE` lao cắt qua sân theo một làn thẳng.
 */
type Mode = 'ORBIT' | 'ARRIVE' | 'COIL' | 'RUSH' | 'WHIP' | 'PLUNGE' | 'HUNT' | 'LEAP' | 'SINK' | 'REAR' | 'TETHER' | 'ASCEND' | 'STRAFE';

const { length: LENGTH, hover: HOVER } = SERPENT_DRAGON;
const TRAIL_STEP = 0.08;
/** Vết dài hơn thân một chút, để tính được hướng của chót đuôi. */
const TRAIL_SPARE = 0.6;
/** Số chỗ trên thân dùng để tính trúng đòn, và số điểm dựng dáng quật đuôi. */
const SEGMENTS = 32;
const POSE_POINTS = 53;
const POSE_STEP = LENGTH / (POSE_POINTS - 1);

/** Góc nhìn trước trên vòng bay, để đầu luôn hướng tới một điểm phía trước. */
const LOOK_AHEAD = 0.55;
/** Tới gần đích của cú lao cắt chừng này thì trở lại bay vòng. */
const ARRIVE_NEAR = 1.8;
/** Đích bay cách mép sân ít nhất chừng này. */
const EDGE = 2.6;
/** Vòng bay dẹt theo chiều sâu và lệch lên phía trên, để phần gần camera không chui xuống dưới HUD. */
const ORBIT_DEPTH = 0.78;
const ORBIT_SHIFT = 1.1;
/** Còn cách cột hoặc tường chừng này thì bắt đầu bẻ lái tránh. Chỉ bẻ lái chứ không đẩy vị trí, để thân không bị gãy khúc. */
const AVOID_RADIUS = 2.6;
const AVOID_STRENGTH = 1.3;
/** Số chỗ quanh người chơi được cân nhắc để đứng quật đuôi, và chỗ đó cách mép sân, cách cột ít nhất chừng này. */
const PIVOTS = 12;
const PIVOT_EDGE = 1.2;
/** Độ dốc lúc trồi lên khỏi sàn, radian. */
const SURFACE_PITCH = 0.75;

const { clamp, lerp, smoothstep, smootherstep } = THREE.MathUtils;
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export class SerpentFlight {
  /** Gáy rồng, chưa tính nhấp nhô. Âm theo trục y là đang ở dưới sàn. */
  readonly position = new THREE.Vector3();
  /** Hình đã tải xong và đang được vẽ. Chưa có thì quái hiện bằng hình thường. */
  isDrawn = false;
  /** Long Châu, trước miệng hoặc đang nằm trên sân. */
  readonly orb = new SerpentOrb();
  /** Vệt sét đọng trên sàn của tuyệt kỹ. */
  readonly scars = new SerpentScars();
  /** Kiệt sức nên bay thấp hơn chừng này. */
  sag = 0;
  /** Tăng mỗi khi cả thân nhảy sang chỗ khác, để hiệu ứng kéo theo không vẽ một vệt dài. */
  jumps = 0;

  private mode: Mode = 'ORBIT';
  /** Tăng mỗi khi tiếng gầm của `REAR` bật ra. */
  roars = 0;
  /** Số giây từ lúc vào chế độ hiện tại. */
  private time = 0;
  private readonly trail = new SerpentTrail(LENGTH + TRAIL_SPARE, TRAIL_STEP);
  /** Hướng bay chung, chưa tính nhịp đảo đầu. */
  private heading = 0;
  /** Đang bẻ lái nhanh bao nhiêu, radian mỗi giây. */
  private turning = 0;
  private clock = 0;
  private orbitTime = 0;
  private spin: 1 | -1 = 1;
  private sweeps = 0;
  private isSweeping = false;
  private readonly goal = new THREE.Vector3();
  /** Chỗ gần nhất còn cách cột và tường đủ xa. */
  private readonly clear = new THREE.Vector3();
  /** Tâm vòng cuộn, chỗ đứng quật đuôi, hoặc chỗ đáp, tuỳ chế độ. */
  private readonly anchor = new THREE.Vector3();
  private readonly from = new THREE.Vector3();

  // Cuộn vòng.
  private isCenterSet = false;
  private isLocked = false;
  private ring = 0;
  private ringEnd = 0;
  private shrink = 0;
  private ringPace = 0;

  // Quật đuôi. Dáng tính từ gáy ra chót đuôi, là khoảng cách tới gáy.
  private readonly pose = new Float32Array(POSE_POINTS * 2);
  private readonly lastPose = new Float32Array(POSE_POINTS * 2);
  private aim = 0;
  private halfArc = 0;
  /** Chỗ đứng quật đang chọn trong `PIVOTS`, âm là chưa chọn. */
  private pivotIndex = -1;
  private rushPace = 0;
  private gatherTime = 1;
  private whipTime = 0;
  /** Đang ở lượt quật ngược lại. */
  private isReturning = false;
  /** Âm là chưa quật. */
  private whipAge = -1;

  // Lặn và vọt.
  private pitch = 0;
  private isHolding = false;
  private leapTime = 1;

  // Lao cắt qua sân. `run` là đầu đã đi bao xa trên làn, âm là chưa vào.
  private run = 0;
  private laneX = 0;
  private laneZ = 0;
  private laneLength = 0;
  private laneSpeed = 0;
  private isLastRun = false;
  /** Số giây tới lúc đầu chạm đầu làn, của lượt đang chờ. Âm là không có lượt nào chờ. */
  private runDelay = -1;
  private readonly pending = { x: 0, z: 0, angle: 0, length: 0, speed: 0, isLast: false };

  private readonly segments = new Float32Array(SEGMENTS * 3);
  private hittable = 0;
  private readonly lastContact: Contact = { x: 0, z: 0, radius: 0 };
  private readonly probe = new THREE.Vector3();
  private readonly blend = new THREE.Vector3();

  constructor(private readonly space: FlightSpace) {}

  /** Cả thân đang ở dưới sàn hoặc quá cao, nên không gì đánh trúng được. */
  get isHidden(): boolean {
    return this.hittable === 0;
  }
  /** Đầu đang ở dưới sàn. */
  get isDiving(): boolean {
    return this.position.y < 0;
  }
  /** Đang làm một động tác của đòn đánh, chưa trở lại bay lượn. */
  get isManeuvering(): boolean {
    return this.mode !== 'ORBIT' && this.mode !== 'ARRIVE';
  }
  /** Thân đang siết lại thành tường, không đi bộ xuyên qua được. */
  get isWall(): boolean {
    return this.mode === 'COIL' && this.isLocked;
  }
  /** Đã ngẩng đầu dồn lực được bao lâu, âm là không dồn lực. */
  get rearTime(): number {
    return this.mode === 'REAR' ? this.time : -1;
  }
  /** Tâm vòng cuộn. */
  get center(): Readonly<THREE.Vector3> {
    return this.anchor;
  }
  /** Hướng đầu đang bay tới, theo trục ngang màn hình: -1 là hẳn sang trái, 1 là hẳn sang phải. */
  get sideways(): number {
    return Math.cos(this.direction);
  }
  /** Chỗ vừa hỏi gần nhất bằng `contactAt` hoặc `strikeAt`, tức là chỗ đòn đang trúng. */
  get hitPoint(): Readonly<Contact> {
    return this.lastContact;
  }

  private get direction(): number {
    const { weave } = SERPENT_DRAGON;
    return this.heading + Math.sin(this.clock * weave.speed) * weave.angle;
  }

  /** Bắt đầu từ trên mây, sẽ sà xuống đúng chỗ này. */
  arriveAt(x: number, z: number): void {
    this.heading = this.turning = this.clock = this.orbitTime = this.sweeps = 0;
    this.spin = 1;
    this.isSweeping = this.isHolding = this.isLocked = false;
    this.anchor.set(x, HOVER, z);
    const [dx, dy, dz] = SERPENT_MOVES.arrival.from;
    this.from.set(x + dx, dy, z + dz);
    this.enter('ARRIVE');
    this.position.copy(this.from);
    this.stretch(-1, 0.4);
    this.measure();
  }

  /** Bay vòng quanh người chơi, tâm vòng đuổi theo họ cho tới khi `tighten`. */
  encircle(radius: number): void {
    this.enter('COIL');
    this.ring = radius;
    this.isCenterSet = this.isLocked = false;
  }

  /** Khoá tâm vòng rồi siết dần còn `radius` trong `seconds` giây. Từ đây thân là tường. */
  tighten(radius: number, seconds: number): void {
    this.isLocked = true;
    this.shrink = (this.ring - radius) / seconds;
    this.ringEnd = radius;
  }

  /** Áp sát người chơi, tới chỗ có thể quật một vùng rộng `halfArc` radian mỗi bên qua họ. Bám theo họ cho tới khi `gather`. */
  rush(halfArc: number): void {
    const { direction } = this;
    this.enter('RUSH');
    this.heading = direction;
    this.rushPace = SERPENT_DRAGON.speed;
    this.halfArc = halfArc;
    this.pivotIndex = -1;
    this.anchor.copy(this.position);
  }
  /** Hướng giữa của vùng quật, radian. */
  get whipAngle(): number {
    return this.aim;
  }

  /**
   * Khoá chỗ đứng đã chọn trong `rush`, dừng lại ở đó và thu đuôi về một phía, chuẩn bị quật.
   * @param seconds thu đuôi trong bao lâu
   * @returns quật từ phía nào: 1 là theo chiều góc tăng dần
   */
  gather(seconds: number): 1 | -1 {
    this.enter('WHIP');
    this.gatherTime = seconds;
    this.isReturning = false;
    this.whipAge = -1;
    // Thu về phía thân đang nằm sẵn, để đuôi không phải vòng qua đầu.
    this.trail.sample(LENGTH * 0.6, this.probe);
    const lying = wrap(Math.atan2(this.probe.z - this.position.z, this.probe.x - this.position.x) - this.aim);
    this.spin = lying < 0 ? 1 : -1;
    this.bend();
    return this.spin;
  }
  /** Chỗ đầu rồng sẽ dừng hẳn khi quật. */
  get pivot(): Readonly<THREE.Vector3> {
    return this.anchor;
  }
  /** Quật đuôi quét hết vùng trong `seconds` giây. */
  whip(seconds: number): void {
    this.whipTime = seconds;
    this.whipAge = 0;
  }
  /**
   * Giữ đuôi ở cuối cú quật, chờ `whip` lần nữa để quật ngược lại.
   * @returns lượt sau quật từ phía nào, như `gather`
   */
  recoil(): 1 | -1 {
    this.isReturning = true;
    this.whipAge = -1;
    return this.spin === 1 ? -1 : 1;
  }
  /** Chót đuôi. Trả về cùng một object cho mọi lần gọi. */
  get tail(): Readonly<THREE.Vector3> {
    this.sample(LENGTH, this.probe);
    return this.probe;
  }
  /** Đuôi đã quật xong. */
  get isWhipDone(): boolean {
    return this.whipAge >= this.whipTime * (1 + SERPENT_MOVES.whip.lag);
  }

  /** Thân có vừa quét qua chỗ này ở frame này không, chỉ tính lúc đang quật. */
  hasSwept(x: number, z: number, radius: number): boolean {
    if (this.mode !== 'WHIP' || this.whipAge < 0) return false;
    const { pose, lastPose, position } = this;
    const reach = radius + SERPENT_MOVES.hit.width;
    for (let i = 0; i < pose.length; i += 2) {
      const fromX = position.x + lastPose[i];
      const fromZ = position.z + lastPose[i + 1];
      const dx = pose[i] - lastPose[i];
      const dz = pose[i + 1] - lastPose[i + 1];
      const lengthSq = dx * dx + dz * dz;
      const along = lengthSq > 0 ? clamp(((x - fromX) * dx + (z - fromZ) * dz) / lengthSq, 0, 1) : 0;
      if (Math.hypot(fromX + dx * along - x, fromZ + dz * along - z) <= reach) return true;
    }
    return false;
  }

  /** Nhổm lên rồi chúi đầu xuống sàn, sau đó tự đuổi theo người chơi ở dưới. */
  dive(): void {
    const { direction } = this;
    this.enter('PLUNGE');
    this.heading = direction;
    this.pitch = 0;
    this.isHolding = false;
  }

  /** Đứng yên dưới chỗ này, chờ vọt lên. */
  hold(): void {
    this.isHolding = true;
  }

  /** Dừng lại ngẩng đầu dồn lực, cho tới `resume`. */
  rear(): void {
    this.enter('REAR');
  }
  /** Tiếng gầm dồn lực bật ra. */
  roar(): void {
    this.roars++;
  }

  /** Bay vòng bán kính `radius` quanh (x, z), theo chiều đang bay sẵn. */
  tether(x: number, z: number, radius: number, speed: number): void {
    const { direction, position } = this;
    this.enter('TETHER');
    this.heading = direction;
    this.anchor.set(x, 0, z);
    this.ring = radius;
    this.ringPace = speed;
    this.spin = (position.x - x) * Math.sin(direction) - (position.z - z) * Math.cos(direction) > 0 ? 1 : -1;
  }

  /** Đổi tốc độ bay vòng quanh Long Châu. */
  setPace(speed: number): void {
    this.ringPace = speed;
  }

  /** Bay vút lên khuất vào mây, chờ ở đó tới khi có lượt `strafe`. */
  ascend(): void {
    const { direction } = this;
    this.enter('ASCEND');
    this.heading = direction;
    this.pitch = 0;
    this.runDelay = -1;
  }

  /**
   * Lao cắt qua sân theo làn từ (x, z) theo hướng `angle`, đầu chạm đầu làn sau `delay` giây. Lượt trước, nếu còn, cứ bay tiếp tới lúc đó.
   * Gọi lại mỗi frame để dời làn cũng được, cho tới khi đầu bắt đầu lấy đà (`runUp`).
   * @param isLast lượt cuối: chậm dần rồi dừng lại giữa sân
   */
  strafe(x: number, z: number, angle: number, length: number, speed: number, delay: number, isLast: boolean): void {
    const { pending } = this;
    pending.x = x;
    pending.z = z;
    pending.angle = angle;
    pending.length = length;
    pending.speed = speed;
    pending.isLast = isLast;
    this.runDelay = delay;
  }
  /** Làn vừa vạch. */
  get lane(): Readonly<{ length: number }> {
    return this.pending;
  }
  /** Chỗ đầu rồng dừng lại ở lượt cuối. Trả về cùng một object cho mọi lần gọi. */
  get landing(): Readonly<THREE.Vector3> {
    return this.placeOnLane(this.laneLength * SERPENT_MOVES.strafe.stop, this.probe);
  }
  /** Đầu đã bay khỏi cuối làn, hoặc đã dừng hẳn ở lượt cuối. */
  get isRunDone(): boolean {
    if (this.mode !== 'STRAFE') return false;
    return this.run >= (this.isLastRun ? this.laneLength * SERPENT_MOVES.strafe.stop - 0.3 : this.laneLength);
  }
  /** Thân có đang phủ qua chỗ này trong làn không. */
  isInRun(x: number, z: number, halfWidth: number): boolean {
    if (this.mode !== 'STRAFE') return false;
    const dx = x - this.laneX;
    const dz = z - this.laneZ;
    const along = dx * Math.cos(this.heading) + dz * Math.sin(this.heading);
    const across = Math.abs(dz * Math.cos(this.heading) - dx * Math.sin(this.heading));
    return across <= halfWidth && along <= this.run + SERPENT_MOVES.hit.head && along >= this.run - LENGTH;
  }

  /** Vọt lên khỏi sàn ngay chỗ đang nấp hoặc vừa cắm xuống, bay thành vòng cung rồi cắm xuống (x, z). */
  leap(x: number, z: number, seconds: number): void {
    const isBuried = this.mode === 'HUNT';
    this.position.y = -1;
    this.from.copy(this.position);
    this.anchor.set(x, -1, z);
    this.heading = Math.atan2(z - this.from.z, x - this.from.x);
    this.leapTime = seconds;
    this.enter('LEAP');
    // Vọt tiếp ngay sau cú trước thì thân còn trên không, cứ để nó nối theo đầu.
    if (!isBuried) return;
    this.trail.rebuild(this.probe, (distance, out) => out.copy(this.from).setY(-1 - distance));
    this.jumps++;
  }

  /** Bỏ động tác đang làm và bay lượn tiếp từ đúng dáng hiện tại. */
  resume(): void {
    this.orb.recall();
    this.scars.fadeOut(SERPENT_AURA.scar.fade);
    if (!this.isManeuvering) return;
    if (this.mode === 'REAR') {
      this.enter('ORBIT');
      return;
    }
    if (this.mode === 'WHIP') {
      this.trail.rebuild(this.probe, (distance, out) => this.sample(Math.min(LENGTH, distance), out));
      // Đầu quay về phía ngược với thân.
      this.heading = Math.atan2(-this.pose[3], -this.pose[2]);
    }
    this.clock = this.turning = this.orbitTime = 0;
    this.isSweeping = this.isLocked = this.isHolding = false;
    this.enter('ORBIT');
  }

  /**
   * @param speed tốc độ bay lượn, đã nhân mọi hệ số
   * @param target chỗ người chơi đang đứng
   */
  update(dt: number, speed: number, target: Readonly<THREE.Vector3>): void {
    this.time += dt;
    this.scars.advance(dt);
    switch (this.mode) {
      case 'ORBIT':
        this.orbit(dt, speed, target);
        break;
      case 'REAR':
        this.orbit(dt, speed * SERPENT_MOVES.rearPace, target);
        break;
      case 'ARRIVE':
        this.arrive();
        break;
      case 'COIL':
        this.circle(dt, target);
        break;
      case 'RUSH':
        this.choosePivot(target);
        this.approach(dt);
        break;
      case 'WHIP':
        this.turnBody(dt);
        break;
      case 'PLUNGE':
        this.plunge(dt);
        break;
      case 'HUNT':
        this.hunt(dt, target);
        break;
      case 'LEAP':
        this.fly();
        break;
      case 'TETHER':
        this.steerRing(dt, this.ring + Math.sin(this.time * 2.4) * SERPENT_MOVES.tether.sway, this.ringPace, SERPENT_MOVES.tether.turnRate);
        break;
      case 'ASCEND':
        this.climb(dt);
        break;
      case 'STRAFE':
        this.pass(dt);
        break;
      case 'SINK':
        this.position.y -= SERPENT_MOVES.dive.feed * dt;
        if (this.time * SERPENT_MOVES.dive.feed > LENGTH) this.surface(target);
        break;
    }
    this.trail.push(this.position);
    this.measure();
  }

  /** Điểm trên trục thân, cách gáy `distance`. */
  sample(distance: number, out: THREE.Vector3): void {
    this.trail.sample(distance, out);
    if (this.mode !== 'WHIP') return;
    const at = clamp(distance / POSE_STEP, 0, POSE_POINTS - 1.001);
    const i = Math.floor(at) * 2;
    const share = at - Math.floor(at);
    const { pose, position } = this;
    this.blend.set(
      position.x + lerp(pose[i], pose[i + 2], share), HOVER - SERPENT_MOVES.whip.drop * Math.min(1, distance / 4), position.z + lerp(pose[i + 1], pose[i + 3], share),
    );
    out.lerp(this.blend, smootherstep(this.time, 0, this.gatherTime));
  }

  /** Chỗ của thân gần (x, z) nhất. Trả về cùng một object cho mọi lần gọi. */
  contactAt(x: number, z: number): Contact {
    return this.strikeAt(x, z);
  }

  /** Như `contactAt`, nhưng chỉ xét phần thân nằm trong hình quạt nhìn từ (x, z). */
  strikeAt(x: number, z: number, arc?: Arc): Contact {
    const { segments, lastContact } = this;
    let best = Infinity;
    lastContact.radius = -Infinity;
    for (let i = 0; i < segments.length; i += 3) {
      const radius = segments[i + 2];
      if (radius < 0) continue;
      const dx = segments[i] - x;
      const dz = segments[i + 1] - z;
      const gap = Math.hypot(dx, dz) - radius;
      if (gap >= best) continue;
      if (arc && Math.abs(Math.atan2(arc.aimX * dz - arc.aimZ * dx, arc.aimX * dx + arc.aimZ * dz)) > arc.halfAngle) continue;
      best = gap;
      lastContact.x = segments[i];
      lastContact.z = segments[i + 1];
      lastContact.radius = radius;
    }
    return lastContact;
  }

  /** Thân có vắt qua làn thẳng từ (x, z) theo hướng đơn vị này không. Có thì `hitPoint` là khúc nằm trong làn. */
  touchesLane(x: number, z: number, directionX: number, directionZ: number, length: number, halfWidth: number): boolean {
    const { segments, lastContact } = this;
    for (let i = 0; i < segments.length; i += 3) {
      const radius = segments[i + 2];
      if (radius < 0) continue;
      const dx = segments[i] - x;
      const dz = segments[i + 1] - z;
      const along = dx * directionX + dz * directionZ;
      if (along < -radius || along > length + radius || Math.abs(dz * directionX - dx * directionZ) > halfWidth + radius) continue;
      lastContact.x = segments[i];
      lastContact.z = segments[i + 1];
      lastContact.radius = radius;
      return true;
    }
    return false;
  }

  private enter(mode: Mode): void {
    this.mode = mode;
    this.time = 0;
  }

  /** Duỗi thẳng thân phía sau đầu, ngược hướng bay. `rise` là mỗi đơn vị chiều dài thì thân cao thêm bao nhiêu (âm là thấp đi). */
  private stretch(side: 1 | -1, rise: number): void {
    const { x, y, z } = this.position;
    const flat = Math.sqrt(1 - rise * rise) * side;
    const dx = Math.cos(this.heading) * flat;
    const dz = Math.sin(this.heading) * flat;
    this.trail.rebuild(this.probe, (distance, out) => out.set(x + dx * distance, y + rise * distance, z + dz * distance));
    this.jumps++;
  }

  /** Đường cong bậc hai từ trên mây, tới nơi thì vừa đúng tốc độ và hướng bay lượn. */
  private arrive(): void {
    const { time } = SERPENT_MOVES.arrival;
    const t = Math.min(1, this.time / time);
    const { from, anchor, position } = this;
    const a = (1 - t) ** 2;
    const b = 2 * t * (1 - t);
    const c = t * t;
    const bendX = anchor.x - (SERPENT_DRAGON.speed * time) / 2;
    position.set(from.x * a + bendX * b + anchor.x * c, from.y * a + anchor.y * (b + c), from.z * a + anchor.z * (b + c));
    if (t < 1) return;
    this.heading = this.clock = 0;
    this.enter('ORBIT');
  }

  private orbit(dt: number, speed: number, target: Readonly<THREE.Vector3>): void {
    const { turnRate, turnEase, orbitRadius, orbitTime, sweepAngles } = SERPENT_DRAGON;
    const { position, goal } = this;
    // Chậm cả nhịp bay lẫn nhịp bẻ lái, nên bay chậm vẫn đi đúng đường cong cũ.
    const pace = (dt * speed) / SERPENT_DRAGON.speed;
    this.clock += pace;
    const { x } = target;
    const z = target.z - ORBIT_SHIFT;
    if (this.isSweeping) {
      if (Math.hypot(goal.x - position.x, goal.z - position.z) < ARRIVE_NEAR) {
        this.isSweeping = false;
        this.orbitTime = 0;
        this.spin = this.spin === 1 ? -1 : 1;
      }
    } else {
      this.orbitTime += pace;
      const angle = Math.atan2((position.z - z) / ORBIT_DEPTH, position.x - x) + LOOK_AHEAD * this.spin;
      this.head(x + Math.cos(angle) * orbitRadius, z + Math.sin(angle) * orbitRadius * ORBIT_DEPTH);
      if (this.orbitTime >= orbitTime) {
        this.isSweeping = true;
        const sweep = sweepAngles[this.sweeps++ % sweepAngles.length];
        // Lao sang phía xa hơn của trục này, để luôn cắt qua gần người chơi.
        const away = (position.x - x) * Math.cos(sweep) + (position.z - z) * Math.sin(sweep) > 0 ? -1 : 1;
        this.head(x + Math.cos(sweep) * orbitRadius * 1.4 * away, z + Math.sin(sweep) * orbitRadius * 1.4 * ORBIT_DEPTH * away);
      }
    }
    this.space.resolveCircle(this.clear.copy(position), AVOID_RADIUS);
    const ahead = Math.max(0.01, Math.hypot(goal.x - position.x, goal.z - position.z));
    const wanted = Math.atan2(
      (goal.z - position.z) / ahead + (this.clear.z - position.z) * AVOID_STRENGTH,
      (goal.x - position.x) / ahead + (this.clear.x - position.x) * AVOID_STRENGTH,
    );
    const steering = clamp(wrap(wanted - this.heading) * 2.5, -turnRate, turnRate);
    this.turning += (steering - this.turning) * (1 - Math.exp(-pace / turnEase));
    this.heading += this.turning * pace;
    this.move(this.direction, speed * dt);
    position.y += (HOVER - this.sag - position.y) * (1 - Math.exp(-SERPENT_MOVES.rise * dt));
  }

  /** Đích của đường bay lượn, giữ trong sân. */
  private head(x: number, z: number): void {
    const limit = this.space.halfSize - EDGE;
    this.goal.set(clamp(x, -limit, limit), 0, clamp(z, -limit, limit));
  }

  private move(angle: number, distance: number): void {
    this.position.x += Math.cos(angle) * distance;
    this.position.z += Math.sin(angle) * distance;
  }

  private circle(dt: number, target: Readonly<THREE.Vector3>): void {
    const { speed, closingSpeed, turnRate, follow, margin } = SERPENT_MOVES.coil;
    const { anchor, position } = this;
    if (!this.isCenterSet) {
      this.isCenterSet = true;
      anchor.copy(target);
      const { direction } = this;
      this.heading = direction;
      this.spin = (position.x - anchor.x) * Math.sin(direction) - (position.z - anchor.z) * Math.cos(direction) > 0 ? 1 : -1;
    }
    if (this.isLocked) {
      this.ring = Math.max(this.ringEnd, this.ring - this.shrink * dt);
    } else {
      const limit = this.space.halfSize - margin;
      const dx = clamp(target.x, -limit, limit) - anchor.x;
      const dz = clamp(target.z, -limit, limit) - anchor.z;
      const step = Math.min(1, (follow * dt) / Math.max(1e-6, Math.hypot(dx, dz)));
      anchor.x += dx * step;
      anchor.z += dz * step;
    }
    this.steerRing(dt, this.ring, this.isLocked ? closingSpeed : speed, turnRate);
  }

  /** Bẻ lái bay theo vòng tròn bán kính `ring` quanh `anchor`. */
  private steerRing(dt: number, ring: number, pace: number, turnRate: number): void {
    const { anchor, position } = this;
    const outX = position.x - anchor.x;
    const outZ = position.z - anchor.z;
    const away = Math.max(0.5, Math.hypot(outX, outZ));
    const outward = clamp((ring - away) * 1.5, -1.3, 1.3);
    const wanted = Math.atan2((outX * this.spin + outZ * outward) / away, (-outZ * this.spin + outX * outward) / away);
    const turn = wrap(wanted - this.heading);
    // Cộng sẵn độ cong của chính vòng tròn, nên bay đúng vòng chứ không văng ra ngoài.
    this.heading += (clamp(turn * 14, -turnRate, turnRate) + (this.spin * pace * Math.max(0, Math.cos(turn))) / Math.max(away, 1.5)) * dt;
    this.move(this.heading, pace * dt);
    position.y += (HOVER - position.y) * (1 - Math.exp(-SERPENT_MOVES.rise * dt));
  }

  /** Bay vút lên, quay dần về phía xa camera. Có lượt lao đang chờ thì vào làn đúng lúc. */
  private climb(dt: number): void {
    const { climb, climbPitch, ceiling } = SERPENT_MOVES.strafe;
    const { pitchRate } = SERPENT_MOVES.dive;
    this.pitch += clamp(climbPitch - this.pitch, -pitchRate * dt, pitchRate * dt);
    this.heading += clamp(wrap(-Math.PI / 2 - this.heading), -2 * dt, 2 * dt);
    if (this.position.y < ceiling) {
      this.move(this.heading, Math.cos(this.pitch) * climb * dt);
      this.position.y += Math.sin(this.pitch) * climb * dt;
    }
    this.startRun(dt);
  }

  private pass(dt: number): void {
    const { stop } = SERPENT_MOVES.strafe;
    // Lượt cuối hãm dần để dừng êm giữa sân.
    const end = this.laneLength * stop;
    const speed = this.isLastRun ? Math.min(this.laneSpeed, Math.max(0, end - this.run) * 5) : this.laneSpeed;
    this.run += speed * dt;
    this.placeOnLane(this.run, this.position);
    this.startRun(dt);
  }

  /** Tới giờ thì chuyển sang lượt đang chờ: cả thân nhảy ra ngoài đầu làn mới, lúc đó còn khuất ngoài khung hình. */
  private startRun(dt: number): void {
    if (this.runDelay < 0) return;
    this.runDelay -= dt;
    const { pending } = this;
    if (this.runDelay * pending.speed > SERPENT_MOVES.strafe.runUp) return;
    this.enter('STRAFE');
    this.laneX = pending.x;
    this.laneZ = pending.z;
    this.heading = pending.angle;
    this.laneLength = pending.length;
    this.laneSpeed = pending.speed;
    this.isLastRun = pending.isLast;
    this.run = -this.runDelay * pending.speed;
    this.runDelay = -1;
    this.placeOnLane(this.run, this.position);
    this.trail.rebuild(this.probe, (distance, out) => this.placeOnLane(this.run - distance, out));
    this.jumps++;
  }

  /** Điểm trên đường lao, cách đầu làn `run`. Ngoài hai đầu làn thì đường bay cao dần. */
  private placeOnLane(run: number, out: THREE.Vector3): THREE.Vector3 {
    const { low, rise, sway } = SERPENT_MOVES.strafe;
    const over = Math.max(0, -run, this.isLastRun ? 0 : run - this.laneLength);
    const side = Math.sin(run * 0.55) * sway;
    const cos = Math.cos(this.heading);
    const sin = Math.sin(this.heading);
    return out.set(this.laneX + cos * run - sin * side, low + over * over * rise, this.laneZ + sin * run + cos * side);
  }

  /**
   * Chọn chỗ đứng quật và hướng quật: gần đầu rồng, không vướng cột, và phần đuôi thò ra ngoài sân ít nhất.
   * Chỗ đang chọn được ưu tiên, để rồng không đổi ý liên tục.
   */
  private choosePivot(target: Readonly<THREE.Vector3>): void {
    const { distance, aside } = SERPENT_MOVES.whip;
    const { clear, position, anchor, space, halfArc } = this;
    const limit = space.halfSize - PIVOT_EDGE;
    const current = this.pivotIndex;
    let best = Infinity;
    for (let i = 0; i < PIVOTS; i++) {
      const side = (i / PIVOTS) * Math.PI * 2;
      clear.set(clamp(target.x + Math.cos(side) * distance, -limit, limit), HOVER, clamp(target.z + Math.sin(side) * distance, -limit, limit));
      space.resolveCircle(clear, PIVOT_EDGE);
      const away = Math.hypot(target.x - clear.x, target.z - clear.z);
      const toTarget = Math.atan2(target.z - clear.z, target.x - clear.x);
      const cost = Math.hypot(clear.x - position.x, clear.z - position.z) * 0.35 + Math.abs(away - distance) * 3 - (i === current ? 1 : 0);
      for (let turn = -1; turn <= 1; turn++) {
        const aim = toTarget + turn * aside;
        let outside = 0;
        for (let k = -2; k <= 2; k++) {
          const angle = aim + (k / 2) * halfArc;
          outside += Math.max(0, Math.abs(clear.x + Math.cos(angle) * WHIP_REACH) - space.halfSize)
            + Math.max(0, Math.abs(clear.z + Math.sin(angle) * WHIP_REACH) - space.halfSize);
        }
        const total = cost + outside * 0.6 + Math.abs(turn) * 0.4;
        if (total >= best) continue;
        best = total;
        this.pivotIndex = i;
        this.aim = aim;
        anchor.copy(clear).setY(HOVER);
      }
    }
  }

  /** Bẻ lái bay tới `anchor`, gần tới thì chậm dần. */
  private approach(dt: number): void {
    const { chase, turnRate } = SERPENT_MOVES.whip;
    const { anchor, position } = this;
    const dx = anchor.x - position.x;
    const dz = anchor.z - position.z;
    const turn = wrap(Math.atan2(dz, dx) - this.heading);
    this.heading += clamp(turn * 14, -turnRate, turnRate) * dt;
    const pace = Math.min(chase, Math.hypot(dx, dz) * 6) * Math.max(0.35, Math.cos(turn));
    this.rushPace += (pace - this.rushPace) * (1 - Math.exp(-dt / 0.08));
    this.move(this.heading, this.rushPace * dt);
    position.y += (HOVER - position.y) * (1 - Math.exp(-SERPENT_MOVES.rise * dt));
  }

  private turnBody(dt: number): void {
    const { position, anchor } = this;
    if (this.whipAge < 0 && !this.isReturning) {
      this.approach(dt);
    } else {
      const ease = 1 - Math.exp(-dt / SERPENT_MOVES.whip.stop);
      position.x += (anchor.x - position.x) * ease;
      position.z += (anchor.z - position.z) * ease;
      position.y += (HOVER - position.y) * ease;
    }
    if (this.whipAge >= 0) this.whipAge += dt;
    this.lastPose.set(this.pose);
    this.bend();
  }

  /** Dựng dáng thân uốn chữ S từ gáy ra đuôi. Đuôi đi sau đầu một nhịp, nên cú quật có độ dẻo. */
  private bend(): void {
    const { wave, coils, pull, lag } = SERPENT_MOVES.whip;
    const { pose, aim, halfArc, spin } = this;
    const start = -halfArc - pull * smoothstep(this.time, 0, this.gatherTime);
    let x = 0;
    let z = 0;
    for (let i = 0; i < POSE_POINTS; i++) {
      pose[i * 2] = x;
      pose[i * 2 + 1] = z;
      const part = i / (POSE_POINTS - 1);
      const swung = this.whipAge < 0 ? 0 : smoothstep(this.whipAge / this.whipTime - lag * part, 0, 1);
      const turned = lerp(start, halfArc + pull * 0.5, this.isReturning ? 1 - swung : swung);
      const angle = aim + spin * (turned + wave * Math.sin(part * coils * Math.PI * 2));
      x += Math.cos(angle) * POSE_STEP;
      z += Math.sin(angle) * POSE_STEP;
    }
  }

  private plunge(dt: number): void {
    const { speed, hop, hopPitch, divePitch, pitchRate, depth } = SERPENT_MOVES.dive;
    const wanted = this.time < hop ? hopPitch : -divePitch;
    this.pitch += clamp(wanted - this.pitch, -pitchRate * dt, pitchRate * dt);
    this.move(this.heading, Math.cos(this.pitch) * speed * dt);
    this.position.y += Math.sin(this.pitch) * speed * dt;
    if (this.position.y < -depth) this.enter('HUNT');
  }

  /** Bóng đuổi theo người chơi. Đầu vẫn đi sâu xuống mãi, nhờ vậy phần thân còn trên mặt sàn bị kéo xuống hết. */
  private hunt(dt: number, target: Readonly<THREE.Vector3>): void {
    const { chase, feed } = SERPENT_MOVES.dive;
    const { position } = this;
    position.y -= feed * dt;
    if (this.isHolding) return;
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    const step = Math.min(1, (chase * dt) / Math.max(1e-6, Math.hypot(dx, dz)));
    position.x += dx * step;
    position.z += dz * step;
  }

  private fly(): void {
    const t = Math.min(1, this.time / this.leapTime);
    const { position, from, anchor } = this;
    position.lerpVectors(from, anchor, t);
    position.y = -1 + 4 * (SERPENT_MOVES.dive.height + 1) * t * (1 - t);
    if (t >= 1) this.enter('SINK');
  }

  /** Trồi lên ở chỗ xa người chơi, trong sân và không vướng cột, bay theo chiều vòng quanh họ. */
  private surface(target: Readonly<THREE.Vector3>): void {
    const { surfaceDistance, surfaceDepth } = SERPENT_MOVES.dive;
    const limit = this.space.halfSize - EDGE;
    const base = Math.atan2(this.position.z - target.z, this.position.x - target.x);
    let best = -Infinity;
    for (let i = 0; i < 8; i++) {
      const angle = base + (i * Math.PI) / 4;
      this.clear.set(
        clamp(target.x + Math.cos(angle) * surfaceDistance, -limit, limit), 0, clamp(target.z + Math.sin(angle) * surfaceDistance, -limit, limit),
      );
      this.space.resolveCircle(this.clear, 1);
      const distance = Math.hypot(this.clear.x - target.x, this.clear.z - target.z);
      if (distance <= best + 0.5) continue;
      best = distance;
      this.position.set(this.clear.x, -surfaceDepth, this.clear.z);
    }
    this.spin = 1;
    this.heading = Math.atan2(this.position.x - target.x, -(this.position.z - target.z));
    this.clock = this.turning = this.orbitTime = 0;
    this.isSweeping = this.isHolding = false;
    this.enter('ORBIT');
    this.stretch(-1, -Math.sin(SURFACE_PITCH));
  }

  /** Ghi lại chỗ của thân ở frame này cho việc tính trúng đòn. */
  private measure(): void {
    const { width, head, floor, ceiling } = SERPENT_MOVES.hit;
    const { segments, probe } = this;
    this.hittable = 0;
    for (let i = 0; i < SEGMENTS; i++) {
      const part = i / (SEGMENTS - 1);
      this.sample(part * LENGTH, probe);
      const isReachable = probe.y > floor && probe.y < ceiling;
      if (isReachable) this.hittable++;
      segments[i * 3] = probe.x;
      segments[i * 3 + 1] = probe.z;
      segments[i * 3 + 2] = isReachable ? (i === 0 ? head : width * bodyWidthAt(part)) : -1;
    }
  }
}

/** Bề dày thân so với chỗ to nhất. `part` là 0 ở gáy, 1 ở chót đuôi. */
export function bodyWidthAt(part: number): number {
  const neck = 0.88 + 0.12 * Math.min(1, part / 0.2);
  const tail = Math.min(1, (1 - part) / 0.6);
  return neck * (0.1 + 0.9 * Math.sin((tail * Math.PI) / 2));
}

/** Quật đuôi với tới đâu, tính từ đầu rồng: khoảng cách thẳng từ gáy tới chót đuôi khi thân uốn chữ S. */
export const WHIP_REACH = ((): number => {
  const { wave, coils } = SERPENT_MOVES.whip;
  let x = 0;
  let z = 0;
  for (let i = 0; i < POSE_POINTS - 1; i++) {
    const angle = wave * Math.sin((i / (POSE_POINTS - 1)) * coils * Math.PI * 2);
    x += Math.cos(angle) * POSE_STEP;
    z += Math.sin(angle) * POSE_STEP;
  }
  return Math.hypot(x, z);
})();
