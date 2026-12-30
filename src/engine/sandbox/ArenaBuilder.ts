/**
 * @file Dựng sân đấu từ một mục trong arenas.ts và đổi sang sân khác: sàn đá, trận đồ, tường, cột và nền đất ngoài sân. Hình vẽ bằng
 * code ở đây hiện sau menu lúc hình thật trong `arenaModel` còn đang tải; thiếu file hoặc mạng đứng thì `LoadingFlow` hỏi người chơi tải lại hay chơi với hình này. Sân Tâm Hải là sân tròn, hình ở `mindSeaModel`.
 * Trả lời các truy vấn va chạm với tường, cột, nhà và rào trận pháp cho nhân vật, quái, đạn và chiêu. `SandboxEngine` tạo ra nó.
 */
import * as THREE from 'three';
import type { ArenaDefinition, NightDefinition } from '../../data/arenas';
import type { CollisionWorld } from '../character/CharacterController';
import { configurePixelTexture } from '../core/AssetRegistry';
import { disposeObject } from '../core/disposeObject';
import { drawTaijiYang, drawTrigrams } from '../core/bagua';
import type { ArenaModel } from './arenaModel';
import { InfluenceField } from './InfluenceField';

/** Hộp song song với trục toạ độ trên mặt sàn. */
interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Chiều cao khối nhà của sân dự phòng. */
const BUILDING_HEIGHT = 3;

/** Bề dày tường bao, dùng để tính cú nhảy của quái. */
const WALL_THICKNESS = 0.5;
/** Đỉnh cú nhảy qua tường của quái. Tường cao 0.5. */
const WALL_HOP_HEIGHT = 0.8;
/** Chiêu bay của người chơi dừng cách mép vùng đi lại chừng này. */
const EDGE_MARGIN = 0.6;
/** Cạnh của nền đất ngoài sân. Phải phủ hết vùng quái xuất hiện. */
const GROUND_SIZE = 130;

/** Tải sân mà chừng này giây không nhúc nhích thì coi như hỏng. */
const LOAD_TIMEOUT = 15;

const MOSS = ['#3c6f33', '#4c8639', '#64a047'] as const;
const CARVE_DARK = '#27433d';
const CARVE_LIGHT = '#5f867a';

/** Dựng sân luận kiếm và trả lời các truy vấn va chạm với nó. */
export class ArenaBuilder implements CollisionWorld {
  readonly group = new THREE.Group();
  /** Lực đang đè lên cỏ của sân. */
  readonly field: InfluenceField;
  private definition: ArenaDefinition;
  private boxes: Aabb[] = [];
  /** Sân vẽ bằng code. Bị thay bằng hình tải từ file khi tải xong. */
  private drawn = new THREE.Group();
  /** Nửa cạnh vùng đang được đi lại. Nhỏ hơn cả sân khi rào trận pháp đã dựng. */
  private bound: number;
  /** `DRAWN` là mới có sân vẽ bằng code, `READY` là đã thay bằng hình thật, `FAILED` là tải hỏng và còn giữ sân vẽ bằng code. */
  private status: 'DRAWN' | 'LOADING' | 'READY' | 'FAILED' = 'DRAWN';
  private loadedRatio = 0;
  private environment: THREE.Texture | null = null;
  /** Hình thật của sân đang hiện, null khi sân còn vẽ bằng code. */
  private model: ArenaModel | null = null;
  private night: NightDefinition | null = null;
  private lampCount = 0;
  private hasReflection = true;
  private removeGate: (() => void) | null = null;
  /** Tăng mỗi lần đổi sân hoặc tải hỏng, để hình tải xong muộn thì bị bỏ. */
  private version = 0;
  private loadTimer = 0;
  private isDisposed = false;

  constructor(definition: ArenaDefinition) {
    this.group.name = 'arena';
    this.definition = definition;
    this.bound = definition.halfSize;
    this.field = new InfluenceField(definition.halfSize);
    this.build();
  }

  /** Nửa cạnh vùng đang được đi lại. Mọi đòn và chiêu cần biết mép sân thì đọc ở đây. */
  get halfSize(): number {
    return this.bound;
  }
  /** Nửa cạnh của cả sân, tính tới tường, dù rào trận pháp có đang dựng hay không. */
  get wallHalfSize(): number {
    return this.definition.halfSize;
  }
  /** Rào trận pháp đang thu hẹp sân. */
  get isConfined(): boolean {
    return this.bound < this.definition.halfSize;
  }

