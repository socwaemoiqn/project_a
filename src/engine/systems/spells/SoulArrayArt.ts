/**
 * @file Hình vẽ sẵn của Cửu U Trấn Hồn: trận đồ chữ phù và vũng mực trên sàn, chín hồn phan, xích và làn hồn kéo vào tâm,
 * các hồn thu được bay vào tâm (Thu Hồn) và hồn cầu lớn dần theo số hồn. Ảnh dựng bằng scripts/blender/soul_array.py.
 * `GatherBehavior` sở hữu; ảnh chưa tải xong thì nó dùng `SoulSealArt`. Nằm trong scene nên `SandboxEngine.dispose` tự giải phóng.
 */
import * as THREE from 'three';
import { configurePixelTexture, publicUrl } from '../../core/AssetRegistry';

/** Vòng ấn trong ảnh trận đồ, tính theo phần nửa cạnh ảnh. Trùng ARRAY_RING trong soul_array.py. */
const ARRAY_RING = 0.84;
/** Số khung của hồn phan, làn hồn và hồn cầu. */
const FRAMES = 8;
const FPS = 10;
const FOLDER = 'assets/effects/soul_seal/';
/** Hồn phan: cỡ trên sân (ảnh 64 x 112), chỗ chân cột trong ảnh, mọc lên và tan trong chừng này giây. */
const BANNER = { width: 1.6, height: 2.8, foot: 6 / 112, rise: 0.18, fade: 0.5 } as const;
const CHAIN = { width: 0.34, tile: 1.36, height: 0.3, reach: 0.2 } as const;
/** Làn hồn chạy dọc xích: số vòng mỗi giây. */
const STREAM = { speed: 1.5, width: 0.55, height: 0.82 } as const;
/** Hồn thu được: bay vào tâm trong chừng này giây, vồng lên chừng này. */
const HARVEST = { seconds: 0.32, arc: 1.4 } as const;
/** Hồn cầu ở tâm: cỡ lúc một hồn, lớn thêm mỗi hồn, và các hồn nhỏ quay quanh nó. */
const ORB = { base: 0.9, grow: 0.16, height: 1.5, orbit: 1.25, spin: 3.2 } as const;
/** Trận đồ và vũng mực tan trong chừng này giây sau cú nổ. */
const FLOOR_FADE = 0.9;
const UNLIT = -1;

interface Seal {
  readonly x: number;
  readonly z: number;
  age: number;
  isShown: boolean;
  readonly banner: THREE.Sprite;
  readonly chain: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly stream: THREE.Sprite;
  readonly ink: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
}

interface Soul {
  readonly sprite: THREE.Sprite;
  fromX: number;
  fromZ: number;
  age: number;
}

export class SoulArrayArt {
  readonly object = new THREE.Group();
  private readonly textures = {
    array: createTexture(), ink: createTexture(), banner: createTexture(FRAMES), chain: createTexture(), wisp: createTexture(FRAMES), orb: createTexture(FRAMES),
  };
  private readonly seals: readonly Seal[];
  private readonly souls: readonly Soul[];
  private readonly orbit: readonly THREE.Sprite[];
  private readonly array: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly orb: THREE.Sprite;
  private readonly bannerMaterial: THREE.SpriteMaterial;
  private readonly chainMaterial: THREE.MeshBasicMaterial;
  private readonly inkMaterial: THREE.MeshBasicMaterial;
  private time = 0;
  /** Số giây từ ấn đầu, và từ lúc nổ. */
  private opened = 0;
  private exploded = UNLIT;
  /** Số hồn đã bay tới tâm. */
  private gathered = 0;
  private harvested = 0;
  private loading = 0;
  private isLoading = false;

