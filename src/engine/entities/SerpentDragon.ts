/**
 * @file Vẽ Thanh Mộc Giao Long: thân là nửa ống liền uốn theo đường bay, cùng vây lưng, đầu, chân, mây, Long Châu và bóng; nháy khi trúng đòn, nứt sáng đỏ cam khi nổi giận, tan biến khi chết.
 * Chỉ lo hình, không có luật chơi. `SerpentAura` lo khói, sét, mắt sáng và bụi; chỗ của thân lấy từ `SerpentFlight`; `SerpentBossSystem` cập nhật; hình ở public/assets/enemies/thanh_moc_giao_long/, số liệu ở serpentDragon.ts.
 */
import * as THREE from 'three';
import { SERPENT_ART, SERPENT_AURA, SERPENT_DRAGON, SERPENT_MOVES, SERPENT_ROAR } from '../../data/serpentDragon';
import { ENEMY_STENCIL } from '../character/CharacterPartsFactory';
import { configureSheetTexture, publicUrl } from '../core/AssetRegistry';
import { disposeObject } from '../core/disposeObject';
import { createBlobTexture } from './EnemyRenderer';
import { SerpentAura, type SerpentShape } from './SerpentAura';
import { bodyWidthAt, type SerpentFlight } from './SerpentFlight';
import type { Scar } from './SerpentScars';

const PARTS = ['body', 'fin', 'head', 'leg', 'cloud', 'orb'] as const;
type PartName = (typeof PARTS)[number];
type Textures = Record<PartName, THREE.Texture>;

/** Số vòng dọc thân và số đỉnh trên mỗi nửa vòng. */
const RINGS = 130;
const SIDES = 9;
/** Hướng của thân tại một điểm đo trên quãng này, để không giật khi đường đi gấp khúc. */
const TANGENT_SPAN = 0.45;
/** Thân lăn dần khi hướng bay trên màn hình đi từ góc đầu tới góc cuối này, 0 là sang phải và 1 là sang trái. Khoảng hẹp thì lăn gắt hơn. */
const ROLL_RANGE = [0.17, 0.83] as const;
/** Đầu chỉ lật khi đã quay hẳn sang phía kia chừng này, để không lật qua lật lại lúc bay dọc. */
const FLIP_DEADZONE = 0.6;
/** Độ phồng của đầu mỗi bên, để lúc xoay vẫn thấy khối chứ không mỏng như tờ giấy. */
const HEAD_DEPTH = 0.55;
/** Số lượt làm mượt khối đầu. Ít quá thì viền hình bị rách lúc xoay. */
const HEAD_SMOOTHING = 4;
/** Số ô lưới của đầu theo bề ngang ảnh. */
const HEAD_CELLS = 72;
/** Vị trí các chân theo phần chiều dài thân tính từ đầu. Chân lẻ nằm phía sau thân. */
const LEGS = [0.17, 0.21, 0.55, 0.59] as const;
const LEG_SCALE = 0.72;
/** Các cụm mây: chỗ bám trên thân, độ to, và lệch về phía lưng (đơn vị là bán kính thân). */
const CLOUDS = [
  [0.3, 0.34, 0.9], [0.44, 0.36, -0.9], [0.62, 0.42, -0.8], [0.7, 0.36, 0.9], [0.78, 0.46, 0.5], [0.85, 0.42, -0.8], [0.92, 0.48, 0.6], [0.99, 0.56, 0],
] as const;
const ORB_SCALE = 0.5;
/** Long Châu cách gáy chừng này. */
const ORB_REACH = 2.7;
const BLOBS = 18;
/** Bay cao thêm chừng này thì bóng trên sàn nhỏ đi một nửa. */
const BLOB_FADE_HEIGHT = 7;
const BLOB_OPACITY = 0.6;
/** Bóng trên sân rộng gấp chừng này bề dày thân. */
const BLOB_SPREAD = 2.5;
/** Tự phát sáng một phần để hình không chìm vào nền tối, như quái. */
const GLOW = 0.3;
/** Bị Định Thân Thuật giữ thì ngả sang màu này. */
const FROZEN_TINT = 0x8fe8d4;
/** Tan biến theo từng ô vuông nhỏ, như quái trong bầy. */
const FRAGMENT_DISSOLVE = /* glsl */ `
  if (fract(sin(dot(floor(vMapUv * vec2(textureSize(map, 0)) / 14.0), vec2(12.9898, 78.233))) * 43758.5453) < uDissolve) discard;
`;