  /** Quãng đường từ (x, z) tới sát mép vùng đi lại, theo hướng đã chuẩn hoá. */
  distanceToEdge(x: number, z: number, directionX: number, directionZ: number): number {
    const edge = this.bound - EDGE_MARGIN;
    if (this.definition.isRound) {
      const along = x * directionX + z * directionZ;
      return -along + Math.sqrt(Math.max(0, along * along - x * x - z * z + edge * edge));
    }
    const alongX = Math.abs(directionX) < 1e-4 ? Infinity : (Math.sign(directionX) * edge - x) / directionX;
    const alongZ = Math.abs(directionZ) < 1e-4 ? Infinity : (Math.sign(directionZ) * edge - z) / directionZ;
    return Math.min(alongX, alongZ);
  }

  /** Thu hẹp vùng đi lại còn hình vuông có nửa cạnh này, hoặc mở lại cả sân. */
  confine(halfSize: number = this.definition.halfSize): void {
    this.bound = Math.min(this.definition.halfSize, halfSize);
  }

  /** Sân này đang dựng sẵn với hình thật. */
  isReady(definition: ArenaDefinition): boolean {
    return this.definition === definition && this.isLoaded;
  }
  /** Sân hiện tại đã có hình thật. */
  get isLoaded(): boolean {
    return this.status === 'READY';
  }
  get hasFailed(): boolean {
    return this.status === 'FAILED';
  }
  /** Phần hình của sân hiện tại đã tải xong, 0..1. */
  get progress(): number {
    return this.loadedRatio;
  }

  /**
   * Đổi sang sân này nếu cần, rồi tải hình của nó thay cho sân vẽ bằng code. Va chạm có ngay, không chờ hình. Tải hỏng thì giữ
   * sân vẽ bằng code, không đổi giữa ván nữa; gọi lần nữa là tải lại. Chỉ gọi ngoài ván.
   */
  prepare(definition: ArenaDefinition): void {
    if (this.isDisposed) return;
    if (definition !== this.definition) this.change(definition);
    if (this.status === 'DRAWN' || this.status === 'FAILED') this.load();
  }

  /** Bỏ sân đang tải dở. Phần đã nằm trong scene do `SandboxEngine` giải phóng. */
  dispose(): void {
    this.isDisposed = true;
    this.model?.dispose?.();
    window.clearTimeout(this.loadTimer);
    this.field.dispose();
  }

  /** Cỏ bị đè, gió, nước, đèn lồng và hạt bay. */
  update(dt: number, player: Readonly<THREE.Vector3>): void {
    this.field.update(dt);
    this.model?.update?.(dt);
    this.model?.ambience.update(dt, player);
  }

  /** Một vụ nổ thổi dạt đom đóm và bụi nắng quanh đó. */
  gust(x: number, z: number, radius: number): void {
    this.model?.ambience.gust(x, z, radius);
  }

  /** Số đèn thật theo mức đồ hoạ. */
  setLampCount(count: number): void {
    this.lampCount = count;
    this.model?.ambience.setLampCount(count);
  }

  /** Sân có diễn biến (Tâm Hải) đổi hình theo mức này, 0..1. */
  setRage(strength: number): void {
    this.model?.setRage?.(strength);
  }

  /** Mức đồ hoạ cao mới vẽ bóng soi trên sàn của sân có nó. */
  setReflection(isOn: boolean): void {
    this.hasReflection = isOn;
    this.model?.setReflection?.(isOn);
  }

  /** Màu ban đêm nhân vào cảnh vật, trắng là ban ngày. Vật ngoài mô hình của sân cũng tối đi theo màu này. */
  get sceneryTint(): number {
    return this.night?.scenery ?? 0xffffff;
  }

  /** Sân đang dựng. */
  get current(): ArenaDefinition {
    return this.definition;
  }

  /** Đổi hình của sân sang ban đêm, hoặc về ban ngày (null). Mặt trời và màu trời do `SandboxEngine` đổi. */
  setNight(night: NightDefinition | null): void {
    this.night = night;
    this.model?.setNight(night);
  }

  /**
   * Đóng hoặc mở cổng của sân. Gọi sau khi sân đã dựng xong, mỗi lần vào sân.
   * @param barrier vùng không cho đứng trước cánh cổng, null là cổng mở
   */
  setGate(barrier: Readonly<{ x: number; z: number; width: number; depth: number }> | null): void {
    this.removeGate?.();
    this.removeGate = barrier && this.addObstacle(barrier.x, barrier.z, barrier.width, barrier.depth);
    if (this.model?.gate) this.model.gate.visible = barrier !== null;
  }

