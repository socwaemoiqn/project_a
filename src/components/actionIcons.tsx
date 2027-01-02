/**
 * @file Icon (ảnh vẽ) của đòn đánh, đỡ, lướt, chiêu Q và các kỹ năng đặc biệt.
 * Dùng chung cho `BattleBar`, `ActionPad`, `LevelUpModal`, `LoadoutDialog`, `StageRoute` và `StatsDialog`. Icon của kỹ năng thường và tu vi nằm ở upgradeIcons.tsx.
 */
import type { PresetId } from '../data/characterConfig';
import { Q_ICONS } from '../data/icons';
import { SKIN_Q } from '../data/skinSkills';
import type { SpecialSkillId } from '../data/skills';
import { ArtIcon } from './ArtIcon';
import { useIsEvolved } from './evolvedIcons';

type ActionIconId = 'attack' | 'block' | 'dash' | SpecialSkillId | (typeof Q_ICONS)[keyof typeof Q_ICONS][number];

/** Hình ô chiêu Q theo skin đang mặc. */
export const qIcon = (preset: PresetId, isFive = false): ActionIconId => Q_ICONS[SKIN_Q[preset]][isFive ? 1 : 0];

/** Chiêu đã tiến hóa bằng Mảnh công pháp thì dùng ảnh `_evolved`. */
export const ActionIcon = ({ id }: { id: ActionIconId }) => <ArtIcon name={useIsEvolved(id) ? `${id}_evolved` : id} />;
