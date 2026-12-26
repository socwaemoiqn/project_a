/**
 * @file Uy áp quanh Thanh Mộc Giao Long: khói giông cuộn quanh thân, tia sét luôn quấn quanh thân, đợt sét lớn chạy từ đuôi lên đầu, mắt rực lửa kéo vệt sáng, bụi và lá cuốn dưới sân, sóng khí và Long Châu loé lúc gầm, tia sét nối tới Long Châu trên sân, vệt sét đọng trên sàn của tuyệt kỹ, và sét ngả cam khi nổi giận.
 * `SerpentDragon` tạo, gọi `update` sau khi dựng xong thân và đọc `flashAt` để mây vẽ loé theo sét. Số liệu ở `SERPENT_AURA` và `SERPENT_ROAR` trong serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_AURA, SERPENT_ROAR } from '../../data/serpentDragon';
import { GlowBatch, paintHalo } from './GlowBatch';
import { GlowStrip } from './GlowStrip';
import { PuffBatch } from './PuffBatch';
import { SCAR_COUNT, type Scar } from './SerpentScars';

/** Những gì vùng uy áp cần biết về con rồng. */
export interface SerpentShape {
  /**
   * Một điểm quanh thân, theo hướng nhìn của camera.
   * @param part 0 ở gáy, 1 ở chót đuôi
   * @param turn góc quanh thân, 0 là phía gần camera
   * @param reach khoảng cách tới trục thân, 1 là vừa chạm da
   */
  surfaceAt(part: number, turn: number, reach: number, out: THREE.Vector3): void;
  /** Vị trí mắt đang nhìn thấy. Trả về mắt lộ ra bao nhiêu, 0..1. */
  eyeAt(out: THREE.Vector3): number;
  /** Vị trí miệng, và hướng đầu đang nhìn. */
  mouthAt(out: THREE.Vector3, direction: THREE.Vector3): void;
  orbAt(out: THREE.Vector3): void;
  /** Hai đầu tia sét đi qua Long Châu trên sân. Trả về tia mạnh bao nhiêu, 0 là không có. */
  linkAt(beam: number, from: THREE.Vector3, to: THREE.Vector3): number;
  /** Các vệt sét đọng trên sàn, kể cả vệt đã tắt. */
  readonly scars: readonly Scar[];
}

const BOLT_POINTS = 22;
const BRANCHES = 4;
const BRANCH_POINTS = 5;
const EYE_POINTS = 16;
const ARC_POINTS = 12;
const WAVE_POINTS = 24;
/** Tia sét nối Long Châu: số điểm mỗi nửa, và số sợi xoắn vào nhau. */
const LINK_POINTS = 22;
const LINKS = 2;
const LINK_STRANDS = 2;
const SCAR_POINTS = 26;
/** Tổng số điểm của mọi đường sáng trong một frame: đợt sét lớn, các nhánh, tia thường trực, vệt mắt và sóng khí, mỗi đường vẽ hai lớp. */
const STRIP_POINTS = 2 * (
  2 * BOLT_POINTS + BRANCHES * BRANCH_POINTS + SERPENT_AURA.arcs.count * ARC_POINTS + EYE_POINTS + SERPENT_ROAR.waves.count * WAVE_POINTS
  + LINKS * LINK_STRANDS * 2 * LINK_POINTS + SCAR_COUNT * SCAR_POINTS
);
/** Bụi hoặc lá bay trong sân. */
interface Drifter {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  angle: number;
}

const createPoints = (count: number): THREE.Vector3[] => Array.from({ length: count }, () => new THREE.Vector3());
const createDrifters = (count: number): Drifter[] =>
  Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), age: 1, life: 0, size: 0, angle: 0 }));
const between = (low: number, high: number): number => low + Math.random() * (high - low);

/** Thon ở hai đầu, dày ở giữa. */
const taperBoth = (i: number, count: number): number => Math.sin((Math.PI * (i + 0.5)) / count);
const taperTrail = (i: number, count: number): number => {
  const along = i / (count - 1);
  // Tối ở đầu để không loá lên mặt rồng, sáng nhất ngay sau gáy.
  return Math.min(1, along / 0.35) * (1 - along) ** 1.2 * 1.6;
};
const evenly = (): number => 1;
/** Gốc nhánh sét sáng nhất rồi tắt dần. */
const taperEnd = (i: number, count: number): number => (1 - i / (count - 1)) ** 1.5;