  /** Bỏ hẳn sân cũ, trả bộ nhớ GPU, rồi dựng va chạm và hình vẽ bằng code của sân mới. */
  private change(definition: ArenaDefinition): void {
    this.version++;
    window.clearTimeout(this.loadTimer);
    this.model?.dispose?.();
    disposeObject(this.group);
    this.model = null;
    this.definition = definition;
    this.status = 'DRAWN';
    this.field.resize(definition.halfSize);
    this.confine();
    this.build();
  }

  private build(): void {
    this.boxes = [];
    this.drawn = new THREE.Group();
    this.group.add(this.drawn);
    if (this.definition.scene) return; // Sân vẽ bằng code có hình gần như ngay, không cần sân tạm.
    this.addGround();
    this.addFloor();
    this.addWalls();
    this.addPillars();
    this.addBuildings();
  }

  private load(): void {
    this.status = 'LOADING';
    this.loadedRatio = 0;
    const { version } = this;
    const isStale = (): boolean => this.isDisposed || version !== this.version;
    /** Còn nhận được dữ liệu thì cứ chờ, nên mạng chậm không bị coi là hỏng. */
    const watch = (): void => {
      window.clearTimeout(this.loadTimer);
      this.loadTimer = window.setTimeout(() => settle(null), LOAD_TIMEOUT * 1000);
    };
    const settle = (model: ArenaModel | null): void => {
      if (isStale()) {
        model?.dispose?.();
        if (model) disposeObject(model.group); // Tải xong quá muộn, hoặc đã đổi sang sân khác.
        return;
      }
      window.clearTimeout(this.loadTimer);
      if (model) {
        disposeObject(this.group);
        this.group.add(model.group);
        this.model = model;
        for (const grass of model.grass) this.field.readCover(grass);
        model.ambience.setLampCount(this.lampCount);
        model.setNight(this.night);
        model.setReflection?.(this.hasReflection);
        if (this.environment) this.setEnvironment(this.environment);
        this.status = 'READY';
        this.loadedRatio = 1;
      } else {
        this.status = 'FAILED';
        this.version++;
        console.warn('ArenaBuilder: could not load the arena model, keeping the drawn arena');
      }
    };
    const onProgress = (ratio: number): void => {
      if (isStale()) return;
      this.loadedRatio = ratio;
      watch();
    };
    watch();
    const { definition } = this;
    const loading = definition.scene === 'mindSea'
      ? import('./mindSeaModel').then(({ loadMindSea }) => loadMindSea(definition))
      : import('./arenaModel').then(({ loadArenaModel }) => loadArenaModel({ definition, groundSize: GROUND_SIZE, bend: this.field.uniforms, onProgress }));
    loading.then(settle, () => settle(null));
  }

  /** Ảnh môi trường cho vật liệu của sân, áp dụng cả cho sân đang hiện. */
  setEnvironment(environment: THREE.Texture): void {
    this.environment = environment;
    this.group.traverse((object) => {
      const { material } = object as THREE.Mesh;
      if (material instanceof THREE.MeshStandardMaterial) material.envMap = environment;
    });
  }

  /**
   * Va chạm hình tròn với AABB. Chỉ bỏ phần lún theo pháp tuyến tiếp xúc, nên chuyển động dọc
   * theo mặt cột được giữ lại và nhân vật trượt đi.
   */
  resolveCircle(position: THREE.Vector3, radius: number): void {
    this.resolvePillars(position, radius);
    this.clampInside(position, radius);
  }

  /** Thêm vật cản tạm trong ván, như thân cây đổ. Trả về hàm gỡ nó đi. */
  addObstacle(x: number, z: number, width: number, depth: number): () => void {
    this.addBox(x, z, width, depth);
    const box = this.boxes[this.boxes.length - 1];
    return () => {
      this.boxes = this.boxes.filter((other) => other !== box);
    };
  }

