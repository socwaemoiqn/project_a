/**
 * @file Uy áp quanh Thanh Mộc Giao Long: khói giông cuộn quanh thân, lôi điện chạy từ đuôi lên đầu, mắt rực lửa kéo vệt sáng, bụi và lá cuốn dưới sân.
 * `SerpentDragon` tạo, gọi `update` sau khi dựng xong thân và đọc `flashAt` để mây vẽ loé theo sét. Số liệu ở `SERPENT_AURA` trong serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_AURA } from '../../data/serpentDragon';
import { GlowBatch, paintHalo } from './GlowBatch';
import { GlowStrip } from './GlowStrip';
import { PuffBatch } from './PuffBatch';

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
}

const BOLT_POINTS = 22;
const BRANCHES = 4;
const BRANCH_POINTS = 5;
const EYE_POINTS = 16;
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
/** Gốc nhánh sét sáng nhất rồi tắt dần. */
const taperEnd = (i: number, count: number): number => (1 - i / (count - 1)) ** 1.5;

export class SerpentAura {
  readonly group = new THREE.Group();

  private readonly smoke: PuffBatch;
  private readonly strips = new GlowStrip('serpentLightning', 240);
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
    this.surge = SERPENT_AURA.lightning.travel;
    this.surgeGap = SERPENT_AURA.lightning.gap[0] / 2;
    this.jitterAge = SERPENT_AURA.lightning.jitterTime;
    for (const each of this.dust) each.age = each.life = 0;
    for (const each of this.leafs) each.age = each.life = 0;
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
    this.drawLightning();
    this.drawEyes(camera.quaternion);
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
    const flare = 1 + this.flashAt(0) * 0.8;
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