/** Vết nứt là đường ranh giữa các mảnh vảy: chỗ hai tâm mảnh gần nhất cách đều nhau. Vài mảnh không nứt để trông tự nhiên. */
const CRACK_FUNCTIONS = /* glsl */ `
  uniform float uRage;
  uniform float uTime;
  uniform vec2 uCells;
  uniform vec3 uCrackColor;
  vec2 crackPoint(vec2 cell) {
    return fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5453);
  }
  vec2 crackAt(vec2 p) {
    vec2 cell = floor(p);
    vec2 at = fract(p);
    float near = 8.0;
    float next = 8.0;
    float seed = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 point = crackPoint(cell + g);
      float d = length(g + point - at);
      if (d < near) { next = near; near = d; seed = point.x; } else next = min(next, d);
    }
    return vec2(next - near, seed);
  }
`;
const FRAGMENT_CRACKS = /* glsl */ `
  if (uRage > 0.0 && uCells.x > 0.0) {
    // Bẻ cong lưới, để vết nứt ngoằn ngoèo chứ không thành ô đều.
    vec2 at = vMapUv * uCells;
    vec2 crack = crackAt(at + 0.3 * sin(at.yx * 2.3) + 0.12 * sin(at.yx * 7.1));
    float beat = 0.7 + 0.3 * sin(uTime + crack.y * 6.28);
    float live = smoothstep(0.35, 0.6, crack.y) * uRage * beat;
    float core = 1.0 - smoothstep(0.015, 0.07, crack.x);
    float halo = 1.0 - smoothstep(0.0, 0.42, crack.x);
    diffuseColor.rgb *= 1.0 - 0.45 * uRage;
    totalEmissiveRadiance *= 1.0 - 0.35 * uRage;
    totalEmissiveRadiance += uCrackColor * live * (core + halo * halo * 0.3) + vec3(1.0, 0.75, 0.3) * core * core * live * 0.35;
  }
`;

type PartMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;

export class SerpentDragon implements SerpentShape {
  readonly group = new THREE.Group();

  /** Phần hình đã tan biến, dùng chung cho mọi material. */
  private readonly dissolve = { value: 0 };
  /** Đã nổi giận bao nhiêu và nhịp đập của vết nứt, dùng chung như trên. */
  private readonly rage: RageUniforms = { amount: { value: 0 }, time: { value: 0 } };
  /** Mọi phần nháy sáng và đổi màu theo trạng thái của boss, cùng màu nhuộm gốc của chúng. */
  private readonly tinted: readonly { material: THREE.MeshLambertMaterial; tint: THREE.Color }[];
  private readonly frozenTint = new THREE.Color(FROZEN_TINT);
  /** `SerpentFlight.jumps` lần trước, để biết thân vừa nhảy sang chỗ khác. */
  private jumps = -1;
  private readonly body: PartMesh;
  private readonly fin: PartMesh;
  private readonly head: PartMesh;
  private readonly legs: readonly PartMesh[];
  private readonly clouds: readonly PartMesh[];
  private readonly orb: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly blobs: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly aura = new SerpentAura(this);
  /** Con mắt và cái miệng tính từ gáy, trong hệ toạ độ của đầu. */
  private readonly eye = new THREE.Vector3();
  private readonly mouth = new THREE.Vector3();
  /** Đang ngẩng đầu bao nhiêu và gầm to bao nhiêu, 0..1. */
  private raise = 0;
  private voice = 0;
  private readonly cloudGlow = new THREE.Color(SERPENT_AURA.cloud.glow);
  private readonly cloudFlash = new THREE.Color(SERPENT_AURA.cloud.flash);
  private readonly tileLength: number;
  private readonly finHeight: number;
  private clock = 0;
  /** Đầu đang quay sang phải (1) hay trái (-1) màn hình. */
  private headSide: 1 | -1 = 1;
  /** Đầu đã xoay tới đâu, 0 là nhìn sang phải, 1 là sang trái. */
  private headTurn = 0;

