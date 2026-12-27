/**
 * @file Hình của Cửu U Trấn Hồn: trận chín ấn nối nhau bằng nét tím trên sàn, cột máu đỏ sẫm bốc lên ở ấn vừa sáng, và cột máu lớn ở giữa lúc nổ (chỉ khi chưa có sprite sheet, xem `VFXManager.soulBlast`).
 * `GatherBehavior` sở hữu. Nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 * Nét trên sàn màu tím và vàng nhạt, sàn không tô đỏ, vì đỏ trên sàn là vùng cảnh báo của quái.
 */
import * as THREE from 'three';

const FLOOR_Y = 0.06;
/** Tấm vẽ sàn rộng hơn vòng chừng này lần, chừa chỗ cho ấn nằm trên vòng. */
const MARGIN = 1.16;
/** Cột máu ở từng ấn: cỡ, vọt lên trong chừng này giây, rồi còn lại chừng này phần chiều cao. */
const PILLAR = { width: 0.42, height: 2.8, rise: 0.12, rest: 0.55, fall: 0.35 } as const;
/** Cột máu lớn lúc nổ: bề ngang so với bán kính nổ, chiều cao, và tan trong chừng này giây. */
const COLUMN = { width: 0.5, height: 6, seconds: 0.6 } as const;
const UNLIT = -1;

export class SoulSealArt {
  readonly object = new THREE.Group();
  private readonly floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly pillars: THREE.InstancedMesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
  private readonly column: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
  /** Chỗ của từng ấn quanh tâm, đã sáng bao lâu (`UNLIT` là chưa), và có nằm trong sân không. */
  private readonly seals: { readonly x: number; readonly z: number; age: number; isShown: boolean }[];
  private readonly matrix = new THREE.Matrix4();
  private readonly place = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  /** Số giây từ lúc ấn cuối sáng, và từ lúc nổ. `UNLIT` là chưa tới. */
  private closing = UNLIT;
  private exploded = UNLIT;
  private hasColumn = false;

  /** @param closeTime trận khép vào giữa trong chừng này giây, rồi nổ */
  constructor(radius: number, count: number, private readonly closeTime: number, private readonly blastRadius: number) {
    this.seals = Array.from({ length: count }, (_, i) => {
      const angle = sealAngle(i, count);
      return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, age: UNLIT, isShown: true };
    });
    const size = radius * MARGIN * 2;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), floorMaterial(radius, count));
    this.floor.position.y = FLOOR_Y;
    // Cao 1, gốc nằm trên sàn. Hở hai đầu.
    const tube = new THREE.CylinderGeometry(0.72, 1, 1, 14, 1, true).translate(0, 0.5, 0);
    this.pillars = new THREE.InstancedMesh(tube, bloodMaterial(), count);
    this.pillars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pillars.frustumCulled = false;
    this.column = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1, 1, 24, 1, true).translate(0, 0.5, 0), bloodMaterial());
    this.object.add(this.floor, this.pillars, this.column);
    this.clear();
  }

  /** @param x,z tâm của chiêu, chỉ để biết phần nào nằm ngoài mép sân thì không vẽ */
  open(x: number, z: number, halfSize: number): void {
    for (const seal of this.seals) seal.isShown = Math.abs(x + seal.x) < halfSize && Math.abs(z + seal.z) < halfSize;
    const { uniforms } = this.floor.material;
    uniforms.uCenter.value.set(x, z);
    uniforms.uHalf.value = halfSize;
    uniforms.uAlpha.value = 1;
  }

  light(index: number): void {
    this.seals[index].age = 0;
    if (index === this.seals.length - 1) this.closing = 0;
  }

  /** @param hasColumn vẽ cột máu lớn ở giữa. Tắt khi sprite sheet đã lo phần nổ. */
  explode(hasColumn: boolean): void {
    this.exploded = 0;
    this.hasColumn = hasColumn;
    this.column.visible = hasColumn;
  }

  update(dt: number): void {
    if (this.closing !== UNLIT) this.closing += dt;
    if (this.exploded !== UNLIT) this.exploded += dt;
    const close = this.closing === UNLIT ? 0 : Math.min(1, this.closing / this.closeTime);
    const fade = this.exploded === UNLIT ? 0 : Math.min(1, this.exploded / COLUMN.seconds);
    const { uniforms } = this.floor.material;
    let lit = 0;
    let shown = 0;
    for (const seal of this.seals) {
      if (seal.age === UNLIT) continue;
      seal.age += dt;
      lit += Math.min(1, seal.age / PILLAR.rise);
      if (!seal.isShown || fade === 1) continue;
      const rise = Math.min(1, seal.age / PILLAR.rise);
      const settle = THREE.MathUtils.clamp((seal.age - PILLAR.rise) / PILLAR.fall, 0, 1);
      const height = PILLAR.height * rise * (1 - (1 - PILLAR.rest) * settle) * (1 - fade);
      // Lúc trận khép, chín cột chạy vào giữa.
      const away = 1 - close * close;
      this.place.set(seal.x * away, 0, seal.z * away);
      this.pillars.setMatrixAt(shown++, this.matrix.compose(this.place, this.turn, this.scale.set(PILLAR.width, Math.max(0.001, height), PILLAR.width)));
    }
    this.pillars.count = shown;
    if (shown > 0) this.pillars.instanceMatrix.needsUpdate = true;
    this.pillars.material.uniforms.uTime.value += dt;
    uniforms.uLit.value = lit;
    uniforms.uClose.value = close * close;
    uniforms.uAlpha.value = 1 - fade;
    if (this.exploded === UNLIT) return;
    // Vọt lên rất nhanh, rồi vừa mỏng đi vừa tan.
    const burst = 1 - (1 - Math.min(1, this.exploded / 0.12)) ** 3;
    const width = this.blastRadius * COLUMN.width * (0.6 + 0.4 * burst) * (1 - 0.5 * fade * fade);
    this.column.scale.set(width, Math.max(0.001, COLUMN.height * burst), width);
    this.column.material.uniforms.uTime.value += dt;
    this.column.material.uniforms.uAlpha.value = 1 - fade * fade;
    this.column.visible = this.hasColumn && fade < 1;
  }

  clear(): void {
    for (const seal of this.seals) seal.age = UNLIT;
    this.closing = this.exploded = UNLIT;
    this.pillars.count = 0;
    this.column.visible = false;
    const { uniforms } = this.floor.material;
    uniforms.uLit.value = uniforms.uClose.value = uniforms.uAlpha.value = 0;
  }
}

