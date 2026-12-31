/**
 * @file Hình các đòn của boss thú đá (đòn `soulBeam`, `soulMaw`, `stoneSpikes`, `worldMaw` trong enemySpecials.ts): cầu năng lượng, tia bắn,
 * xoáy hút trên sàn, cọc đá trồi, đá rơi và miệng khổng lồ. Đòn gọi các hàm vẽ mỗi frame còn thấy; `update` chốt hình của frame đó,
 * nên đòn bị ngắt thì hình tự biến mất. Ảnh đá và miệng vẽ bằng scripts/blender/stone_art.py.
 */
import * as THREE from 'three';
import type { FrameContext, GameSystem } from './GameSystem';

const FOLDER = 'assets/effects/devour/';
const MAX = { spikes: 90, rocks: 12 } as const;
const SPIKE = { width: 1.5, height: 2.25 } as const;
/** Ba lớp của tia và của cầu, từ ngoài vào trong: cỡ, màu, độ đậm. */
const LAYERS = [
  { scale: 1.5, color: 0x0d8f86, opacity: 0.35 },
  { scale: 1, color: 0x35e0d0, opacity: 0.75 },
  { scale: 0.45, color: 0xf0fffd, opacity: 1 },
] as const;
const VORTEX_COLOR = 0x66f5e4;

/** Vân sọc chạy dọc tia. */
function paintFlow(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#9a9a9a';
  context.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 40; i++) {
    context.fillStyle = i % 3 ? 'rgba(255,255,255,0.75)' : 'rgba(40,40,40,0.55)';
    context.fillRect((i * 37) % 64, (i * 71) % 256, 3 + (i % 4), 34 + (i % 5) * 9);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Xoáy năm tay cuộn vào tâm. */
function paintVortex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.lineCap = 'round';
  for (let arm = 0; arm < 5; arm++) {
    for (let i = 0; i < 40; i++) {
      const t = i / 40;
      const point = (k: number) => {
        const angle = (arm / 5) * Math.PI * 2 + k * 4.5;
        const radius = 124 * (1 - k) + 8;
        return [128 + Math.cos(angle) * radius, 128 + Math.sin(angle) * radius] as const;
      };
      context.strokeStyle = `rgba(255,255,255,${0.15 + t * 0.75})`;
      context.lineWidth = 2 + (1 - t) * 7;
      context.beginPath();
      context.moveTo(...point(t));
      context.lineTo(...point(t + 0.025));
      context.stroke();
    }
  }
  return new THREE.CanvasTexture(canvas);
}

export class DevourArt implements GameSystem {
  readonly group = new THREE.Group();