export class SerpentAura {
  readonly group = new THREE.Group();

  private readonly smoke: PuffBatch;
  private readonly strips = new GlowStrip('serpentLightning', STRIP_POINTS);
  private readonly glow = new GlowBatch('serpentGlow', paintHalo(), 8);
  private readonly leaves: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;

  private clock = 0;
  /** Đợt sét đang chạy được bao lâu; quá `travel` là đang nghỉ. */
  private surge = 0;
  private surgeGap = 0;
  private jitterAge = 0;
  private readonly bolts = [createPoints(BOLT_POINTS), createPoints(BOLT_POINTS)] as const;
  /** Độ lệch ngẫu nhiên của từng điểm sét, đổi mỗi `jitterTime`. */
  private readonly turns = new Float32Array(BOLT_POINTS * 2);
  private readonly branches = Array.from({ length: BRANCHES }, () => ({ points: createPoints(BRANCH_POINTS), from: 0, turn: 0 }));
  private readonly bends = new Float32Array(BRANCHES * BRANCH_POINTS);

  private readonly arcPoints = createPoints(ARC_POINTS);
  private readonly arcs = Array.from({ length: SERPENT_AURA.arcs.count }, () => ({ age: 0, life: 0, part: 0, span: 0, turn: 0, wrap: 0 }));
  private readonly arcBends = new Float32Array(SERPENT_AURA.arcs.count * ARC_POINTS);

  private readonly linkPoints = createPoints(LINK_POINTS);
  private readonly linkBends = new Float32Array(LINKS * LINK_STRANDS * 2 * LINK_POINTS);
  private readonly linkEnds = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  private readonly scarPoints = createPoints(SCAR_POINTS);
  private readonly scarBends = new Float32Array(SCAR_COUNT * SCAR_POINTS);
  private rage = 0;

  /** Đang ngẩng đầu và gầm bao nhiêu, 0..1. */
  private raise = 0;
  private voice = 0;
  /** Đã bao lâu từ lúc tiếng gầm bật ra. */
  private roarAge = Infinity;
  private readonly wavePoints = createPoints(WAVE_POINTS);
  private readonly mouth = new THREE.Vector3();
  private readonly aim = new THREE.Vector3();
  private readonly aimSide = new THREE.Vector3();
  private readonly orb = new THREE.Vector3();

  private readonly eyeTrail = createPoints(EYE_POINTS);
  private eyeCount = 0;
  private readonly eye = new THREE.Vector3();

  private readonly dust = createDrifters(SERPENT_AURA.dust.count);
  private readonly leafs = createDrifters(SERPENT_AURA.leaves.count);
  private dustDue = 0;
  private leafDue = 0;

  private readonly facing = new THREE.Vector3();
  private readonly point = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly color = new THREE.Color();
  private readonly stormColor = new THREE.Color(SERPENT_AURA.storm.color);
  private readonly crestColor = new THREE.Color(SERPENT_AURA.storm.crest);
  private readonly flashColor = new THREE.Color(SERPENT_AURA.storm.flash);
  private readonly dustColor = new THREE.Color(SERPENT_AURA.dust.color);

  constructor(private readonly shape: SerpentShape) {
    const { storm, dust, leaves } = SERPENT_AURA;
    this.group.name = 'serpentAura';
    this.smoke = new PuffBatch('serpentSmoke', storm.puffs + dust.count);
    this.glow.mesh.material.toneMapped = false;
    this.leaves = new THREE.InstancedMesh(
      createLeaf(),
      new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      leaves.count,
    );
    this.leaves.name = 'serpentLeaves';
    this.leaves.frustumCulled = false;
    for (let i = 0; i < leaves.count; i++) this.leaves.setColorAt(i, this.color.setHex(leaves.colors[i % leaves.colors.length]));
    this.group.add(this.smoke.mesh, this.leaves, this.strips.mesh, this.glow.mesh);
  }

