/**
 * @file Vẽ tranh nền của màn tu luyện Trúc Cơ (`public/assets/story/dao_dai/bg.webp`): biển khí trong đan điền, trăng, núi mờ và mặt nước.
 * Vẽ bằng SVG rồi chụp thành webp bằng Edge hoặc Chrome. Chín tầng đài do scripts/blender/dao_dai.py dựng. Chạy: node scripts/build-dao-dai-art.mjs
 */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const [W, H, HORIZON] = [1920, 1080, 790];
let seed = 11;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

const stars = Array.from({ length: 420 }, () => {
  const bright = random() ** 3;
  return `<circle cx="${random() * W}" cy="${random() * HORIZON * 0.85}" r="${0.5 + bright * 1.8}" fill="${random() < 0.2 ? '#ffe7a8' : '#d8fff4'}" opacity="${0.15 + bright * 0.8}"/>`;
}).join('');

/** Một dãy núi gãy khúc: đỉnh nhọn ở hai bên, thấp dần về giữa để chừa chỗ cho đạo đài. */
const ridge = (base, tall, color, opacity) => {
  const points = [];
  for (let x = -40; x <= W + 40; x += 34) {
    const side = Math.min(1, Math.abs(x - W * 0.42) / (W * 0.42));
    const peak = Math.abs(Math.sin(x * 0.0063 + base) * 0.6 + Math.sin(x * 0.0171 + base * 2) * 0.4);
    points.push(`${x},${base - tall * side ** 1.6 * (0.25 + peak) - random() * 16}`);
  }
  return `<polygon points="-40,${HORIZON} ${points.join(' ')} ${W + 40},${HORIZON}" fill="${color}" opacity="${opacity}"/>`;
};

/** Đảo đá lơ lửng: mặt phẳng, đáy nhọn, viền sáng mảnh. */
const isle = (x, y, s, opacity) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
  <path d="M-90,0 Q-40,-20 0,-12 T92,0 L60,18 40,52 22,40 4,104 -14,48 -38,62 -56,22Z" fill="#0b2a31"/>
  <path d="M-90,0 Q-40,-20 0,-12 T92,0" fill="none" stroke="#7fe0c8" stroke-width="2" opacity=".55"/>
  <path d="M-30,-14 v-34 l8,-12 8,12 v34 M14,-10 v-24 l6,-9 6,9 v24" fill="#0b2a31" stroke="#7fe0c8" stroke-opacity=".3"/></g>`;

const mist = (y, h, color, opacity, freq, s) => `<filter id="m${s}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="5" seed="${s}"/>
  <feColorMatrix values="0 0 0 0 ${color[0]}  0 0 0 0 ${color[1]}  0 0 0 0 ${color[2]}  0 0 0 2.6 -1.05"/></filter>
  <mask id="k${s}"><ellipse cx="${W / 2}" cy="${y}" rx="${W * 0.7}" ry="${h / 2}" fill="url(#soft)"/></mask>
  <rect width="${W}" height="${H}" filter="url(#m${s})" mask="url(#k${s})" opacity="${opacity}"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030912"/><stop offset=".45" stop-color="#0a2433"/><stop offset=".73" stop-color="#1c5a5a"/><stop offset="1" stop-color="#04131a"/></linearGradient>
<radialGradient id="soft"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#ffedb8" stop-opacity=".95"/><stop offset=".22" stop-color="#e9b85a" stop-opacity=".45"/><stop offset=".55" stop-color="#3f9d88" stop-opacity=".18"/><stop offset="1" stop-color="#3f9d88" stop-opacity="0"/></radialGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b5a59"/><stop offset=".25" stop-color="#0a2c34"/><stop offset="1" stop-color="#02090d"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="3"/></filter></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${mist(250, 620, [0.24, 0.72, 0.66], 0.42, '0.0028 0.0055', 4)}
${mist(330, 460, [0.55, 0.36, 0.72], 0.3, '0.004 0.008', 9)}
${stars}
<ellipse cx="${W * 0.36}" cy="300" rx="520" ry="520" fill="url(#halo)" opacity=".75"/>
<circle cx="${W * 0.36}" cy="300" r="176" fill="none" stroke="#f6dc94" stroke-width="2.5" opacity=".5"/>
<circle cx="${W * 0.36}" cy="300" r="212" fill="none" stroke="#f6dc94" stroke-width="1" stroke-dasharray="3 16" opacity=".45"/>
${ridge(730, 420, '#2b6a6c', 0.42)}
${mist(700, 260, [0.62, 0.92, 0.86], 0.5, '0.004 0.016', 21)}
${ridge(770, 330, '#123c45', 0.85)}
${isle(190, 330, 1.15, 0.95)}${isle(1180, 250, 0.8, 0.8)}${isle(1050, 520, 0.45, 0.65)}${isle(430, 180, 0.4, 0.55)}
${mist(770, 210, [0.55, 0.88, 0.82], 0.45, '0.005 0.02', 33)}
${ridge(800, 250, '#071d25', 1)}
<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#water)"/>
<g filter="url(#blur)">${Array.from({ length: 170 }, () => {
    const depth = random() ** 1.4;
    const y = HORIZON + 6 + depth * (H - HORIZON);
    const length = 20 + depth * 150 * random();
    const x = W * 0.38 + (random() - 0.5) * (260 + depth * 1500);
    return `<rect x="${x - length / 2}" y="${y}" width="${length}" height="${1.5 + depth * 2}" rx="2" fill="${random() < 0.35 ? '#f0cd70' : '#7fd8c4'}" opacity="${0.08 + random() * 0.3 * (1 - depth * 0.6)}"/>`;
  }).join('')}</g>
${mist(HORIZON + 14, 120, [0.7, 0.95, 0.9], 0.4, '0.006 0.04', 41)}
<radialGradient id="edge" cx="40%" cy="48%" r="75%"><stop offset=".55" stop-color="#02080c" stop-opacity="0"/><stop offset="1" stop-color="#02080c" stop-opacity=".82"/></radialGradient>
<rect width="${W}" height="${H}" fill="url(#edge)"/></svg>`;

let browser;
for (const channel of ['msedge', 'chrome']) {
  try { browser = await chromium.launch({ channel }); break; } catch { /* thử trình duyệt kế */ }
}
const page = await browser.newPage({ viewport: { width: W, height: H } });
const data = await page.evaluate(async ([source, width, height]) => {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas.toDataURL('image/webp', 0.9);
}, [svg, W, H]);
writeFileSync(new URL('../public/assets/story/dao_dai/bg.webp', import.meta.url), Buffer.from(data.split(',')[1], 'base64'));
await browser.close();
