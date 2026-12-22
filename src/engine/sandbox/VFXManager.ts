import * as THREE from 'three';
import { ANIMATION_TIMING } from '../../data/characterConfig';

const VERTEX = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormalView;
  varying vec3 vView;
  void main() {
    vPos = position;
    vNormalView = normalize(normalMatrix * normal);
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-view.xyz);
    gl_Position = projectionMatrix * view;
  }
`;

const HEADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uProgress;
  uniform float uAlpha;
  varying vec3 vPos;
  varying vec3 vNormalView;
  varying vec3 vView;
`;

type FxMaterial = THREE.ShaderMaterial & {
  uniforms: {
    uColor: THREE.IUniform<THREE.Color>;
    uProgress: THREE.IUniform<number>;
    uAlpha: THREE.IUniform<number>;
  };
};

/** Material phát sáng kiểu cộng màu. `body` gán `float a` (độ đục) và có thể đổi `vec3 color`. */
function fxMaterial(body: string): FxMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(1, 1, 1) },
      uProgress: { value: 0 },
      uAlpha: { value: 1 },
    },
    vertexShader: VERTEX,
    fragmentShader: `${HEADER}
      void main() {
        float a = 0.0;
        vec3 color = uColor;
        ${body}
        gl_FragColor = vec4(color, clamp(a * uAlpha, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  }) as FxMaterial;
}

interface Particle {
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
}

/** Pool kích thước cố định vẽ bằng một instanced mesh, nên hạt không cấp phát bộ nhớ khi đang chơi. */
class ParticlePool {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly items: Particle[];
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();
  private next = 0;

  constructor(size: number, material: THREE.MeshBasicMaterial) {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, size);
    this.mesh.frustumCulled = false;
    this.items = Array.from({ length: size }, () => ({
      life: 0,
      maxLife: 1,
      size: 0,
      gravity: 0,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
    }));
    for (let i = 0; i < size; i++) this.mesh.setColorAt(i, this.color);
    this.update(0, new THREE.Quaternion());
  }

  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, gravity: number, color: number): void {
    const index = this.next;
    this.next = (index + 1) % this.items.length;
    const p = this.items[index];
    p.position.set(x, y, z);
    p.velocity.set(vx, vy, vz);
    p.life = p.maxLife = life;
    p.size = size;
    p.gravity = gravity;
    this.mesh.setColorAt(index, this.color.setHex(color));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, facing: THREE.Quaternion): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (p.life > 0) {
        p.life -= dt;
        p.velocity.y -= p.gravity * dt;
        p.position.addScaledVector(p.velocity, dt);
        if (p.position.y < 0.03) {
          p.position.y = 0.03;
          p.velocity.y *= -0.35;
        }
      }
      const size = p.life > 0 ? p.size * Math.sqrt(p.life / p.maxLife) : 0;
      this.mesh.setMatrixAt(i, this.matrix.compose(p.position, facing, this.scale.setScalar(size)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Một mesh có thời gian sống, ẩn đi khi không dùng. */
interface TimedFx {
  mesh: THREE.Object3D;
  material: FxMaterial;
  time: number;
  duration: number;
}

const random = (min: number, max: number): number => min + Math.random() * (max - min);
const BEAM_COUNT = 8;
const SLASH_POOL = 4;
const SHOCKWAVE_POOL = 3;
const FLASH_POOL = 5;

/** Cảnh báo đỏ trên sàn cho một nguồn tấn công. Hình dạng tính bằng khoảng cách nên viền luôn đều. */
export class Telegraph {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(color: number) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uProgress: { value: 0 },
        uSize: { value: new THREE.Vector2(1, 1) },
        uIsCircle: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform vec2 uSize;
        varying vec2 vFloor;
        void main() {
          vFloor = position.xz * uSize;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec2 uSize;
        uniform float uProgress;
        uniform float uIsCircle;
        varying vec2 vFloor;
        void main() {
          vec2 box = abs(vFloor) - uSize * 0.5;
          float edge = mix(max(box.x, box.y), length(vFloor) - uSize.x * 0.5, uIsCircle);
          float reach = mix(vFloor.x / uSize.x + 0.5, length(vFloor) / (uSize.x * 0.5), uIsCircle);
          float inside = 1.0 - step(0.0, edge);
          float filled = step(reach, uProgress);
          float border = smoothstep(0.09, 0.05, abs(edge + 0.05));
          float pulse = 0.5 + 0.5 * sin(uProgress * uProgress * 40.0);
          float a = inside * (0.2 + filled * (0.3 + 0.12 * pulse)) + border * 0.75;
          gl_FragColor = vec4(uColor, min(a, 0.92) * inside);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
    this.mesh.position.y = 0.02;
    this.mesh.visible = false;
  }

  showCircle(x: number, z: number, radius: number): void {
    this.show(x, z, radius * 2, radius * 2, 0, 1);
  }

  /** Làn thẳng bắt đầu từ (x, z). Hướng phải là vector đơn vị. */
  showLane(x: number, z: number, directionX: number, directionZ: number, length: number, width: number): void {
    const half = length / 2;
    this.show(x + directionX * half, z + directionZ * half, length, width, Math.atan2(-directionZ, directionX), 0);
  }

  /** Phần đã đầy của cảnh báo, 0..1. Đầy hẳn là lúc đòn đánh trúng. */
  setProgress(progress: number): void {
    this.mesh.material.uniforms.uProgress.value = Math.min(1, progress);
  }

  hide(): void {
    this.mesh.visible = false;
  }

  private show(x: number, z: number, sizeX: number, sizeZ: number, angle: number, isCircle: 0 | 1): void {
    const { uniforms } = this.mesh.material;
    uniforms.uSize.value.set(sizeX, sizeZ);
    uniforms.uIsCircle.value = isCircle;
    uniforms.uProgress.value = 0;
    this.mesh.position.x = x;
    this.mesh.position.z = z;
    this.mesh.rotation.y = angle;
    this.mesh.scale.set(sizeX, 1, sizeZ);
    this.mesh.visible = true;
  }
}

/** Hiệu ứng hình ảnh dùng pool. Mọi hiệu ứng trong suốt đều nằm ở đây (trừ bóng tiếp xúc của rig). */
export class VFXManager {
  readonly group = new THREE.Group();

  private readonly dust = new ParticlePool(
    48,
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }),
  );
  private readonly sparks = new ParticlePool(
    160,
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  private readonly slashes: TimedFx[] = [];
  private nextSlash = 0;
  private readonly shockwaves: TimedFx[] = [];
  private nextShockwave = 0;
  private readonly flashes: TimedFx[] = [];
  private nextFlash = 0;
  /** Luôn có mặt trong scene với cường độ 0, để bật sáng không phải compile lại shader. */
  private readonly light = new THREE.PointLight(0xffffff, 0, 7, 1.6);
  private lightLevel = 0;
  private readonly beams: TimedFx;
  private readonly guard: THREE.Mesh<THREE.SphereGeometry, FxMaterial>;
  private guardLevel = 0;
  private guardFlash = 0;
  private readonly magic = new THREE.Group();
  private readonly magicFloor: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly magicRing: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly tipGlow: THREE.Mesh<THREE.PlaneGeometry, FxMaterial>;
  private magicLevel = 0;
  private clock = 0;

  constructor() {
    this.group.name = 'vfx';
    for (let i = 0; i < SLASH_POOL; i++) {
      // Quét dọc theo vành: sáng ở đầu, mờ dần về đuôi, mỏng ở hai mép.
      const material = fxMaterial(/* glsl */ `
        float angle = atan(vPos.y, vPos.x);
        float t = (1.45 - angle) / 2.9;
        float head = 0.45 + uProgress * 2.4;
        float trail = smoothstep(head - 0.85, head, t) * step(t, head);
        float r = (length(vPos.xy) - 0.6) / 1.0;
        float width = sin(clamp(t, 0.0, 1.0) * 3.14159);
        float blade = smoothstep(1.0 - width * 0.65, 1.0, r + 0.12) * smoothstep(1.0, 0.94, r);
        a = trail * blade * 1.1 * (1.0 - smoothstep(0.55, 1.0, uProgress));
        // Mép ngoài trắng nóng, phía trong giữ màu của vũ khí.
        color = mix(uColor, vec3(1.0), smoothstep(0.72, 0.95, r) * smoothstep(head - 0.5, head, t) * 0.8);
      `);
      material.depthTest = false; // Vệt chém thấp hơn mặt sàn; đừng để sàn cắt mất.
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.6, 40, 1, -1.45, 2.9), material);
      this.slashes.push(this.addTimed(mesh, material, 0.18));
    }

    for (let i = 0; i < SHOCKWAVE_POOL; i++) this.shockwaves.push(this.createShockwave());
    for (let i = 0; i < FLASH_POOL; i++) this.flashes.push(this.createFlash());

    const beamMaterial = fxMaterial(/* glsl */ `
      float core = pow(abs(dot(normalize(vNormalView), normalize(vView))), 1.5);
      a = core * (1.0 - vPos.y) * (1.0 - uProgress) * 1.5;
    `);
    const beams = new THREE.Group();
    const beamGeometry = new THREE.CylinderGeometry(0.09, 0.16, 1, 10, 1, true).translate(0, 0.5, 0);
    for (let i = 0; i < BEAM_COUNT; i++) beams.add(new THREE.Mesh(beamGeometry, beamMaterial));
    this.beams = this.addTimed(beams, beamMaterial, 0.45);

    this.guard = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 20),
      fxMaterial(/* glsl */ `
        float rim = 1.0 - abs(dot(normalize(vNormalView), normalize(vView)));
        a = 0.05 + pow(rim, 2.5) * 0.75 + uProgress * (0.25 + rim * 0.6);
      `),
    );
    this.guard.material.side = THREE.FrontSide;
    this.guard.scale.set(1.0, 1.15, 1.0);
    this.guard.visible = false;

    const runes = new THREE.CanvasTexture(paintMagicCircle());
    runes.colorSpace = THREE.SRGBColorSpace;
    const magicMaterial = (): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({
        map: runes,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    this.magicFloor = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), magicMaterial());
    this.magicRing = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), magicMaterial());
    this.magicFloor.position.y = 0.03;
    this.magicRing.rotation.order = 'YXZ';
    this.magic.add(this.magicFloor, this.magicRing);
    this.magic.visible = false;

    this.tipGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      fxMaterial('a = pow(max(0.0, 1.0 - length(vPos.xy)), 2.2) * 1.3;'),
    );
    this.tipGlow.visible = false;

    this.light.position.y = 1;
    this.group.add(this.light, this.dust.mesh, this.sparks.mesh, this.guard, this.magic, this.tipGlow);
  }

  /** Vệt chém trong mặt phẳng của nhân vật. `step` 0 quét xuống, 1 quét lên. */
  slash(origin: THREE.Vector3, billboard: THREE.Quaternion, facing: 1 | -1, step: 0 | 1, reach: number, color: number): void {
    const fx = this.slashes[this.nextSlash];
    this.nextSlash = (this.nextSlash + 1) % SLASH_POOL;
    fx.mesh.quaternion.copy(billboard);
    fx.mesh.position.set(0, 0, 0.3).applyQuaternion(billboard);
    fx.mesh.position.add(origin);
    fx.mesh.position.y += 0.95;
    const scale = reach / 1.6;
    fx.mesh.scale.set(facing * scale, (step === 0 ? 1 : -1) * scale, 1);
    this.start(fx, color);
  }

  /** Đám bụi nhỏ sau bàn chân vừa chạm đất. */
  dustPuff(x: number, z: number, facing: number): void {
    for (let i = 0; i < 3; i++) {
      this.dust.spawn(
        x + random(-0.08, 0.08), 0.06, z + random(-0.05, 0.08),
        -facing * random(0.2, 0.8), random(0.25, 0.7), random(-0.2, 0.2),
        random(0.25, 0.45), random(0.09, 0.17), 0.6, 0xb9c0da,
      );
    }
  }

  /** Chùm tia lửa. `directionX` làm lệch hướng bắn. */
  sparkBurst(x: number, y: number, z: number, directionX: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      this.sparks.spawn(
        x, y, z,
        directionX * random(0.5, 4) + random(-1.2, 1.2), random(-0.5, 4), random(-1, 2),
        random(0.18, 0.45), random(0.05, 0.12), 11, i % 3 === 0 ? 0xffffff : color,
      );
    }
  }

  /** Vòng sóng lan trên sàn tới bán kính `radius`. */
  shockwave(x: number, z: number, radius: number, color: number): void {
    const fx = this.shockwaves[this.nextShockwave];
    this.nextShockwave = (this.nextShockwave + 1) % SHOCKWAVE_POOL;
    fx.mesh.position.set(x, 0.04 + this.nextShockwave * 0.004, z);
    fx.mesh.scale.setScalar(radius);
    this.start(fx, color);
  }

  /** Bụi bắn ra thành vòng quanh một điểm. */
  dustRing(x: number, z: number, radius: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + random(-0.2, 0.2);
      const speed = random(1.2, 2.6);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      this.dust.spawn(
        x + cos * radius, 0.08, z + sin * radius,
        cos * speed, random(0.3, 1), sin * speed,
        random(0.35, 0.6), random(0.14, 0.26), 0.8, 0xb9c0da,
      );
    }
  }

  /** Đòn trúng đích: chớp hình sao, tia lửa và ánh sáng loé. */
  impact(x: number, y: number, z: number, directionX: number, color: number, scale: number): void {
    const fx = this.flashes[this.nextFlash];
    this.nextFlash = (this.nextFlash + 1) % FLASH_POOL;
    fx.mesh.position.set(x, y, z);
    fx.mesh.scale.setScalar(scale);
    this.start(fx, color);
    this.sparkBurst(x, y, z, directionX, Math.round(10 * scale), color);
    this.flashLight(x, y + 0.5, z, color, 4.5 * scale);
  }

  /** Loé sáng ngắn lên sàn và cột. Chỉ có một đèn, lần gọi sau thay lần trước. */
  flashLight(x: number, y: number, z: number, color: number, intensity: number): void {
    this.light.color.setHex(color);
    this.light.position.set(x, y, z);
    this.lightLevel = intensity;
  }

  /** Một hạt đuôi phía sau vật thể đang bay. */
  trail(x: number, y: number, z: number, color: number): void {
    this.sparks.spawn(
      x + random(-0.08, 0.08), y + random(-0.08, 0.08), z,
      random(-0.3, 0.3), random(-0.3, 0.3), random(-0.3, 0.3),
      random(0.15, 0.3), random(0.1, 0.2), 0, color,
    );
  }

  /** Tạo cảnh báo sàn cho một nguồn tấn công. Tạo một lần khi khởi tạo rồi dùng lại. */
  createTelegraph(color: number): Telegraph {
    const telegraph = new Telegraph(color);
    this.group.add(telegraph.mesh);
    return telegraph;
  }

  /** Tạo quả cầu năng lượng cho đạn. Bên gọi điều khiển vị trí và việc ẩn hiện. */
  createOrb(color: number): THREE.Object3D {
    const material = fxMaterial(/* glsl */ `
      float facing = abs(dot(normalize(vNormalView), normalize(vView)));
      a = 0.35 + pow(facing, 2.0);
      color = mix(uColor, vec3(1.0), pow(facing, 4.0));
    `);
    material.side = THREE.FrontSide;
    material.uniforms.uColor.value.setHex(color);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), material);
    orb.visible = false;
    this.group.add(orb);
    return orb;
  }

  /** Làm hào quang đỡ đòn sáng lên khi hấp thụ một cú đánh. */
  guardImpact(): void {
    this.guardFlash = 1;
  }

  /** Vòng sóng xung kích, chùm năng lượng và mảnh vỡ khi tung chiêu. */
  skillRelease(origin: THREE.Vector3, radius: number, color: number): void {
    this.shockwave(origin.x, origin.z, radius, color);
    this.shockwave(origin.x, origin.z, radius * 0.55, 0xffffff);
    this.dustRing(origin.x, origin.z, radius * 0.5, 16);
    this.flashLight(origin.x, 1.6, origin.z, color, 14);
    this.beams.mesh.position.set(origin.x, 0, origin.z);
    this.beams.mesh.children.forEach((beam, i) => {
      const angle = (i / BEAM_COUNT) * Math.PI * 2 + 0.3;
      beam.position.set(Math.cos(angle) * radius * 0.62, 0, Math.sin(angle) * radius * 0.62);
    });
    this.start(this.beams, color);
    for (let i = 0; i < 28; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(2, 6);
      this.sparks.spawn(
        origin.x, 0.2, origin.z,
        Math.cos(angle) * speed, random(1.5, 5), Math.sin(angle) * speed,
        random(0.3, 0.6), random(0.06, 0.15), 10, color,
      );
    }
  }

  /**
   * Các hiệu ứng bám theo nhân vật liên tục.
   * @param channel tiến trình niệm chiêu 0..1; bằng 0 thì ẩn vòng phép, kể cả khi chiêu bị huỷ
   */
  follow(
    dt: number,
    position: THREE.Vector3,
    weaponTip: THREE.Vector3,
    camera: THREE.Camera,
    isGuarding: boolean,
    guardColor: number,
    channel: number,
    skillColor: number,
  ): void {
    this.clock += dt;

    this.guardLevel += ((isGuarding ? 1 : 0) - this.guardLevel) * (1 - Math.exp(-18 * dt));
    this.guardFlash = Math.max(0, this.guardFlash - dt * 5);
    this.guard.visible = this.guardLevel > 0.02;
    this.guard.position.set(position.x, 0.95, position.z);
    this.guard.material.uniforms.uColor.value.setHex(guardColor);
    this.guard.material.uniforms.uAlpha.value = this.guardLevel * 0.8;
    this.guard.material.uniforms.uProgress.value = this.guardFlash;

    const isChannelling = channel > 0;
    this.magicLevel += ((isChannelling ? 1 : 0) - this.magicLevel) * (1 - Math.exp(-(isChannelling ? 16 : 24) * dt));
    this.magic.visible = this.magicLevel > 0.02;
    this.magic.position.set(position.x, 0, position.z);
    this.magic.scale.setScalar(0.6 + 0.4 * this.magicLevel);
    this.magicFloor.rotation.y = this.clock * 2.4;
    this.magicRing.position.y = 0.35 + channel * 0.75;
    this.magicRing.rotation.set(0.32 * Math.sin(this.clock * 5), -this.clock * 4.2, 0);
    for (const mesh of [this.magicFloor, this.magicRing]) {
      mesh.material.color.setHex(skillColor);
      mesh.material.opacity = this.magicLevel;
    }

    this.tipGlow.visible = this.magic.visible;
    this.tipGlow.position.copy(weaponTip);
    this.tipGlow.quaternion.copy(camera.quaternion);
    this.tipGlow.scale.setScalar(0.35 + channel * 0.45 + Math.sin(this.clock * 40) * 0.03);
    this.tipGlow.material.uniforms.uColor.value.setHex(skillColor);
    this.tipGlow.material.uniforms.uAlpha.value = this.magicLevel;
  }

  update(dt: number, camera: THREE.Camera): void {
    this.dust.update(dt, camera.quaternion);
    this.sparks.update(dt, camera.quaternion);
    for (const fx of this.slashes) this.advance(fx, dt);
    for (const fx of this.shockwaves) this.advance(fx, dt);
    for (const fx of this.flashes) {
      this.advance(fx, dt);
      if (fx.mesh.visible) fx.mesh.quaternion.copy(camera.quaternion);
    }
    this.lightLevel *= Math.exp(-11 * dt);
    this.light.intensity = this.lightLevel < 0.05 ? 0 : this.lightLevel;
    this.advance(this.beams, dt);
    if (this.beams.mesh.visible) {
      const t = this.beams.material.uniforms.uProgress.value;
      const height = 3.4 * (1 - (1 - Math.min(1, t * 3)) ** 3);
      const thickness = 1 - t * 0.7;
      for (const beam of this.beams.mesh.children) beam.scale.set(thickness, height, thickness);
    }
  }

  private createShockwave(): TimedFx {
    const material = fxMaterial(/* glsl */ `
      float r = length(vPos.xz);
      float edge = 1.0 - pow(1.0 - uProgress, 2.0);
      float fade = 1.0 - uProgress;
      a = smoothstep(edge - 0.28, edge, r) * step(r, edge) * fade * 1.2;
      a += smoothstep(0.03, 0.0, abs(r - edge)) * fade;
    `);
    return this.addTimed(
      new THREE.Mesh(new THREE.CircleGeometry(1.05, 64).rotateX(-Math.PI / 2), material),
      material,
      0.5,
    );
  }

  private createFlash(): TimedFx {
    const material = fxMaterial(/* glsl */ `
      vec2 p = vPos.xy;
      float grow = 0.45 + 0.55 * pow(uProgress, 0.4);
      float r = length(p) / grow;
      float rays = pow(abs(cos(atan(p.y, p.x) * 2.0)), 10.0);
      float star = smoothstep(1.0, 0.0, r / (0.28 + 0.72 * rays));
      a = star * star * (1.0 - uProgress) * 2.2;
      color = mix(uColor, vec3(1.0), star);
    `);
    material.depthTest = false; // Chớp trúng đòn phải luôn thấy được trước nhân vật.
    return this.addTimed(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), material, 0.2);
  }

  private addTimed(mesh: THREE.Object3D, material: FxMaterial, duration: number): TimedFx {
    mesh.visible = false;
    this.group.add(mesh);
    return { mesh, material, time: 0, duration };
  }

  private start(fx: TimedFx, color: number): void {
    fx.time = 0;
    fx.mesh.visible = true;
    fx.material.uniforms.uColor.value.setHex(color);
    fx.material.uniforms.uProgress.value = 0;
  }

  private advance(fx: TimedFx, dt: number): void {
    if (!fx.mesh.visible) return;
    fx.time += dt;
    fx.material.uniforms.uProgress.value = Math.min(1, fx.time / fx.duration);
    if (fx.time >= fx.duration) fx.mesh.visible = false;
  }
}

/** Thời lượng phần niệm chiêu, dùng cho âm thanh đi kèm. */
export const CHANNEL_SECONDS = ANIMATION_TIMING.cast.duration * ANIMATION_TIMING.cast.channelEnd;

function paintMagicCircle(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.translate(128, 128);
  ctx.strokeStyle = '#fff';
  const ring = (radius: number, width: number): void => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  };
  ring(122, 4);
  ring(98, 2.5);
  ring(46, 2.5);
  ctx.lineWidth = 2.5;
  for (const offset of [0, Math.PI]) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const angle = offset + (i / 3) * Math.PI * 2;
      ctx.lineTo(Math.cos(angle) * 98, Math.sin(angle) * 98);
    }
    ctx.closePath();
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2);
    ctx.translate(0, -110);
    ctx.beginPath();
    ctx.moveTo(-5, 6);
    ctx.lineTo(i % 2 ? 0 : 5, -6);
    ctx.lineTo(5, 6);
    if (i % 3 === 0) ctx.lineTo(-5, -4);
    ctx.stroke();
    ctx.restore();
  }
  return canvas;
}
