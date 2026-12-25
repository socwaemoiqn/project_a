// So vết trận đấu: chơi vài kịch bản cố định với cùng một hạt giống ngẫu nhiên rồi băm mọi thứ xảy ra thành một con số.
// Dùng khi refactor, để chắc chắn lối chơi không lệch dù chỉ một chút.
//   npm run trace -- --save   ghi mốc của code hiện tại vào `.battle-trace.json` (chỉ nằm trên máy này)
//   npm run trace             chạy lại và so với mốc
// Đổi chỉ số, đổi thứ tự gọi `Math.random` hoặc thêm hiệu ứng đều làm lệch vết. Lúc đó lệch là đúng, chỉ cần ghi mốc mới.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { openBrowser } from './browser.mjs';

const FILE = new URL('../.battle-trace.json', import.meta.url);
const isSaving = process.argv.includes('--save');

/** Mỗi kịch bản chạy trong một trang riêng. Phần chuẩn bị và điều khiển nằm trong `play`, theo tên. */
const SCENARIOS = ['trial', 'boss', 'crowd', 'restart'];

/** Chạy trong trang. Lái game qua `tick` với đồng hồ giả, nên không phụ thuộc cách engine chia việc bên trong. */
function play(name) {
  const { engine } = window;
  const { bus, input, player, enemies, upgrades, vfx, numbers, audio } = engine;
  cancelAnimationFrame(engine.frame);
  window.requestAnimationFrame = () => 0;
  engine.renderer.render = () => {};

  let seed = 12345;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let hash = 2166136261;
  const number = new Float64Array(1);
  const bytes = new Uint8Array(number.buffer);
  const mix = (value) => {
    number[0] = value;
    for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
  };
  const mixText = (text) => { for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i)); };
  // Mọi hiệu ứng, số sát thương và âm thanh đều được băm theo đúng thứ tự gọi.
  let calls = 0;
  const watch = (target, methods) => {
    for (const method of methods) {
      const original = target[method];
      target[method] = function (...args) {
        calls++;
        mixText(method);
        for (const arg of args) {
          if (typeof arg === 'number') mix(arg);
          else if (typeof arg === 'string') mixText(arg);
        }
        return original.apply(this, args);
      };
    }
  };
  watch(vfx, ['slash', 'mistPuff', 'sparkBurst', 'shockwave', 'lotusPulse', 'mistRing', 'impact', 'flashLight', 'bolt',
    'lightningStrike', 'groundSlam', 'dragonBlast', 'baguaBlast', 'bossBlast', 'trail', 'guardImpact', 'skillRelease']);
  watch(numbers, ['spawn']);
  watch(audio, ['play', 'playMusic', 'setMusicDucked', 'stopChannel']);
  for (const event of ['state:change', 'hp:change', 'horde:change', 'progress:change', 'flow:change', 'boss:change', 'skill:title']) {
    bus.on(event, () => mixText(event));
  }

  let now = 0;
  engine.lastTime = engine.elapsed = 0;
  const outcomes = [];
  const setSkills = (level) => { for (const id of Object.keys(upgrades.skillLevels)) upgrades.skillLevels[id] = level; };
  const marks = [];
  /** @param each gọi trước mỗi bước, để điều khiển và ép tình huống */
  const run = (seconds, each) => {
    for (let i = 0; i < seconds * 60; i++) {
      each?.(i);
      const angle = i / 110;
      input.setVirtualMove(Math.cos(angle), Math.sin(angle));
      if (i % 20 === 0) input.press('attack');
      if (i % 300 === 0) input.press('slam');
      if (i % 420 === 0) input.press('dragon');
      if (i % 900 === 0) input.press('bagua');
      if (i % 200 === 0) input.press('dash');
      now += 1000 / 60;
      engine.tick(now);
      if (engine.run.isLevelingUp) bus.emit('cmd:upgrade', { index: i % 3 });
      if (engine.run.isLevelingUp) bus.emit('cmd:upgrade', { index: 0 });
      if (engine.run.isOpeningChest) bus.emit('cmd:chest-close', {});
      mix(player.position.x); mix(player.position.z); mix(player.currentHp);
      mix(engine.combat.kills); mix(upgrades.xp); mix(upgrades.level); mix(seed);
      for (const enemy of enemies.active) {
        for (const key of ['currentHp', 'facing', 'lift', 'roll', 'squash', 'flash', 'dissolve']) mix(enemy[key]);
        mix(enemy.position.x); mix(enemy.position.z);
      }
      if (i % 600 === 599) marks.push(hash >>> 0);
    }
  };
  /** Trúng đòn thật, đỡ theo nhịp, nhưng không chết. */
  const survive = (i) => {
    if (player.currentHp < 40) player.heal(1);
    input.setVirtualBlock(i % 240 > 180);
  };
  const start = () => bus.emit('cmd:start', { stage: 'trial' });

  start();
  // Trừ trận lên cấp tự nhiên, các trận khác mở sẵn kỹ năng đặc biệt để vết có đủ mọi chiêu.
  const unlock = () => { upgrades.currentLevel = upgrades.settledLevel = 5; };
  if (name !== 'trial') unlock();
  if (name === 'trial') run(130, survive);
  if (name === 'boss') {
    setSkills(3);
    run(8, survive);
    bus.emit('cmd:boss', {});
    run(70, survive);
    outcomes.push(engine.run.outcome);
  }
  if (name === 'crowd') {
    setSkills(6);
    run(40, (i) => {
      survive(i);
      if (i % 120 === 0) bus.emit('cmd:horde-burst', { count: 220 });
      if (i % 240 === 0) setSkills(1 + ((i / 240) % 6));
    });
  }
  if (name === 'restart') {
    for (const preset of ['phamNhan', 'spellCultivator']) {
      bus.emit('cmd:preset', { preset });
      unlock();
      run(12, survive);
      bus.emit('cmd:horde-burst', { count: 120 });
      // Không né, không hồi máu: chết thật rồi chơi lại.
      run(30);
      outcomes.push(engine.run.outcome);
      start();
      unlock();
      run(15);
    }
  }
  const { ledger } = engine.combat;
  for (const { source, amount } of ledger.report(1)) { mixText(source); mix(amount); }
  return { hash: hash >>> 0, calls, kills: engine.combat.kills, level: upgrades.level, outcomes, marks };
}

