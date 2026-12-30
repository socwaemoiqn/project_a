/**
 * @file Hình và tiếng của những chiêu Tâm ma mượn của người chơi: dùng lại đúng lớp hình của chiêu, đặt ở chỗ Tâm ma đánh.
 * `mimicSpecials` gọi lúc ra đòn, `SandboxEngine` chạy như một `GameSystem`. Ở đây không tính trúng đòn, trừ đường kiếm khí bay.
 * Cỡ vùng và số của bản Tâm ma ở `MIMIC` trong src/data/tamMa.ts, số gốc ở spells.ts và swordStrike.ts.
 */
import * as THREE from 'three';
import { SPELLS, type SpellSound } from '../../data/spells';
import { SWORD_STRIKE } from '../../data/swordStrike';
import { MIMIC } from '../../data/tamMa';
import type { Projectile } from '../entities/Projectile';
import type { ArenaBuilder } from '../sandbox/ArenaBuilder';
import type { VFXManager } from '../sandbox/VFXManager';
import type { CombatSystem } from './CombatSystem';
import { DragonSystem } from './DragonSystem';
import type { FrameContext, GameSystem } from './GameSystem';
import { FireSnakeArt } from './spells/FireSnakeArt';
import { IceSpikeArt } from './spells/IceSpikeArt';
import { SealArt } from './spells/SealArt';
import { SoulSealArt } from './spells/SoulSealArt';
import { VineArt } from './spells/VineArt';
import { SwordStrikeSystem } from './SwordStrikeSystem';

export interface MimicContext {
  arena: ArenaBuilder;
  vfx: VFXManager;
  combat: CombatSystem;
  playSound(name: SpellSound | 'swordQi' | 'dragon'): void;
  shake(amount: number): void;
}

/** Hình còn lại chừng này giây sau nhịp cuối, đủ cho hình tan hết. */
const AFTERGLOW = 1.2;

/** Một chỗ diễn hình của một chiêu. */
interface Stage {
  readonly group: THREE.Group;
  readonly art: { update(dt: number): void; clear(): void };
  /** Hình còn hiện chừng này giây. 0 là đang nghỉ. */
  life: number;
}

export class MimicArts implements GameSystem {
  readonly group = new THREE.Group();
  readonly snake = new FireSnakeArt(SPELLS.fireSnake.reach, SPELLS.fireSnake.halfAngle, SPELLS.fireSnake.pulses);
  readonly ice = new IceSpikeArt(SPELLS.iceSpikes.radius * MIMIC.forms.eruption.scale, SPELLS.iceSpikes.pulses, SPELLS.iceSpikes.color);
  readonly vines = new VineArt(SPELLS.vines.radius * MIMIC.forms.snare.scale, AFTERGLOW);
  readonly seal = new SealArt(SPELLS.mountainSeal.radius * MIMIC.forms.drop.scale, SPELLS.mountainSeal.delay, AFTERGLOW, SPELLS.mountainSeal.color);
  readonly soul = new SoulSealArt(SPELLS.soulSeal.radius, SPELLS.soulSeal.pulses, SPELLS.soulSeal.blast.delay, SPELLS.soulSeal.blast.radius * MIMIC.forms.gather.scale);
  private readonly stages: ReadonlyMap<Stage['art'], Stage>;
  /** Kiếm khí của Tâm ma: cùng lớp với Nhất Kiếm Trảm, nhưng bay ra từ Tâm ma và chỉ đánh người chơi. */
  private readonly sword: SwordStrikeSystem;
  private readonly origin = new THREE.Vector3();
  private swordHit: (shot: Projectile) => void = () => {};
  /** Rồng của Tâm ma: cùng lớp với Giáng Long Chưởng, bay thẳng, chỉ đánh người chơi. */
  private readonly dragon: DragonSystem;
  private readonly dragonFrom = new THREE.Vector3();
  private dragonHit: (x: number, z: number, radius: number) => void = () => {};