  /** Rồng vừa được đặt sang chỗ mới: xoá mọi thứ còn lại ở chỗ cũ. */
  reset(): void {
    this.eyeCount = 0;
    this.raise = this.voice = 0;
    this.roarAge = Infinity;
    this.surge = SERPENT_AURA.lightning.travel;
    this.surgeGap = SERPENT_AURA.lightning.gap[0] / 2;
    this.jitterAge = SERPENT_AURA.lightning.jitterTime;
    for (const each of this.dust) each.age = each.life = 0;
    for (const each of this.leafs) each.age = each.life = 0;
  }

  setRage(amount: number): void {
    this.rage = amount;
  }

  setRoar(raise: number, voice: number): void {
    this.raise = raise;
    this.voice = voice;
  }

  /** Tiếng gầm bật ra: bắt đầu các lớp sóng khí và một đợt sét lớn, hất bụi lá quanh đầu dạt ra mọi phía. */
  burst(): void {
    this.roarAge = 0;
    this.surge = 0;
    const { dust, leaves } = SERPENT_AURA;
    for (const each of this.dust) this.blow(each, 0.4, dust.size, dust.life);
    for (const each of this.leafs) this.blow(each, between(1.5, 3.5), leaves.size, leaves.life);
  }

  /** Sét đang rọi sáng chỗ này của thân bao nhiêu, 0..1. */
  flashAt(part: number): number {
    const { travel, span } = SERPENT_AURA.lightning;
    if (this.surge >= travel) return 0;
    return Math.max(0, 1 - Math.abs(part - this.surgeCenter()) / span);
  }

  update(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.facing.set(0, 0, 1).applyQuaternion(camera.quaternion);
    this.advanceSurge(dt);
    this.smoke.begin();
    this.strips.begin();
    this.glow.begin();
    this.drawDust(dt, camera.quaternion);
    this.drawStorm(camera.quaternion);
    this.drawLeaves(dt);
    this.drawArcs(dt);
    this.drawLightning();
    this.drawEyes(camera.quaternion);
    this.drawWaves(dt);
    this.drawOrbFlare(camera.quaternion);
    this.drawLink(camera.quaternion);
    this.drawScars();
    this.smoke.end();
    this.strips.end();
    this.glow.end();
  }

  /** Tâm đợt sét, đi từ chót đuôi lên quá gáy một chút. */
  private surgeCenter(): number {
    return 1.05 - (this.surge / SERPENT_AURA.lightning.travel) * 1.15;
  }

  private advanceSurge(dt: number): void {
    const { travel, gap, jitterTime } = SERPENT_AURA.lightning;
    this.surge += dt;
    if (this.surge >= travel + this.surgeGap) {
      this.surge = 0;
      this.surgeGap = between(gap[0], gap[1]);
    }
    this.jitterAge += dt;
    if (this.jitterAge < jitterTime) return;
    this.jitterAge = 0;
    for (let i = 0; i < this.turns.length; i++) this.turns[i] = between(-1, 1);
    for (let i = 0; i < this.bends.length; i++) this.bends[i] = between(-1, 1);
    for (let i = 0; i < this.arcBends.length; i++) this.arcBends[i] = between(-1, 1);
    for (let i = 0; i < this.linkBends.length; i++) this.linkBends[i] = between(-1, 1);
    for (let i = 0; i < this.scarBends.length; i++) this.scarBends[i] = between(-1, 1);
    for (const branch of this.branches) {
      branch.from = Math.random();
      branch.turn = (Math.random() < 0.5 ? -1 : 1) * between(1, 1.9);
    }
  }

