/**
 * @file Thanh máu nhỏ trên đầu quái vừa trúng đòn, cả bầy vẽ bằng một `InstancedMesh`.
 * `EnemyRenderer` sở hữu và cập nhật mỗi frame. Thanh máu lớn của boss là phần UI, nằm ở `BossHUD`.
 */
import * as THREE from 'three';
import { ENEMY_HEALTH_BAR } from '../../data/enemies';
import type { Enemy } from './Enemy';

/** Khoảng hở giữa đỉnh đầu quái và thanh máu. */
const GAP = 0.12;
/** Bề dày viền, theo đơn vị world. */
const BORDER = 0.03;
const COLORS = { fill: 0xe8433c, empty: 0x1a0d0f, border: 0x05100f, eliteBorder: 0xc9a552 } as const;

/** Mỗi con một vec4: phần máu còn lại, độ mờ, bề rộng, bề cao. Bề cao âm là quái to hoặc tinh anh, viền vàng. */
const VERTEX = /* glsl */ `
  attribute vec4 aBar;
  varying vec4 vBar;
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vBar = aBar;
    vPlace = uv * vec2(aBar.z, abs(aBar.w));
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAGMENT = /* glsl */ `
  uniform vec3 uFill;
  uniform vec3 uEmpty;
  uniform vec3 uBorder;
  uniform vec3 uEliteBorder;
  varying vec4 vBar;
  varying vec2 vPlace;
  #include <fog_pars_fragment>
  void main() {
    vec2 size = vec2(vBar.z, abs(vBar.w));
    vec2 inset = min(vPlace, size - vPlace) - ${BORDER.toFixed(3)};
    float along = (vPlace.x - ${BORDER.toFixed(3)}) / (size.x - ${(BORDER * 2).toFixed(3)});
    vec3 color = mix(uEmpty, uFill, step(along, vBar.x));
    if (min(inset.x, inset.y) < 0.0) color = vBar.w < 0.0 ? uEliteBorder : uBorder;
    gl_FragColor = vec4(color, vBar.y);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/**
 * Thanh máu nhỏ trên đầu những con vừa trúng đòn, cả bầy vẽ bằng một `InstancedMesh`. `EnemyRenderer` sở hữu nó: mỗi frame
 * gọi `begin`, `add` cho từng con cần hiện, rồi `end`.
 */
export class EnemyHealthBars {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly bars: THREE.InstancedBufferAttribute;
  private count = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();

  constructor(capacity: number) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    this.bars = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aBar', this.bars);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uFill: { value: new THREE.Color(COLORS.fill) },
        uEmpty: { value: new THREE.Color(COLORS.empty) },
        uBorder: { value: new THREE.Color(COLORS.border) },
        uEliteBorder: { value: new THREE.Color(COLORS.eliteBorder) },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.name = 'enemyHealthBars';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  begin(): void {
    this.count = 0;
  }

  /** @param top độ cao của đỉnh hình quái so với bàn chân */
  add(enemy: Enemy, top: number, billboard: THREE.Quaternion): void {
    const { rank } = enemy.definition;
    const { width, height } = ENEMY_HEALTH_BAR[rank === 'boss' ? 'champion' : rank];
    // Dịch theo trục đứng của tấm phẳng, không phải trục y, vì hình quái ngả theo camera.
    this.up.set(0, 1, 0).applyQuaternion(billboard);
    this.position.set(enemy.position.x, enemy.lift, enemy.position.z).addScaledVector(this.up, top + GAP + height / 2);
    this.mesh.setMatrixAt(this.count, this.matrix.compose(this.position, billboard, this.scale.set(width, height, 1)));
    const opacity = enemy.championId ? 1 : Math.min(1, enemy.healthBarTime / ENEMY_HEALTH_BAR.fade);
    this.bars.setXYZW(this.count, enemy.currentHp / enemy.maxHp, opacity, width, rank === 'minion' ? height : -height);
    this.count++;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.bars.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
