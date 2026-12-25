/**
 * @file Camera bám theo nhân vật, góc máy của menu, sương mù, mặt trời đổ bóng và rung màn hình.
 * `SandboxEngine` cập nhật mỗi frame. Số liệu ở src/data/cameraConfig.ts, chỉnh trực tiếp bằng `CameraPanel`.
 */
import * as THREE from 'three';
import { BOSS_FLOW } from '../../data/stages';
import { CAMERA_RANGES, DEFAULT_CAMERA, DEFAULT_FOG_ENABLED, MENU_CAMERA, type CameraSettingKey, type CameraSettings } from '../../data/cameraConfig';

/** Sương bắt đầu và đặc hẳn cách điểm nhìn bao xa. Âm là phía gần camera hơn. Camera lùi hay tiến thì sương dời theo. */
const FOG_RANGE = { near: -6.6, far: 11.4 } as const;
/** Khi tắt, sương bị đẩy ra xa chừng này chứ không gỡ khỏi scene, để shader không phải compile lại. */
const FOG_OFF = 1e5;
/** Camera dịch ít hơn mức này thì coi như đứng yên. Nhỏ hơn nửa pixel ở khoảng cách mặc định. */
const MOVE_EPSILON = 0.002;

/** Camera bám theo nhân vật, cùng những thứ dời theo nó: sương mù, khung bóng đổ của mặt trời và rung màn hình. */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(DEFAULT_CAMERA.fov, 1, 0.5, 160);
  /** Màu của sương và nắng theo từng sân, do `SandboxEngine` đặt. */
  readonly fog = new THREE.Fog(0x000000);
  readonly sun = new THREE.DirectionalLight();
  /** Vị trí mặt trời so với điểm nhìn, theo từng sân. */
  readonly sunOffset = new THREE.Vector3(-5, 10, 5.5);
  isFogEnabled = DEFAULT_FOG_ENABLED;
  /** Hệ số rung người chơi chọn trong cài đặt, 0..1. */
  shakeScale = 1;
  /** Đang quay cận cảnh boss. */
  isCloseUp = false;

  private readonly current: CameraSettings = { ...DEFAULT_CAMERA };
  /** 1 là góc máy của menu, 0 là góc máy khi chơi. */
  private menuBlend = 1;
  /** 1 là đã tiến hẳn vào cận cảnh. */
  private closeUp = 0;
  private trauma = 0;
  private readonly focus = new THREE.Vector3();
  private readonly lastPosition = new THREE.Vector3();
  private hasMoved = false;

  constructor() {
    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.camera.left = shadow.camera.bottom = -16;
    shadow.camera.right = shadow.camera.top = 16;
    shadow.camera.near = 1;
    shadow.camera.far = 40;
    shadow.bias = -0.0004;
    shadow.normalBias = 0.02;
  }

  /** Đổi cỡ bản đồ bóng. Three.js tạo lại bản đồ ở lần vẽ tới. */
  setShadowSize(size: number): void {
    const { shadow } = this.sun;
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    shadow.map?.dispose();
    shadow.map = null;
  }

  /** Lần `update` gần nhất có làm khung hình dịch đi đủ để nhìn thấy không. */
  get isMoving(): boolean {
    return this.hasMoved;
  }

  get settings(): Readonly<CameraSettings> {
    return this.current;
  }

  /** Áp dụng các thông số được gửi, giới hạn trong khoảng cho phép. Thông số không gửi thì giữ nguyên. */
  configure(settings: Partial<CameraSettings>): void {
    for (const key of Object.keys(CAMERA_RANGES) as CameraSettingKey[]) {
      const value = settings[key];
      if (value === undefined || !Number.isFinite(value)) continue;
      this.current[key] = THREE.MathUtils.clamp(value, CAMERA_RANGES[key].min, CAMERA_RANGES[key].max);
    }
    this.camera.fov = this.current.fov;
    this.camera.updateProjectionMatrix();
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** @param amount 0..1. Cú rung yếu hơn cú đang diễn ra thì bị bỏ qua. */
  shake(amount: number): void {
    this.trauma = Math.min(1, Math.max(this.trauma, amount));
  }

  /**
   * @param dt thời gian thực
   * @param target điểm cần bám theo trên sàn
   * @param time đồng hồ thực, dùng làm pha của cú rung
   */
  update(dt: number, target: THREE.Vector3, isMenu: boolean, time: number): void {
    const { current, camera, focus } = this;
    const { lerp } = THREE.MathUtils;
    focus.lerp(target, 1 - Math.exp(-current.followSpeed * dt));
    this.menuBlend = lerp(this.menuBlend, isMenu ? 1 : 0, 1 - Math.exp(-MENU_CAMERA.blendSpeed * dt));
    this.closeUp = lerp(this.closeUp, this.isCloseUp ? 1 : 0, 1 - Math.exp(-current.followSpeed * dt));
    const { aspect } = camera;
    // Ở màn hình dọc, lùi camera ra để vẫn thấy hai bên đấu trường. Menu nằm bên dưới nên nhân vật được đẩy lên trên.
    const isPortrait = aspect < 1;
    const portraitScale = Math.max(1, Math.min(1.6, 1.15 / aspect));
    const distance = lerp(current.distance, MENU_CAMERA.distance, this.menuBlend) * portraitScale
      * (1 - BOSS_FLOW.introZoom * this.closeUp);
    const angle = THREE.MathUtils.degToRad(lerp(current.pitch, MENU_CAMERA.pitch, this.menuBlend));
    const lookHeight = lerp(
      current.lookHeight, isPortrait ? MENU_CAMERA.portraitLookHeight : MENU_CAMERA.lookHeight, this.menuBlend,
    );
    const focusX = focus.x + (isPortrait ? 0 : MENU_CAMERA.side * this.menuBlend);
    const focusZ = focus.z + BOSS_FLOW.introDrop * this.closeUp;
    camera.position.set(focusX, lookHeight + Math.sin(angle) * distance, focusZ + Math.cos(angle) * distance);
    camera.lookAt(focusX, lookHeight, focusZ);
    // Dời sương theo camera, nếu không thì lùi ra xa là cả nhân vật chìm trong sương.
    const fogStart = this.isFogEnabled ? distance : FOG_OFF;
    this.fog.near = fogStart + FOG_RANGE.near;
    this.fog.far = fogStart + FOG_RANGE.far;

    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    if (this.trauma > 0) {
      const strength = this.trauma * this.trauma * this.shakeScale;
      const t = time * 60;
      camera.position.x += Math.sin(t * 1.1) * 0.22 * strength;
      camera.position.y += Math.sin(t * 1.37 + 1) * 0.22 * strength;
      camera.rotateZ(Math.sin(t * 0.93 + 2) * 0.02 * strength);
    }

    this.hasMoved = camera.position.distanceToSquared(this.lastPosition) > MOVE_EPSILON ** 2;
    // Đang đứng yên thì giữ mốc cũ, để trôi rất chậm vẫn được cộng dồn và vẽ lại.
    if (this.hasMoved) this.lastPosition.copy(camera.position);

    // Dời khung bóng đổ theo bước nguyên để mép bóng không bị rung khi di chuyển.
    this.sun.target.position.set(Math.round(focus.x), 0, Math.round(focus.z));
    this.sun.position.copy(this.sunOffset).add(this.sun.target.position);
  }
}