  constructor(private readonly context: MimicContext) {
    this.group.name = 'mimicSpells';
    this.stages = new Map([this.snake, this.ice, this.vines, this.seal, this.soul].map((art) => {
      const stage: Stage = { group: new THREE.Group(), art, life: 0 };
      stage.group.add(art.object);
      stage.group.visible = false;
      this.group.add(stage.group);
      return [art, stage];
    }));
    const { arena, vfx, combat } = context;
    this.sword = new SwordStrikeSystem({ player: { position: this.origin }, arena, vfx, combat, hit: (shot) => this.swordHit(shot) });
    this.group.add(this.sword.group);
    this.dragon = new DragonSystem({
      player: { position: this.dragonFrom, isTeleporting: false }, arena, vfx,
      combat: {
        pierce: ({ position, radius }) => this.dragonHit(position.x, position.z, radius),
        blast: ({ x, z, radius }) => this.dragonHit(x, z, radius),
      },
      onDepart: () => {},
      onBlast: () => this.context.shake(0.3),
    });
    this.dragon.turns = 0;
    this.group.add(this.dragon.group);
  }

  /** Đẩy một con rồng từ (x, z) theo hướng ngắm. `hit` được gọi ở mỗi bước bay và lúc nổ, để bên gọi tự xét trúng. */
  palm(x: number, z: number, aimX: number, aimZ: number, hit: (atX: number, atZ: number, radius: number) => void): void {
    this.dragonFrom.set(x, 0, z);
    this.dragonHit = hit;
    this.dragon.launch(aimX, aimZ, 1);
    this.context.playSound('dragon');
    this.context.shake(0.25);
  }

  /** Bắt đầu diễn một hình ở (x, z), xoay theo hướng `angle`, trong `seconds` giây rồi còn thêm phần tan. */
  show(art: Stage['art'], x: number, z: number, angle: number, seconds: number): void {
    const stage = this.stages.get(art);
    if (!stage) return;
    art.clear();
    // Gai băng và trận hồn tự đặt chỗ theo toạ độ sân, các hình còn lại đặt theo nhóm.
    const isPlaced = art === this.ice;
    stage.group.position.set(isPlaced ? 0 : x, 0, isPlaced ? 0 : z);
    stage.group.rotation.y = -angle;
    stage.group.visible = true;
    stage.life = seconds + AFTERGLOW;
  }

  /** Cất ngay một hình đang diễn dở, khi đòn bị ngắt. */
  dismiss(art: Stage['art']): void {
    const stage = this.stages.get(art);
    if (stage) this.release(stage);
  }

  /** Chém một đường kiếm khí từ (x, z). `hit` được gọi ở mỗi bước bay, để bên gọi tự xét trúng. */
  slash(x: number, z: number, aimX: number, aimZ: number, hit: (shot: Projectile) => void): void {
    this.origin.set(x, 0, z);
    this.swordHit = hit;
    this.sword.launch(aimX, aimZ, 1);
    this.context.playSound('swordQi');
    this.context.shake(0.2);
  }

  /** Bề rộng nửa đường kiếm khí. */
  readonly slashRadius: number = SWORD_STRIKE.radius;

  cue(sound: SpellSound, shake: number): void {
    this.context.playSound(sound);
    this.context.shake(shake);
  }

  update(dt: number, frame: FrameContext): void {
    if (!frame.canFight) return;
    this.sword.update(dt, frame);
    this.dragon.update(dt, frame);
    for (const stage of this.stages.values()) {
      if (stage.life <= 0) continue;
      stage.life -= dt;
      if (stage.life <= 0) this.release(stage);
      else stage.art.update(dt);
    }
  }

  reset(): void {
    this.sword.reset();
    this.dragon.reset();
    for (const stage of this.stages.values()) this.release(stage);
  }

  private release(stage: Stage): void {
    stage.life = 0;
    stage.group.visible = false;
    stage.art.clear();
  }
}
