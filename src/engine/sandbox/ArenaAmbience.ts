/**
 * @file Không khí của sân: quầng sáng và đèn thật của đèn lồng (mốc `LIGHT_` trong props.glb), đom đóm và bụi nắng bay quanh người chơi.
 * `arenaModel` tạo cùng sân, `ArenaBuilder` cập nhật mỗi frame. Số liệu ở src/data/surfaces.ts.
 */
import * as THREE from 'three';
import type { NightDefinition } from '../../data/arenas';
import { LANTERN, type MoteField } from '../../data/surfaces';
import type { SurfaceClock } from './surfaceMaterial';

/** Số đèn thật nhiều nhất, mức đồ hoạ có thể bật ít hơn. Đổi số đèn đang bật thì mọi shader phải compile lại, nên đèn chỉ dời chỗ chứ không bật tắt. */
const MAX_LAMPS = 4;
/** Vùng hạt bay quanh người chơi: cạnh và chiều cao. */
const FIELD = { size: 26, height: 4.2 } as const;
/** Đèn đổi chỗ sáng dần chừng này mỗi giây, để không loé lên. */
const FADE = 3;

export class ArenaAmbience {
  readonly group = new THREE.Group();
  private readonly lamps: THREE.PointLight[] = [];
  /** Đèn lồng mà từng đèn thật đang đứng, và độ sáng 0..1 của nó. */
  private readonly seats: number[] = [];
  private readonly levels: number[] = [];
  private readonly nearest: number[] = [];
  private readonly center = new THREE.Vector2();
  /** Đèn lồng sáng gấp bao nhiêu lần lúc trời còn sáng. */
  private power = 1;
  private readonly haloPower = { value: 1 };
  private readonly moteColor = new THREE.Color();

  constructor(private readonly lanterns: readonly THREE.Vector3[], private readonly motes: MoteField | undefined, private readonly clock: SurfaceClock) {
    this.group.name = 'ambience';
    if (lanterns.length > 0) {
      this.group.add(this.createHalos());
      for (let i = 0; i < Math.min(MAX_LAMPS, lanterns.length); i++) {
        const lamp = new THREE.PointLight(LANTERN.color, 0, LANTERN.distance);
        this.lamps.push(lamp);
        this.seats.push(-1);
        this.levels.push(0);
        this.group.add(lamp);
      }
    }
    if (motes) this.group.add(this.createMotes(motes));
  }

  /** Trời tối thì đèn lồng sáng và chiếu xa hơn, đom đóm đổi màu. Null là ban ngày. */
  setNight(night: NightDefinition | null): void {
    this.power = night?.lanterns.power ?? 1;
    this.haloPower.value = night?.lanterns.halo ?? 1;
    for (const lamp of this.lamps) lamp.distance = LANTERN.distance * (night?.lanterns.reach ?? 1);
    if (this.motes) this.moteColor.set(night?.motes ?? this.motes.color);
  }

  /** Mức đồ hoạ thấp thì ít đèn thật hơn. */
  setLampCount(count: number): void {
    this.lamps.forEach((lamp, index) => { lamp.visible = index < count; });
  }

  update(dt: number, { x, z }: Readonly<THREE.Vector3>): void {
    this.clock.value += dt;
    this.center.set(x, z);
    this.findNearest(x, z);
    const { value: time } = this.clock;
    for (let i = 0; i < this.lamps.length; i++) {
      const seat = this.seats[i];
      const isKept = seat >= 0 && this.nearest.includes(seat);
      this.levels[i] = Math.max(0, Math.min(1, this.levels[i] + (isKept ? dt : -dt) * FADE));
      if (!isKept && this.levels[i] === 0) this.seats[i] = this.findFreeLantern();
      const current = this.seats[i];
      if (current >= 0) this.lamps[i].position.copy(this.lanterns[current]);
      this.lamps[i].intensity = LANTERN.intensity * this.power * this.levels[i] * flicker(time, current);
    }
  }

  /** Các đèn lồng gần người chơi nhất, nhiều bằng số đèn thật. Chèn vào mảng dùng lại, không cấp phát. */
  private findNearest(x: number, z: number): void {
    const { nearest } = this;
    nearest.length = 0;
    for (let i = 0; i < this.lanterns.length; i++) {
      if (nearest.length < this.lamps.length) nearest.push(i);
      else if (this.distanceTo(i, x, z) >= this.distanceTo(nearest[nearest.length - 1], x, z)) continue;
      let at = nearest.length - 1;
      for (; at > 0 && this.distanceTo(nearest[at - 1], x, z) > this.distanceTo(i, x, z); at--) nearest[at] = nearest[at - 1];
      nearest[at] = i;
    }
  }

  /** Đèn lồng gần nhất chưa có đèn thật nào đứng, -1 nếu hết. */
  private findFreeLantern(): number {
    for (const index of this.nearest) if (!this.seats.includes(index)) return index;
    return -1;
  }

