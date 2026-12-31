/**
 * @file Phần nhìn của một sân dựng bằng Blender (script ở scripts/blender/), như hậu sơn: cột, bia kiếm, đèn đá, tường, nhà cửa,
 * rừng trúc, cùng ô sàn đá lặp lại, trận đồ và nền đất. Thư mục hình ghi ở `model` trong arenas.ts. Sắc nắng, màu bóng và bóng mây ban ngày lấy ở `look` của sân. `look.fringe` cho nền cỏ tràn mép nham nhở ra ngoài ô đi lại. Chỉ có hình, không có va chạm. `ArenaBuilder` nạp riêng file này lúc chạy.
 */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ArenaDefinition, NightDefinition } from '../../data/arenas';
import { ENVIRONMENT } from '../../data/graphics';
import type { SurfaceId } from '../../data/surfaces';
import { ENEMY_STENCIL } from '../character/CharacterPartsFactory';
import { publicUrl } from '../core/AssetRegistry';
import { ArenaAmbience } from './ArenaAmbience';
import type { BendUniforms } from './InfluenceField';
import { createWaterMaterial, loadSurfaces, SurfaceMaterial, type Sway, type WaterLight } from './surfaceMaterial';

/** Một ô sàn trong `tile.jpg` phủ chừng này đơn vị world. Phải bằng T trong floor.py. */
const TILE_SIZE = 11;
/** Sàn được chia lưới để tô đậm nhạt từng vùng, cho đỡ lộ hoạ tiết lặp. */
const TINT_CELLS = 36;
/** Vùng sáng nhất và tối nhất lệch bao nhiêu so với màu gốc. */
const TINT_STRENGTH = 0.13;
/** Nền đất: một ô hoạ tiết phủ chừng này đơn vị world. */
const SOIL_SIZE = 13;

/** Lá và cỏ là tấm mỏng, phải thấy được từ hai mặt. */
const THIN_PARTS = ['leaves', 'grass'];
/** Cây cỏ nào lay theo gió, và lay kiểu nào. */
const SWAYS: Readonly<Record<string, Sway>> = { grass: 'blade', leaves: 'crown', canopy: 'crown' };
/** Nhà cao che được người chơi, nên ghi dấu như quái để bóng nhân vật hiện xuyên qua mái. */
const COVER_PARTS = ['house'];
/** Sân to chia mỗi mesh thành nhiều ô, tên có thêm số ở sau, ví dụ `house_3`. */
const partOf = (object: THREE.Object3D): string => object.name.split('_')[0];
/** Cạnh vùng mà `shadow.jpg` phủ, tâm ở giữa sân. Phải bằng AREA trong props.py. */
const SHADOW_AREA = 84;
/** Bóng bake sẵn đậm bao nhiêu, 0..1. Chọn cho khớp với bóng mặt trời của nhân vật và quái. */
const SHADOW_OPACITY = 0.3;

export interface ArenaModelOptions {
  definition: ArenaDefinition;
  groundSize: number;
  /** Bản đồ lực làm cỏ rạp. */
  bend: BendUniforms;
  /** Phần đã tải xong, 0..1. */
  onProgress: (ratio: number) => void;
}

/** `props.glb` nặng gấp nhiều lần các ảnh, nên chiếm phần lớn thanh tiến độ. Mỗi ảnh tính là 1. */
const PROPS_WEIGHT = 5;
/** Không biết tổng dung lượng thì tải được chừng này byte là thanh tới nửa phần của mô hình, rồi chậm dần. Cỡ của một mô hình vừa. */
const UNKNOWN_HALF_BYTES = 2e6;
const IMAGES = ['tile.jpg', 'medallion.jpg', 'shadow.jpg'];

export interface ArenaModel {
  group: THREE.Group;
  ambience: ArenaAmbience;
  /** Các mesh cỏ, để biết chỗ nào có cỏ cao. */
  grass: readonly THREE.Mesh[];
  /** Cánh cổng, chỉ hiện khi lối ra bị khoá. Null khi sân không có cổng. */
  gate: THREE.Object3D | null;
  /** Đổi giữa ban đêm và ban ngày (null). Chỉ đổi số và màu, không compile lại shader. */
  setNight: (night: NightDefinition | null) => void;
  /** Sân vẽ bằng code: hình tự chuyển động, nổi giận 0..1, bật tắt bóng soi, và phần tài nguyên `disposeObject` không thấy. */
  update?: (dt: number) => void;
  setRage?: (strength: number) => void;
  setReflection?: (isOn: boolean) => void;
  dispose?: () => void;
}

