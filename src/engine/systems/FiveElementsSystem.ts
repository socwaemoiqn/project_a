/**
 * @file Ngũ Hành Đại Trận: đủ năm hệ thì cứ một quãng lại bày trận năm cánh quanh người chơi, nổ lần lượt theo vòng tương sinh, mỗi cánh mang một hệ.
 * Cũng lo vòng năm màu dưới chân trong lúc đang kích hoạt. Số liệu ở fiveElements.ts, sát thương đi qua `CombatSystem.blast` với nguồn `nguHanh`.
 */
import * as THREE from 'three';
import { FIVE_BLASTS, FIVE_ELEMENT_COLORS, FIVE_ELEMENTS, FIVE_FORMATION, fiveInterval, fiveRank, hasFiveElements, type PhaseElement } from '../../data/fiveElements';
import { ELEMENT_OF } from '../../data/elements';
import { FIVE_ELEMENTS_RING } from '../../data/footRings';
import { SKILL_IDS, type SkillId } from '../../data/skills';
import type { StatId } from '../../data/stats';
import type { CharacterController } from '../character/CharacterController';
import { FootRing } from '../entities/FootRing';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import { FiveSealArt, petalOffset } from './FiveSealArt';
import type { FrameContext, GameSystem } from './GameSystem';

export interface FiveElementsContext {
  player: CharacterController;
  combat: CombatSystem;
  vfx: VFXManager;
  stats: Readonly<Record<StatId, number>>;
  /** Cấp hiện tại của từng kỹ năng thường. */
  levels: Readonly<Record<SkillId, number>>;
  /** Vừa đủ năm hệ. */
  onActivate(): void;
  /** Một cánh trận vừa nổ. */
  onPetal(element: PhaseElement): void;
}

export class FiveElementsSystem implements GameSystem {
  readonly object = new THREE.Group();
  private readonly seal = new FiveSealArt();
  private readonly ring = new FootRing(FIVE_ELEMENTS_RING);
  private active = false;
  /** Đã xin tải ảnh cú nổ. Ảnh đã tải thì giữ luôn, nên không đặt lại giữa các ván. */
  private isArtRequested = false;
  /** Còn chừng này giây tới trận kế. */
  private wait = 0;
  /** Độ dài quãng chờ đang chạy, cho vòng hồi trên HUD. */
  private span: number = FIVE_FORMATION.firstDelay;
  /** Cánh kế tiếp của trận đang nổ. Bằng số cánh là không có trận nào. */
  private petal: number = FIVE_ELEMENTS.length;
  private petalWait = 0;
  /** Tâm của trận đang nổ, chốt lúc bày. */
  private originX = 0;
  private originZ = 0;

  constructor(private readonly context: FiveElementsContext) {
    this.ring.hide();
    this.object.add(this.ring.mesh, this.seal.group);
  }

  get isActive(): boolean {
    return hasFiveElements(this.context.levels);
  }

  /** Giây còn lại tới trận kế, 0 khi chưa kích hoạt. */
  get cooldown(): number {
    return this.active ? Math.max(0, this.wait) : 0;
  }

  get cooldownRatio(): number {
    return Math.min(1, this.cooldown / this.span);
  }

  update(dt: number, { canFight }: FrameContext): void {
    const { player: { position }, onActivate } = this.context;
    if (canFight && !this.isArtRequested && this.isNearlyActive()) this.requestArt();
    const isActive = canFight && this.isActive;
    this.ring.mesh.position.x = position.x;
    this.ring.mesh.position.z = position.z;
    this.ring.update(dt, isActive);
    this.object.visible = true;
    this.seal.update(dt);
    if (!isActive) {
      this.active = false;
      this.petal = FIVE_ELEMENTS.length;
      this.seal.hide();
      return;
    }
    if (!this.active) {
      this.active = true;
      this.wait = this.span = FIVE_FORMATION.firstDelay;
      onActivate();
    }
    this.wait -= dt;
    if (this.wait <= 0) {
      this.span = fiveInterval(fiveRank(this.context.levels));
      this.wait += this.span;
      this.petal = 0;
      this.petalWait = 0;
      this.originX = position.x;
      this.originZ = position.z;
      this.seal.show(this.originX, this.originZ);
    }
    if (this.petal >= FIVE_ELEMENTS.length) return;
    this.petalWait -= dt;
    if (this.petalWait > 0) return;
    this.petalWait += FIVE_FORMATION.petalGap;
    this.burst(this.petal++);
  }

  reset(): void {
    this.active = false;
    this.wait = this.petalWait = 0;
    this.petal = FIVE_ELEMENTS.length;
    this.ring.hide();
    this.seal.hide();
  }

  dispose(): void {
    this.seal.dispose();
    this.ring.dispose();
  }

  /** Còn thiếu nhiều nhất một hệ. Gọi theo frame nên không tạo mảng. */
  private isNearlyActive(): boolean {
    const { levels } = this.context;
    let missing = 0;
    for (const element of FIVE_ELEMENTS) {
      let isFound = false;
      for (const id of SKILL_IDS) {
        if (levels[id] > 0 && ELEMENT_OF[id] === element) isFound = true;
      }
      if (!isFound) missing++;
    }
    return missing <= 1;
  }

  private requestArt(): void {
    this.isArtRequested = true;
    for (const element of FIVE_ELEMENTS) {
      const { blast, scar } = FIVE_BLASTS[element];
      this.context.vfx.sprites.request(blast);
      this.context.vfx.sprites.request(scar);
    }
  }

  private burst(index: number): void {
    const { combat, vfx, stats, levels, onPetal } = this.context;
    const element = FIVE_ELEMENTS[index];
    const color = FIVE_ELEMENT_COLORS[element];
    const { radius, damage, perLevel, knockback } = FIVE_FORMATION;
    const at = petalOffset(index);
    const x = this.originX + at.x;
    const z = this.originZ + at.z;
    const total = SKILL_IDS.reduce((sum, id) => sum + levels[id], 0);
    const art = FIVE_BLASTS[element];
    if (!vfx.elementBlast(art.blast, art.scar, x, z, radius)) {
      vfx.shockwave(x, z, radius, color);
      vfx.sparkBurst(x, 0.6, z, 0, 14, color);
    }
    vfx.flashLight(x, 1, z, color, 6);
    this.seal.light(index);
    onPetal(element);
    // Gây sát thương sau cùng, vì đòn này có thể hạ boss và kết thúc ván.
    combat.blast({ x, z, radius, damage: (damage + perLevel * total) * stats.damage, knockback, element }, color, 'nguHanh', 'special');
  }
}