  private distanceTo(index: number, x: number, z: number): number {
    const lantern = this.lanterns[index];
    return (lantern.x - x) ** 2 + (lantern.z - z) ** 2;
  }

  private createHalos(): THREE.Mesh {
    const seeds = new Float32Array(this.lanterns.length * 4);
    this.lanterns.forEach(({ x, y, z }, index) => seeds.set([x, y, z, index], index * 4));
    const { size, strength } = LANTERN.halo;
    return this.createSprites('halos', seeds, new THREE.Color(LANTERN.color), /* glsl */ `
      vec3 center = aSeed.xyz;
      float size = ${size.toFixed(2)};
      vStrength = ${strength.toFixed(2)} * uPower * (1.0 + ${LANTERN.flicker.toFixed(2)} * (sin(uTime * 7.3 + aSeed.w * 2.1) * 0.6 + sin(uTime * 17.1 + aSeed.w * 5.7) * 0.4));
      // Kéo về phía camera để vỏ đèn không cắt quầng sáng.
      center += normalize(cameraPosition - center) * 0.4;
    `, 'pow(max(0.0, 1.0 - length(vUv)), 2.4)');
  }

  private createMotes({ color, count, size }: MoteField): THREE.Mesh {
    const seeds = new Float32Array(count * 4);
    // Dãy số vô tỉ cho các hạt trải đều mà không cần số ngẫu nhiên.
    for (let i = 0; i < seeds.length; i++) seeds[i] = (Math.floor(i / 4) * STEPS[i % 4] + 0.5) % 1;
    const area = FIELD.size.toFixed(1);
    return this.createSprites('motes', seeds, this.moteColor.set(color), /* glsl */ `
      vec2 flat2 = aSeed.xy * ${area} + vec2(sin(uTime * 0.31 + aSeed.z * 40.0), cos(uTime * 0.27 + aSeed.w * 40.0)) * 1.4 + uTime * vec2(0.18, 0.05);
      flat2 = mod(flat2 - uCenter, ${area}) - ${(FIELD.size / 2).toFixed(1)} + uCenter;
      vec3 center = vec3(flat2.x, 0.35 + aSeed.z * ${FIELD.height.toFixed(1)} + sin(uTime * 0.8 + aSeed.w * 30.0) * 0.25, flat2.y);
      float size = ${size.toFixed(3)} * (0.6 + 0.8 * aSeed.w);
      // Tắt sáng từng con, và mờ dần ở rìa vùng để không hiện ra đột ngột.
      float pulse = 0.5 + 0.5 * sin(uTime * (0.9 + aSeed.w) + aSeed.z * 60.0);
      vStrength = pulse * pulse * smoothstep(${(FIELD.size / 2).toFixed(1)}, ${(FIELD.size / 2 - 3).toFixed(1)}, max(abs(flat2.x - uCenter.x), abs(flat2.y - uCenter.y)));
    `, '(pow(max(0.0, 1.0 - length(vUv)), 2.5) * 0.7 + smoothstep(0.32, 0.12, length(vUv)) * 1.3)');
  }

  /**
   * Nhiều tấm tròn sáng quay về camera, vị trí tính hết trong shader.
   * @param place đoạn GLSL khai báo `vec3 center`, `float size` và gán `vStrength`
   * @param shape biểu thức GLSL cho độ sáng theo `vUv` (-1..1)
   */
  private createSprites(name: string, seeds: Float32Array, color: THREE.Color, place: string, shape: string): THREE.Mesh {
    const plane = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(plane.index);
    geometry.setAttribute('position', plane.attributes.position);
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    geometry.instanceCount = seeds.length / 4;
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { uTime: this.clock, uPower: this.haloPower, uCenter: { value: this.center }, uColor: { value: color } },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uTime;
        uniform float uPower;
        uniform vec2 uCenter;
        varying vec2 vUv;
        varying float vStrength;
        void main() {
          vUv = position.xy * 2.0;
          ${place}
          vec4 view = viewMatrix * vec4(center, 1.0);
          view.xy += position.xy * size;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying vec2 vUv;
        varying float vStrength;
        void main() {
          gl_FragColor = vec4(uColor, clamp(${shape} * vStrength, 0.0, 1.0));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    mesh.name = name;
    // Vị trí thật do shader đặt, nên khung bao của geometry không dùng được.
    mesh.frustumCulled = false;
    return mesh;
  }
}

/** Phần lẻ của các căn bậc hai, mỗi trục một số để các trục không lặp cùng nhau. */
const STEPS = [Math.SQRT2 - 1, Math.sqrt(3) - 1, Math.sqrt(5) - 2, Math.sqrt(7) - 2] as const;

/** Lửa trong đèn lồng: hai nhịp lệch nhau, mỗi đèn một pha. */
const flicker = (time: number, seed: number): number =>
  1 + LANTERN.flicker * (Math.sin(time * 7.3 + seed * 2.1) * 0.6 + Math.sin(time * 17.1 + seed * 5.7) * 0.4);