  // Khung toạ độ tại điểm vừa hỏi bằng `frameAt`.
  private readonly point = new THREE.Vector3();
  private readonly tangent = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  /** Phần nhìn thấy của mặt bên: 1 là lưng quay lên khi bay sang phải, -1 khi bay sang trái, 0 là đang phô lưng. */
  private tilt = 1;
  /** Lưng quay về phía camera bao nhiêu, 0..1. */
  private crest = 0;

  private readonly ahead = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly axisX = new THREE.Vector3();
  private readonly axisY = new THREE.Vector3();
  private readonly axisZ = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  /** Tải đủ hình rồi mới tạo rồng. Reject nếu thiếu bất kỳ hình nào. */
  static async load(flight: SerpentFlight): Promise<SerpentDragon> {
    const loader = new THREE.TextureLoader();
    const results = await Promise.allSettled(PARTS.map((name) => loader.loadAsync(publicUrl(`${SERPENT_ART.folder}${name}.webp`))));
    const loaded = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    if (loaded.length < PARTS.length) {
      for (const texture of loaded) texture.dispose();
      throw new Error('SerpentDragon: missing part images');
    }
    return new SerpentDragon(flight, Object.fromEntries(PARTS.map((name, i) => [name, configureSheetTexture(loaded[i])])) as Textures);
  }

