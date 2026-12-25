/**
 * @file Yêu khí bùng lên khi boss giáng lâm, gầm đổi giai đoạn, boss hoặc tinh anh chết: trận triệu hồi xoay trên sàn, khói đen tím phía sau
 * và vài làn khói mỏng phía trước. `VFXManager.bossBlast` gọi. Hình tính hết trong shader, và không dùng `Math.random` để vết trận đấu không lệch.
 */
import * as THREE from 'three';

/** Thời gian và cỡ của yêu khí. Khoảng cách theo đơn vị world, thời gian theo giây. */
export const MIASMA = {
  /** Từ lúc bùng lên tới lúc tan hết. Dài hơn một chút so với cảnh boss xuất hiện. */
  duration: 2.6,
  /** Bán kính trận triệu hồi khi `scale` là 1. */
  sealRadius: 2.7,
  /** Số cụm khói phía sau và phía trước. */
  backPuffs: 20,
  frontPuffs: 7,
  /** Độ đậm của khói phía sau, phía trước và của trận. */
  backStrength: 0.85,
  frontStrength: 0.34,
  sealStrength: 0.95,
} as const;

/** Đủ cho boss và vài tinh anh cùng lúc. */
const POOL = 3;
/** Thấp hơn cảnh báo đòn (`Telegraph` ở 0.02), để trận không bao giờ che vùng nguy hiểm. */
const SEAL_Y = 0.016;
/** Thứ tự vẽ: trận trên sàn, khói sau, các hiệu ứng khác (0), khói trước. Boss là hình đục nên tự che khói sau bằng độ sâu. */
const ORDER = { seal: -3, back: -2, front: 1 } as const;

const NOISE = /* glsl */ `
  float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 q) {
    vec2 i = floor(q), f = fract(q);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
`;

type MiasmaMaterial = THREE.ShaderMaterial & {
  uniforms: { uTime: THREE.IUniform<number>; uTurn: THREE.IUniform<number>; uScale: THREE.IUniform<number> };
};

interface Burst {
  readonly group: THREE.Group;
  readonly materials: readonly MiasmaMaterial[];
  time: number;
}

/** Pool cố định của các lần yêu khí bùng lên. Geometry và material nằm trong scene nên được dọn cùng scene. */
export class MiasmaBurst {
  readonly group = new THREE.Group();
  private readonly bursts: readonly Burst[];
  private next = 0;
  private count = 0;

  constructor() {
    this.group.name = 'miasma';
    const sealGeometry = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const backGeometry = puffGeometry(MIASMA.backPuffs);
    const frontGeometry = puffGeometry(MIASMA.frontPuffs);
    this.bursts = Array.from({ length: POOL }, (): Burst => {
      const seal = new THREE.Mesh(sealGeometry, sealMaterial());
      seal.position.y = SEAL_Y;
      seal.renderOrder = ORDER.seal;
      const back = new THREE.Mesh(backGeometry, puffMaterial(false));
      back.renderOrder = ORDER.back;
      const front = new THREE.Mesh(frontGeometry, puffMaterial(true));
      front.renderOrder = ORDER.front;
      // Vị trí từng cụm khói tính trong shader, nên khung bao của geometry không dùng được.
      back.frustumCulled = front.frustumCulled = false;
      const group = new THREE.Group();
      group.add(seal, back, front);
      group.visible = false;
      this.group.add(group);
      return { group, materials: [seal.material, back.material, front.material], time: 0 };
    });
  }

  /** Yêu khí bùng lên tại một điểm trên sàn. */
  play(x: number, z: number, scale: number): void {
    const burst = this.bursts[this.next];
    this.next = (this.next + 1) % POOL;
    this.count++;
    burst.time = 0;
    burst.group.position.set(x, 0, z);
    burst.group.visible = true;
    for (const { uniforms } of burst.materials) {
      uniforms.uTime.value = 0;
      uniforms.uScale.value = scale;
      // Mỗi lần lệch một góc, để hai lần liền nhau không giống hệt.
      uniforms.uTurn.value = this.count * 2.4;
    }
  }