  /** Chỉ va chạm với cột và nhà. Quái còn ở ngoài sân dùng hàm này để tràn qua tường vào trong. */
  resolvePillars(position: THREE.Vector3, radius: number): void {
    for (const box of this.boxes) {
      const nearestX = Math.min(box.maxX, Math.max(box.minX, position.x));
      const nearestZ = Math.min(box.maxZ, Math.max(box.minZ, position.z));
      const dx = position.x - nearestX;
      const dz = position.z - nearestZ;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq >= radius * radius) continue;
      if (distanceSq > 1e-8) {
        const distance = Math.sqrt(distanceSq);
        const push = (radius - distance) / distance;
        position.x += dx * push;
        position.z += dz * push;
        continue;
      }
      // Tâm nằm bên trong hộp: thoát ra qua mặt gần nhất.
      const left = position.x - box.minX;
      const right = box.maxX - position.x;
      const back = position.z - box.minZ;
      const front = box.maxZ - position.z;
      const least = Math.min(left, right, back, front);
      if (least === left) position.x = box.minX - radius;
      else if (least === right) position.x = box.maxX + radius;
      else if (least === back) position.z = box.minZ - radius;
      else position.z = box.maxZ + radius;
    }
  }

  /** Giữ một hình tròn ở phía trong bốn bức tường, hoặc trong rào trận pháp nếu đang có. */
  clampInside(position: THREE.Vector3, radius: number): void {
    const limit = this.bound - radius;
    if (this.definition.isRound) {
      const distance = Math.hypot(position.x, position.z);
      if (distance <= limit) return;
      position.x *= limit / distance;
      position.z *= limit / distance;
      return;
    }
    position.x = Math.min(limit, Math.max(-limit, position.x));
    position.z = Math.min(limit, Math.max(-limit, position.z));
  }

  isInside(position: THREE.Vector3, radius: number): boolean {
    if (this.definition.isRound) return Math.hypot(position.x, position.z) <= this.bound - radius;
    return Math.max(Math.abs(position.x), Math.abs(position.z)) <= this.bound - radius;
  }

  /** Độ cao phải nhấc chân để nhảy qua tường khi đi từ ngoài vào. Bằng 0 khi ở xa tường. */
  wallHop(x: number, z: number, radius: number): number {
    if (this.definition.isRound) return 0;
    const width = WALL_THICKNESS / 2 + radius;
    const offset = (Math.max(Math.abs(x), Math.abs(z)) - this.definition.halfSize - WALL_THICKNESS / 2) / width;
    return Math.max(0, 1 - offset * offset) * WALL_HOP_HEIGHT;
  }

  /** Nền đất ngoài sân, để quái có chỗ đứng khi tràn tới từ trong sương. */
  private addGround(): void {
    const texture = configurePixelTexture(new THREE.CanvasTexture(paintGround()));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(GROUND_SIZE / 6, GROUND_SIZE / 6);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: texture }),
    );
    ground.position.y = -0.03; // Dưới sàn đấu, để hai mặt không tranh nhau độ sâu.
    ground.receiveShadow = true;
    this.drawn.add(ground);
  }

  private addFloor(): void {
    const texture = configurePixelTexture(new THREE.CanvasTexture(paintFloor()));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    const size = this.definition.halfSize * 2;
    texture.repeat.set(size / 8, size / 8);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: texture }),
    );
    floor.receiveShadow = true;
    this.drawn.add(floor);

    const medallion = new THREE.Mesh(
      new THREE.CircleGeometry(this.definition.medallionRadius, 64).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: configurePixelTexture(new THREE.CanvasTexture(paintMedallion())) }),
    );
    medallion.position.y = 0.006; // Trên sàn, dưới bóng tiếp xúc và vùng cảnh báo.
    medallion.receiveShadow = true;
    this.drawn.add(medallion);
  }

  private addWalls(): void {
    const texture = configurePixelTexture(new THREE.CanvasTexture(paintMossyStone()));
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(this.definition.halfSize, 1);
    const material = new THREE.MeshLambertMaterial({ map: texture, color: 0x9dbdb0 });
    const length = this.definition.halfSize * 2 + 1;
    const offset = this.definition.halfSize + 0.25;
    const alongX = new THREE.BoxGeometry(length, 0.5, 0.5);
    // Xoay một hộp nằm ngang thay vì dựng hộp dọc, để hoạ tiết đá không bị kéo giãn.
    const alongZ = new THREE.BoxGeometry(length - 1, 0.5, 0.5).rotateY(Math.PI / 2);
    const add = (geometry: THREE.BufferGeometry, x: number, z: number): void => {
      const wall = new THREE.Mesh(geometry, material);
      wall.position.set(x, 0.25, z);
      wall.castShadow = wall.receiveShadow = true;
      this.drawn.add(wall);
    };
    add(alongX, 0, -offset);
    add(alongX, 0, offset);
    add(alongZ, -offset, 0);
    add(alongZ, offset, 0);
  }

  private addPillars(): void {
    const texture = configurePixelTexture(new THREE.CanvasTexture(paintMossyStone()));
    const stone = new THREE.MeshLambertMaterial({ map: texture, color: 0xb4cfc4 });
    const trim = new THREE.MeshLambertMaterial({ map: texture, color: 0xe6f7ee });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const add = (material: THREE.Material, x: number, y: number, z: number, w: number, h: number): void => {
      const mesh = new THREE.Mesh(box, material);
      mesh.position.set(x, y + h / 2, z);
      mesh.scale.set(w, h, w);
      mesh.castShadow = mesh.receiveShadow = true;
      this.drawn.add(mesh);
    };
    for (const [x, z, size, height] of this.definition.pillars) {
      add(trim, x, 0, z, size, 0.3);
      add(stone, x, 0.3, z, size * 0.78, height - 0.55);
      add(trim, x, height - 0.25, z, size * 0.94, 0.25);
      this.addBox(x, z, size, size);
    }
  }

  private addBuildings(): void {
    const stone = new THREE.MeshLambertMaterial({ map: configurePixelTexture(new THREE.CanvasTexture(paintMossyStone())), color: 0x8fb3a8 });
    for (const [x, z, width, depth] of this.definition.buildings) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, BUILDING_HEIGHT, depth), stone);
      mesh.position.set(x, BUILDING_HEIGHT / 2, z);
      this.drawn.add(mesh);
      this.addBox(x, z, width, depth);
    }
  }

  private addBox(x: number, z: number, width: number, depth: number): void {
    this.boxes.push({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });
  }
}

