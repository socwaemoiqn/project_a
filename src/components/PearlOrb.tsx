/**
 * @file Hình Thiên Nghịch Châu vẽ bằng SVG: viên châu lam trong vòng hoa văn vàng, có vệt xoáy ngược chiều kim đồng hồ.
 * Dùng ở bảng hỏi lúc ngã xuống (`PearlModal`) và dấu trên thanh chiến đấu (`BattleBar`). Kiểu `.pearl-orb` trong global.css.
 */
export function PearlOrb({ isSpent = false }: { isSpent?: boolean }) {
  return (
    <svg className="pearl-orb" viewBox="0 0 64 64" aria-hidden="true" data-spent={isSpent || undefined}>
      <circle className="pearl-ring" cx="32" cy="32" r="29" />
      <path className="pearl-studs" d="M32 0 35 3 32 6 29 3ZM64 32 61 35 58 32 61 29ZM32 64 29 61 32 58 35 61ZM0 32 3 29 6 32 3 35Z" />
      <circle className="pearl-body" cx="32" cy="32" r="19" />
      <path className="pearl-swirl" d="M44 28a13 13 0 1 0-2 12M44 28l1-8M44 28l-8 0" />
      <ellipse className="pearl-shine" cx="25" cy="24" rx="6" ry="3.5" transform="rotate(-35 25 24)" />
    </svg>
  );
}
