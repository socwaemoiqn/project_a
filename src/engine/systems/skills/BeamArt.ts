/**
 * @file Hình của kiểu kỹ năng tia thẳng: chỉ kình xám có đầu ngón tay lao tới, và dòng sông chảy trên sàn của dạng tối thượng.
 * `BeamBehavior` sở hữu. Geometry và material nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { FLY_HEIGHT } from './SkillBehavior';

/** Số giây đầu tia lao hết tầm, và số giây cả tia tan đi sau đó. */
const SHOOT_TIME = 0.13;
const SHOOT_FADE = 0.3;
/** Dòng sông vươn hết tầm trong phần này của lượt quét, và tan trong chừng này giây sau khi quét xong. */
const FLOW_REACH = 0.25;
const FLOW_FADE = 0.35;
/** Mặt sông ngang thân quái, để cả bầy chìm một nửa trong nước chứ không che mất dòng sông. */
const RIVER_Y = 0.55;
/** Hình tia vẽ rộng hơn làn trúng đòn, vì hai mép là khói mờ dần. */
const SMOKE_MARGIN = 2.2;

type BeamMaterial = THREE.ShaderMaterial & {
  uniforms: Record<'uTime' | 'uHead' | 'uFade' | 'uLength' | 'uWidth', THREE.IUniform<number>> & { uColor: THREE.IUniform<THREE.Color> };
};
type BeamMesh = THREE.Mesh<THREE.PlaneGeometry, BeamMaterial>;

interface Shot {
  mesh: BeamMesh;
  age: number;
}

export class BeamArt {
  readonly object = new THREE.Group();
  private readonly shots: readonly Shot[];
  private readonly river: BeamMesh;
  private clock = 0;
  private riverFade = 1;

  /** @param capacity số tia nhiều nhất của một lần bắn */
  constructor(capacity: number) {
    this.object.name = 'beamSkill';
    // Gốc ở đầu tia, dài theo trục x.
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
    this.shots = Array.from({ length: capacity }, () => ({ mesh: new THREE.Mesh(geometry, beamMaterial(FINGER, true)), age: Infinity }));
    this.river = new THREE.Mesh(geometry, beamMaterial(RIVER));
    for (const mesh of [...this.shots.map((shot) => shot.mesh), this.river]) {
      mesh.visible = false;
      this.object.add(mesh);
    }
  }

  /** Bắn tia thứ `index`. Tia đứng yên tại chỗ bắn rồi tan. */
  shoot(index: number, x: number, z: number, angle: number, start: number, range: number, width: number, color: number): void {
    const shot = this.shots[index];
    shot.age = 0;
    place(shot.mesh, x + Math.cos(angle) * start, FLY_HEIGHT, z + Math.sin(angle) * start, angle, range - start, width * SMOKE_MARGIN, color);
    this.drawShot(shot);
  }

  /** Dòng sông của lượt quét đang chạy. `progress` là phần đã quét, 0..1. */
  flow(x: number, z: number, angle: number, range: number, width: number, color: number, progress: number): void {
    place(this.river, x, RIVER_Y, z, angle, range, width, color);
    this.river.material.uniforms.uHead.value = Math.min(1, 0.15 + progress / FLOW_REACH);
    this.riverFade = 0;
  }

  update(dt: number): void {
    this.clock += dt;
    for (const shot of this.shots) {
      if (!shot.mesh.visible) continue;
      shot.age += dt;
      this.drawShot(shot);
    }
    if (!this.river.visible) return;
    const { uniforms } = this.river.material;
    // Còn quét thì `flow` đặt lại về 0 ở mỗi frame.
    uniforms.uFade.value = this.riverFade;
    uniforms.uTime.value = this.clock;
    this.river.visible = this.riverFade < 1;
    this.riverFade = Math.min(1, this.riverFade + dt / FLOW_FADE);
  }

  clear(): void {
    for (const { mesh } of this.shots) mesh.visible = false;
    this.river.visible = false;
  }

  private drawShot({ mesh, age }: Shot): void {
    const { uniforms } = mesh.material;
    uniforms.uTime.value = this.clock;
    uniforms.uHead.value = Math.min(1, age / SHOOT_TIME);
    uniforms.uFade.value = Math.max(0, age - SHOOT_TIME) / SHOOT_FADE;
    mesh.visible = age < SHOOT_TIME + SHOOT_FADE;
  }
}

function place(mesh: BeamMesh, x: number, y: number, z: number, angle: number, length: number, width: number, color: number): void {
  mesh.position.set(x, y, z);
  mesh.rotation.y = -angle;
  mesh.scale.set(length, 1, width);
  const { uniforms } = mesh.material;
  uniforms.uLength.value = length;
  uniforms.uWidth.value = width;
  uniforms.uColor.value.setHex(color);
  mesh.visible = true;
}