async function loadTexture(path: string): Promise<THREE.Texture> {
  const texture = await new THREE.TextureLoader().loadAsync(publicUrl(path));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8; // Sàn nhìn chếch, thiếu lọc này thì phía xa bị nhoè.
  return texture;
}

/** Tải và dựng cả sân. Reject nếu thiếu bất kỳ file nào, khi đó `ArenaBuilder` giữ sân vẽ bằng code. */
export async function loadArenaModel({ definition, groundSize, bend, onProgress }: ArenaModelOptions): Promise<ArenaModel> {
  const { model: folder, halfSize, medallionRadius, ground, motes, smoke, fires, sun } = definition;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const names = ground?.hasPaths ? [...IMAGES, 'path.jpg'] : IMAGES;
  let propsRatio = 0;
  let images = 0;
  const report = (): void => onProgress((propsRatio * PROPS_WEIGHT + images) / (PROPS_WEIGHT + names.length));
  const setProps = (ratio: number): void => {
    propsRatio = Math.max(propsRatio, ratio);
    report();
  };
  const [detail, props, tile, medallion, shadow, paths] = await Promise.all([
    loadSurfaces(),
    // Máy chủ nén file (như Vercel) thì không biết tổng dung lượng. Vẫn phải báo mỗi khi có dữ liệu về, để `ArenaBuilder` biết là chưa đứng.
    loader.loadAsync(publicUrl(`${folder}props.glb`), ({ lengthComputable, loaded, total }) => {
      setProps(lengthComputable ? Math.min(1, loaded / total) : loaded / (loaded + UNKNOWN_HALF_BYTES));
    }).then((model) => {
      setProps(1);
      return model;
    }),
    ...names.map(async (name) => {
      const texture = await loadTexture(folder + name);
      images++;
      report();
      return texture;
    }),
  ]);
  const group = new THREE.Group();
  group.name = 'arenaModel';
  const clock = { value: 0 };
  const { look } = definition;
  /** Độ đậm, số ô nhiễu trên mỗi đơn vị, và tốc độ trôi. Dùng chung cho mọi vật liệu của sân. */
  const clouds = { value: new THREE.Vector3(0, 1 / (look?.clouds.size ?? 1), look?.clouds.speed ?? 0) };
  /** Mặt sàn: có khai báo vân thì vân nổi, không thì chỉ có ảnh. */
  const moss = { value: new THREE.Vector4(0, 0, 0, 0) }; // Vector4() mặc định w = 1, tức là phủ kín rêu màu đen.
  if (look) {
    const { r, g, b } = new THREE.Color(look.moss.color);
    moss.value.set(r, g, b, look.moss.amount);
  }
  const flat = (roughness: number, parameters: THREE.MeshStandardMaterialParameters, surface?: SurfaceId, hasPaths = false, fade = false): THREE.Material =>
    new SurfaceMaterial({ detail, clock, clouds, moss, bend, surface, fade, ...(hasPaths && { paths: { map: paths, size: SHADOW_AREA } }) }, { roughness, ...parameters });
  if (paths) {
    paths.colorSpace = THREE.NoColorSpace;
    paths.wrapS = paths.wrapT = THREE.ClampToEdgeWrapping;
  }
  const { roughness } = ENVIRONMENT;

  const size = halfSize * 2;
  tile.repeat.setScalar(size / TILE_SIZE);
  const floor = tintFloor(new THREE.PlaneGeometry(size, size, TINT_CELLS, TINT_CELLS));
  addGround(group, floor, flat(roughness.floor, { map: tile, vertexColors: true }, ground?.floor, ground?.hasPaths), 0);
  if (look?.fringe) {
    const edge = flat(roughness.floor, { map: tile, vertexColors: true, transparent: true, depthWrite: false }, ground?.floor, ground?.hasPaths, true);
    addGround(group, fringeGeometry(halfSize, look.fringe), edge, -0.002).renderOrder = -10; // Trước mọi hình trong suốt trên sàn.
  }
  addGround(group, new THREE.CircleGeometry(medallionRadius, 64), flat(roughness.stone, { map: medallion }, ground?.medallion), 0.006);
  const soil = new THREE.CanvasTexture(paintSoil(ground?.soilColors));
  soil.colorSpace = THREE.SRGBColorSpace;
  soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
  soil.anisotropy = 8;
  soil.repeat.setScalar(groundSize / SOIL_SIZE);
  addGround(group, new THREE.PlaneGeometry(groundSize, groundSize), flat(roughness.default, { map: soil }, ground?.soil, ground?.hasPaths), -0.03);

  // Khung bóng của mặt trời chỉ phủ quanh nhân vật và dời theo từng bước, nên cây ở rìa khung sẽ mất bóng rồi hiện lại đột
  // ngột. Vật đứng yên vì vậy dùng bóng bake sẵn phủ cả sân; bóng động chỉ còn của nhân vật và quái.
  const { clearCentre } = definition;
  const baked = clearCentre ? eraseShadow(shadow, clearCentre) : shadow;
  baked.colorSpace = THREE.NoColorSpace;
  baked.wrapS = baked.wrapT = THREE.ClampToEdgeWrapping;
  const shade = new THREE.MeshBasicMaterial({
    color: 0x000000, alphaMap: baked, opacity: SHADOW_OPACITY, transparent: true, depthWrite: false,
  });
  addGround(group, new THREE.PlaneGeometry(SHADOW_AREA, SHADOW_AREA), shade, 0.009); // Trên trận đồ, dưới bóng tiếp xúc.

  const water: WaterLight = { sun: { value: new THREE.Color(sun.color) }, tint: { value: new THREE.Color(0xffffff) } };
  const lanterns: THREE.Vector3[] = [];
  const grass: THREE.Mesh[] = [];
  const gate = props.scene.getObjectByName('gate') ?? null;
  if (gate) gate.visible = false;
  props.scene.updateMatrixWorld(true);
  props.scene.traverse((object) => {
    if (object.name.startsWith('LIGHT_')) lanterns.push(object.getWorldPosition(new THREE.Vector3()));
    if (!(object instanceof THREE.Mesh)) return;
    (object.material as THREE.Material).dispose(); // Material PBR của file không dùng tới.
    const part = partOf(object);
    if (clearCentre) clearAround(object, clearCentre);
    if (part === 'grass') grass.push(object);
    if (part === 'water') {
      object.material = createWaterMaterial(detail, clock, sun.from, water);
      return;
    }
    object.material = part === 'glow'
      ? new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(ENVIRONMENT.emitters), toneMapped: false })
      : new SurfaceMaterial({
        detail, clock, clouds, moss, bend, sway: SWAYS[part],
        ...(look && part === 'grass' && { root: { map: tile, tile: TILE_SIZE, half: halfSize + (look.fringe ?? 0), height: look.grassRoot } }),
      }, {
        roughness: part in roughness ? roughness[part as keyof typeof roughness] : roughness.default,
        vertexColors: true, flatShading: true, side: THIN_PARTS.includes(part) ? THREE.DoubleSide : THREE.FrontSide,
        ...(COVER_PARTS.includes(part) && { stencilWrite: true, stencilRef: ENEMY_STENCIL, stencilZPass: THREE.ReplaceStencilOp }),
      });
    object.receiveShadow = true;
  });
  const ambience = new ArenaAmbience(lanterns, motes, smoke, clock, fires);
  props.scene.add(ambience.group);
  group.add(props.scene);
  const setNight = (night: NightDefinition | null): void => {
    water.sun.value.set((night ?? definition).sun.color);
    water.tint.value.set(night?.water ?? 0xffffff);
    ambience.setNight(night);
    clouds.value.x = night ? 0 : (look?.clouds.strength ?? 0);
    shade.color.set(night ? 0x000000 : (look?.shadow.color ?? 0x000000));
    shade.opacity = night ? SHADOW_OPACITY : (look?.shadow.opacity ?? SHADOW_OPACITY);
    group.traverse((object) => {
      const { material } = object as THREE.Mesh;
      if (!(material instanceof SurfaceMaterial)) return;
      material.envMapIntensity = ENVIRONMENT.intensity * (night?.environment ?? 1);
      if (night) material.color.set(night.scenery);
      else material.color.setRGB(...(look?.tint ?? [1, 1, 1]));
    });
  };
  return { group, ambience, grass, gate, setNight };
}

