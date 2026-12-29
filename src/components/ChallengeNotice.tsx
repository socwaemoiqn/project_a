/**
 * @file Dòng báo những thử thách vừa đạt cùng phần thưởng. Dùng ở bảng tổng kết (`SummaryRewards`, trận Tâm ma) và bảng chúc mừng Trúc Cơ.
 */
import type { ChallengeId } from '../data/challenges';
import type { Strings } from '../data/locale';
import { describeReward } from './challengeText';

export function ChallengeNotice({ strings, challenges }: { strings: Strings; challenges: readonly ChallengeId[] }) {
  if (challenges.length === 0) return null;
  return (
    <ul className="challenge-earned">
      {challenges.map((id) => (
        <li key={id}><span>{strings.challenges.earned}</span> <b>{strings.challenges.names[id]}</b> · {describeReward(id, strings)}</li>
      ))}
    </ul>
  );
}