/** Ấn đầu ở phía xa camera, các ấn sau theo chiều kim đồng hồ. Shader của sàn dùng cùng công thức này. */
const sealAngle = (index: number, count: number): number => (index / count) * Math.PI * 2 - Math.PI / 2;

function floorMaterial(radius: number, count: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLit: { value: 0 }, uClose: { value: 0 }, uAlpha: { value: 0 }, uHalf: { value: 100 }, uCenter: { value: new THREE.Vector2() },
    },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    // Mọi khoảng cách tính theo đơn vị world.
    fragmentShader: /* glsl */ `
      #define COUNT ${count}
      uniform float uLit, uClose, uAlpha, uHalf;
      uniform vec2 uCenter;
      varying vec2 p;
      const float RADIUS = ${radius.toFixed(3)};
      float line(float d, float width) { return smoothstep(width, width * 0.35, abs(d)); }
      vec2 sealAt(int i) {
        float angle = float(i) / float(COUNT) * 6.2831853 - 1.5707963;
        return vec2(cos(angle), sin(angle)) * RADIUS;
      }
      void main() {
        vec2 world = abs(p + uCenter);
        if (max(world.x, world.y) > uHalf) discard;
        // Trận khép: cả hình co vào giữa.
        vec2 q = p / max(0.12, 1.0 - uClose);
        float r = length(q);
        float ring = max(line(r - RADIUS, 0.07), line(r - RADIUS * 0.93, 0.03) * 0.6);
        float web = 0.0;
        float glyph = 0.0;
        for (int i = 0; i < COUNT; i++) {
          float lit = clamp(uLit - float(i), 0.0, 1.0);
          if (lit <= 0.0) break;
          vec2 a = sealAt(i);
          // Mỗi ấn vừa sáng thì nối một nét tới ấn đối diện, đủ chín nét thành ngôi sao chín cánh.
          vec2 b = sealAt((i + COUNT / 2) % COUNT);
          vec2 ab = b - a;
          float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, lit);
          web = max(web, line(length(q - a - ab * t), 0.05));
          // Ấn là hai hình thoi lồng nhau.
          vec2 d = abs(q - a);
          float diamond = d.x + d.y;
          glyph = max(glyph, max(line(diamond - 0.46, 0.06), smoothstep(0.24, 0.18, diamond)) * lit);
        }
        float shade = smoothstep(RADIUS, RADIUS * 0.6, r) * 0.34;
        float glow = max(ring * 0.85, web * 0.6);
        vec3 color = mix(vec3(0.03, 0.0, 0.07), vec3(0.42, 0.14, 1.0), clamp(glow * 1.6, 0.0, 1.0));
        color = mix(color, vec3(1.0, 0.74, 0.42), glyph);
        gl_FragColor = vec4(color, max(max(shade, glow), glyph) * uAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

/** Cột máu: đỏ sẫm gần như đen ở lõi, vệt máu chảy ngược lên, mép ánh tím. Trộn thường chứ không cộng màu, để không thành đỏ tươi. */
function bloodMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vEdge;
      void main() {
        vUv = uv;
        vec4 local = vec4(position, 1.0);
        vec3 turned = normal;
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
        #endif
        vec4 view = modelViewMatrix * local;
        // Cột luôn đứng thẳng và tròn đều, nên pháp tuyến gốc là đủ để tìm mép.
        vEdge = 1.0 - abs(dot(normalize(normalMatrix * turned), normalize(-view.xyz)));
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uAlpha;
      varying vec2 vUv;
      varying float vEdge;
      void main() {
        float around = vUv.x * 6.2831853;
        float flow = sin(around * 5.0 + sin(vUv.y * 9.0 - uTime * 16.0) * 1.3) * 0.5 + 0.5;
        float streak = smoothstep(0.55, 0.95, sin(around * 9.0 + vUv.y * 5.0 - uTime * 20.0) * 0.5 + 0.5);
        vec3 color = mix(vec3(0.05, 0.0, 0.03), vec3(0.3, 0.004, 0.03), flow);
        color = mix(color, vec3(0.75, 0.2, 0.16), streak * 0.45);
        color = mix(color, vec3(0.4, 0.12, 0.9), smoothstep(0.55, 1.0, vEdge) * 0.8);
        // Ngọn cột rách thành từng dải.
        float top = smoothstep(1.0, 0.55, vUv.y + flow * 0.22);
        gl_FragColor = vec4(color, top * (0.74 + 0.24 * flow) * uAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}