/** Bỏ mọi mặt của mô hình nằm trọn trong bán kính `radius` quanh giữa sân. */
function clearAround(mesh: THREE.Mesh, radius: number): void {
  const { geometry } = mesh;
  const position = geometry.getAttribute('position');
  const point = new THREE.Vector3();
  const inside = new Uint8Array(position.count);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    inside[i] = Math.hypot(point.x, point.z) < radius ? 1 : 0;
  }
  if (!inside.includes(1)) return;
  const index = geometry.index;
  const count = index?.count ?? position.count;
  const kept: number[] = [];
  for (let i = 0; i < count; i += 3) {
    const a = index ? index.getX(i) : i;
    const b = index ? index.getX(i + 1) : i + 1;
    const c = index ? index.getX(i + 2) : i + 2;
    if (!(inside[a] && inside[b] && inside[c])) kept.push(a, b, c);
  }
  geometry.setIndex(kept);
}

/** Bóng bake sẵn (trắng là có bóng) với vùng giữa sân tô đen, để vật đã dọn không còn để bóng lại. */
function eraseShadow(shadow: THREE.Texture, radius: number): THREE.Texture {
  const image = shadow.image as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return shadow;
  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  // Bóng đổ dài hơn chân vật một chút.
  ctx.arc(image.width / 2, image.height / 2, ((radius + 1.4) / SHADOW_AREA) * image.width, 0, Math.PI * 2);
  ctx.fill();
  shadow.dispose();
  return new THREE.CanvasTexture(canvas);
}

