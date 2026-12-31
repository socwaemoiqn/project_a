// Ghép bảng dáng của người trong thôn, quái và boss từ ảnh nền xanh lá 4 cột x 2 hàng, xuất ra webp.
//   npm run sprites:poses -- cha              raw_sprites/cha.png                                  ra public/assets/npcs/cha.webp
//   npm run sprites:poses -- yeu_lang_vuong   raw_sprites/yeu_lang_vuong_di.png và _ra_don.png     ra public/assets/enemies/yeu_lang_vuong.webp
//   npm run sprites:poses -- cuu_u_yeu_vuong  raw_sprites/cuu_u_yeu_vuong_di.png, _noi_gian_di.png và bảng 4x4 cũ .webp   ra public/assets/enemies/cuu_u_yeu_vuong.webp
//   npm run sprites:poses -- yeu_lang         raw_sprites/yeu_lang.png                             ra public/assets/enemies/yeu_lang.webp
//   npm run sprites:poses -- de_tu|khoi_loi  raw_sprites/<tên>.png                                  ra public/assets/enemies/<tên>.webp
//   npm run sprites:poses -- trieu_khoi       raw_sprites/trieu_khoi_goc.webp (bảng đi và ra đòn đã ghép) và _nhap_the.png ra public/assets/enemies/trieu_khoi.webp
//   npm run sprites:poses -- dang_le          raw_sprites/dang_le_di.png (4x3) và _ra_don.png      ra public/assets/enemies/dang_le.webp
//   npm run sprites:poses -- thon_hon_thu     raw_sprites/thon_hon_thu_di.png (4x3) và _ra_don.png ra public/assets/enemies/thon_hon_thu.webp
//   npm run sprites:poses -- huyet_lang_vuong raw_sprites/huyet_lang_vuong.png                     ra public/assets/enemies/huyet_lang_vuong.webp
//   npm run sprites:poses -- hon_no|tan_tu_cuop|…|huyet_lang (quái Chương 2) raw_sprites/<tên>.png   ra public/assets/enemies/<tên>.webp
// Bảng nào lấy ô nào, theo thứ tự nào, khai báo ở RECIPES. Thứ tự đó là số khung trong NPCS (src/data/story.ts) và ENEMY_SPRITES
// (src/data/enemySprites.ts), nên đổi thì sửa cả hai nơi. Prompt vẽ ảnh nằm trong .prompt/. Phần xử lý hình ở figure-art.mjs.
import { readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './browser.mjs';
import { installFigureArt } from './figure-art.mjs';

/** Lưới của ảnh gốc, cũng là số cột của bảng xuất ra, và cạnh một ô xuất ra tính bằng pixel (đổi cho từng con bằng `size`). */
const COLS = 4;
const ROWS = 2;
const CELL = 384;

/**
 * `ground` là khoảng từ mép dưới của ô tới bàn chân, `pivot` là tâm người, đều theo cạnh ô.
 * `center` là tâm người theo bề ngang ô của ảnh gốc, `scale` là bề ngang ô đó so với ô xuất ra. Ô đếm từ 1.
 * `grafts` ghép một phần của ô khác lên ô này, xem `graft` trong figure-art.mjs. Ô mượn luôn là ô gốc, chưa ghép.
 * `source` là đuôi file, số hàng và số ô của ảnh khi khác 4x2 nền xanh lá.
 * `breath` là nhịp thở uốn từ một hình, các số giống IDLE trong build-action-sheet.mjs.
 */
/**
 * Tám ô đi của Cửu U Yêu Vương. Chân trong ảnh đúng nhịp, nhưng tay thì chỉ đưa ra trước ở đúng một ô (ô 5 còn vẽ thừa một cánh tay),
 * nên thân trên được xếp lại cho tay vung qua lại đều. Bản nổi giận có ô 1 thiếu ngọn tóc đỏ, mượn nửa trái thân trên của ô 2.
 */
const cuuUWalk = (first) => [
  { cell: 1, grafts: first },
  { cell: 2 }, { cell: 3 },
  ...[[4, 8], [5, 4], [6, 7], [7, 3], [8, 2]].map(([cell, top]) => ({ cell, grafts: [{ cell: top, side: 'above', band: [0.6, 0.76] }] })),
];
const CUU_U_BREATH = { frames: 4, chest: 0.3, hem: 0.62, breath: 0.01, tail: { x: 0.3, length: 0.2, top: 0.08, bottom: 0.55, sway: [0.006, 0.008] } };

/** Bầy sói: sáu ô chạy, nhịp thở bốn khung, thu mình, vồ. Con thường hiện rất nhỏ, ô nhỏ thì nét đỡ lăn tăn. `tone` chỉnh màu lúc xuất (cú pháp `filter` của canvas), để con lông xám không chìm vào nền cỏ. */
const wolf = (file, size, tone) => ({
  target: `enemies/${file}.webp`, ground: 0.04, pivot: 0.5, size, tone,
  pictures: [{
    file, center: 0.481, scale: 1,
    frames: [
      ...[3, 4, 5, 6, 7, 8].map((cell) => ({ cell })),
      { cell: 3, breath: { frames: 4, chest: 0.35, hem: 0.8, breath: 0.014, tail: { x: 0.24, length: 0.2, top: 0.15, bottom: 0.5, sway: [0.01, 0.03] } } },
      { cell: 1 }, { cell: 2 },
    ],
  }],
});

/** Người đi bộ trên sàn (đệ tử, khôi lỗi, Triệu Khôi): khung thở lấy từ một dáng đứng. */
const HUMAN_BREATH = { frames: 4, chest: 0.35, hem: 0.66, breath: 0.01, tail: { x: 0.3, length: 0.15, top: 0.1, bottom: 0.5, sway: [0.005, 0.008] } };

/**
 * Một ảnh 8 ô: bốn bước đi, thu mình, đâm, vận chiêu, choáng. Ra bảng 12 khung: đi 0-3, thở 4-7, rồi bốn dáng còn lại.
 * `loose` cho kiếm lấn sang ô bên, `scale` thu người lại để mũi kiếm không ra khỏi ô xuất.
 */
const fighter = (file, size, scale) => ({
  target: `enemies/${file}.webp`, ground: 0.03, pivot: 0.5, size,
  pictures: [{ file, center: 0.5, scale, loose: true, frames: [...[1, 2, 3, 4].map((cell) => ({ cell })), { cell: 1, breath: HUMAN_BREATH }, ...[5, 6, 7, 8].map((cell) => ({ cell }))] }],
});

/** Con lơ lửng (hồn, rắn sương, đầu lâu lửa): bốn ô trôi dùng luôn làm nhịp đứng, không uốn thở. Cùng thứ tự khung với `fighter`. */
const drifter = (file, size, scale) => ({
  target: `enemies/${file}.webp`, ground: 0.03, pivot: 0.5, size,
  pictures: [{ file, center: 0.5, scale, loose: true, frames: [1, 2, 3, 4, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => ({ cell })) }],
});

/** Ô của bảng ra đòn Đằng Lệ có tâm người khác nhau, nên mỗi nhóm một mục. */
const dangLeAttack = (center, ...cells) => ({ file: 'dang_le_ra_don', center, scale: 0.85, loose: true, frames: cells.map((cell) => ({ cell })) });

/** Đằng Hoá Nguyên: tâm người lệch trái tâm ô vì có hồn phiên bên cạnh, nên mỗi nhóm ô một mục. */
const teng = (file, center, ...cells) => ({ file, center, scale: 0.84, loose: true, frames: cells.map((cell) => ({ cell })) });
const RECIPES = {
  // Lơ lửng 0-7, thở 8-11, rồi giơ tay 12, ấn chưởng 13, quét phiên 14, bắt quyết 15, gầm 16, ôm mặt 17, chỉ tay 18, cười 19.
  dang_hoa_nguyen: {
    target: 'enemies/dang_hoa_nguyen.webp', ground: 0.03, pivot: 0.5,
    pictures: [
      teng('dang_hoa_nguyen_dang', 0.47, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4),
      teng('dang_hoa_nguyen_dang', 0.45, 5), teng('dang_hoa_nguyen_dang', 0.51, 6, 7), teng('dang_hoa_nguyen_dang', 0.49, 8),
      teng('dang_hoa_nguyen_ra_don', 0.48, 6, 4, 7, 2),
    ],
  },
  // Đi 0-7, thở 8-11, rồi thu mình 12, lao 13, há miệng hút 14, nhả hồn 15, chúi đầu đào 16, gầm 17, choáng 18, vọt lên 19.
  // Ô 12 của bảng đi bị dấu mờ của công cụ vẽ đè lên chân, nên nhịp thở mượn lại ô 10.
  thon_hon_thu: {
    target: 'enemies/thon_hon_thu.webp', ground: 0.03, pivot: 0.5,
    pictures: [
      { file: 'thon_hon_thu_di', center: 0.5, scale: 0.94, loose: true, source: { rows: 3, count: 11 }, frames: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 10].map((cell) => ({ cell })) },
      { file: 'thon_hon_thu_ra_don', center: 0.5, scale: 0.94, loose: true, frames: [1, 2, 3, 4, 5, 6, 7, 8].map((cell) => ({ cell })) },
    ],
  },
  // Đi 0-7, thở 8-11, rồi vung roi ra sau 12, lướt 13, quất 14, bắt quyết 15, nuốt hồn 16, gầm 17, choáng 18, quỳ 19.
  dang_le: {
    target: 'enemies/dang_le.webp', ground: 0.03, pivot: 0.5,
    pictures: [
      { file: 'dang_le_di', center: 0.515, scale: 1, loose: true, source: { rows: 3 }, frames: Array.from({ length: 12 }, (_, i) => ({ cell: i + 1 })) },
      dangLeAttack(0.54, 1), dangLeAttack(0.6, 2), dangLeAttack(0.5, 3), dangLeAttack(0.45, 4), dangLeAttack(0.55, 5, 6), dangLeAttack(0.47, 7), dangLeAttack(0.49, 8),
    ],
  },
  de_tu: fighter('de_tu', 256, 0.72),
  khoi_loi: fighter('khoi_loi', 256, 0.9),
  // Đi 0-7, thở 8-11, rồi thu mình 12, đâm 13, gọi kiếm 14, chỉ kiếm 15, choáng 16, gầm 17, bỏ chạy 18.
  // Nhập thể: ngự kiếm 19, đạp kiếm đáp 20, xé phù 21, bùng yêu khí 22, đứng tụ khí 23, giơ tay gọi kiếm 24, bổ xuống 25, quỳ kiệt sức 26.
  // 19 khung đầu lấy nguyên từ bảng cũ (ảnh gốc của nó không còn), nên tỉ lệ 1 và không cắt lại.
  trieu_khoi: {
    target: 'enemies/trieu_khoi.webp', ground: 0.03, pivot: 0.5,
    pictures: [
      { file: 'trieu_khoi_goc', center: 0.5, scale: 1, loose: true, source: { type: 'webp', rows: 5, count: 19 }, frames: Array.from({ length: 19 }, (_, i) => ({ cell: i + 1 })) },
      { file: 'trieu_khoi_nhap_the', center: 0.5, scale: 0.78, loose: true, frames: [1, 2, 3, 4, 5, 6, 7, 8].map((cell) => ({ cell })) },
    ],
  },
  yeu_lang: wolf('yeu_lang', 256, 'brightness(0.78) contrast(1.3) saturate(1.7)'),
  // Quái con Chương 2, ảnh vẽ theo .prompt/create-quai-chuong2.md.
  hon_no: drifter('hon_no', 256, 0.8),
  tan_tu_cuop: fighter('tan_tu_cuop', 256, 0.8),
  gia_tuong: fighter('gia_tuong', 256, 0.8),
  phu_su: fighter('phu_su', 256, 0.8),
  no_thu: fighter('no_thu', 256, 0.8),
  thiet_khoi: fighter('thiet_khoi', 256, 0.8),
  chuong_thiem: fighter('chuong_thiem', 256, 0.8),
  vu_xa: drifter('vu_xa', 256, 0.8),
  oan_hoa: drifter('oan_hoa', 256, 0.8),
  cot_ma: fighter('cot_ma', 320, 0.8),
  huyet_lang: wolf('huyet_lang', 256),
  huyet_lang_vuong: wolf('huyet_lang_vuong', 384),
  cha: {
    target: 'npcs/cha.webp', ground: 0.024, pivot: 0.5,
    pictures: [{
      file: 'cha', center: 0.51, scale: 1.166,
      frames: [
        { cell: 8, breath: { frames: 8, chest: 0.3, hem: 0.7, breath: 0.006, tail: { x: 0.28, length: 0.08, top: 0.07, bottom: 0.17, sway: [0.004, 0.006] } } },
        { cell: 2 }, { cell: 3 }, { cell: 4 }, { cell: 5 }, { cell: 6 }, { cell: 7 },
      ],
    }],
  },
  cuu_u_yeu_vuong: {
    target: 'enemies/cuu_u_yeu_vuong.webp', ground: 0.018, pivot: 0.55,
    pictures: [
      { file: 'cuu_u_yeu_vuong_di', center: 0.538, scale: 1.003, frames: cuuUWalk() },
      { file: 'cuu_u_yeu_vuong_noi_gian_di', center: 0.538, scale: 1.003, frames: cuuUWalk([{ cell: 2, side: 'left', band: [0.61, 0.655] }, { cell: 1, side: 'below', band: [0.6, 0.76] }]) },
      {
        file: 'cuu_u_yeu_vuong', center: 0.55, scale: 1, source: { type: 'webp', rows: 4, count: 15 },
        frames: [{ cell: 1, breath: CUU_U_BREATH }, { cell: 9, breath: CUU_U_BREATH }, ...[5, 6, 7, 8, 13, 14, 15].map((cell) => ({ cell }))],
      },
    ],
  },
  yeu_lang_vuong: {
    target: 'enemies/yeu_lang_vuong.webp', ground: 0.04, pivot: 0.5,
    pictures: [
      // Ô 1 và 5 gần như trùng nhau và không nằm giữa hai bước nào, bỏ đi thì sáu ô còn lại là hai nửa bước đều nhau.
      { file: 'yeu_lang_vuong_di', center: 0.48, scale: 1, frames: [2, 3, 4, 6, 7, 8].map((cell) => ({ cell })) },
      {
        file: 'yeu_lang_vuong_ra_don', center: 0.48, scale: 1.02,
        frames: [
          { cell: 7, breath: { frames: 4, chest: 0.35, hem: 0.8, breath: 0.014, tail: { x: 0.24, length: 0.2, top: 0.4, bottom: 0.8, sway: [0.01, 0.03] } } },
          { cell: 1 }, { cell: 2 }, { cell: 3 }, { cell: 4 }, { cell: 5 }, { cell: 6 },
        ],
      },
    ],
  },
};

