/**
 * @file Tên game trên màn hình bắt đầu, vẽ bằng những nhát kiếm SVG thay cho font chữ.
 * Mỗi chữ cái là một danh sách nhát kiếm (`Cut`). Dùng bởi `MenuScreens`.
 */

/** Một nhát kiếm: điểm đầu, điểm kéo cong, điểm cuối, và bề dày chỗ lớn nhất. Chữ hoa cao 100, trục y đi xuống. */
type Cut = readonly [x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, width: number];

interface Glyph {
  width: number;
  cuts: readonly Cut[];
}

/** Nhát thẳng. */
const cut = (x0: number, y0: number, x1: number, y1: number, width = 17): Cut =>
  [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, width];

/** Chỉ có những chữ cái mà tên game cần. Đổi `titleLines` trong `locale.ts` thì thêm chữ còn thiếu vào đây. */
const GLYPHS: Readonly<Record<string, Glyph>> = {
  A: { width: 84, cuts: [cut(46, -4, 0, 104, 15), cut(38, 0, 86, 102, 21), cut(14, 70, 68, 62, 11)] },
  D: { width: 76, cuts: [cut(14, 0, 8, 102, 19), [0, 8, 132, 20, 2, 100, 18]] },
  C: { width: 76, cuts: [[76, 16, 14, -22, 8, 60, 16], [7, 40, 8, 122, 80, 86, 19]] },
  E: { width: 64, cuts: [cut(12, 0, 8, 102, 19), cut(2, 10, 66, 1, 14), cut(8, 52, 54, 45, 12), cut(2, 98, 68, 90, 15)] },
  F: { width: 60, cuts: [cut(14, 0, 8, 106, 20), cut(2, 10, 66, 0, 15), cut(8, 54, 54, 46, 12)] },
  G: { width: 78, cuts: [[72, 14, -62, 20, 48, 100, 19], cut(38, 60, 80, 54, 12), cut(68, 52, 64, 106, 17)] },
  H: { width: 78, cuts: [cut(14, 0, 8, 104, 19), cut(70, -4, 68, 104, 19), cut(6, 56, 74, 46, 12)] },
  I: { width: 26, cuts: [cut(14, -2, 10, 104, 20)] },
  L: { width: 60, cuts: [cut(14, -2, 8, 102, 19), cut(0, 98, 64, 88, 16)] },
  M: { width: 104, cuts: [cut(18, 0, 4, 104, 15), cut(14, 0, 54, 78, 19), cut(92, -4, 48, 80, 13), cut(88, 0, 100, 104, 20)] },
  N: { width: 82, cuts: [cut(14, 0, 8, 104, 16), cut(10, 0, 76, 102, 20), cut(76, -6, 72, 100, 15)] },
  O: { width: 84, cuts: [[48, -2, -42, 48, 46, 102, 19], [36, 2, 132, 44, 34, 102, 18]] },
  R: { width: 72, cuts: [cut(14, 0, 8, 104, 19), [0, 8, 122, 8, 12, 58, 16], cut(26, 50, 78, 106, 19)] },
  T: { width: 74, cuts: [cut(0, 13, 78, 0, 16), cut(42, 4, 34, 106, 20)] },
  Y: { width: 74, cuts: [cut(0, 0, 38, 54, 19), cut(76, -6, 26, 106, 18)] },
};

/** Dấu tiếng Việt theo mã Unicode tổ hợp: mũ, móc của ơ, huyền, sắc, nặng. Toạ độ x tính từ giữa chữ. */
const MARKS: Readonly<Record<string, readonly Cut[]>> = {
  '\u0302': [cut(4, -38, -26, -12, 9), cut(-4, -38, 28, -13, 12)],
  '\u031b': [[30, 8, 60, 6, 50, -20, 12]],
  '\u0300': [cut(24, -62, 54, -34, 13)],
  '\u0301': [cut(26, -40, -8, -12, 13)],
  '\u0323': [cut(-5, 116, 9, 128, 17)],
};

const STEPS = 10;
const LETTER_GAP = 9;
const SPACE = 34;
/** Khoảng chừa trên chữ hoa cho dấu, và giữa hai dòng. */
const MARK_ROOM = 54;
const LINE_GAP = 14;
const BLOCK_WIDTH = 600;
/** Nét của tên game đậm hơn bề dày ghi trong bảng chữ, để đọc được từ xa. */
const WEIGHT = 1.22;

/** Bề dày theo chiều dài nhát chém: bập vào nhanh rồi thon dần thành mũi nhọn. */
const thickness = (t: number): number => (t < 0.14 ? 0.5 + (t / 0.14) * 0.5 : 1 - ((t - 0.14) / 0.86) ** 1.4 * 0.86);

function outline([x0, y0, cx, cy, x1, y1, width]: Cut, offsetX: number): string {
  const left: string[] = [];
  const right: string[] = [];
  for (let step = 0; step <= STEPS; step++) {
    const t = step / STEPS;
    const s = 1 - t;
    const x = s * s * x0 + 2 * s * t * cx + t * t * x1 + offsetX;
    const y = s * s * y0 + 2 * s * t * cy + t * t * y1;
    const dx = s * (cx - x0) + t * (x1 - cx);
    const dy = s * (cy - y0) + t * (y1 - cy);
    const half = (thickness(t) * width * WEIGHT) / 2 / Math.hypot(dx, dy);
    left.push(`${(x - dy * half).toFixed(1)} ${(y + dx * half).toFixed(1)}`);
    right.unshift(`${(x + dy * half).toFixed(1)} ${(y - dx * half).toFixed(1)}`);
  }
  return `M${[...left, ...right].join('L')}Z`;
}

function drawLine(text: string): { path: string; width: number } {
  let path = '';
  let x = 0;
  let last: Glyph | null = null;
  for (const char of text.normalize('NFD')) {
    const marks = MARKS[char];
    if (marks && last) {
      const middle = x - LETTER_GAP - last.width / 2;
      for (const mark of marks) path += outline(mark, middle);
      continue;
    }
    last = GLYPHS[char] ?? null;
    if (!last) {
      x += SPACE;
      continue;
    }
    for (const stroke of last.cuts) path += outline(stroke, x);
    x += last.width + LETTER_GAP;
  }
  return { path, width: x - LETTER_GAP };
}

/** Tên game vẽ bằng những nhát kiếm, thếp vàng. Mỗi dòng được phóng cho rộng bằng nhau, nên dòng ngắn thì chữ to hơn. */
export function TitleMark({ title, lines }: { title: string; lines: readonly string[] }) {
  let y = 0;
  const paths = lines.map((line) => {
    const { path, width } = drawLine(line);
    const scale = BLOCK_WIDTH / width;
    // Dòng không có dấu thì không cần chừa chỗ.
    y += (line.normalize('NFD') === line ? 8 : MARK_ROOM) * scale;
    const transform = `translate(0 ${y}) scale(${scale})`;
    y += 106 * scale + LINE_GAP;
    return <path key={line} d={path} transform={transform} />;
  });
  return (
    <h1 className="title-mark">
      <svg viewBox={`-8 0 ${BLOCK_WIDTH + 16} ${y - LINE_GAP}`} role="img" aria-label={title}>
        <linearGradient id="title-gold" gradientUnits="userSpaceOnUse" x2="0" y2="130">
          <stop stopColor="#fff6d2" />
          <stop offset="0.45" stopColor="#f0c763" />
          <stop offset="1" stopColor="#b9812b" />
        </linearGradient>
        {paths}
      </svg>
    </h1>
  );
}