function addGround(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry.rotateX(-Math.PI / 2), material);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/** Tô màu đỉnh loang đậm nhạt theo vùng. Các chu kỳ lệch nhau nên không trùng với nhịp lặp của ô sàn. */
function tintFloor(geometry: THREE.PlaneGeometry): THREE.PlaneGeometry {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const wave = Math.sin(x * 0.41 + 1.3) * Math.cos(y * 0.53 - 0.7) + 0.6 * Math.sin(x * 0.83 - y * 0.67 + 2.1);
    const shade = 1 + (wave / 1.6) * TINT_STRENGTH;
    colors.set([shade, shade, shade * 0.98], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/**
 * Vành cỏ nền quanh ô đi lại: cùng ô lưới, ảnh và sắc loang với sàn nên nối liền, độ trong tăng dần ra ngoài theo một đường
 * lượn để mép ô vuông không còn thẳng.
 */
function fringeGeometry(half: number, reach: number): THREE.BufferGeometry {
  const cell = (half * 2) / TINT_CELLS;
  const extra = Math.ceil(reach / cell);
  const outer = (TINT_CELLS + extra * 2) * cell;
  const geometry = tintFloor(new THREE.PlaneGeometry(outer, outer, TINT_CELLS + extra * 2, TINT_CELLS + extra * 2));
  const { position, uv, color } = geometry.attributes;
  const colors = new Float32Array(position.count * 4);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    uv.setXY(i, (x + half) / (half * 2), (y + half) / (half * 2)); // Ảnh khớp với sàn bên trong.
    const wave = 0.55 + 0.3 * Math.sin(x * 0.9 + y * 0.35) * Math.cos(y * 1.1 - x * 0.3) + 0.15 * Math.sin((x + y) * 2.3);
    const out = Math.max(Math.abs(x), Math.abs(y)) - half;
    const alpha = THREE.MathUtils.clamp((reach * wave - out) / (cell * 0.9) + 0.5, 0, 1);
    colors.set([color.getX(i), color.getY(i), color.getZ(i), out < 0.01 ? 1 : alpha], i * 4);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  // Bỏ các ô nằm trọn trong sàn, đã có sàn đặc vẽ.
  const index = geometry.index!.array;
  const kept: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const triangle = [index[i], index[i + 1], index[i + 2]];
    if (triangle.some((v) => Math.max(Math.abs(position.getX(v)), Math.abs(position.getY(v))) > half + 0.01)) kept.push(...triangle);
  }
  geometry.setIndex(kept);
  return geometry;
}

/** Đất rừng loang rêu, rải lá khô. Lặp được theo mọi phía. */
function paintSoil(colors: readonly string[] = ['#33492f', '#3d5635', '#2b4030', '#46603a', '#4a4a33', '#2f4a35']): HTMLCanvasElement {
  const [base, ...patches] = colors;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  let state = 9;
  const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = random() * size;
    const y = random() * size;
    const radius = 14 + random() * 70;
    ctx.globalAlpha = 0.1 + random() * 0.15;
    ctx.fillStyle = patches[i % patches.length];
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, radius, radius * 0.6, i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Sân có màu nền riêng thì vụn rải cũng lấy từ bảng màu đó, để không lẫn lá xanh.
  const leaves = colors[0] === '#33492f' ? ['#6b7a3f', '#7d6f3c', '#3f5f38', '#25382b'] : patches;
  ctx.globalAlpha = 0.8;
  for (let i = 0; i < 1500; i++) {
    ctx.save();
    ctx.translate(random() * size, random() * size);
    ctx.rotate(random() * Math.PI * 2);
    ctx.fillStyle = leaves[i % leaves.length];
    ctx.fillRect(-5, -1, 10, 2.4);
    ctx.restore();
  }
  return canvas;
}