  private constructor(private readonly flight: SerpentFlight, textures: Textures) {
    this.group.name = 'serpentDragon';
    const pixel = SERPENT_DRAGON.thickness / SERPENT_ART.bodyPixels;
    textures.body.wrapS = textures.fin.wrapS = THREE.RepeatWrapping;
    this.tileLength = sizeOf(textures.body).width * pixel;
    this.finHeight = sizeOf(textures.fin).height * pixel;
    const createPart = (geometry: THREE.BufferGeometry, texture: THREE.Texture, hasCracks = true): PartMesh => {
      const { width, height } = sizeOf(texture);
      const scale = hasCracks ? pixel / SERPENT_AURA.rage.cell : 0;
      return createPartMesh(geometry, texture, this.dissolve, this.rage, new THREE.Vector2(width * scale, height * scale));
    };
    this.body = createPart(createRibbon(SIDES), textures.body);
    this.fin = createPart(createRibbon(2), textures.fin);
    this.body.frustumCulled = this.fin.frustumCulled = false;

    const { headJoint, legJoint, eye, mouth } = SERPENT_ART;
    const headSize = sizeOf(textures.head);
    const fromJoint = ([x, y]: readonly [number, number], out: THREE.Vector3): void => {
      out.set((x - headJoint[0]) * headSize.width * pixel, (y - headJoint[1]) * headSize.height * pixel, 0);
    };
    fromJoint(eye, this.eye);
    fromJoint(mouth, this.mouth);
    this.head = createPart(createShell(textures.head, pixel, headJoint, HEAD_DEPTH), textures.head);
    this.legs = LEGS.map(() => createPart(createPlane(textures.leg, pixel * LEG_SCALE, legJoint), textures.leg));
    this.clouds = CLOUDS.map(([, scale]) => createPart(createPlane(textures.cloud, pixel * scale, [0.5, 0.5]), textures.cloud, false));
    for (const part of [this.body, this.fin, ...this.legs]) part.material.color.setHex(SERPENT_AURA.bodyTint);
    for (const cloud of this.clouds) cloud.material.color.setHex(SERPENT_AURA.cloud.tint);
    this.tinted = [this.body, this.fin, this.head, ...this.legs].map(({ material }) => ({ material, tint: material.color.clone() }));
    this.orb = new THREE.Mesh(
      createPlane(textures.orb, pixel * ORB_SCALE, [0.5, 0.43]),
      new THREE.MeshBasicMaterial({ map: textures.orb, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    );
    this.blobs = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: createBlobTexture(), color: 0x000000, transparent: true, opacity: BLOB_OPACITY, depthWrite: false, toneMapped: false,
      }),
      BLOBS,
    );
    this.blobs.frustumCulled = false;
    this.group.add(this.blobs, this.body, this.fin, ...this.legs, this.head, ...this.clouds, this.orb, this.aura.group);
  }

  /** Về trạng thái đầu ván, chưa gầm và chưa bị thương. */
  reset(): void {
    this.setRoar(0, 0);
    this.setRage(0);
    this.setCondition(0, false, 0);
    this.jumps = -1;
  }

  /**
   * Trạng thái của boss ở frame này.
   * @param flash dương là nháy trắng khi trúng đòn, âm là ửng đỏ khi lấy đà
   * @param dissolve phần đã tan biến, 0..1
   */
  setCondition(flash: number, isFrozen: boolean, dissolve: number): void {
    const white = GLOW + Math.max(0, flash) * 0.6;
    const red = Math.max(0, -flash) * 0.9;
    for (const { material, tint } of this.tinted) {
      material.emissive.setRGB(white + red, white, white);
      material.color.copy(tint);
      if (isFrozen) material.color.multiply(this.frozenTint);
    }
    this.dissolve.value = dissolve;
    this.orb.visible = this.aura.group.visible = dissolve === 0;
  }

  /** Nổi giận bao nhiêu, 0..1: thân sạm đi, vết nứt đỏ cam sáng lên. */
  setRage(amount: number): void {
    this.rage.amount.value = amount;
    this.aura.setRage(amount);
  }

  /**
   * Dáng gầm của frame tới.
   * @param raise ngẩng đầu bao nhiêu, 0..1
   * @param voice tiếng gầm to bao nhiêu, 0..1
   */
  setRoar(raise: number, voice: number): void {
    this.raise = raise;
    this.voice = voice;
    this.aura.setRoar(raise, voice);
  }

  /** Tiếng gầm bật ra: sóng khí toả từ miệng, gió thổi dạt bụi lá, sét chạy dọc thân. */
  burst(): void {
    this.aura.burst();
  }

  /** Dựng lại hình theo chỗ hiện tại của `SerpentFlight`. */
  update(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    this.rage.time.value = this.clock * SERPENT_AURA.rage.pulse;
    if (this.jumps !== this.flight.jumps) {
      this.jumps = this.flight.jumps;
      this.aura.reset();
    }
    this.toCamera.set(0, 0, 1).applyQuaternion(camera.quaternion);
    this.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    this.drawBody();
    this.drawHead(dt);
    this.drawLegs();
    this.drawClouds();
    this.drawBlobs();
    this.aura.update(dt, camera);
  }

  surfaceAt(part: number, turn: number, reach: number, out: THREE.Vector3): void {
    this.frameAt(part * SERPENT_DRAGON.length);
    const radius = (SERPENT_DRAGON.thickness / 2) * bodyWidthAt(part) * reach;
    out.copy(this.point).addScaledVector(this.side, Math.sin(turn) * radius).addScaledVector(this.toCamera, Math.cos(turn) * radius);
  }

  orbAt(out: THREE.Vector3): void {
    out.copy(this.orb.position);
  }

  get scars(): readonly Scar[] {
    return this.flight.scars.scars;
  }

  linkAt(beam: number, from: THREE.Vector3, to: THREE.Vector3): number {
    const { orb } = this.flight;
    const { root, tip } = orb.beams[beam];
    const { height } = SERPENT_AURA.link;
    from.copy(root).setY(height);
    to.copy(tip).setY(height);
    return orb.link;
  }

  mouthAt(out: THREE.Vector3, direction: THREE.Vector3): void {
    this.toWorld(this.mouth, out);
    direction.set(1, 0, 0).applyQuaternion(this.head.quaternion);
  }

  eyeAt(out: THREE.Vector3): number {
    this.toWorld(this.eye, out);
    // Giữa lúc đầu xoay thì sừng che mất mắt.
    return Math.abs(Math.cos(THREE.MathUtils.smootherstep(this.headTurn, 0, 1) * Math.PI));
  }

  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse(({ customDepthMaterial }) => customDepthMaterial?.dispose());
    disposeObject(this.group);
  }

  /** Đổi một điểm trên hình đầu sang toạ độ thế giới, nằm ngay trước mặt đầu. */
  private toWorld(local: THREE.Vector3, out: THREE.Vector3): void {
    out.copy(local).multiply(this.head.scale).applyQuaternion(this.head.quaternion).add(this.head.position)
      .addScaledVector(this.toCamera, HEAD_DEPTH + 0.05);
  }

  private pointAt(distance: number, out: THREE.Vector3): void {
    const { hover, bob } = SERPENT_DRAGON;
    this.flight.sample(distance, out);
    // Phần đang ở dưới sàn thì không nhấp nhô, để không ló lên.
    out.y += Math.sin(this.clock * bob.speed - distance * bob.phase) * bob.height * THREE.MathUtils.clamp(out.y / hover, 0, 1);
    // Dốc nhất ở gáy, nên đầu tự ngửa lên theo.
    const { height, reach } = SERPENT_ROAR.lift;
    if (this.raise > 0 && distance < reach) out.y += this.raise * height * (1 - distance / reach) ** 2;
  }

  /** Đặt `point`, `tangent` (về phía đầu), `side`, `tilt` và `crest` tại điểm cách gáy `distance`. */
  private frameAt(distance: number): void {
    const { point, ahead, tangent, side, toCamera } = this;
    this.pointAt(Math.max(0, distance - TANGENT_SPAN / 2), ahead);
    this.pointAt(distance + TANGENT_SPAN / 2, point);
    tangent.subVectors(ahead, point);
    tangent.addScaledVector(toCamera, -tangent.dot(toCamera));
    if (tangent.lengthSq() < 1e-8) tangent.copy(this.right);
    tangent.normalize();
    side.crossVectors(toCamera, tangent);
    this.pointAt(distance, point);
    const direction = Math.acos(THREE.MathUtils.clamp(tangent.dot(this.right), -1, 1)) / Math.PI;
    const roll = THREE.MathUtils.smoothstep(direction, ROLL_RANGE[0], ROLL_RANGE[1]) * Math.PI;
    this.tilt = Math.cos(roll);
    this.crest = Math.sin(roll);
  }

  /**
   * Thân là nửa ống quay về camera. Khi đổi hướng trái phải, ống lăn quanh trục: vân lưng trượt qua mặt trước rồi sang mép
   * kia, nên bụng luôn ở dưới mà thân không bị bóp dẹt hay lật đột ngột.
   */
  private drawBody(): void {
    const { point, side, toCamera } = this;
    const { length, thickness } = SERPENT_DRAGON;
    const body = this.body.geometry.attributes;
    const fin = this.fin.geometry.attributes;
    for (let ring = 0; ring < RINGS; ring++) {
      const part = ring / (RINGS - 1);
      const distance = part * length;
      this.frameAt(distance);
      const { tilt, crest } = this;
      const { x, y, z } = point;
      const taper = bodyWidthAt(part);
      const radius = (thickness / 2) * taper;
      const u = distance / this.tileLength;
      for (let i = 0; i < SIDES; i++) {
        const angle = (i / (SIDES - 1) - 0.5) * Math.PI;
        const across = Math.sin(angle);
        const front = Math.cos(angle);
        const at = ring * SIDES + i;
        const a = across * radius;
        const b = front * radius;
        body.position.setXYZ(at, x + side.x * a + toCamera.x * b, y + side.y * a + toCamera.y * b, z + side.z * a + toCamera.z * b);
        body.normal.setXYZ(at, toCamera.x, toCamera.y, toCamera.z);
        body.uv.setXY(at, u, 0.5 + 0.5 * (across * tilt + front * crest));
      }
      const facing = tilt < 0 ? -1 : 1;
      for (let i = 0; i < 2; i++) {
        const reach = radius * 0.96 + i * this.finHeight * taper;
        const a = tilt * reach;
        const b = crest * reach;
        const at = ring * 2 + i;
        fin.position.setXYZ(at, x + side.x * a + toCamera.x * b, y + side.y * a + toCamera.y * b, z + side.z * a + toCamera.z * b);
        fin.normal.setXYZ(at, toCamera.x * facing, toCamera.y * facing, toCamera.z * facing);
        fin.uv.setXY(at, u, i);
      }
    }
    body.position.needsUpdate = body.normal.needsUpdate = body.uv.needsUpdate = true;
    fin.position.needsUpdate = fin.normal.needsUpdate = fin.uv.needsUpdate = true;
  }

  /** Đầu là khối phồng hai mặt, nên đổi hướng thì xoay thật quanh trục cổ, sừng vòng qua phía trước. */
  private drawHead(dt: number): void {
    this.frameAt(0);
    const { point, tangent, side, toCamera, orb } = this;
    const lean = tangent.dot(this.right);
    if (lean * this.headSide < -FLIP_DEADZONE) this.headSide = lean > 0 ? 1 : -1;
    const step = dt / SERPENT_DRAGON.headTurnTime;
    this.headTurn = THREE.MathUtils.clamp(this.headTurn - this.headSide * step, 0, 1);
    const roll = THREE.MathUtils.smootherstep(this.headTurn, 0, 1) * Math.PI;
    const lift = SERPENT_DRAGON.thickness / 2 + 0.08;
    this.head.position.copy(point).addScaledVector(toCamera, lift);
    this.orient(this.head, 1, 1);
    // Ngửa lên phía trên màn hình dù đầu đang quay bên nào.
    const { lift: roarLift, tremble } = SERPENT_ROAR;
    this.head.rotateZ(roarLift.pitch * this.raise * Math.cos(roll) + Math.sin(this.clock * 53) * tremble * this.voice);
    this.axisX.set(1, 0, 0).applyQuaternion(this.head.quaternion);
    this.head.rotateX(roll);
    this.head.scale.setScalar(1 + SERPENT_ROAR.swell * this.voice);

    orb.position.copy(point).addScaledVector(this.axisX, ORB_REACH).addScaledVector(toCamera, lift + 0.05)
      .addScaledVector(side, -0.25 * Math.cos(roll));
    orb.position.y += Math.sin(this.clock * 3.1) * 0.12;
    orb.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.right, this.axisY.crossVectors(toCamera, this.right), toCamera));
    orb.scale.setScalar(1 + Math.sin(this.clock * 5) * 0.05 + SERPENT_ROAR.orb.swell * this.raise);
    this.releaseOrb();
  }

  /** Long Châu đang ở trên sân, hoặc đang bay đi bay về, thì dời khỏi miệng rồng. */
  private releaseOrb(): void {
    const { away, growth, flash, position } = this.flight.orb;
    const { height, scale, arc } = SERPENT_MOVES.orb;
    const { orb } = this;
    if (away > 0) {
      const share = THREE.MathUtils.smoothstep(away, 0, 1);
      const lift = 4 * arc * share * (1 - share);
      this.ahead.copy(position).setY(height + Math.sin(this.clock * 3.1) * 0.1);
      orb.position.lerp(this.ahead, share);
      orb.position.y += lift;
      orb.scale.multiplyScalar(1 + (scale - 1) * share + flash * 0.25);
    }
    orb.scale.multiplyScalar(Math.max(0.001, growth));
  }

  private drawLegs(): void {
    const { length, thickness } = SERPENT_DRAGON;
    for (let i = 0; i < this.legs.length; i++) {
      const leg = this.legs[i];
      const isFar = i % 2 === 1;
      this.frameAt(LEGS[i] * length);
      const { point, side, toCamera, tilt } = this;
      const radius = thickness / 2;
      leg.position.copy(point).addScaledVector(side, -tilt * radius * 0.35).addScaledVector(toCamera, isFar ? -0.05 : radius + 0.04);
      // Hình chân vẽ móng hướng sang trái, tức là về phía đầu.
      this.orient(leg, -1, tilt < 0 ? -1 : 1);
      leg.rotateZ(Math.sin(this.clock * 5 + i * 1.7) * 0.22);
      // Thân lăn thì chân khuất dần xuống dưới bụng.
      leg.scale.set(1, Math.max(0.05, Math.abs(tilt)), 1);
    }
  }

  private drawClouds(): void {
    const { length, thickness } = SERPENT_DRAGON;
    for (let i = 0; i < this.clouds.length; i++) {
      const [part, , offset] = CLOUDS[i];
      const cloud = this.clouds[i];
      this.frameAt(part * length);
      const drift = Math.sin(this.clock * 1.9 + i * 2.1);
      cloud.position.copy(this.point).addScaledVector(this.toCamera, i % 2 === 0 ? thickness * 0.55 : -thickness * 0.4)
        .addScaledVector(this.side, this.tilt * offset * (thickness / 2)).addScaledVector(this.right, drift * 0.1);
      cloud.quaternion.copy(this.orb.quaternion);
      cloud.scale.setScalar(1 + drift * 0.06);
      cloud.material.emissive.copy(this.cloudGlow).lerp(this.cloudFlash, this.aura.flashAt(part));
    }
  }

  private drawBlobs(): void {
    const { length, thickness } = SERPENT_DRAGON;
    for (let i = 0; i < BLOBS; i++) {
      const part = i / (BLOBS - 1);
      this.pointAt(part * length, this.point);
      const { x, y, z } = this.point;
      // Phần ở dưới sàn hiện thành vệt bóng rộng hơn, để lúc lặn vẫn thấy cái bóng dài đang đuổi theo.
      const spread = y < 0 ? SERPENT_MOVES.dive.shadow : (thickness * BLOB_SPREAD) / (1 + Math.max(0, y - SERPENT_DRAGON.hover) / BLOB_FADE_HEIGHT);
      const size = spread * bodyWidthAt(part);
      this.basis.makeScale(size, 1, size * 0.75).setPosition(x, 0.016, z);
      this.blobs.setMatrixAt(i, this.basis);
    }
    this.blobs.instanceMatrix.needsUpdate = true;
  }

  /**
   * Xoay tấm phẳng theo thân, tại điểm vừa hỏi bằng `frameAt`.
   * @param forward 1 nếu bên phải của hình hướng về đầu rồng, -1 nếu bên trái
   * @param up 1 hoặc -1, phía của `side` mà đỉnh hình hướng tới
   */
  private orient(mesh: PartMesh, forward: 1 | -1, up: 1 | -1): void {
    this.axisX.copy(this.tangent).multiplyScalar(forward);
    this.axisY.copy(this.side).multiplyScalar(up);
    this.axisZ.crossVectors(this.axisX, this.axisY);
    mesh.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.axisX, this.axisY, this.axisZ));
  }
}

