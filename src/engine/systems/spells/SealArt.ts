/**
 * @file Hình của Trấn Sơn Ấn: khối ấn đá có núm và viền vàng rơi từ trên cao, nảy nhẹ, đứng yên rồi chìm xuống; và dấu ấn vuông phát sáng in trên sàn.
 * `DropBehavior` sở hữu. Nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Rơi từ độ cao này. */
const DROP_HEIGHT = 9;
/** Bề ngang của ấn so với bán kính chiêu. Nhỏ hơn vùng trúng đòn để còn thấy quái ở mép. */
const SIZE = 0.6;
/** Lún xuống rồi bật lại lúc chạm đất. */
const SETTLE_TIME = 0.22;
/** Chìm xuống đất trong chừng này giây cuối. */
const SINK_TIME = 0.35;
const PRINT_Y = 0.055;

export class SealArt {
  readonly object = new THREE.Group();
  private readonly seal: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly print: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly size: number;
  private age = 0;
  /** Số giây từ lúc chạm đất, âm là còn đang rơi. */
  private sinceLanding = -1;

  /**
   * @param fallTime rơi trong chừng này giây
   * @param stay còn trên sàn chừng này giây sau khi chạm đất
   */
  constructor(radius: number, private readonly fallTime: number, private readonly stay: number, color: number) {
    this.size = radius * SIZE;
    this.seal = new THREE.Mesh(
      sealGeometry(),
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x3a3026, emissiveIntensity: 0.5 }),
    );
    this.seal.castShadow = true;
    // Xoay chéo một chút để thấy được hai mặt bên.
    this.seal.rotation.y = 0.42;
    this.print = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2), printMaterial(color));
    this.print.position.y = PRINT_Y;
    this.object.add(this.print, this.seal);
    this.clear();
  }

  fall(): void {
    this.age = 0;
    this.sinceLanding = -1;
    this.seal.visible = true;
    this.pose(DROP_HEIGHT, 0);
  }

  land(): void {
    this.sinceLanding = 0;
  }

  update(dt: number): void {
    this.age += dt;
    const { uniforms } = this.print.material;
    if (this.sinceLanding < 0) {
      const t = Math.min(1, this.age / Math.max(0.01, this.fallTime));
      // Bình phương để rơi càng lúc càng nhanh.
      this.pose(DROP_HEIGHT * (1 - t * t), 0);
      uniforms.uShadow.value = t;
      uniforms.uGlow.value = 0;
      return;
    }
    this.sinceLanding += dt;
    const settle = Math.min(1, this.sinceLanding / SETTLE_TIME);
    const sink = THREE.MathUtils.clamp((this.sinceLanding - this.stay + SINK_TIME) / SINK_TIME, 0, 1);
    this.pose(-sink * sink * this.size * 1.9, Math.sin(settle * Math.PI) * 0.16 * (1 - settle));
    uniforms.uShadow.value = 0.7 * (1 - sink);
    uniforms.uGlow.value = (1 - sink) * (0.7 + 0.6 * Math.max(0, 1 - this.sinceLanding / 0.35));
    uniforms.uWave.value = Math.min(1, this.sinceLanding / 0.3);
  }

  clear(): void {
    this.sinceLanding = -1;
    this.seal.visible = false;
    const { uniforms } = this.print.material;
    uniforms.uShadow.value = uniforms.uGlow.value = uniforms.uWave.value = 0;
  }

  private pose(y: number, squash: number): void {
    const { size, seal } = this;
    seal.position.y = y;
    seal.scale.set(size * (1 + squash * 0.5), size * (1 - squash), size * (1 + squash * 0.5));
  }
}