  update(dt: number): void {
    for (const burst of this.bursts) {
      if (!burst.group.visible) continue;
      burst.time += dt;
      const progress = burst.time / MIASMA.duration;
      if (progress >= 1) {
        burst.group.visible = false;
        continue;
      }
      for (const { uniforms } of burst.materials) uniforms.uTime.value = progress;
    }
  }
}

/** Nhiều tấm vuông trong một geometry, `aIndex` là số thứ tự của tấm chia cho tổng số. */
function puffGeometry(count: number): THREE.InstancedBufferGeometry {
  const geometry = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(2, 2);
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.attributes.position);
  geometry.setAttribute('aIndex', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => (i + 0.5) / count), 1));
  geometry.instanceCount = count;
  return geometry;
}

function miasmaMaterial(vertexShader: string, fragmentShader: string): MiasmaMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTurn: { value: 0 }, uScale: { value: 1 } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
  }) as MiasmaMaterial;
}

/** Trận triệu hồi: xoáy đen tím, ba vòng sáng và vòng chữ cổ xoay ngược chiều nhau. */
function sealMaterial(): MiasmaMaterial {
  const material = miasmaMaterial(
    /* glsl */ `
      uniform float uTime, uScale;
      varying vec2 vPoint;
      void main() {
        vPoint = position.xz;
        float open = 1.0 - pow(1.0 - min(1.0, uTime * 6.0), 3.0);
        vec3 spot = vec3(position.x, 0.0, position.z) * ${MIASMA.sealRadius.toFixed(2)} * uScale * (0.35 + 0.65 * open);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
      }`,
    /* glsl */ `
      uniform float uTime, uTurn;
      varying vec2 vPoint;
      ${NOISE}
      float ring(float r, float at, float width) { return smoothstep(width, width * 0.25, abs(r - at)); }
      void main() {
        float r = length(vPoint);
        if (r > 1.0) discard;
        float turn = atan(vPoint.y, vPoint.x) + uTurn;
        // Xoáy: góc lệch dần vào tâm, đọc theo cos và sin nên không có đường nối.
        float swirl = turn + 3.4 * (1.0 - r) + uTime * 5.0;
        float cloud = noise(vec2(cos(swirl), sin(swirl)) * 2.6 + r * 3.0);
        float dark = smoothstep(1.0, 0.55, r) * (0.62 + 0.38 * cloud);

        float lines = ring(r, 0.93, 0.024) + ring(r, 0.72, 0.016) + ring(r, 0.36, 0.018);
        // Vòng chữ cổ: mỗi ô là vài nét ngang dọc chọn theo số ngẫu nhiên của ô.
        float cells = (turn + uTime * 1.4) / 6.28318 * 24.0;
        float id = mod(floor(cells), 24.0);
        vec2 glyph = vec2(fract(cells), (r - 0.755) / 0.145);
        float inBand = step(0.0, glyph.y) * step(glyph.y, 1.0) * step(0.2, glyph.x) * step(glyph.x, 0.8);
        float strokes = step(abs(glyph.x - 0.5), 0.07) * step(0.35, hash(vec2(id, 1.0)));
        strokes += step(abs(glyph.y - 0.2 - 0.25 * floor(hash(vec2(id, 2.0)) * 3.0)), 0.075);
        strokes += step(abs(glyph.y - 0.85), 0.075) * step(0.5, hash(vec2(id, 3.0)));
        lines += min(strokes, 1.0) * inBand * 0.8;
        // Ngôi sao tám cánh ghép từ hai hình vuông, xoay ngược chiều vòng chữ.
        float spin = turn - uTime * 2.2;
        for (int i = 0; i < 2; i++) {
          float corner = mod(spin + float(i) * 0.7854, 1.5708) - 0.7854;
          lines += ring(r * cos(corner), 0.505, 0.016);
        }

        float fade = smoothstep(0.0, 0.06, uTime) * (1.0 - smoothstep(0.6, 1.0, uTime));
        float glow = min(lines, 1.0) * (0.75 + 0.25 * cloud);
        vec3 color = mix(vec3(0.028, 0.006, 0.05), vec3(0.16, 0.03, 0.3), cloud * smoothstep(0.1, 0.8, r));
        color = mix(color, mix(vec3(0.5, 0.12, 1.0), vec3(0.95, 0.12, 0.3), smoothstep(0.3, 0.95, r) * 0.55), glow);
        gl_FragColor = vec4(color, max(dark * 0.82, glow) * fade * ${MIASMA.sealStrength.toFixed(2)});
        #include <colorspace_fragment>
      }`,
  );
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -1;
  return material;
}