/** Chỉ kình: lõi trắng mảnh trong làn khói xám đen, đầu tia tròn như đầu ngón tay. */
const FINGER = /* glsl */ `
  float head = uHead * uLength;
  float along = p.x - head;
  // Đầu tia bo tròn theo nửa bề rộng.
  float cap = along > -half_ ? length(vec2(along + half_, p.y)) : abs(p.y);
  float edge = cap / half_;
  float tail = smoothstep(0.0, 1.2, p.x);
  float curl = noise(vec2(p.x * 1.6 - uTime * 9.0, p.y * 5.0)) * 0.6 + noise(vec2(p.x * 4.0 - uTime * 16.0, p.y * 9.0)) * 0.4;
  float thin = 1.0 - uFade * 0.75;
  float smoke = smoothstep(1.0, 0.55, edge / mix(1.0, 0.45 + curl, 0.7));
  float core = smoothstep(0.2 * thin, 0.08 * thin, edge);
  // Đốt ngón tay: đoạn đầu tia đặc và sáng, có móng.
  float tip = smoothstep(half_ * 3.4, half_ * 2.6, -along) * smoothstep(0.62, 0.5, edge);
  float nail = smoothstep(0.34, 0.26, length(vec2((along + half_ * 1.05) / half_ * 0.6, p.y / half_)));
  a = max(smoke * (0.7 + 0.3 * curl), max(core, tip)) * step(edge, 1.0) * tail * (1.0 - uFade * uFade);
  color = mix(uColor * 0.06, uColor * 0.7, smoothstep(0.85, 0.2, edge) * curl);
  color = mix(color, uColor * (0.75 + 0.35 * smoothstep(0.5, 0.0, edge)), tip);
  color = mix(color, vec3(1.0), max(core * (1.0 - tip), nail * tip));
`;

/** Dòng sông: nước chảy ra xa, bọt sáng ở hai bờ và đầu dòng, vệt hồn trôi giữa lòng sông. */
const RIVER = /* glsl */ `
  float head = uHead * uLength;
  // Bờ sông hẹp ở chỗ nhân vật, loe ra hết bề rộng rồi gợn sóng.
  float bank = half_ * smoothstep(-0.6, 1.6, p.x) * (0.9 + 0.1 * sin(p.x * 3.2 - uTime * 11.0));
  float edge = abs(p.y) / max(bank, 0.001);
  float front = head - p.x - 0.35 * sin(p.y * 6.0 + uTime * 13.0);
  float stream = noise(vec2(p.x * 0.9 - uTime * 7.0, p.y * 3.4)) * 0.6 + noise(vec2(p.x * 2.4 - uTime * 12.0, p.y * 7.0)) * 0.4;
  float foam = smoothstep(0.62, 0.95, edge + stream * 0.25) + smoothstep(0.7, 0.0, front) * 0.8;
  float souls = smoothstep(0.62, 0.8, noise(vec2(p.x * 0.55 - uTime * 4.5, p.y * 6.0 + 7.0)));
  a = step(edge, 1.0) * step(0.0, front) * smoothstep(uLength, uLength - 0.9, p.x)
    * (0.62 + 0.3 * stream + 0.4 * foam) * (1.0 - uFade);
  color = mix(uColor * vec3(0.5, 0.36, 0.2), uColor, smoothstep(0.25, 0.75, stream));
  color = mix(color, vec3(1.0, 0.97, 0.8), clamp(foam * 0.75 + souls * 0.7, 0.0, 1.0));
`;

/**
 * @param body đoạn GLSL gán `a` và `color`. `p` là vị trí trên tia theo đơn vị world, `half_` là nửa bề rộng.
 * @param isOverlay vẽ đè lên quái, để bầy đông không che mất tia
 */
function beamMaterial(body: string, isOverlay = false): BeamMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color() }, uTime: { value: 0 }, uHead: { value: 0 }, uFade: { value: 0 },
      uLength: { value: 1 }, uWidth: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime, uHead, uFade, uLength, uWidth;
      varying vec2 vUv;
      float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 q) {
        vec2 i = floor(q), f = fract(q);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
      }
      void main() {
        vec2 p = vec2(vUv.x * uLength, (vUv.y - 0.5) * uWidth);
        float half_ = uWidth * 0.5;
        float a;
        vec3 color;
        ${body}
        gl_FragColor = vec4(color, clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: !isOverlay, side: THREE.DoubleSide,
  }) as unknown as BeamMaterial;
}
