/**
 * @file Không khí của sân: quầng sáng và đèn thật của đèn lồng (mốc `LIGHT_` trong props.glb), đom đóm và bụi nắng bay quanh người chơi, khói bếp trên mái, lửa cháy và khói đen của thôn cháy.
 * `arenaModel` tạo cùng sân, `ArenaBuilder` cập nhật mỗi frame. Số liệu ở src/data/surfaces.ts.
 */
import * as THREE from 'three';
import type { ArenaDefinition, NightDefinition } from '../../data/arenas';
import { FIRE, MOTE_SCATTER, SMOKE } from '../../data/environment';
import { LANTERN, type MoteField } from '../../data/surfaces';
import type { SurfaceClock } from './surfaceMaterial';

/** Số đèn thật nhiều nhất, mức đồ hoạ có thể bật ít hơn. Đổi số đèn đang bật thì mọi shader phải compile lại, nên đèn chỉ dời chỗ chứ không bật tắt. */
const MAX_LAMPS = 4;
/** Vùng hạt bay quanh người chơi: cạnh và chiều cao. */
const FIELD = { size: 26, height: 4.2 } as const;
/** Đèn đổi chỗ sáng dần chừng này mỗi giây, để không loé lên. */
const FADE = 3;
/** Vụ nổ đẩy hạt bay ra trong chừng này giây rồi mới lặng dần. */
const GUST_RISE = 0.18;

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
  /** Luồng gió của vụ nổ gần nhất: tâm (x, z), bán kính, độ mạnh 0..1. */
  private readonly wind = new THREE.Vector4(0, 0, 1, 0);
  private windAge = Infinity;
  private readonly moteColor = new THREE.Color();
  private readonly nightTint = new THREE.Color();
  private readonly smokeColor = new THREE.Color(SMOKE.color);

  constructor(
    private readonly lanterns: readonly THREE.Vector3[],
    private readonly motes: MoteField | undefined,
    smoke: ArenaDefinition['smoke'],
    private readonly clock: SurfaceClock,
    fires?: ArenaDefinition['fires'],
  ) {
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
    if (smoke?.length) this.group.add(this.createSmoke(smoke));
    if (fires?.length) this.group.add(this.createFireSmoke(fires), this.createFireGlow(fires), this.createFlames(fires, FIRE.color, 1), this.createFlames(fires, FIRE.core, 0.5));
  }

  /** Trời tối thì đèn lồng sáng và chiếu xa hơn, đom đóm đổi màu. Null là ban ngày. */
  setNight(night: NightDefinition | null): void {
    this.power = night?.lanterns.power ?? 1;
    this.haloPower.value = night?.lanterns.halo ?? 1;
    for (const lamp of this.lamps) lamp.distance = LANTERN.distance * (night?.lanterns.reach ?? 1);
    if (this.motes) this.moteColor.set(night?.motes ?? this.motes.color);
    this.smokeColor.set(SMOKE.color).multiply(this.nightTint.set(night?.scenery ?? 0xffffff));
  }

  /** Thổi dạt hạt bay quanh một điểm. Luồng trước chưa lặng thì bỏ qua, nếu không hạt sẽ nhảy chỗ. */
  gust(x: number, z: number, radius: number): void {
    if (this.windAge < MOTE_SCATTER.gust.seconds) return;
    this.wind.set(x, z, radius + MOTE_SCATTER.gust.margin, 0);
    this.windAge = 0;
  }

  /** Mức đồ hoạ thấp thì ít đèn thật hơn. */
  setLampCount(count: number): void {
    this.lamps.forEach((lamp, index) => { lamp.visible = index < count; });
  }

  update(dt: number, { x, z }: Readonly<THREE.Vector3>): void {
    this.clock.value += dt;
    this.center.set(x, z);
    this.windAge += dt;
    const settle = (this.windAge - GUST_RISE) / (MOTE_SCATTER.gust.seconds - GUST_RISE);
    this.wind.w = settle < 0 ? this.windAge / GUST_RISE : Math.max(0, 1 - settle) ** 2;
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
      // Dạt khỏi người chơi và khỏi vụ nổ.
      vec2 away = center.xz - uCenter;
      float gap = length(away);
      center.xz += away / max(gap, 0.01) * smoothstep(${MOTE_SCATTER.radius.toFixed(2)}, 0.0, gap) * ${MOTE_SCATTER.push.toFixed(2)};
      vec2 blown = center.xz - uWind.xy;
      float shove = smoothstep(uWind.z, 0.0, length(blown)) * uWind.w;
      center.xz += blown / max(length(blown), 0.01) * shove * ${MOTE_SCATTER.gust.push.toFixed(2)};
      center.y += shove * 0.8;
      float size = ${size.toFixed(3)} * (0.6 + 0.8 * aSeed.w);
      // Tắt sáng từng con, và mờ dần ở rìa vùng để không hiện ra đột ngột.
      float pulse = 0.5 + 0.5 * sin(uTime * (0.9 + aSeed.w) + aSeed.z * 60.0);
      // Hạt ở đúng chỗ người chơi thì tắt, để lúc đổi phía không thấy nó nhảy.
      vStrength = pulse * pulse * smoothstep(0.0, 0.4, gap) * smoothstep(${(FIELD.size / 2).toFixed(1)}, ${(FIELD.size / 2 - 3).toFixed(1)}, max(abs(flat2.x - uCenter.x), abs(flat2.y - uCenter.y)));
    `, '(pow(max(0.0, 1.0 - length(vUv)), 2.5) * 0.7 + smoothstep(0.32, 0.12, length(vUv)) * 1.3)');
  }

  private createSmoke(vents: readonly (readonly [number, number, number])[]): THREE.Mesh {
    const { puffs, rise, seconds, drift, size, strength } = SMOKE;
    const seeds = new Float32Array(vents.flatMap(([x, y, z], vent) =>
      Array.from({ length: puffs }, (_, i) => [x, y, z, i / puffs + vent * 0.37]).flat()));
    return this.createSprites('smoke', seeds, this.smokeColor, /* glsl */ `
      float age = fract(uTime / ${seconds.toFixed(1)} + aSeed.w);
      float sway = sin(uTime * 0.7 + aSeed.w * 37.0) * 0.25 * age;
      vec3 center = aSeed.xyz + vec3(${drift[0].toFixed(2)} * age * age + sway, ${rise.toFixed(2)} * age, ${drift[1].toFixed(2)} * age * age);
      float size = mix(${size[0].toFixed(2)}, ${size[1].toFixed(2)}, age);
      vStrength = ${strength.toFixed(2)} * smoothstep(0.0, 0.15, age) * (1.0 - age) * (1.0 - age * 0.4);
    `, 'smoothstep(1.0, 0.1, length(vUv))', THREE.NormalBlending);
  }

  /** Lưỡi lửa bốc lên rồi nhỏ dần. `share` nhỏ hơn 1 là lớp lõi sáng nằm trong. */
  private createFlames(fires: NonNullable<ArenaDefinition['fires']>, color: number, share: number): THREE.Mesh {
    const { tongues, rise, seconds, spread, size, strength } = FIRE;
    const seeds = new Float32Array(fires.flatMap(([x, y, z, scale], fire) =>
      Array.from({ length: tongues }, (_, i) => [x, y, z, Math.round(scale * 100) + ((i / tongues + fire * 0.37) % 1) * 0.999]).flat()));
    // Phần nguyên của w là cỡ đám cháy (phần trăm), phần lẻ là pha của lưỡi lửa.
    return this.createSprites('flames', seeds, new THREE.Color(color), /* glsl */ `
      float scale = floor(aSeed.w) * 0.01;
      float phase = fract(aSeed.w);
      float age = fract(uTime / ${seconds.toFixed(2)} + phase);
      float side = sin(phase * 91.0) * ${(spread * share).toFixed(2)} * scale * (1.0 - age * 0.6);
      vec3 center = aSeed.xyz + vec3(side + sin(uTime * 5.0 + phase * 40.0) * 0.12 * age, ${(rise * share).toFixed(2)} * age * scale, cos(phase * 57.0) * ${(spread * 0.5 * share).toFixed(2)} * scale);
      float size = mix(${size[0].toFixed(2)}, ${size[1].toFixed(2)}, age) * ${share.toFixed(2)} * scale;
      vStrength = ${strength.toFixed(2)} * smoothstep(0.0, 0.2, age) * (1.0 - age);
    `, 'smoothstep(1.0, 0.15, length(vUv * vec2(1.35, 1.0)))');
  }

  /** Quầng đỏ hắt quanh đám cháy, phập phồng theo lửa. */
  private createFireGlow(fires: NonNullable<ArenaDefinition['fires']>): THREE.Mesh {
    const seeds = new Float32Array(fires.flatMap(([x, y, z, scale], i) => [x, y + 0.6 * scale, z, Math.round(scale * 100) + (i * 0.37) % 1]));
    return this.createSprites('fireGlow', seeds, new THREE.Color(FIRE.color), /* glsl */ `
      float scale = floor(aSeed.w) * 0.01;
      vec3 center = aSeed.xyz;
      float size = ${FIRE.glow.size.toFixed(2)} * scale;
      vStrength = ${FIRE.glow.strength.toFixed(2)} * (1.0 + 0.2 * sin(uTime * 6.3 + aSeed.w * 9.0) + 0.15 * sin(uTime * 13.7 + aSeed.w * 4.0));
    `, 'pow(max(0.0, 1.0 - length(vUv)), 2.0)');
  }

  private createFireSmoke(fires: NonNullable<ArenaDefinition['fires']>): THREE.Mesh {
    const { color, puffs, rise, seconds, size, strength } = FIRE.smoke;
    const seeds = new Float32Array(fires.flatMap(([x, y, z, scale], fire) =>
      Array.from({ length: puffs }, (_, i) => [x, y + scale, z, i / puffs + fire * 0.37]).flat()));
    return this.createSprites('fireSmoke', seeds, new THREE.Color(color), /* glsl */ `
      float age = fract(uTime / ${seconds.toFixed(1)} + aSeed.w);
      vec3 center = aSeed.xyz + vec3(${SMOKE.drift[0].toFixed(2)} * age * age + sin(uTime * 0.7 + aSeed.w * 37.0) * 0.4 * age, ${rise.toFixed(2)} * age, ${SMOKE.drift[1].toFixed(2)} * age * age);
      float size = mix(${size[0].toFixed(2)}, ${size[1].toFixed(2)}, age);
      vStrength = ${strength.toFixed(2)} * smoothstep(0.0, 0.15, age) * (1.0 - age);
    `, 'smoothstep(1.0, 0.1, length(vUv))', THREE.NormalBlending);
  }

  /**
   * Nhiều tấm tròn sáng quay về camera, vị trí tính hết trong shader.
   * @param place đoạn GLSL khai báo `vec3 center`, `float size` và gán `vStrength`
   * @param shape biểu thức GLSL cho độ sáng theo `vUv` (-1..1)
   */
  private createSprites(name: string, seeds: Float32Array, color: THREE.Color, place: string, shape: string, blending: THREE.Blending = THREE.AdditiveBlending): THREE.Mesh {
    const plane = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(plane.index);
    geometry.setAttribute('position', plane.attributes.position);
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    geometry.instanceCount = seeds.length / 4;
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { uTime: this.clock, uPower: this.haloPower, uCenter: { value: this.center }, uWind: { value: this.wind }, uColor: { value: color } },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uTime;
        uniform float uPower;
        uniform vec2 uCenter;
        uniform vec4 uWind;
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
      transparent: true, depthWrite: false, blending, toneMapped: false,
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
