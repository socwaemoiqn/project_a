/**
 * @file Hoán Vũ: cơn mưa phủ cả sân, nhân vật chạy nhanh hơn, quái chậm lại và nhận thêm sát thương cho tới khi mưa tạnh.
 * `PlayerActions` gọi `cast`. Trận Tâm ma dùng thêm một bản không có `stats` và `horde` cho mưa của đối thủ, và dị tượng Mưa Sét
 * dùng một bản mưa nhẹ có gió và lá bay (`RainLook`, không có `sky` vì trời do `SkyMood.setTempest` lo); cả hai chỉ có hình. Ghi vào `StatSheet` (nguồn `rain`) và `HordeCondition`; vẽ hạt mưa, gợn nước, và báo `SkyMood` làm tối sân. Số liệu ở rainSpell.ts.
 */
import * as THREE from 'three';
import { RAIN_SPELL } from '../../data/rainSpell';
import type { CharacterController } from '../character/CharacterController';
import type { SkyMood } from '../sandbox/SkyMood';
import type { FrameContext, GameSystem } from './GameSystem';
import type { HordeCondition } from './HordeCondition';
import type { StatSheet } from './StatSheet';

export interface RainContext {
  player: CharacterController;
  /** Bỏ trống hai dòng này thì mưa chỉ là hình, không đổi chỉ số của ai. */
  stats?: StatSheet;
  horde?: HordeCondition;
  sky?: SkyMood;
  /** Mưa vừa bắt đầu hoặc vừa tạnh, nên chỉ số của người chơi đã đổi. */
  onChange: () => void;
}

/** Mưa được vẽ trong ô vuông cạnh chừng này quanh nhân vật, đủ phủ khung hình. Hạt đứng yên theo thế giới, không trôi theo nhân vật. */
const AREA = 34;
const DROPS = 2200;
const DROP = { width: 0.034, length: 1.5, height: 13 } as const;
const RIPPLES = 260;

/** Vẻ của cơn mưa: số hạt, số gợn, số lá bay theo gió, độ đậm và độ nghiêng theo gió. */
export interface RainLook {
  drops: number;
  ripples: number;
  leaves: number;
  opacity: number;
  slant: number;
}

const HEAVY: RainLook = { drops: DROPS, ripples: RIPPLES, leaves: 0, opacity: 1, slant: 0.16 };

export class RainSystem implements GameSystem {
  readonly group = new THREE.Group();

  private readonly uniforms = {
    uCenter: { value: new THREE.Vector2() }, uTime: { value: 0 }, uAlpha: { value: 0 },
    uColor: { value: new THREE.Color(RAIN_SPELL.color) },
  };
  private remaining = 0;
  /** Độ nặng hạt 0..1, đi trước lúc bắt đầu và theo sau lúc tạnh. */
  private strength = 0;

  /** Mỗi lớp hạt và số hạt đầy đủ của nó, để `setDensity` cắt bớt. */
  private readonly fields: { geometry: THREE.InstancedBufferGeometry; count: number }[] = [];

  constructor(private readonly context: RainContext, private readonly look: RainLook = HEAVY) {
    this.group.name = 'rainSpell';
    this.group.visible = false;
    this.group.add(this.createDrops(), this.createRipples());
    if (look.leaves > 0) this.group.add(this.createLeaves());
  }

  /** Giữ lại chừng này phần số hạt, cho đồ hoạ Thấp. */
  setDensity(ratio: number): void {
    for (const { geometry, count } of this.fields) geometry.instanceCount = Math.round(count * ratio);
  }

  /** Độ nặng hạt 0..1, dùng cho tiếng mưa. */
  get level(): number {
    return this.strength;
  }
  get isRaining(): boolean {
    return this.remaining > 0;
  }

  cast(duration: number = RAIN_SPELL.duration): void {
    const { stats, horde, onChange } = this.context;
    this.remaining = duration;
    stats?.set('rain', [{ stat: 'moveSpeed', multiply: RAIN_SPELL.moveSpeed, from: 'rain' }]);
    horde?.set(RAIN_SPELL.enemyPace, RAIN_SPELL.damageTaken);
    onChange();
  }

  /** Tạnh ngay, trả lại chỉ số và ánh sáng. */
  reset(): void {
    this.clearEffects();
    this.strength = 0;
    this.applyStrength();
  }

  update(dt: number, _frame: FrameContext): void {
    if (this.remaining === 0 && this.strength === 0) return;
    if (this.remaining > 0) {
      this.remaining = Math.max(0, this.remaining - dt);
      if (this.remaining === 0) {
        this.clearEffects();
        this.context.onChange();
      }
    }
    const step = dt / RAIN_SPELL.fadeTime;
    this.strength = THREE.MathUtils.clamp(this.strength + (this.remaining > 0 ? step : -step), 0, 1);
    const { x, z } = this.context.player.position;
    this.uniforms.uCenter.value.set(x, z);
    this.uniforms.uTime.value += dt;
    this.applyStrength();
  }

  private clearEffects(): void {
    this.remaining = 0;
    this.context.stats?.set('rain', []);
    this.context.horde?.clear();
  }

  private applyStrength(): void {
    const { strength } = this;
    this.group.visible = strength > 0;
    this.uniforms.uAlpha.value = strength * this.look.opacity;
    this.context.sky?.setRain(strength);
  }

