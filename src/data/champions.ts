/**
 * @file Tinh anh: quái sẵn có được phóng to, trâu hơn và có thêm đòn riêng, xuất hiện vài lần trong màn.
 * Số liệu ở champions.json, lịch xuất hiện ở `champions` trong stages.ts. `ChampionSystem` thả ra, `Enemy` dùng định nghĩa đã ghép ở đây.
 * `FINALE_BOOST` là phần mạnh thêm của riêng tinh anh cuối ở trận ngắn.
 */
import raw from './champions.json';
import { DAMAGE_ELEMENTS, type DamageElement } from './elements';
import { ENEMIES, MAX_ENEMY_RADIUS, SPECIAL, type EnemyDefinition, type EnemyId, type EnemySpecial } from './enemies';
import { listOf, loadData, object, oneOf, optional, positive } from '../schema/dataSchema';

/**
 * Tinh anh cuối (`Enemy.isFinale`) mạnh thêm so với cùng con đó ở giữa trận. `hp`, `damage` (chạm và đòn riêng), `cooldown`
 * (hồi mọi đòn riêng) và `speed` (đi lại) là hệ số nhân; `critResist` trừ vào tỉ lệ chí mạng của đòn đánh vào nó, `dodge` là
 * né tránh gốc cộng vào né của ải (chỉ số Chính xác trừ được).
 */
export const FINALE_BOOST = { hp: 1.25, damage: 1.1, cooldown: 0.9, speed: 1.05, critResist: 0.05, dodge: 0.05 } as const;

export type ChampionId = keyof typeof raw.champions;

/** Một bộ hình của quái: mỗi loại quái một bộ, và tinh anh có thể có bộ riêng. */
export type EnemyLook = EnemyId | ChampionId;

/** Một mục trong champions.json. Trường nào vắng thì lấy của con quái gốc. */
interface ChampionSource {
  /** Loại quái cho mượn các chỉ số không ghi ở đây, và cho mượn hình khi tinh anh chưa có hình riêng. */
  base: EnemyId;
  /** Hình và vùng va chạm to gấp mấy lần con gốc. */
  size: number;
  /** Máu lúc mở màn. Tăng theo màn bằng `RANK_GROWTH.champion`. */
  maxHp: number;
  elements?: readonly DamageElement[];
  moveSpeed?: number;
  contactDamage?: number;
  /** Nhịp chân. Con to bước dài hơn nên cần chậm lại, không thì chân trượt. */
  animationFps?: number;
  /** Các đòn thêm vào sau những đòn sẵn có của con gốc. */
  specials: readonly EnemySpecial[];
}

export interface ChampionDefinition {
  base: EnemyId;
  size: number;
  /** Định nghĩa quái đã ghép xong, dùng y như một mục trong `ENEMIES`. */
  enemy: EnemyDefinition;
}

const CHAMPION = object<ChampionSource>({
  base: oneOf(...(Object.keys(ENEMIES) as EnemyId[])), size: positive, maxHp: positive,
  elements: optional(listOf(oneOf(...DAMAGE_ELEMENTS))), moveSpeed: optional(positive), contactDamage: optional(positive), animationFps: optional(positive), specials: listOf(SPECIAL),
});

/** Tinh anh không khựng và không bị xô đi, vì kỹ năng thường đánh dày sẽ làm nó đứng im. */
function build({ base, size, maxHp, elements, moveSpeed, contactDamage, animationFps, specials }: ChampionSource): ChampionDefinition {
  const origin = ENEMIES[base];
  // To hơn mức này thì việc tìm trong lưới có thể bỏ sót nó.
  if (origin.radius * size > MAX_ENEMY_RADIUS) throw new Error(`Champion based on ${base} is wider than MAX_ENEMY_RADIUS`);
  return {
    base,
    size,
    enemy: {
      ...origin,
      maxHp,
      elements: elements ?? origin.elements,
      moveSpeed: moveSpeed ?? origin.moveSpeed,
      contactDamage: contactDamage ?? origin.contactDamage,
      animationFps: animationFps ?? origin.animationFps,
      radius: origin.radius * size,
      mass: origin.mass * 4,
      rank: 'champion',
      spawn: undefined,
      isSteadfast: true,
      knockbackResistance: 1,
      specials: [...(origin.specials ?? []), ...specials],
    },
  };
}

const sources = loadData('champions.json', raw, 1, 'champions', CHAMPION);

export const CHAMPION_IDS = Object.keys(sources) as ChampionId[];
export const CHAMPIONS = Object.fromEntries(CHAMPION_IDS.map((id) => [id, build(sources[id])])) as Readonly<Record<ChampionId, ChampionDefinition>>;