  /** Khói quấn quanh thân thành vòng xoắn, dày dần về đuôi. */
  private drawStorm(billboard: THREE.Quaternion): void {
    const { puffs, opacity, size, swirl, reach } = SERPENT_AURA.storm;
    for (let i = 0; i < puffs; i++) {
      const seed = (i * 0.618034) % 1;
      // Căn bậc hai dồn khói về phía đuôi.
      const part = 0.02 + 0.98 * Math.sqrt((i + 0.5) / puffs);
      const breath = (this.clock * 0.35 + seed) % 1;
      const turn = this.clock * swirl + seed * Math.PI * 2;
      this.shape.surfaceAt(Math.min(1, part), turn, reach[0] + (reach[1] - reach[0]) * breath + part, this.point);
      const flash = this.flashAt(part) ** 2;
      this.color.copy(this.stormColor).lerp(this.crestColor, ((i * 0.755) % 1) ** 2).lerp(this.flashColor, flash * 0.75);
      const fade = Math.sin(breath * Math.PI);
      this.smoke.add(this.point, billboard, size * (0.6 + 0.7 * breath) * (0.75 + part * 0.45), seed * 6.28 + this.clock * 0.3, this.color, opacity * fade);
    }
  }

  /** Các tia sét nhỏ quấn chéo quanh thân. Mỗi tia giữ một đoạn thân riêng, nên lúc nào cả thân cũng có sét. */
  private drawArcs(dt: number): void {
    const { arcs, lightning, rage } = SERPENT_AURA;
    for (let k = 0; k < this.arcs.length; k++) {
      const arc = this.arcs[k];
      arc.age += dt;
      if (arc.age >= arc.life) {
        // Lần đầu thì vào giữa chừng, để các tia không cùng hiện cùng tắt.
        const isFirst = arc.life === 0;
        arc.life = between(arcs.life[0], arcs.life[1]);
        arc.age = isFirst ? Math.random() * arc.life : 0;
        arc.part = Math.min(0.97, (k + Math.random()) / this.arcs.length);
        arc.span = between(arcs.span[0], arcs.span[1]);
        arc.wrap = between(arcs.wrap[0], arcs.wrap[1]) * (Math.random() < 0.5 ? -1 : 1);
        arc.turn = between(-0.5, 0.5);
      }
      for (let i = 0; i < ARC_POINTS; i++) {
        const along = i / (ARC_POINTS - 1) - 0.5;
        const bend = this.arcBends[k * ARC_POINTS + i];
        const part = THREE.MathUtils.clamp(arc.part + along * arc.span + bend * 0.008, 0, 1);
        this.shape.surfaceAt(part, arc.turn + along * arc.wrap + bend * 0.3, 1.2 + Math.abs(bend) * 0.15, this.arcPoints[i]);
      }
      const life = Math.sin((arc.age / arc.life) * Math.PI) ** 0.5 * arcs.strength;
      this.strips.add(this.arcPoints, ARC_POINTS, this.facing, arcs.width, k % 2 === 1 && this.rage > 0.5 ? rage.arc : lightning.color, life * 0.6, taperBoth);
      this.strips.add(this.arcPoints, ARC_POINTS, this.facing, arcs.width * 0.3, lightning.core, life * 1.3, taperBoth);
    }
  }

  private drawLightning(): void {
    const { travel, span, color, core, width, strength, branchLength } = SERPENT_AURA.lightning;
    if (this.surge >= travel) return;
    const { shape, facing, strips } = this;
    const center = this.surgeCenter();
    const life = Math.sin(Math.min(1, this.surge / travel) * Math.PI) ** 0.5 * strength;
    for (let b = 0; b < this.bolts.length; b++) {
      const points = this.bolts[b];
      let count = 0;
      for (let i = 0; i < BOLT_POINTS; i++) {
        const part = center + (i / (BOLT_POINTS - 1) - 0.5) * span * 2;
        if (part < 0 || part > 1) continue;
        shape.surfaceAt(part, this.turns[b * BOLT_POINTS + i] * 1.15, 1.18, points[count++]);
      }
      strips.add(points, count, facing, width, color, life * 0.45, taperBoth);
      strips.add(points, count, facing, width * 0.28, core, life * 1.5, taperBoth);
    }
    for (let k = 0; k < BRANCHES; k++) {
      const { points, from, turn } = this.branches[k];
      const part = center + (from - 0.5) * span * 1.4;
      if (part < 0 || part > 1) continue;
      for (let i = 0; i < BRANCH_POINTS; i++) {
        const out = i / (BRANCH_POINTS - 1);
        const bend = this.bends[k * BRANCH_POINTS + i] * out;
        shape.surfaceAt(THREE.MathUtils.clamp(part + bend * 0.035, 0, 1), turn + bend * 0.35, 1 + out * branchLength, points[i]);
      }
      strips.add(points, BRANCH_POINTS, facing, width * 0.7, color, life * 0.7, taperEnd);
      strips.add(points, BRANCH_POINTS, facing, width * 0.2, core, life, taperEnd);
    }
  }