  private createDrops(): THREE.Mesh {
    const plane = new THREE.PlaneGeometry(DROP.width, DROP.length);
    return this.createField(plane, this.look.drops, /* glsl */ `
      float fall = 17.0 + aSeed.w * 7.0;
      float y = mod(aSeed.z * ${DROP.height.toFixed(1)} - uTime * fall, ${DROP.height.toFixed(1)});
      vec3 p = vec3(wrap(aSeed.xy), 0.0).xzy;
      // Gió thổi xiên nên hạt nghiêng theo đúng hướng rơi.
      p += vec3((y + position.y) * ${this.look.slant.toFixed(2)} + position.x, y + position.y, 0.0);
      vStrength = 0.45 + 0.45 * aSeed.w;
    `, /* glsl */ `a = smoothstep(0.0, 0.7, 1.0 - vUv.y) * (1.0 - abs(vUv.x - 0.5) * 1.4) * vStrength;`);
  }

  private createRipples(): THREE.Mesh {
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    return this.createField(plane, this.look.ripples, /* glsl */ `
      float beat = uTime * (1.5 + aSeed.w) + aSeed.z * 10.0;
      // Mỗi nhịp gợn nước nở ra ở một chỗ khác.
      vec2 jump = fract(sin(floor(beat) * vec2(12.9898, 78.233) + aSeed.xy * 43.0) * 43758.5453);
      vStrength = fract(beat);
      vec3 p = vec3(wrap(jump), 0.03).xzy + position * (0.15 + 0.75 * vStrength);
    `, /* glsl */ `
      float r = length(vUv * 2.0 - 1.0);
      a = smoothstep(0.62, 0.8, r) * smoothstep(1.0, 0.88, r) * (1.0 - vStrength) * 0.6;
    `);
  }

  /** Lá bị gió cuốn ngang sân, xoay tròn và nhấp nhô, cùng chiều gió thổi nghiêng hạt mưa. */
  private createLeaves(): THREE.Mesh {
    const plane = new THREE.PlaneGeometry(0.26, 0.13);
    return this.createField(plane, this.look.leaves, /* glsl */ `
      float speed = 5.0 + aSeed.w * 4.0;
      vec2 at = wrap(vec2(aSeed.x - uTime * speed / ${AREA.toFixed(1)}, aSeed.y));
      float y = 0.25 + aSeed.z * 2.2 + sin(uTime * (2.0 + aSeed.w * 2.0) + aSeed.x * 40.0) * 0.3;
      float a0 = uTime * (4.0 + aSeed.z * 6.0) + aSeed.y * 20.0;
      vec2 turned = mat2(cos(a0), sin(a0), -sin(a0), cos(a0)) * position.xy;
      vec3 p = vec3(at.x + turned.x, y + turned.y, at.y);
      vStrength = aSeed.w;
    `, /* glsl */ `
      a = smoothstep(1.0, 0.7, length(vUv * 2.0 - 1.0)) * 1.3;
      tint = mix(vec3(0.16, 0.3, 0.07), vec3(0.55, 0.36, 0.08), vStrength);
    `);
  }

  /**
   * Nhiều bản của một tấm phẳng, vị trí tính hết trong shader nên không tốn CPU theo số hạt.
   * @param place đoạn GLSL khai báo `vec3 p` là vị trí của đỉnh, và gán `vStrength`
   * @param paint đoạn GLSL gán `a`, và đổi `tint` nếu không dùng màu mưa
   */
  private createField(plane: THREE.PlaneGeometry, count: number, place: string, paint: string): THREE.Mesh {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(plane.index);
    geometry.setAttribute('position', plane.attributes.position);
    geometry.setAttribute('uv', plane.attributes.uv);
    geometry.instanceCount = count;
    this.fields.push({ geometry, count });
    const seeds = new Float32Array(count * 4);
    // Dãy số vô tỉ cho các hạt trải đều mà không cần số ngẫu nhiên.
    for (let i = 0; i < seeds.length; i++) seeds[i] = (Math.floor(i / 4) * STEPS[i % 4] + 0.5) % 1;
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform vec2 uCenter;
        uniform float uTime;
        varying vec2 vUv;
        varying float vStrength;
        vec2 wrap(vec2 seed) {
          return mod(seed * ${AREA.toFixed(1)} - uCenter, ${AREA.toFixed(1)}) - ${(AREA / 2).toFixed(1)} + uCenter;
        }
        void main() {
          vUv = uv;
          ${place}
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uAlpha;
        varying vec2 vUv;
        varying float vStrength;
        void main() {
          float a;
          vec3 tint = mix(uColor, vec3(1.0), 0.45);
          ${paint}
          gl_FragColor = vec4(tint, clamp(a, 0.0, 1.0) * uAlpha);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    // Vị trí thật do shader đặt, nên khung bao của geometry không dùng được.
    mesh.frustumCulled = false;
    return mesh;
  }
}

/** Phần lẻ của các căn bậc hai, mỗi trục một số để các trục không lặp cùng nhau. */
const STEPS = [Math.SQRT2 - 1, Math.sqrt(3) - 1, Math.sqrt(5) - 2, Math.sqrt(7) - 2] as const;