const name = process.argv[2];
const recipe = RECIPES[name];
if (!recipe) throw new Error(`Usage: npm run sprites:poses -- ${Object.keys(RECIPES).join('|')}`);

const pictures = await Promise.all(recipe.pictures.map(async (picture) => {
  const { type = 'png' } = picture.source ?? {};
  const bytes = await readFile(new URL(`../raw_sprites/${picture.file}.${type}`, import.meta.url));
  return { ...picture, image: `data:image/${type};base64,${bytes.toString('base64')}` };
}));
const { browser, close } = await openBrowser();
try {
  const page = await browser.newPage();
  await page.evaluate(installFigureArt);
  const { url, count, rows } = await page.evaluate(buildSheet, { ...recipe, pictures, cols: COLS, sourceRows: ROWS, cell: recipe.size ?? CELL });
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(new URL(`../public/assets/${recipe.target}`, import.meta.url), bytes);
  console.log(`Đã ghi ${recipe.target}: ${count} khung, ${COLS} cột x ${rows} hàng, ${Math.round(bytes.length / 1024)} KB`);
} finally {
  await close();
}

/** Chạy trong trình duyệt. Mọi ô của một ảnh chung tỉ lệ, tâm và mặt đất, nên người không trượt khi đổi khung. */
async function buildSheet({ pictures, ground, pivot, cols, sourceRows, cell, tone }) {
  const { load, createCanvas, cutFigures, cutLooseFigures, breathe, graft } = window.figureArt;
  const drawings = [];
  for (const { image, center, scale, frames, loose, source = {} } of pictures) {
    const figures = (loose ? cutLooseFigures : cutFigures)(await load(image), cols, source.rows ?? sourceRows, source.count);
    const bottom = Math.max(...figures.map(({ box }) => box.bottom));
    for (const { cell: number, breath, grafts = [] } of frames) {
      const figure = grafts.reduce((base, { cell: other, ...cut }) => graft(base, figures[other - 1], cut), figures[number - 1]);
      // Hình cắt kiểu `loose` có thêm lề hai bên, nên tỉ lệ và tâm tính theo bề ngang ô gốc.
      const { canvas, box, pad = 0, cellWidth = canvas.width } = figure;
      const ratio = (cell * scale) / cellWidth;
      const x = cell * pivot - (center * cellWidth + pad) * ratio;
      const y = cell * (1 - ground) - bottom * ratio;
      if (x + box.left * ratio < 1 || x + box.right * ratio > cell - 1 || y + box.top * ratio < 1) throw new Error(`Cell ${number} does not fit, lower the scale`);
      for (const drawing of breath ? breathe(figure, breath) : [canvas]) drawings.push({ drawing, x, y, w: canvas.width * ratio, h: canvas.height * ratio });
    }
  }
  const rows = Math.ceil(drawings.length / cols);
  const { canvas, ctx } = createCanvas(cols * cell, rows * cell);
  ctx.imageSmoothingQuality = 'high';
  if (tone) ctx.filter = tone;
  drawings.forEach(({ drawing, x, y, w, h }, index) => ctx.drawImage(drawing, (index % cols) * cell + x, Math.floor(index / cols) * cell + y, w, h));
  return { url: canvas.toDataURL('image/webp', 0.92), count: drawings.length, rows };
}
