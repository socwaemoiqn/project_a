/**
 * @file Những người chơi mà quái và đòn của quái nhắm tới. Chơi một mình chỉ có một người; chơi chung là hai người theo
 * thứ tự chung của hai máy. `focus` là người mà đòn đang xử lý nhắm vào: các hệ thống phía quái đọc `player` qua nó.
 * `SandboxEngine` tạo; `SpawnSystem`, `CombatSystem`, `AttackSlot`, đạn và vũng độc dùng.
 */
import type { CharacterController } from '../character/CharacterController';

export class Party {
  focus: CharacterController;
  private readonly solo: readonly CharacterController[];

  constructor(
    /** Người chơi của máy này. */
    readonly home: CharacterController,
    private readonly shared: () => readonly CharacterController[] | null,
  ) {
    this.focus = home;
    this.solo = [home];
  }

  get members(): readonly CharacterController[] {
    return this.shared() ?? this.solo;
  }

  /** Đang chơi chung. */
  get isShared(): boolean {
    return this.shared() !== null;
  }

  /** Người còn đứng gần (x, z) nhất. Không còn ai đứng thì là người đầu danh sách. */
  nearest(x: number, z: number): CharacterController {
    const { members } = this;
    let target = members[0];
    let nearest = Infinity;
    for (const member of members) {
      if (member.isDead) continue;
      const distance = Math.hypot(member.position.x - x, member.position.z - z);
      if (distance < nearest) {
        nearest = distance;
        target = member;
      }
    }
    return target;
  }
}
