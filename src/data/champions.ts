/**
 * @file Tinh anh: quái sẵn có được phóng to, trâu hơn và có thêm đòn riêng, xuất hiện vài lần trong màn.
 * Số liệu ở champions.json, lịch xuất hiện ở `champions` trong stages.ts. `ChampionSystem` thả ra, `Enemy` dùng định nghĩa đã ghép ở đây.
 */
import raw from './champions.json';
import { ENEMIES, MAX_ENEMY_RADIUS, SPECIAL, type EnemyDefinition, type EnemyId, type EnemySpecial } from './enemies';
import { listOf, loadData, object, oneOf, optional, positive } from '../schema/dataSchema';

export type ChampionId = keyof typeof raw.champions;

/** Một mục trong champions.json. Trường nào vắng thì lấy của con quái gốc. */
interface ChampionSource {
  /** Loại quái cho mượn hình và các chỉ số không ghi ở đây. */
  base: EnemyId;
  /** Hình và vùng va chạm to gấp mấy lần con gốc. */
  size: number;
  /** Máu lúc mở màn. Tăng theo màn bằng `RANK_GROWTH.champion`. */
  maxHp: number;
  moveSpeed?: number;
  contactDamage?: number;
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
  moveSpeed: optional(positive), contactDamage: optional(positive), specials: listOf(SPECIAL),
});

/** Tinh anh không khựng và không bị xô đi, vì kỹ năng thường đánh dày sẽ làm nó đứng im. */
function build({ base, size, maxHp, moveSpeed, contactDamage, specials }: ChampionSource): ChampionDefinition {
  const origin = ENEMIES[base];
  // To hơn mức này thì việc tìm trong lưới có thể bỏ sót nó.
  if (origin.radius * size > MAX_ENEMY_RADIUS) throw new Error(`Champion based on ${base} is wider than MAX_ENEMY_RADIUS`);
  return {
    base,
    size,
    enemy: {
      ...origin,
      maxHp,
      moveSpeed: moveSpeed ?? origin.moveSpeed,
      contactDamage: contactDamage ?? origin.contactDamage,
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
