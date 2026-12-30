/**
 * @file Hình vẽ của bảng treo thưởng: đầu yêu thú (Diệt yêu), ấn sọ với hai kiếm bắt chéo (Trảm tinh anh), chiến kỳ cắm trên bệ đá
 * (Trấn một phương) và trận đồ bát quái làm nền chìm. `BountyDialog` dùng; màu lấy theo `currentColor`.
 */
import type { BountyId } from '../data/bounties';

const PATHS: Readonly<Record<BountyId, React.ReactNode>> = {
  hunt: (
    <>
      <path d="M8 5c0 9 4 14 10 15l-3 7C7 24 3 15 8 5Zm32 0c0 9-4 14-10 15l3 7c8-3 12-12 7-22Z" />
      <path fillRule="evenodd" d="M24 14c8 0 13 6 13 13 0 4-2 6-4 8l-2 7h-4l-1-4-2 5-2-5-1 4h-4l-2-7c-2-2-4-4-4-8 0-7 5-13 13-13Zm-9 11 7 3-1 4-5-1Zm18 0-7 3 1 4 5-1Z" />
    </>
  ),
  champions: (
    <>
      <path d="m4 4 9 3 24 24-4 4L9 11ZM44 4l-9 3-24 24 4 4 24-24Z" opacity="0.7" />
      <path d="m7 33 8 8-3 2-2-2-4 4-3-3 4-4-2-2Zm34 0-8 8 3 2 2-2 4 4 3-3-4-4 2-2Z" opacity="0.7" />
      <path fillRule="evenodd" d="M24 10c8 0 12 5 12 12 0 4-2 6-4 8v6H16v-6c-2-2-4-4-4-8 0-7 4-12 12-12Zm-6 10a3 3.500 0 1 0 0 8 3 3.500 0 0 0 0-8Zm12 0a3 3.500 0 1 0 0 8 3 3.500 0 0 0 0-8Zm-6 8-2 4h4Z" />
    </>
  ),
  victory: (
    <>
      <path d="M11 3h3v35h-3Zm-1-1 2.500-2L15 2l-2.500 3Z" />
      <path fillRule="evenodd" d="M14 7h27l-6 8 6 8H14Zm11 3-5 5 5 5 5-5Zm0 3 2 2-2 2-2-2Z" />
      <path d="M7 38h13l3 4H4Zm-4 5h21v3H3Z" />
      <path d="M31 30c4 2 9 1 13-2-1 6-7 10-13 8Z" opacity="0.6" />
    </>
  ),
};

export const BountyIcon = ({ id }: { id: BountyId }) => (
  <svg className="bounty-icon" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">{PATHS[id]}</svg>
);

/** Ba vạch của tám quẻ, 1 là vạch liền. */
const TRIGRAMS = [[1, 1, 1], [0, 1, 1], [1, 0, 1], [0, 0, 1], [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]];

export const BaguaSeal = () => (
  <svg className="bounty-bagua" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="96" strokeWidth="2" />
    <circle r="62" strokeWidth="1.500" />
    <path d="M0-62 54 31H-54ZM0 62-54-31H54Z" strokeWidth="1" />
    {TRIGRAMS.map((lines, side) => (
      <g key={side} transform={`rotate(${side * 45})`} strokeWidth="4">
        {lines.map((isWhole, row) => <path key={row} d={isWhole ? `M-14 ${-88 + row * 8}h28` : `M-14 ${-88 + row * 8}h11m6 0h11`} />)}
      </g>
    ))}
  </svg>
);