const sizeOf = (texture: THREE.Texture): { width: number; height: number } => texture.image as HTMLImageElement;

interface RageUniforms {
  readonly amount: THREE.IUniform<number>;
  readonly time: THREE.IUniform<number>;
}

/**
 * @param dissolve phần hình đã tan biến, dùng chung cho mọi phần
 * @param cells số mảnh nứt theo hai chiều của ảnh, 0 là phần này không nứt
 */
function createPartMesh(
  geometry: THREE.BufferGeometry, texture: THREE.Texture, dissolve: THREE.IUniform<number>, rage: RageUniforms, cells: THREE.Vector2,
): PartMesh {
  const crackColor = new THREE.Color(SERPENT_AURA.rage.color).multiplyScalar(SERPENT_AURA.rage.strength);
  const mesh: PartMesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
    map: texture, emissiveMap: texture, emissive: new THREE.Color(GLOW, GLOW, GLOW), side: THREE.DoubleSide, alphaTest: 0.5, toneMapped: false,
    // Cùng dấu với quái, để bóng nhân vật hiện xuyên qua khi bị rồng che.
    stencilWrite: true, stencilRef: ENEMY_STENCIL, stencilZPass: THREE.ReplaceStencilOp,
  }));
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    map: texture, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.uDissolve = dissolve;
    shader.uniforms.uRage = rage.amount;
    shader.uniforms.uTime = rage.time;
    shader.uniforms.uCells = { value: cells };
    shader.uniforms.uCrackColor = { value: crackColor };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uDissolve;\n${CRACK_FUNCTIONS}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAGMENT_CRACKS}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${FRAGMENT_DISSOLVE}`);
  };
  mesh.castShadow = true;
  return mesh;
}

/** Tấm phẳng đúng tỉ lệ ảnh, gốc toạ độ nằm ở khớp nối. */
function createPlane(texture: THREE.Texture, pixel: number, [jointX, jointY]: readonly [number, number], columns = 1, rows = 1): THREE.PlaneGeometry {
  const { width, height } = sizeOf(texture);
  const geometry = new THREE.PlaneGeometry(width * pixel, height * pixel, columns, rows);
  geometry.translate((0.5 - jointX) * width * pixel, (0.5 - jointY) * height * pixel, 0);
  return geometry;
}

/**
 * Như `createPlane`, nhưng thành khối kín có hai mặt cùng hình: giữa phồng lên, càng gần viền hình càng mỏng.
 * @param depth độ phồng mỗi bên ở chỗ dày nhất
 */
function createShell(texture: THREE.Texture, pixel: number, joint: readonly [number, number], depth: number): THREE.BufferGeometry {
  const { width, height } = sizeOf(texture);
  const columns = HEAD_CELLS;
  const rows = Math.round((columns * height) / width);
  const plane = createPlane(texture, pixel, joint, columns, rows);
  const inset = measureInset(texture, columns + 1, rows + 1);
  const deepest = inset.reduce((most, value) => Math.max(most, value), 1);
  const { position, uv } = plane.attributes;
  const count = position.count;
  const positions = new Float32Array(count * 6);
  const normals = new Float32Array(count * 6);
  const uvs = new Float32Array(count * 4);
  for (let i = 0; i < count * 2; i++) {
    const from = i % count;
    const face = i < count ? 1 : -1;
    positions.set([position.getX(from), position.getY(from), face * depth * (inset[from] / deepest) ** 0.8], i * 3);
    normals[i * 3 + 2] = face;
    uvs.set([uv.getX(from), uv.getY(from)], i * 2);
  }
  const front = Array.from(plane.index?.array ?? []);
  const index = [...front];
  // Mặt sau đi ngược chiều, để phía ngoài vẫn là mặt trước của tam giác.
  for (let i = 0; i < front.length; i += 3) index.push(front[i] + count, front[i + 2] + count, front[i + 1] + count);
  plane.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Mỗi điểm lưới nằm sâu trong hình bao nhiêu, tính bằng số ô tới chỗ trong suốt gần nhất. Từ trên xuống, trái sang phải. */
function measureInset(texture: THREE.Texture, columns: number, rows: number): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const inset = new Float32Array(columns * rows);
  if (!ctx) return inset;
  ctx.drawImage(texture.image as HTMLImageElement, 0, 0, columns, rows);
  const { data } = ctx.getImageData(0, 0, columns, rows);
  // Hai lượt quét, mỗi lượt lan khoảng cách từ các ô bên cạnh đã tính.
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= columns || y >= rows ? 0 : inset[y * columns + x]);
  for (let i = 0; i < inset.length; i++) inset[i] = data[i * 4 + 3] < 128 ? 0 : Infinity;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const near = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + Math.SQRT2, at(x + 1, y - 1) + Math.SQRT2);
      inset[y * columns + x] = Math.min(at(x, y), near);
    }
  }
  for (let y = rows - 1; y >= 0; y--) {
    for (let x = columns - 1; x >= 0; x--) {
      const near = Math.min(at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + Math.SQRT2, at(x - 1, y + 1) + Math.SQRT2);
      inset[y * columns + x] = Math.min(at(x, y), near);
    }
  }
  for (let pass = 0; pass < HEAD_SMOOTHING; pass++) {
    const before = inset.slice();
    const old = (x: number, y: number): number => (x < 0 || y < 0 || x >= columns || y >= rows ? 0 : before[y * columns + x]);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        inset[y * columns + x] = (old(x, y) * 4 + old(x - 1, y) + old(x + 1, y) + old(x, y - 1) + old(x, y + 1)) / 8;
      }
    }
  }
  return inset;
}

/** Lưới dọc thân, mỗi vòng `sides` đỉnh. Toạ độ được ghi lại mỗi frame. */
function createRibbon(sides: number): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const index: number[] = [];
  for (let ring = 0; ring < RINGS - 1; ring++) {
    for (let i = 0; i < sides - 1; i++) {
      const at = ring * sides + i;
      index.push(at, at + 1, at + sides, at + sides, at + 1, at + sides + 1);
    }
  }
  const dynamic = (size: number) => new THREE.BufferAttribute(new Float32Array(RINGS * sides * size), size).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', dynamic(3));
  geometry.setAttribute('normal', dynamic(3));
  geometry.setAttribute('uv', dynamic(2));
  geometry.setIndex(index);
  return geometry;
}