  private drawEyes(billboard: THREE.Quaternion): void {
    const { color, core, size, trailWidth, trailStrength } = SERPENT_AURA.eyes;
    const { eye, eyeTrail, facing } = this;
    const seen = this.shape.eyeAt(eye);
    // Sét chạy tới đầu thì mắt bừng lên.
    const flare = 1 + Math.max(this.flashAt(0), this.voice) * 0.8;
    const flicker = 0.88 + 0.12 * Math.sin(this.clock * 17) * Math.sin(this.clock * 7.3);
    this.glow.add(eye, billboard, size * flare, color, seen * flicker * 0.75 * flare);
    this.glow.add(eye, billboard, size * 0.32 * flare, core, seen * flicker);

    // Vệt mắt: điểm đầu bám theo mắt, các điểm sau ghi lại chỗ mắt đã đi qua.
    if (this.eyeCount === 0) {
      for (const each of eyeTrail) each.copy(eye);
      this.eyeCount = EYE_POINTS;
    }
    eyeTrail[0].copy(eye);
    if (eyeTrail[0].distanceTo(eyeTrail[1]) > SERPENT_AURA.eyes.trailLength / EYE_POINTS) {
      for (let i = EYE_POINTS - 1; i > 0; i--) eyeTrail[i].copy(eyeTrail[i - 1]);
    }
    this.strips.add(eyeTrail, EYE_POINTS, facing, trailWidth, color, seen * trailStrength, taperTrail);
    this.strips.add(eyeTrail, EYE_POINTS, facing, trailWidth * 0.35, core, seen * trailStrength, taperTrail);
  }

  /** Sóng khí của tiếng gầm: các vòng cung toả từ miệng theo hướng đầu, càng xa càng rộng và mờ. */
  private drawWaves(dt: number): void {
    const { count, gap, life, reach, spread, width, color, core, strength } = SERPENT_ROAR.waves;
    if (this.roarAge > count * gap + life) return;
    this.roarAge += dt;
    const { mouth, aim, aimSide, facing, wavePoints } = this;
    this.shape.mouthAt(mouth, aim);
    aimSide.crossVectors(facing, aim).normalize();
    for (let k = 0; k < count; k++) {
      const share = (this.roarAge - k * gap) / life;
      if (share <= 0 || share >= 1) continue;
      const radius = 0.35 + (reach - 0.35) * (1 - (1 - share) ** 1.6);
      for (let i = 0; i < WAVE_POINTS; i++) {
        const angle = (i / (WAVE_POINTS - 1) - 0.5) * 2 * spread;
        wavePoints[i].copy(mouth).addScaledVector(aim, Math.cos(angle) * radius).addScaledVector(aimSide, Math.sin(angle) * radius);
      }
      const level = Math.min(1, share * 8) * (1 - share) ** 1.3 * strength;
      const breadth = width * (0.5 + share);
      this.strips.add(wavePoints, WAVE_POINTS, facing, breadth, color, level, taperBoth);
      this.strips.add(wavePoints, WAVE_POINTS, facing, breadth * 0.2, core, level, taperBoth);
    }
  }

  /** Long Châu sáng dần lúc rồng ngẩng đầu, rực nhất khi tiếng gầm bật ra. */
  private drawOrbFlare(billboard: THREE.Quaternion): void {
    const level = this.raise * (0.4 + 0.6 * this.voice);
    if (level < 0.01) return;
    const { glow, color, core } = SERPENT_ROAR.orb;
    const pulse = 1 + Math.sin(this.clock * 31) * 0.08;
    this.shape.orbAt(this.orb);
    this.glow.add(this.orb, billboard, glow * (0.5 + 0.5 * level) * pulse, color, level * 0.9);
    this.glow.add(this.orb, billboard, glow * 0.35 * pulse, core, level);
  }