const { browser, address, close } = await openBrowser(['--mute-audio']);
const trace = async (name) => {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map((entry) => entry.name).find((entry) => entry.includes('SandboxEngine.ts'));
    const { SandboxEngine } = await import(url);
    // Giữ boss ba giai đoạn ở Luyện tập, để vết boss so được với mốc cũ.
    const { STAGES } = await import(performance.getEntriesByType('resource').map((entry) => entry.name).find((entry) => entry.includes('/data/stages.ts')));
    STAGES.trial.boss = 'cuu_u_yeu_vuong';
    const report = SandboxEngine.prototype.reportTelemetry;
    SandboxEngine.prototype.reportTelemetry = function (dt) {
      window.engine = this;
      return report.call(this, dt);
    };
  });
  // Lệnh bắt đầu chỉ vào ván ngay khi sân đã nạp xong.
  await page.waitForFunction(() => window.engine);
  await page.evaluate(() => {
    engine.intro.start = () => {}; // Cảnh boss chỉ để xem: trận đứng yên trong lúc đó, nên bỏ qua cho vết khỏi phụ thuộc vào nó.
    engine.loading.context.begin = () => {}; // Chỉ nạp sân, chưa vào ván.
    engine.bus.emit('cmd:start', { stage: 'trial' });
  });
  await page.waitForFunction(() => engine.loading.isWarm && engine.loading.isSharedDone && !engine.loading.pending);
  await page.evaluate(() => { engine.loading.context.begin = (stage) => engine.run.start(stage); });
  const result = await page.evaluate(play, name);
  await context.close();
  if (errors.length > 0) throw new Error(`${name}: ${errors.join('; ')}`);
  return [name, result];
};

try {
  const results = Object.fromEntries(await Promise.all(SCENARIOS.map(trace)));
  for (const [name, { hash, calls, kills, level, outcomes }] of Object.entries(results)) {
    console.log(`${name.padEnd(8)} ${String(hash).padStart(10)}  hiệu ứng ${calls}, diệt ${kills}, cấp ${level}${outcomes.length ? `, ${outcomes.join(', ')}` : ''}`);
  }
  if (isSaving) {
    writeFileSync(FILE, `${JSON.stringify(results, null, 1)}\n`);
    console.log('Đã ghi mốc mới.');
  } else if (!existsSync(FILE)) {
    console.error('Chưa có mốc. Chạy `npm run trace -- --save` trên code gốc trước.');
    process.exitCode = 1;
  } else {
    const baseline = JSON.parse(readFileSync(FILE, 'utf8'));
    for (const name of SCENARIOS) {
      if (results[name].hash === baseline[name]?.hash) continue;
      const at = results[name].marks.findIndex((mark, i) => mark !== baseline[name]?.marks[i]);
      console.error(`LỆCH: ${name}${at < 0 ? ', ở đoạn cuối' : `, trong khoảng giây ${at * 10} đến ${at * 10 + 10} của một chặng`}`);
      process.exitCode = 1;
    }
    if (!process.exitCode) console.log('Trùng khớp với mốc.');
  }
} finally {
  await close();
}