/**
 * Cụm khói mềm nằm song song với màn hình, đặt theo ba trục của camera: sang ngang, lên trên, và về phía camera.
 * Khói sau lùi ra xa nên không cắt hình boss. Phần gần sàn mờ dần thay vì bị sàn cắt ngang.
 */
function puffMaterial(isFront: boolean): MiasmaMaterial {
  const place = isFront
    ? /* glsl */ `
      float side = (aIndex - 0.5) * 2.0;
      vec2 spot = vec2(side * 1.7 + sign(side) * life * 0.7, 0.45 + 0.5 * seed + life * 0.75);
      float depth = 1.3;
      float size = 0.55 + 0.35 * seed + life * 0.5;`
    : /* glsl */ `
      // Rải theo góc vàng trên nửa vòng phía sau lưng, rồi cuộn lên và toả ra.
      float angle = 3.14159 * (0.02 + 0.96 * fract(aIndex * ${MIASMA.backPuffs.toFixed(1)} * 0.61803));
      float reach = (0.7 + 1.3 * seed) * (0.45 + 0.55 * burst);
      vec2 spot = vec2(cos(angle) * reach * 1.15, 0.9 + sin(angle) * reach * 1.25 + life * 0.9);
      float depth = -0.35 - 0.5 * seed;
      float size = (0.75 + 0.5 * seed) * (0.45 + 0.55 * burst) + life * 0.45;`;
  return miasmaMaterial(
    /* glsl */ `
      attribute float aIndex;
      uniform float uTime, uTurn, uScale;
      varying vec2 vPoint;
      varying float vLife, vSeed, vHeight;
      ${NOISE}
      void main() {
        float seed = hash(vec2(aIndex * 7.0, uTurn));
        // Mỗi cụm sinh ra và tan lệch nhau một chút.
        float life = clamp((uTime - seed * 0.12) / (0.62 + 0.26 * fract(seed * 7.3)), 0.0, 1.0);
        float burst = 1.0 - pow(1.0 - min(1.0, life * 5.0), 3.0);
        ${place}
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 toward = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
        vec2 corner = spot + position.xy * size;
        vec4 world = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        world.xyz += (right * corner.x + up * corner.y + toward * depth) * uScale;
        vPoint = position.xy;
        vLife = life;
        vSeed = seed * 40.0;
        vHeight = world.y;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    /* glsl */ `
      varying vec2 vPoint;
      varying float vLife, vSeed, vHeight;
      ${NOISE}
      void main() {
        float r = length(vPoint);
        vec2 q = vPoint * 1.7 + vSeed;
        float cloud = noise(q + vec2(0.0, -vLife * 1.5)) * 0.65 + noise(q * 2.3 + vLife) * 0.35;
        float a = smoothstep(1.0, 0.1, r) * smoothstep(0.12, 0.75, cloud + 0.35 * (1.0 - r));
        a *= smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife)) * smoothstep(0.0, 0.55, vHeight);
        // Lõi đen, rìa tím. Mới bùng lên thì sáng hơn rồi nguội dần.
        vec3 color = mix(vec3(0.085, 0.018, 0.2), vec3(0.012, 0.004, 0.024), smoothstep(0.3, 0.7, cloud + 0.25 * (1.0 - r)));
        color += vec3(0.2, 0.04, 0.42) * (1.0 - smoothstep(0.0, 0.3, vLife)) * (1.0 - r);
        gl_FragColor = vec4(color, a * ${(isFront ? MIASMA.frontStrength : MIASMA.backStrength).toFixed(2)});
        #include <colorspace_fragment>
      }`,
  );
}