  /** Tia sét từ đầu rồng, qua Long Châu, tới đầu kia: hai sợi giật lệch nhau, chụm lại ở Long Châu. */
  private drawLink(billboard: THREE.Quaternion): void {
    const { linkEnds, linkPoints, linkBends, strips, facing } = this;
    const { width, strength, jitter, glow } = SERPENT_AURA.link;
    const { color, core } = SERPENT_AURA.lightning;
    this.shape.orbAt(this.orb);
    linkEnds[1].copy(this.orb).setY(SERPENT_AURA.link.height);
    let level = 0;
    for (let beam = 0; beam < LINKS; beam++) {
      level = this.shape.linkAt(beam, linkEnds[0], linkEnds[2]);
      if (level <= 0) return;
      const outer = beam === 0 ? color : SERPENT_AURA.link.color;
      const inner = beam === 0 ? core : SERPENT_AURA.link.core;
      for (let half = 0; half < 2; half++) {
        this.ahead.subVectors(linkEnds[half + 1], linkEnds[half]);
        this.point.crossVectors(facing, this.ahead).normalize();
        for (let strand = 0; strand < LINK_STRANDS; strand++) {
          const row = ((beam * 2 + half) * LINK_STRANDS + strand) * LINK_POINTS;
          for (let i = 0; i < LINK_POINTS; i++) {
            const share = i / (LINK_POINTS - 1);
            const bend = linkBends[row + i] * jitter * Math.sin(share * Math.PI) ** 0.5;
            linkPoints[i].lerpVectors(linkEnds[half], linkEnds[half + 1], share).addScaledVector(this.point, bend);
          }
          strips.add(linkPoints, LINK_POINTS, facing, width * level, outer, level * strength * 0.6, evenly);
          strips.add(linkPoints, LINK_POINTS, facing, width * 0.22 * level, inner, level * strength, evenly);
        }
      }
    }
    const pulse = 1 + Math.sin(this.clock * 29) * 0.12;
    this.glow.add(this.orb, billboard, glow * pulse, color, 0.3 + 0.4 * level);
    this.glow.add(this.orb, billboard, glow * 0.4 * pulse, core, 0.25 + 0.2 * level);
  }

  /** Vệt sét giật ngoằn ngoèo sát mặt sàn. */
  private drawScars(): void {
    const { width, strength, jitter, height, fade } = SERPENT_AURA.scar;
    const { color, core } = SERPENT_AURA.lightning;
    const { scars } = this.shape;
    for (let k = 0; k < SCAR_COUNT; k++) {
      const { x, z, dx, dz, length, left } = scars[k];
      if (left === 0) continue;
      for (let i = 0; i < SCAR_POINTS; i++) {
        const along = (i / (SCAR_POINTS - 1)) * length;
        const bend = this.scarBends[k * SCAR_POINTS + i] * jitter;
        this.scarPoints[i].set(x + dx * along - dz * bend, height, z + dz * along + dx * bend);
      }
      const level = strength * Math.min(1, left / fade);
      this.strips.add(this.scarPoints, SCAR_POINTS, this.facing, width, color, level * 0.6, evenly);
      this.strips.add(this.scarPoints, SCAR_POINTS, this.facing, width * 0.25, core, level, evenly);
    }
  }

  /** Gió dưới thân hất bụi dạt ra hai bên đường bay. */
  private drawDust(dt: number, billboard: THREE.Quaternion): void {
    const { rate, opacity, size, life } = SERPENT_AURA.dust;
    this.dustDue += dt * rate;
    for (const each of this.dust) {
      if (each.age >= each.life) {
        if (this.dustDue < 1) continue;
        this.dustDue -= 1;
        this.launch(each, 1.7, 0.35);
        each.life = between(life[0], life[1]);
        each.size = between(size[0], size[1]);
      }
      each.age += dt;
      const share = Math.min(1, each.age / each.life);
      each.velocity.multiplyScalar(Math.exp(-2.2 * dt));
      each.position.addScaledVector(each.velocity, dt);
      const across = each.size * (0.5 + share);
      this.point.copy(each.position).setY(each.position.y + across * 0.3);
      this.smoke.add(this.point, billboard, across, each.angle, this.dustColor, opacity * Math.min(1, share * 6) * (1 - share));
    }
    this.dustDue = Math.min(this.dustDue, 2);
  }