/** Số giả ngẫu nhiên 0..1 có seed cố định, để sân trông giống hệt nhau sau mỗi lần tải. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Một cụm rêu loang từ (x, y). Toạ độ cuộn theo `size` nên texture lặp không lộ đường nối. */
function paintMoss(ctx: CanvasRenderingContext2D, random: () => number, x: number, y: number, count: number, size: number): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = MOSS[Math.floor(random() * MOSS.length)];
    ctx.fillRect(((Math.round(x) % size) + size) % size, ((Math.round(y) % size) + size) % size, random() < 0.4 ? 2 : 1, 1);
    x += (random() - 0.5) * 4;
    y += (random() - 0.5) * 4;
  }
}

/** Nét khắc hồi văn (chữ hồi vuông xoắn vào trong), tính bằng pixel trong một viên gạch 32 px. */
const MEANDER: readonly (readonly [x: number, y: number, w: number, h: number])[] = [
  [6, 6, 20, 1], [25, 6, 1, 20], [6, 25, 20, 1], [6, 10, 1, 16],
  [6, 10, 16, 1], [21, 10, 1, 12], [10, 21, 12, 1], [10, 14, 1, 8], [10, 14, 8, 1], [17, 14, 1, 4], [13, 17, 5, 1],
];

/** 4 x 4 viên đá Đạo gia, mỗi viên 32 px: viên trơn, viên khắc hồi văn, viên khắc vân mây, rêu ở mạch. */
function paintFloor(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const size = 128;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const random = createRandom(7);
  const shades = ['#44645b', '#3f5e56', '#496a60', '#416159'];
  /** Nét khắc chìm: vệt sáng lệch xuống phải, nét tối đè lên. */
  const carve = (x: number, y: number, w: number, h: number): void => {
    ctx.fillStyle = CARVE_LIGHT;
    ctx.fillRect(x + 1, y + 1, w, h);
    ctx.fillStyle = CARVE_DARK;
    ctx.fillRect(x, y, w, h);
  };
  const curl = (x: number, y: number, radius: number, from: number, to: number): void => {
    for (let a = from; a <= to; a += 0.12) {
      const r = radius * (1 - ((a - from) / (to - from)) * 0.6);
      carve(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1);
    }
  };
  for (let i = 0; i < 16; i++) {
    const column = i % 4;
    const row = Math.floor(i / 4);
    const x = column * 32;
    const y = row * 32;
    ctx.fillStyle = shades[(i * 7 + row * 3) % 4];
    ctx.fillRect(x, y, 32, 32);
    for (let n = 0; n < 26; n++) {
      ctx.fillStyle = n % 2 ? '#38554d' : '#517267';
      ctx.fillRect(x + 2 + Math.floor(random() * 27), y + 2 + Math.floor(random() * 27), random() < 0.3 ? 2 : 1, 1);
    }
    ctx.fillStyle = '#64897c';
    ctx.fillRect(x, y, 31, 1);
    ctx.fillRect(x, y, 1, 31);
    ctx.fillStyle = '#1f3631';
    ctx.fillRect(x + 31, y, 1, 32);
    ctx.fillRect(x, y + 31, 32, 1);
    const kind = (column + row * 2) % 4;
    if (kind === 1) {
      for (const [cx, cy, w, h] of MEANDER) carve(x + cx, y + cy, w, h);
    } else if (kind === 3) {
      curl(x + 11, y + 17, 6, 0, Math.PI * 2.6);
      curl(x + 21, y + 14, 6, Math.PI * 0.6, Math.PI * 3.2);
      carve(x + 7, y + 24, 19, 1);
    }
  }
  // Rêu mọc dọc mạch vữa, thỉnh thoảng loang vào giữa viên đá.
  for (let i = 0; i < 40; i++) {
    const seam = Math.floor(random() * 4) * 32 - 1;
    const along = random() * size;
    paintMoss(ctx, random, i % 2 ? seam : along, i % 2 ? along : seam, 10 + Math.floor(random() * 26), size);
  }
  for (let i = 0; i < 6; i++) paintMoss(ctx, random, random() * size, random() * size, 22, size);
  return canvas;
}