/** Ấn cao chừng 1,5, thân rộng 1,5: thân vuông, vai vát, núm hình ngọn núi. Viền và nét khắc màu vàng. */
function sealGeometry(): THREE.BufferGeometry {
  const stone = 0xa39b8c;
  const dark = 0x6a6157;
  const gold = 0xf2c455;
  const box = (color: number, width: number, height: number, depth: number, x: number, y: number, z: number): [THREE.BufferGeometry, number] => [
    new THREE.BoxGeometry(width, height, depth).translate(x, y, z), color,
  ];
  const block = (color: number, top: number, bottom: number, height: number, y: number): [THREE.BufferGeometry, number] => [
    new THREE.CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, height, 4, 1).rotateY(Math.PI / 4).translate(0, y, 0), color,
  ];
  const parts = [
    box(dark, 1.56, 0.14, 1.56, 0, 0.07, 0), box(stone, 1.44, 0.56, 1.44, 0, 0.4, 0), box(gold, 1.5, 0.07, 1.5, 0, 0.7, 0),
    block(stone, 0.8, 1.44, 0.24, 0.85), block(dark, 0.62, 0.72, 0.12, 1.02),
    // Núm: ba đỉnh núi, đỉnh giữa cao nhất.
    block(gold, 0, 0.5, 0.62, 1.38),
    [new THREE.ConeGeometry(0.16, 0.36, 4).translate(0.24, 1.24, 0), stone], [new THREE.ConeGeometry(0.16, 0.32, 4).translate(-0.24, 1.22, 0), stone],
  ] as [THREE.BufferGeometry, number][];
  // Nét khắc giống nhau ở bốn mặt: khung vuông và hai vạch ngang.
  for (let face = 0; face < 4; face++) {
    for (const [width, height, x, y] of [[1, 0.045, 0, 0.6], [1, 0.045, 0, 0.21], [0.045, 0.39, 0.48, 0.405], [0.045, 0.39, -0.48, 0.405], [0.6, 0.05, 0, 0.47], [0.6, 0.05, 0, 0.34], [0.05, 0.24, 0, 0.405]] as const) {
      const [line, color] = box(gold, width, height, 0.03, x, y, 0.73);
      parts.push([line.rotateY((face * Math.PI) / 2), color]);
    }
  }
  const color = new THREE.Color();
  for (const [part, hex] of parts) {
    const { count } = part.attributes.position;
    const colors = new Float32Array(count * 3);
    color.setHex(hex);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  const merged = mergeGeometries(parts.map(([part]) => part));
  for (const [part] of parts) part.dispose();
  return merged;
}

/** Bóng của ấn lúc rơi, rồi dấu ấn vuông sáng lên kèm một vòng sóng ra tới mép vùng trúng đòn. */
function printMaterial(color: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uShadow: { value: 0 }, uGlow: { value: 0 }, uWave: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        p = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uShadow, uGlow, uWave;
      varying vec2 p;
      float line(float d, float width) { return smoothstep(width, width * 0.45, abs(d)); }
      void main() {
        float r = length(p);
        // Xoay cùng góc với khối ấn.
        vec2 q = mat2(cos(0.42), -sin(0.42), sin(0.42), cos(0.42)) * p;
        float square = max(abs(q.x), abs(q.y));
        float shade = smoothstep(mix(0.2, 0.75, uShadow), 0.1, square) * 0.55 * uShadow;
        float frame = max(line(square - 0.66, 0.03), line(square - 0.58, 0.014));
        // Bốn góc có nét móc, bốn cạnh có vạch hướng ra mép vòng.
        vec2 side = abs(q);
        float ticks = line(min(side.x, side.y), 0.022) * step(0.68, square) * step(r, 0.92);
        float hooks = line(side.x - side.y, 0.03) * step(0.68, square) * step(r, 0.97);
        float ring = line(r - 0.94, 0.03);
        float wave = line(r - uWave * 0.95, 0.07) * (1.0 - uWave);
        float glow = (max(max(frame, ring), max(ticks, hooks)) + wave * 1.4) * step(r, uWave + 0.05) * uGlow;
        float a = max(shade, clamp(glow, 0.0, 1.0));
        gl_FragColor = vec4(mix(vec3(0.0), mix(uColor, vec3(1.0), 0.25 * uGlow), clamp(glow * 2.0, 0.0, 1.0)), a * smoothstep(1.0, 0.97, r));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}