  /** Lá bị cuốn lên, lộn vòng rồi rơi xuống sân. */
  private drawLeaves(dt: number): void {
    const { rate, size, life } = SERPENT_AURA.leaves;
    this.leafDue += dt * rate;
    for (let i = 0; i < this.leafs.length; i++) {
      const leaf = this.leafs[i];
      if (leaf.age >= leaf.life && this.leafDue >= 1) {
        this.leafDue -= 1;
        this.launch(leaf, 2.4, between(1.8, 3.6));
        leaf.life = between(life[0], life[1]);
        leaf.size = between(size[0], size[1]);
      }
      let shown = 0;
      if (leaf.age < leaf.life) {
        leaf.age += dt;
        leaf.velocity.x *= Math.exp(-1.4 * dt);
        leaf.velocity.z *= Math.exp(-1.4 * dt);
        leaf.velocity.y = Math.max(-1.1, leaf.velocity.y - 4 * dt);
        leaf.position.addScaledVector(leaf.velocity, dt);
        leaf.position.y = Math.max(0.04, leaf.position.y);
        // Nằm trên sân rồi thì thôi lộn, và thu nhỏ dần ở cuối.
        if (leaf.position.y > 0.05) leaf.angle += dt * 7;
        shown = leaf.size * Math.min(1, Math.max(0, leaf.life - leaf.age) * 3);
      }
      this.rotation.setFromEuler(this.euler.set(leaf.angle, leaf.angle * 0.7 + i, leaf.angle * 0.4));
      this.leaves.setMatrixAt(i, this.matrix.compose(leaf.position, this.rotation, this.scale.setScalar(shown)));
    }
    this.leafDue = Math.min(this.leafDue, 2);
    this.leaves.instanceMatrix.needsUpdate = true;
  }

  /** Đặt hạt lên sàn quanh đầu rồng rồi thổi dạt ra xa. */
  private blow(drifter: Drifter, up: number, size: readonly [number, number], life: readonly [number, number]): void {
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    this.shape.surfaceAt(0, 0, 0, this.point);
    drifter.position.set(this.point.x + x * 0.8, 0.08, this.point.z + z * 0.8);
    drifter.velocity.set(x, 0, z).multiplyScalar(SERPENT_ROAR.gust * between(0.5, 1.2)).setY(up);
    drifter.age = 0;
    drifter.life = between(life[0], life[1]);
    drifter.size = between(size[0], size[1]);
    drifter.angle = Math.random() * Math.PI * 2;
  }

  /** Bắt đầu một hạt trên mặt sân dưới nửa trước của thân, bay ra ngang và theo chiều bay. */
  private launch(drifter: Drifter, push: number, up: number): void {
    const { position, velocity } = drifter;
    const part = Math.random() * 0.6;
    this.shape.surfaceAt(part, 0, 0, position);
    this.shape.surfaceAt(Math.max(0, part - 0.04), 0, 0, this.ahead);
    velocity.subVectors(this.ahead, position).setY(0);
    if (velocity.lengthSq() < 1e-6) velocity.set(1, 0, 0);
    velocity.normalize();
    const { x, z } = velocity;
    const side = (Math.random() < 0.5 ? -1 : 1) * between(0.6, 1.2);
    velocity.set((x * 0.7 - z * side) * push, up, (z * 0.7 + x * side) * push);
    position.set(position.x - z * side * 0.35, 0.08, position.z + x * side * 0.35);
    drifter.age = 0;
    drifter.angle = Math.random() * Math.PI * 2;
  }
}

/** Chiếc lá hình thoi hơi gập ở sống lá. */
function createLeaf(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, -0.22, 0, 0.1, 0, -0.5, 0, 0.22, 0, 0.1], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  return geometry;
}