  constructor(radius: number, count: number) {
    const { textures } = this;
    this.bannerMaterial = new THREE.SpriteMaterial({ map: textures.banner, transparent: true, alphaTest: 0.05, toneMapped: false, fog: false });
    const wispMaterial = new THREE.SpriteMaterial({ map: textures.wisp, transparent: true, alphaTest: 0.05, depthWrite: false, toneMapped: false, fog: false });
    this.chainMaterial = flatMaterial(textures.chain);
    this.inkMaterial = flatMaterial(textures.ink);
    const size = (radius / ARRAY_RING) * 2;
    this.array = floorPlane(size, flatMaterial(textures.array), 0.05, -2);
    this.pool = floorPlane(1, this.inkMaterial, 0.035, -3);
    this.object.add(this.array, this.pool);
    this.seals = Array.from({ length: count }, (_, i): Seal => {
      // Ấn đầu ở phía xa camera, các ấn sau theo chiều kim đồng hồ, khớp với chữ trong ảnh trận đồ.
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const banner = new THREE.Sprite(this.bannerMaterial);
      banner.center.set(0.5, BANNER.foot);
      banner.position.set(x, 0, z);
      // Mặt phẳng từ 0 đến 1 theo x, nằm trên sàn, quay từ phan về tâm.
      const geometry = new THREE.PlaneGeometry(1, CHAIN.width).translate(0.5, 0, 0).rotateX(-Math.PI / 2);
      const chain = new THREE.Mesh(geometry, this.chainMaterial);
      chain.position.set(x, CHAIN.height, z);
      chain.rotation.y = Math.atan2(z, -x);
      chain.renderOrder = -1;
      const stream = new THREE.Sprite(wispMaterial);
      const ink = floorPlane(1, this.inkMaterial, 0.04, -3);
      ink.position.x = x;
      ink.position.z = z;
      ink.rotation.y = i * 2.4;
      this.object.add(banner, chain, stream, ink);
      return { x, z, age: UNLIT, isShown: true, banner, chain, stream, ink };
    });
    this.souls = Array.from({ length: count + 3 }, (): Soul => {
      const sprite = new THREE.Sprite(wispMaterial);
      this.object.add(sprite);
      return { sprite, fromX: 0, fromZ: 0, age: UNLIT };
    });
    this.orbit = this.souls.map(() => {
      const sprite = new THREE.Sprite(wispMaterial);
      this.object.add(sprite);
      return sprite;
    });
    this.orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures.orb, transparent: true, alphaTest: 0.05, depthWrite: false, toneMapped: false, fog: false }));
    this.orb.position.y = ORB.height;
    this.object.add(this.orb);
    this.clear();
  }

  /** Mọi ảnh đã tải xong. */
  get isReady(): boolean {
    return this.isLoading && this.loading === 0;
  }

  /** Tải ảnh, gọi nhiều lần vẫn chỉ tải một lần. */
  load(): void {
    if (this.isLoading) return;
    this.isLoading = true;
    const loader = new THREE.ImageLoader();
    for (const [name, texture] of Object.entries(this.textures)) {
      this.loading++;
      loader.loadAsync(publicUrl(`${FOLDER}soul-${name}.png`)).then(
        (image) => {
          texture.image = image;
          texture.needsUpdate = true;
          this.loading--;
        },
        () => console.warn(`SoulArrayArt: could not load "soul-${name}.png", keeping the shader effect`),
      );
    }
  }

  /** @param x,z tâm của chiêu, chỉ để biết phan nào nằm ngoài mép sân thì không vẽ */
  open(x: number, z: number, halfSize: number): void {
    for (const seal of this.seals) seal.isShown = Math.abs(x + seal.x) < halfSize && Math.abs(z + seal.z) < halfSize;
    this.object.visible = true;
  }

  light(index: number): void {
    this.seals[index].age = 0;
  }

  /** Một con quái chết trong trận: hồn của nó bay từ chỗ chết (tính từ tâm) vào tâm. */
  harvest(x: number, z: number): void {
    const soul = this.souls[this.harvested++ % this.souls.length];
    soul.fromX = x;
    soul.fromZ = z;
    soul.age = 0;
  }

  explode(): void {
    this.exploded = 0;
  }

  update(dt: number): void {
    if (!this.object.visible) return;
    this.time += dt;
    this.opened += dt;
    if (this.exploded !== UNLIT) this.exploded += dt;
    const isOpen = this.exploded === UNLIT;
    const fade = isOpen ? 0 : Math.min(1, this.exploded / BANNER.fade);
    const floorFade = isOpen ? 0 : Math.min(1, this.exploded / FLOOR_FADE);
    const frame = Math.floor(this.time * FPS) % FRAMES;
    this.textures.banner.offset.x = this.textures.wisp.offset.x = this.textures.orb.offset.x = frame / FRAMES;
    this.array.material.opacity = Math.min(1, this.opened / 0.2) * (1 - floorFade);
    this.inkMaterial.opacity = 0.82 * (1 - floorFade);
    this.bannerMaterial.opacity = 1 - fade;
    this.chainMaterial.opacity = 1 - fade;
    let lit = 0;
    for (let i = 0; i < this.seals.length; i++) this.updateSeal(this.seals[i], i, dt, fade) && lit++;
    this.pool.scale.setScalar(Math.max(0.001, 1 + lit * 0.55));
    this.updateSouls(dt, isOpen);
  }

  private updateSeal(seal: Seal, index: number, dt: number, fade: number): boolean {
    if (seal.age === UNLIT) return false;
    seal.age += dt;
    const rise = Math.min(1, seal.age / BANNER.rise);
    const grown = 1 - (1 - rise) ** 3;
    seal.ink.visible = true;
    seal.ink.scale.setScalar(0.3 + 2.5 * grown);
    const isShown = seal.isShown && fade < 1;
    seal.banner.visible = seal.chain.visible = isShown;
    seal.stream.visible = isShown && this.exploded === UNLIT;
    if (!isShown) return true;
    seal.banner.scale.set(BANNER.width, Math.max(0.001, BANNER.height * grown), 1);
    // Xích phóng từ phan vào tâm.
    const length = Math.hypot(seal.x, seal.z) * (1 - CHAIN.reach * 0.5) * Math.min(1, seal.age / (BANNER.rise * 1.6));
    seal.chain.scale.x = Math.max(0.001, length);
    const { uv } = seal.chain.geometry.attributes;
    uv.setX(1, length / CHAIN.tile);
    uv.setX(3, length / CHAIN.tile);
    uv.needsUpdate = true;
    const t = (seal.age * STREAM.speed + index * 0.37) % 1;
    const near = 1 - t * t;
    seal.stream.position.set(seal.x * near, 0.9 - 0.3 * t, seal.z * near);
    seal.stream.scale.set(STREAM.width * (1 - 0.5 * t), STREAM.height * (1 - 0.5 * t), 1);
    return true;
  }

  private updateSouls(dt: number, isOpen: boolean): void {
    for (const soul of this.souls) {
      if (soul.age === UNLIT) continue;
      soul.age += dt;
      const t = soul.age / HARVEST.seconds;
      if (t >= 1 || !isOpen) {
        soul.age = UNLIT;
        soul.sprite.visible = false;
        this.gathered++;
        continue;
      }
      const near = 1 - t * t;
      soul.sprite.visible = true;
      soul.sprite.position.set(soul.fromX * near, 0.6 + (ORB.height - 0.6) * t + Math.sin(t * Math.PI) * HARVEST.arc, soul.fromZ * near);
      soul.sprite.scale.set(STREAM.width * 1.5, STREAM.height * 1.5, 1);
    }
    const count = isOpen ? Math.min(this.gathered, this.orbit.length) : 0;
    this.orb.visible = count > 0;
    this.orb.scale.setScalar(ORB.base + ORB.grow * count);
    for (let i = 0; i < this.orbit.length; i++) {
      const sprite = this.orbit[i];
      sprite.visible = i < count;
      if (i >= count) continue;
      const angle = this.time * ORB.spin + (i / count) * Math.PI * 2;
      const reach = ORB.orbit + ORB.grow * count * 0.4;
      sprite.position.set(Math.cos(angle) * reach, ORB.height + Math.sin(angle * 2) * 0.18, Math.sin(angle) * reach);
      sprite.scale.set(STREAM.width, STREAM.height, 1);
    }
  }

  clear(): void {
    this.object.visible = false;
    this.opened = this.gathered = this.harvested = 0;
    this.exploded = UNLIT;
    for (const seal of this.seals) {
      seal.age = UNLIT;
      seal.banner.visible = seal.chain.visible = seal.stream.visible = seal.ink.visible = false;
    }
    for (const soul of this.souls) {
      soul.age = UNLIT;
      soul.sprite.visible = false;
    }
    for (const sprite of this.orbit) sprite.visible = false;
    this.orb.visible = false;
  }
}

/** @param frames ảnh là một hàng chừng này khung */
function createTexture(frames = 1): THREE.Texture {
  const texture = configurePixelTexture(new THREE.Texture());
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = 1 / frames;
  return texture;
}

function flatMaterial(map: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false });
}

/** Tấm vuông nằm trên sàn, vẽ trước các tấm trong suốt khác để vùng cảnh báo đè lên. */
function floorPlane(
  size: number, material: THREE.MeshBasicMaterial, height: number, order: number,
): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), material);
  mesh.position.y = height;
  mesh.renderOrder = order;
  return mesh;
}