/** Đất rừng tối ngoài sân, lác đác rêu và đá vụn. */
function paintGround(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const size = 96;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const random = createRandom(59);
  const shades = ['#1f3a31', '#2c4f42', '#335a49'];
  ctx.fillStyle = '#26453a';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = shades[i % 3];
    ctx.fillRect(Math.floor(random() * size), Math.floor(random() * size), 2, 1);
  }
  for (let i = 0; i < 7; i++) paintMoss(ctx, random, random() * size, random() * size, 26, size);
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(random() * (size - 3));
    const y = Math.floor(random() * (size - 2));
    ctx.fillStyle = '#1a302a';
    ctx.fillRect(x, y + 1, 3, 1);
    ctx.fillStyle = '#5d7f73';
    ctx.fillRect(x, y, 3, 1);
  }
  return canvas;
}

/** Trận đồ Bát Quái khắc trên phiến đá tròn giữa sân. */
function paintMedallion(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const size = 192;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const random = createRandom(23);
  ctx.fillStyle = '#4b6c62';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = i % 2 ? '#42615a' : '#55776c';
    ctx.fillRect(Math.floor(random() * size), Math.floor(random() * size), 2, 1);
  }
  const rings = (color: string): void => {
    ctx.fillStyle = ctx.strokeStyle = color;
    for (const [radius, width] of [[93, 4], [86, 1.5], [55, 2], [33, 2]]) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawTrigrams(ctx, 70, 30, 4);
  };
  ctx.save();
  ctx.translate(size / 2 + 1, size / 2 + 1);
  rings(CARVE_LIGHT);
  ctx.translate(-1, -1);
  rings(CARVE_DARK);
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#86aa9b';
  drawTaijiYang(ctx, 27);
  ctx.restore();
  for (let i = 0; i < 26; i++) {
    const angle = random() * Math.PI * 2;
    const radius = i % 3 ? 90 : 20 + random() * 60;
    paintMoss(ctx, random, size / 2 + Math.cos(angle) * radius, size / 2 + Math.sin(angle) * radius, 24, size);
  }
  return canvas;
}

/** Khối đá xây cho tường và cột: hai hàng gạch, rêu rủ từ mép trên và bám ở chân. */
function paintMossyStone(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const size = 32;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const random = createRandom(41);
  ctx.fillStyle = '#7d998e';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 ? '#6f8b81' : '#8ca89c';
    ctx.fillRect(Math.floor(random() * size), Math.floor(random() * size), 2, 1);
  }
  ctx.fillStyle = '#4d675e';
  ctx.fillRect(0, 15, size, 1);
  ctx.fillRect(0, 31, size, 1);
  ctx.fillRect(9, 0, 1, 15);
  ctx.fillRect(25, 16, 1, 15);
  for (let x = 0; x < size; x++) {
    const drip = 1 + Math.floor(random() * random() * 9);
    for (let y = 0; y < drip; y++) {
      ctx.fillStyle = MOSS[Math.floor(random() * MOSS.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < 4; i++) paintMoss(ctx, random, random() * size, 29, 12, size);
  return canvas;
}