  private readonly flow = paintFlow();
  private readonly swirl = paintVortex();
  private readonly geometries = {
    beam: new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, true).translate(0, 0.5, 0),
    orb: new THREE.SphereGeometry(1, 24, 16),
    flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    spike: new THREE.PlaneGeometry(SPIKE.width, SPIKE.height).translate(0, SPIKE.height / 2, 0),
    rock: new THREE.PlaneGeometry(1, 1),
  };
  private readonly materials: THREE.MeshBasicMaterial[] = [];
  private readonly textures: THREE.Texture[] = [this.flow, this.swirl];
  private readonly beams: readonly THREE.Mesh[];
  private readonly orbs: readonly THREE.Mesh[];
  private readonly vortexMesh: THREE.Mesh;
  private spikes: THREE.InstancedMesh | null = null;
  private rocks: THREE.InstancedMesh | null = null;
  private mawMesh: THREE.Mesh | null = null;

  private spikeCount = 0;
  private rockCount = 0;
  private hasBeam = false;
  private hasOrb = false;
  private hasVortex = false;
  private hasMaw = false;
  private clock = 0;
  private readonly billboard = new THREE.Quaternion();
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly spin = new THREE.Quaternion();
  private readonly size = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly front = new THREE.Vector3(0, 0, 1);

  constructor() {
    this.beams = LAYERS.map(({ color, opacity }) => this.mesh(this.geometries.beam, { map: this.flow, color, opacity, blending: THREE.AdditiveBlending }));
    this.orbs = LAYERS.map(({ color, opacity }) => this.mesh(this.geometries.orb, { color, opacity, blending: THREE.AdditiveBlending }));
    this.vortexMesh = this.mesh(this.geometries.flat, { map: this.swirl, color: VORTEX_COLOR, opacity: 0.85, blending: THREE.AdditiveBlending });
  }

  /** Cầu năng lượng bán kính `radius`. */
  orb(x: number, y: number, z: number, radius: number): void {
    this.hasOrb = true;
    this.orbs.forEach((mesh, i) => {
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(radius * LAYERS[i].scale * (1 + Math.sin(this.clock * 23 + i) * 0.07));
    });
  }

  /** Tia từ (x0, y0, z0) tới (x1, y1, z1), bề ngang `width`. */
  beam(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, width: number): void {
    this.hasBeam = true;
    this.direction.set(x1 - x0, y1 - y0, z1 - z0);
    const length = this.direction.length() || 1;
    this.turn.setFromUnitVectors(this.up, this.direction.divideScalar(length));
    this.beams.forEach((mesh, i) => {
      const thick = width * LAYERS[i].scale * (1 + Math.sin(this.clock * 31 + i * 2) * 0.08);
      mesh.position.set(x0, y0, z0);
      mesh.quaternion.copy(this.turn);
      mesh.scale.set(thick, length, thick);
    });
    this.flow.repeat.set(1, Math.max(1, length / 4));
  }

  /** Xoáy hút trên sàn, bán kính `radius`, đậm theo `strength` (0..1). */
  vortex(x: number, z: number, radius: number, strength: number): void {
    this.hasVortex = true;
    this.vortexMesh.position.set(x, 0.07, z);
    this.vortexMesh.rotation.y = this.clock * 3.2;
    this.vortexMesh.scale.set(radius * 2, 1, radius * 2);
    (this.vortexMesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * strength;
  }

  /** Một cụm cọc đá mọc ở (x, z), cao bằng `rise` lần cỡ đầy đủ. */
  spike(x: number, z: number, rise: number): void {
    this.load();
    if (!this.spikes || this.spikeCount >= MAX.spikes || rise <= 0) return;
    this.position.set(x, 0, z);
    this.size.set(0.8 + rise * 0.2, rise, 1);
    this.spikes.setMatrixAt(this.spikeCount++, this.matrix.compose(this.position, this.billboard, this.size));
  }

  /** Một tảng đá đang rơi hoặc đang bay. */
  rock(x: number, y: number, z: number, size: number, angle: number): void {
    this.load();
    if (!this.rocks || this.rockCount >= MAX.rocks) return;
    this.position.set(x, y, z);
    this.turn.copy(this.billboard).multiply(this.spin.setFromAxisAngle(this.front, angle));
    this.size.setScalar(size);
    this.rocks.setMatrixAt(this.rockCount++, this.matrix.compose(this.position, this.turn, this.size));
  }

  /** Miệng khổng lồ trên sàn, bán kính `radius`, đã quay `angle`. */
  maw(x: number, z: number, radius: number, angle: number): void {
    this.load();
    if (!this.mawMesh) return;
    this.hasMaw = true;
    this.mawMesh.position.set(x, 0.05, z);
    this.mawMesh.rotation.y = angle;
    this.mawMesh.scale.set(radius * 2.2, 1, radius * 2.2);
  }

  reset(): void {
    this.spikeCount = this.rockCount = 0;
    this.hasBeam = this.hasOrb = this.hasVortex = this.hasMaw = false;
    this.commit();
  }

  update(dt: number, { billboard }: FrameContext): void {
    this.clock += dt;
    this.flow.offset.y -= dt * 3.5;
    this.billboard.copy(billboard);
    this.commit();
    this.spikeCount = this.rockCount = 0;
    this.hasBeam = this.hasOrb = this.hasVortex = this.hasMaw = false;
  }

  dispose(): void {
    for (const geometry of Object.values(this.geometries)) geometry.dispose();
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.spikes?.dispose();
    this.rocks?.dispose();
  }

  private commit(): void {
    for (const mesh of this.beams) mesh.visible = this.hasBeam;
    for (const mesh of this.orbs) mesh.visible = this.hasOrb;
    this.vortexMesh.visible = this.hasVortex;
    if (this.mawMesh) this.mawMesh.visible = this.hasMaw;
    for (const [mesh, count] of [[this.spikes, this.spikeCount], [this.rocks, this.rockCount]] as const) {
      if (!mesh) continue;
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private material(parameters: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial {
    const material = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide, transparent: true, depthWrite: false, ...parameters });
    this.materials.push(material);
    return material;
  }

  private mesh(geometry: THREE.BufferGeometry, parameters: THREE.MeshBasicMaterialParameters): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, this.material(parameters));
    mesh.visible = false;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  /** Ảnh đá chỉ tải khi có đòn đầu tiên cần tới. */
  private load(): void {
    if (this.spikes) return;
    const texture = (name: string): THREE.Texture => {
      const url = `${FOLDER}${name}.png`;
      const loaded = new THREE.TextureLoader().load(url, undefined, undefined, () => console.warn(`Missing ${url}`));
      loaded.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(loaded);
      return loaded;
    };
    const solid = (name: string, geometry: THREE.BufferGeometry, capacity: number): THREE.InstancedMesh => {
      const mesh = new THREE.InstancedMesh(geometry, this.material({ map: texture(name), alphaTest: 0.5, transparent: true, depthWrite: true }), capacity);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.spikes = solid('spike', this.geometries.spike, MAX.spikes);
    this.rocks = solid('rock', this.geometries.rock, MAX.rocks);
    this.mawMesh = this.mesh(this.geometries.flat, { map: texture('maw'), alphaTest: 0.05 });
  }
}
