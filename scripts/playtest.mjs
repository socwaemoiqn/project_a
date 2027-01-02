// Bài chơi thử tự động: mở game trong trình duyệt có sẵn trên máy và đi qua các tình huống chính. Chạy bằng `npm run playtest`.
// Thêm một phần tên để chỉ chạy các bài khớp, ví dụ `npm run playtest -- lưu`. Đọc thẳng trường private của SandboxEngine,
// nên đổi tên trường trong engine thì phải sửa ở đây.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { openBrowser } from './browser.mjs';

/** Số bài chạy cùng lúc. Mỗi bài có bộ nhớ trình duyệt riêng nên không ảnh hưởng nhau. */
// Bài chơi thử không đụng máy chủ thật: bỏ khoá trong .env.local, nên game chạy chế độ khách với đủ bảng ô lưu.
process.env.VITE_SUPABASE_URL = '';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = '';

const WORKERS = 3;
const VIEWPORT = { width: 960, height: 540 };
const PREFIX = 'tram-yeu.';
/** Mã của màn Luyện tập trong `STAGES`, và thời lượng tính bằng giây. */
const STAGE = 'trial';
const STAGE_SECONDS = 300;

const filter = process.argv[2]?.toLowerCase() ?? '';
const tests = [];
const test = (name, run) => tests.push({ name, run });

/** Mở game và lấy engine ra `window.engine`. Class được vá trước khi trang tạo engine, bằng đúng module mà trang dùng. */
async function openGame(page) {
  await page.goto(page.url() === 'about:blank' ? address : page.url());
  await page.evaluate(async () => {
    const find = (name) => performance.getEntriesByType('resource').map((entry) => entry.name).find((url) => url.includes(name));
    while (!find('SandboxEngine.ts') || !find('Enemy.ts')) await new Promise((resolve) => setTimeout(resolve, 20));
    const { SandboxEngine } = await import(find('SandboxEngine.ts'));
    const { Enemy } = await import(find('/Enemy.ts'));
    // Ô lưu được mã hoá, nên các bài đọc và ghi thẳng `localStorage` đi qua hai hàm này.
    const cipher = await import(find('SandboxEngine.ts').replace('/sandbox/SandboxEngine.ts', '/core/saveCipher.ts'));
    window.storedJson = (key) => {
      const text = localStorage.getItem(key);
      return text === null ? null : JSON.parse(cipher.openText(text) ?? text);
    };
    /** Đặt một ô như bản game cũ ghi: JSON thường và chưa có bản sao. */
    window.writeLegacy = (key, text) => {
      localStorage.removeItem(`${key}.good`);
      localStorage.setItem(key, text);
    };
    // Luyện tập dùng boss nhỏ, còn các bài ở đây cần boss đủ ba giai đoạn.
    const { STAGES } = await import(find('/data/stages.ts'));
    window.trialBoss = STAGES.trial.boss;
    STAGES.trial.boss = 'cuu_u_yeu_vuong';
    // Và cần nó cho kỷ lục, mốc như ải thật. Bài về luật của Luyện tập tự bật lại.
    STAGES.trial.isPractice = undefined;
    window.STAGES = STAGES;
    window.SKILL_UNLOCKS = (await import(find('/data/unlocks.ts'))).SKILL_UNLOCKS;
    window.DASH = (await import(find('/data/characterConfig.ts'))).DASH;
    window.AFFLICTION_RESIST = (await import(find('/data/afflictions.ts'))).AFFLICTION_RESIST;
    const report = SandboxEngine.prototype.reportTelemetry;
    SandboxEngine.prototype.reportTelemetry = function (dt) {
      window.engine = this;
      return report.call(this, dt);
    };
    // Đếm riêng lượng máu quái đã mất, để so với bảng sát thương.
    window.hpLost = 0;
    const receive = Enemy.prototype.receiveHit;
    Enemy.prototype.receiveHit = function (hit) {
      const before = this.currentHp;
      const isHit = receive.call(this, hit);
      if (window.engine?.run.isRunning) window.hpLost += before - this.currentHp;
      return isHit;
    };
    /** Chạy nhanh game chừng này giây mà không vẽ, rồi trả lại vòng lặp. Lên cấp thì chọn thẻ đầu tiên. */
    window.drive = (seconds) => {
      const { engine } = window;
      cancelAnimationFrame(engine.frame);
      for (let step = 0; step < seconds * 60 && !engine.run.outcome; step++) {
        while (engine.run.phase === 'PLAYING' && engine.upgrades.hasPending) {
          if (!engine.run.isLevelingUp) engine.run.offerUpgrades();
          if (engine.run.isLevelingUp) engine.bus.emit('cmd:upgrade', { index: 0 });
        }
        // Rương mở và đóng ngay, vì ở đây không có ai bấm.
        engine.run.offerPending();
        engine.run.closeChest();
        engine.simulate(1 / 60);
      }
      engine.intro.reset(); // `simulate` đã chạy qua cảnh boss xuất hiện.
      engine.lastTime = performance.now();
      engine.frame = requestAnimationFrame(engine.tick);
    };
  });
  await page.waitForFunction(() => window.engine);
  // Bảng Cơ Duyên dừng game theo thời gian của màn, nên chỉ bài về nó mới bật.
  await page.evaluate(() => { engine.boons.isEnabled = false; engine.encounters.isEnabled = false; engine.run.isPearlEnabled = false; engine.run.isAnomalyEnabled = false; });
  // Menu đã vẽ trước lúc vá, nên cho nó vẽ lại theo luật vừa đổi.
  await page.evaluate(() => { engine.run.emitSave(); });
}

/** Vào màn này rồi đợi sân nạp xong. */
const startStage = async (page, stage) => {
  await page.evaluate((id) => engine.bus.emit('cmd:start', { stage: id }), stage);
  await page.waitForFunction((id) => engine.run.phase === 'PLAYING' && engine.run.stage === id, stage);
  await page.waitForSelector('.battle-hud', { state: 'attached' });
};
/** Ô lưu đã nhặt Thiên Nghịch Châu và đã nghe Tư Đồ Nam ra mắt, nên viên châu có trong sân. */
const givePearl = (page) => page.evaluate(() => {
  for (const flag of ['film_thien_chau', 'situ_awaken']) engine.saves.addStory(engine.saves.activeSlot, flag);
  engine.run.openSlot();
});
/** Phần lớn các bài chạy ở Luyện tập, vì nó ngắn và có đủ loại quái. */
const start = (page) => startStage(page, STAGE);
/** Người mới chưa có nút Chọn Ải ở menu, nên ghi là đã xem phim mở đầu. */
const showStages = async (page) => {
  if (await page.locator('.stage-button').count()) return;
  await page.evaluate(() => { engine.saves.addStory(engine.saves.activeSlot, 'prologue'); engine.run.openSlot(); });
  await page.waitForSelector('.stage-button');
};
/** Bảng mở ra ở toàn cảnh, Enter vào chương của ải đang chọn. */
const openStages = async (page) => {
  await showStages(page);
  await page.click('.stage-button');
  await page.waitForSelector('.stage-body[data-world]');
  await page.keyboard.press('Enter');
};
/** Mở bảng bộ kỹ năng của ải đang được gợi ý trong bảng Chọn Ải. */
const openLoadout = async (page) => {
  await openStages(page);
  await page.click('.stage-skills');
};
const closeDialogs = async (page) => {
  while (await page.locator('dialog[open]').count()) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
  }
};
/** Vào ải đang được gợi ý bằng nút của bảng Chọn Ải. */
const pressStart = async (page) => {
  await openStages(page);
  await page.click('.stage-enter');
  await page.waitForFunction(() => window.engine.run.phase === 'PLAYING');
};
/** Mở bảng Chọn Ải rồi bấm vào một vùng, và một ải trong vùng đó nếu có. */
const chooseStage = async (page, region, stage) => {
  await openStages(page);
  await page.click(`[data-region="${region}"]`); // Đang ở chương rồi, nên đây là nút ở dải đáy.
  if (stage) await page.click(`[data-stage="${stage}"]`);
};
/** Lên thẳng cấp mở đủ kỹ năng đặc biệt, không qua chọn thẻ. */
const unlockSpecials = (page) => page.evaluate(() => {
  engine.upgrades.currentLevel = engine.upgrades.settledLevel = 5;
  engine.run.emitProgress();
});
/** Học sẵn Ngự Kiếm Thuật, vì vào ván chưa có kỹ năng thường nào. */
const learnSword = (page) => page.evaluate(() => {
  engine.upgrades.skillLevels.ngu_kiem = 1;
  engine.run.emitProgress();
});
const look = (page, pick) => page.evaluate(pick);
const saved = (page, key) => page.evaluate((name) => window.storedJson(name), PREFIX + key);

/** Thua thật, không dùng công cụ Debug. */
const lose = async (page) => {
  await page.evaluate(() => {
    const { combat, player } = window.engine;
    for (let i = 0; i < 50 && !player.isDead; i++) {
      player.invulnerable = 0;
      combat.hitPlayer({ damage: 1000, knockback: 0, directionX: 1, directionZ: 0 });
    }
  });
  await page.waitForSelector('.summary');
};
/** Gọi boss thẳng qua engine, nên ván vẫn được tính kỷ lục, rồi hạ boss bằng ba đòn chém, vì hai đòn đầu dừng ở hai mốc nổi giận. */
const win = async (page) => {
  await page.evaluate(() => {
    const { engine } = window;
    engine.spawner.startBossPhase();
    engine.player.invulnerable = 1e6;
    window.drive(6);
    const slay = () => engine.combat.hurt(engine.boss.current, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    slay();
    window.drive(1.5);
    slay();
    window.drive(1.5);
    slay();
  });
  await page.waitForSelector('.summary');
};

/** Cho cảnh độ kiếp chạy hết mà không vẽ, vì máy vẽ chậm thì cảnh kéo dài hơn thời gian đợi. */
const playRite = (page) => page.evaluate(() => {
  cancelAnimationFrame(engine.frame);
  for (let step = 0; step < 600 && engine.rite.isActive; step++) engine.simulateVillage(1 / 60);
  engine.lastTime = performance.now();
  engine.frame = requestAnimationFrame(engine.tick);
});

/** Đủ cảnh giới, tới đài bế quan, độ kiếp và đợi vào trận Tâm ma. */
const enterDuel = async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.cultivation = 26; draft.perksSeen = ['reroll', 'startCard', 'magnet']; } });
    engine.run.emitSave();
    engine.player.position.set(-21.5, 0, 0.4);
  });
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Độ kiếp', exact: true }).click();
  await playRite(page);
  await page.waitForSelector('.duel-bar', { timeout: 30000 });
};

test('độ kiếp: chưa đủ tầng thì không được, đủ tầng thì sét rồi vào trận, lần sau bỏ qua được, thắng thì lưu phẩm cao nhất', async (page) => {
  await enterVillage(page);
  await page.evaluate(() => engine.player.position.set(-21.5, 0, 0.4));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  assert.equal(await page.getByRole('button', { name: 'Chưa đủ cảnh giới' }).isDisabled(), true);
  await page.evaluate(() => engine.bus.emit('cmd:tribulation', {}));
  assert.equal(await page.evaluate(() => engine.rite.isActive), false);
  await page.keyboard.press('Escape');
  await enterDuel(page);
  const win = () => page.evaluate(() => {
    window.drive(8);
    const boss = engine.boss.current;
    engine.player.isImmortal = false;
    for (let i = 0; i < 20 && !engine.run.outcome; i++) {
      engine.combat.hurt(boss, { damage: boss.maxHp, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
      window.drive(1.4); // Vừa đủ qua tiếng gầm, để bóng đen không kịp đánh thêm.
    }
    cancelAnimationFrame(engine.frame);
    engine.run.advanceEnding(10);
    engine.frame = requestAnimationFrame(engine.tick);
  });
  await win();
  await page.waitForSelector('.summary');
  assert.equal(await page.evaluate(() => engine.saves.loadSlot(0).tamMa), 'thien');
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Về thôn' }).click();
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  await page.evaluate(() => engine.player.position.set(-21.5, 0, 0.4));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Độ kiếp', exact: true }).click();
  await page.getByRole('button', { name: 'Bỏ qua' }).click();
  await page.waitForSelector('.duel-bar', { timeout: 30000 });
});

test('chỉ số Trúc Cơ: chí mạng và khuếch đại làm đòn đau hơn, né bỏ qua cả đòn rồi được nghỉ, thu nhỏ bớt sát thương', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await page.evaluate(() => {
    cancelAnimationFrame(engine.frame);
    const random = Math.random;
    const set = (modifiers) => { engine.statSheet.set('test', modifiers.map(([stat, add]) => ({ stat, add, from: 'foundation' }))); };
    const hit = (damage) => {
      const enemy = engine.enemies.acquire();
      enemy.spawn('thach_ma', 0, -10, { hp: 1e6, damage: 0, speed: 1 });
      const before = enemy.currentHp;
      engine.combat.hurt(enemy, { damage, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, null);
      const lost = before - enemy.currentHp;
      enemy.vanish();
      return lost;
    };
    const plain = hit(100);
    Math.random = () => 0;
    set([['critChance', 0.4], ['finalAmp', 0.2]]);
    const boosted = hit(100);
    const strike = () => {
      const before = engine.player.hp;
      const outcome = engine.player.receiveHit({ damage: 20, knockback: 0, directionX: 1, directionZ: 0 });
      return [outcome, before - engine.player.hp];
    };
    engine.player.isImmortal = false;
    engine.player.invulnerable = 0;
    set([['dodge', 0.3]]);
    const dodged = strike();
    const rest = engine.player.invulnerable > 0;
    engine.player.invulnerable = 0;
    set([['finalReduce', 0.25]]);
    const reduced = strike();
    Math.random = random;
    set([]);
    return { ratio: Math.round((boosted / plain) * 100) / 100, dodged, rest, reduced };
  });
  assert.deepEqual(result, { ratio: 1.8, dodged: ['IGNORED', 0], rest: true, reduced: ['HIT', 16] });
});

test('thể tu: nhận điểm, khai mở theo thứ tự, đầy Vương Thể thì lướt ra phân thân rồi nổ', async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.foundation = 'pham'; draft.bodyStages = ['loi_hau_son', 'stage_1', 'co_dam']; draft.milestones = [...draft.milestones, ...['no_dash', 'few_hits', 'two_skills', 'win_hard', 'win_perilous', 'chapter_stars', 'slay_horde', 'slay_legion', 'boss_unhurt', 'one_skill', 'boss_fast', 'blood_moon', 'mist', 'pacts'].map((id) => `challenge:${id}`)]; } });
    engine.run.reopenSlot();
    engine.run.enterVillage();
    engine.run.emitSave();
  });
  const nodes = () => page.evaluate(() => engine.saves.loadSlot(0).bodyNodes.length);
  const open = (node) => page.evaluate((node) => engine.bus.emit('cmd:body-open', { node }), node);
  await open('hoan_khieu');
  assert.equal(await nodes(), 0, 'không được nhảy cóc');
  for (const node of ['khi_hai', 'hoan_khieu', 'tuc_tam_ly', 'dung_tuyen', 'trung_quan', 'dan_trung', 'kien_tinh', 'khuc_tri', 'lao_cung', 'thien_dot', 'an_duong', 'bach_hoi']) await open(node);
  assert.equal(await nodes(), 12);
  assert.equal(await page.evaluate(() => engine.player.body.isDecoy), true);
  assert.equal(await page.evaluate(() => engine.statSheet.values.critChance.toFixed(3)), '0.036');
  await page.keyboard.press('Shift');
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => engine.spawner.lure.radius), 0, 'lướt trong thôn không để lại phân thân');
  await startStage(page, 'rung_thon');
  await page.evaluate(() => { engine.spawner.isHeld = true; });
  await page.keyboard.down('d');
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => engine.spawner.lure.radius > 0);
  await page.keyboard.up('d');
  await page.waitForFunction(() => engine.spawner.lure.radius === 0, undefined, { timeout: 20000 });
  await page.evaluate(() => { engine.run.reopenSlot(); engine.run.enterVillage(); });
  await page.evaluate(() => engine.bus.emit('cmd:body-reset', {}));
  assert.equal(await nodes(), 0);
  assert.equal(await page.evaluate(() => engine.player.body.isDecoy), false);
});

test('thể tu: Thần Thể cần đầy Vương Thể, đủ 60 điểm thì lướt dội sóng đẩy quái thường, ải Chương 2 được bù điểm', async (page) => {
  await page.evaluate(async () => {
    const { CHALLENGE_IDS } = await import('/src/data/challenges.ts');
    const { BODY_REWARDS } = await import('/src/data/bodyTree.ts');
    engine.saves.transact(0, { apply: (draft) => { draft.foundation = 'pham'; draft.bodyStages = Object.keys(BODY_REWARDS.stages); draft.milestones = [...draft.milestones, ...CHALLENGE_IDS.map((id) => `challenge:${id}`)]; } });
    engine.run.reopenSlot();
    engine.run.enterVillage();
    engine.run.emitSave();
  });
  const nodes = () => page.evaluate(() => engine.saves.loadSlot(0).bodyNodes.length);
  const open = (node) => page.evaluate((node) => engine.bus.emit('cmd:body-open', { node }), node);
  await open('hoi_am');
  assert.equal(await nodes(), 0, 'chưa đầy Vương Thể thì chưa mở được Thần Thể');
  const ids = await page.evaluate(async () => (await import('/src/data/bodyTree.ts')).BODY_NODE_IDS);
  for (const node of ids) await open(node);
  assert.equal(await nodes(), 22);
  assert.deepEqual(await page.evaluate(() => [engine.player.body.isDecoy, engine.player.body.isWave, engine.player.body.decoyCooldown]), [true, true, 1]);
  await startStage(page, 'rung_thon');
  const start = await page.evaluate(() => {
    engine.spawner.isHeld = true;
    const at = engine.player.position;
    const minion = engine.spawner.summon('yeu_lang', at.x + 1.5, at.z);
    minion.isHeld = true;
    window.waveFoe = minion;
    return { x: minion.position.x, hp: minion.currentHp };
  });
  await page.waitForFunction(() => engine.combat.findTargets(window.waveFoe.position.x, window.waveFoe.position.z, 0.5, []) > 0); // Con vừa gọi ra chỉ vào lưới tìm mục tiêu sau một khung hình.
  const speed = await page.evaluate(() => engine.statSheet.values.moveSpeed);
  await page.keyboard.down('a');
  await page.keyboard.press('Shift');
  await page.waitForFunction((base) => engine.statSheet.values.moveSpeed >= base + 0.15 - 1e-6, speed);
  await page.waitForFunction((x) => !window.waveFoe.isAlive || window.waveFoe.position.x > x + 0.8, start.x);
  await page.keyboard.up('a');
  assert.ok(await page.evaluate(() => engine.combat.ledger.report(60).some((entry) => entry.source === 'chan_song')), 'sóng phải được ghi công riêng');
  await page.waitForFunction((base) => engine.statSheet.values.moveSpeed === base, speed, { timeout: 20000 });
  // Bản lưu từ trước đợt này: đã thắng ải Chương 2 thì được bù điểm.
  const claimed = await page.evaluate(() => {
    engine.run.reopenSlot();
    const key = 'tram-yeu.slot-1';
    const stored = window.storedJson(key);
    stored.version -= 1;
    stored.data.bodyStages = ['stage_1'];
    stored.data.bodyNodes = [];
    stored.data.milestones = ['stage:ha_son', 'stage:huyet_cuu'];
    window.writeLegacy(key, JSON.stringify(stored));
    return engine.saves.loadSlot(0).bodyStages;
  });
  assert.deepEqual([...claimed].sort(), ['ha_son', 'huyet_cuu', 'stage_1']);
});

test('trang bị bán nhiều: tích chọn trong Túi đồ, chọn nhanh Phàm Linh, đồ khoá và đã cường hóa không bán được, Địa Thiên phải tự tích và được báo', async (page) => {
  await page.evaluate(async () => {
    const { createGear } = await import('/src/engine/systems/Gear.ts');
    const { GEAR_IDS } = await import('/src/data/gear.ts');
    engine.run.enterVillage();
    engine.saves.transact(0, { apply: (draft) => {
      const make = (uid, grade, extra) => ({ ...createGear(GEAR_IDS[uid % 12], grade, () => 0.5), uid, price: 100, ...extra });
      const items = Array.from({ length: 100 }, (_, i) => make(i + 1, i < 60 ? 'common' : i < 90 ? 'spirit' : 'earth', i === 0 ? { locked: true } : i === 1 ? { level: 3 } : {}));
      draft.gear = { items, equipped: { [items[2].id.split('_')[1]]: 3 }, overflow: [make(200, 'earth')], nextUid: 300, pity: 0 };
      draft.stones = 0;
    } });
  });
  await page.evaluate(() => engine.run.enterVillage());
  await page.waitForSelector('.village-bag');
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Đã hiểu' }).click({ timeout: 1000 }).catch(() => {});
    if (await page.locator('.dialogue').count()) await page.keyboard.press('Escape');
  }
  await page.locator('.village-bag').click();
  await page.getByRole('tab', { name: 'Trang bị' }).click();
  await page.getByRole('button', { name: 'Bán nhiều' }).click();
  const marked = page.locator('#bag-slots .goods-slot[aria-pressed="true"]');
  assert.equal(await marked.count(), 0);
  assert.equal(await page.locator('#bag-slots .goods-slot[aria-disabled="true"]').count(), 2);
  // Chọn tất cả chỉ lấy Phàm, Linh bán được: 90 món trừ món khoá, cường hóa và đang mặc.
  await page.getByRole('button', { name: 'Chọn tất cả Phàm, Linh' }).click();
  assert.equal(await marked.count(), 87);
  // Phím mũi tên chỉ dời focus, không tích thêm.
  await marked.first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.equal(await marked.count(), 87);
  await page.locator('[data-filter="earth"]').click();
  await page.locator('#bag-slots .goods-slot').first().click();
  await page.getByRole('button', { name: 'Bán 88 món' }).click();
  assert.ok((await page.locator('.gear-confirm').textContent()).includes('Trong đó có 1 món Địa, Thiên'));
  // Esc lui từng bước: đóng câu hỏi, rồi thôi bán, túi vẫn mở.
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.gear-confirm').count(), 0);
  await page.getByRole('button', { name: 'Bán 88 món' }).click();
  if (process.env.SHOTS) {
    await page.getByRole('button', { name: 'Quay lại' }).click();
    await page.locator('[data-filter="all"]').click();
    for (const [width, height] of [[1280, 720], [1920, 907]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${process.env.SHOTS}/ban-nhieu-${width}.png` });
    }
    await page.getByRole('button', { name: 'Bán 88 món' }).click();
    await page.screenshot({ path: `${process.env.SHOTS}/ban-nhieu-hoi.png` });
  }
  await page.getByRole('button', { name: 'Bán', exact: true }).click();
  const after = await page.evaluate(() => engine.saves.loadSlot(0));
  // Bán 88 món, món đang chờ tự vào túi.
  assert.deepEqual([after.stones, after.gear.items.length, after.gear.overflow.length], [8800, 13, 0]);
  await page.getByRole('button', { name: 'Bán nhiều' }).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('button', { name: 'Bán nhiều' }).count(), 1);
});

test('trang bị: boss rơi một món và được giữ, túi đầy thì đổi hoặc tự bán, mặc cộng chỉ số, bán ra Linh Thạch, Khó bảo hiểm Địa', async (page) => {
  const bag = () => page.evaluate(() => engine.saves.loadSlot(0).gear);
  // Số món và phẩm boss rơi là ngẫu nhiên, ép về 1 món Phàm để đếm và ghép được.
  await page.evaluate(async () => {
    const { GEAR_DROP } = await import('/src/data/gear.ts');
    Object.assign(GEAR_DROP, { championChance: 0, finaleCounts: [1], bossCounts: [1], odds: { ...GEAR_DROP.odds, normal: [100, 0, 0, 0] } });
  });
  await startStage(page, 'rung_thon');
  await win(page);
  assert.equal((await bag()).items.length, 1);
  assert.equal(await page.locator('.gear-loot li').count(), 1);
  // Túi đầy: món mới nằm chờ, đổi được, không đổi thì rời bảng là tự bán.
  const fill = () => page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => {
      const items = Array.from({ length: 100 }, (_, index) => ({ ...draft.gear.items[0], grade: 'common', uid: index + 1, price: 10, locked: false }));
      draft.gear = { ...draft.gear, items, equipped: {}, overflow: [], nextUid: 101 };
      draft.stones = 0;
    } });
  });
  await fill();
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForSelector('.summary', { state: 'detached' });
  await win(page);
  assert.equal((await bag()).overflow.length, 1);
  await page.locator('.gear-overflow select').selectOption('1');
  await page.waitForSelector('.gear-overflow', { state: 'detached' });
  assert.equal((await bag()).items.length, 100);
  // Lọc theo phẩm chỉ còn món phẩm đó trong lưới, nút sắp xếp đổi vòng.
  await page.evaluate(() => engine.run.enterVillage());
  await page.waitForSelector('.village-bag');
  await page.locator('.village-bag').click();
  await page.getByRole('tab', { name: 'Trang bị' }).click();
  await page.locator('[data-filter="heaven"]').click();
  assert.equal(await page.locator('#bag-slots .goods-slot').count(), 0);
  await page.locator('[data-filter="all"]').click();
  assert.ok(await page.locator('#bag-slots .goods-slot').count() > 0);
  await page.locator('.gear-sort').click();
  assert.ok((await page.locator('.gear-sort').textContent()).includes('Lực chiến'));
  await page.locator('.gear-sort').click();
  await page.keyboard.press('b');
  await startStage(page, 'rung_thon');
  // Đủ tiền thì túi đầy tự ghép ba món Phàm cùng ô, không món nào phải chờ.
  await fill();
  await page.evaluate(() => engine.saves.transact(0, { gain: { stones: 1000 } }));
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForSelector('.summary', { state: 'detached' });
  await win(page);
  const fused = await bag();
  assert.deepEqual([fused.overflow.length, fused.items.length, fused.items.filter((item) => item.grade === 'spirit').length], [0, 99, 1]);
  assert.equal(await page.locator('.gear-bag-note').count() > 0, true);
  // Khoá hết thì không ghép được: món Địa được giữ, món Phàm tự bán.
  await fill();
  await page.evaluate(() => engine.saves.transact(0, { apply: (draft) => {
    const items = draft.gear.items.map((item) => ({ ...item, locked: true }));
    draft.gear = { ...draft.gear, items, overflow: [{ ...items[0], uid: 100, grade: 'earth', locked: false }] };
  } }));
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForSelector('.summary', { state: 'detached' });
  assert.deepEqual((await bag()).overflow.map((item) => item.uid), [100]);
  await page.evaluate(() => engine.saves.transact(0, { apply: (draft) => { draft.gear = { ...draft.gear, overflow: [] }; } }));
  await win(page);
  const stones = await page.evaluate(() => engine.saves.loadSlot(0).stones);
  const waiting = (await bag()).overflow[0].price;
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForSelector('.gear-notice');
  assert.equal((await bag()).overflow.length, 0);
  assert.equal(await page.evaluate(() => engine.saves.loadSlot(0).stones), stones + waiting);
  // Ở thôn: mặc cộng chỉ số, khoá và đang mặc thì không bán được.
  const result = await page.evaluate(async () => {
    const { createGear, rollGear } = await import('/src/engine/systems/Gear.ts');
    engine.saves.transact(0, { apply: (draft) => { draft.gear = { items: [{ ...createGear('fire_sword', 'heaven', () => 0.9999999), uid: 1 }], equipped: {}, overflow: [], nextUid: 2, pity: 0 }; } });
    engine.run.currentPhase = 'VILLAGE';
    const before = engine.statSheet.values.damage;
    let shown = 0;
    const off = engine.bus.on('progress:change', ({ stats }) => { shown = stats.values.damage; });
    engine.bus.emit('cmd:gear-equip', { uid: 1 });
    const worn = engine.statSheet.values.damage - before;
    // Số giao diện nhận phải khớp số engine đang dùng.
    if (Math.abs(shown - engine.statSheet.values.damage) > 1e-9) throw new Error(`UI damage ${shown}`);
    off();
    engine.bus.emit('cmd:gear-sell', { uid: 1 });
    const kept = engine.saves.loadSlot(0).gear.items.length;
    engine.bus.emit('cmd:gear-unequip', { slot: 'sword' });
    const bare = engine.statSheet.values.damage - before;
    const money = engine.saves.loadSlot(0).stones;
    engine.bus.emit('cmd:gear-sell', { uid: 1 });
    const pity = rollGear('hard', new Set(), 20, true, () => 0);
    const soft = rollGear('normal', new Set(), 20, true, () => 0);
    return { worn, kept, bare, gained: engine.saves.loadSlot(0).stones - money, pity: [pity.drop.grade, pity.pity], soft: soft.drop.grade };
  });
  assert.ok(Math.abs(result.worn - 0.2025) < 0.001, `damage +${result.worn}`);
  assert.equal(result.kept, 1);
  assert.ok(Math.abs(result.bare) < 0.001);
  assert.equal(result.gained, 2600);
  assert.deepEqual(result.pity, ['earth', 0]);
  assert.equal(result.soft, 'common');
  // Dòng chỉ số: một dòng cố định theo ô, mỗi phẩm thêm một dòng random không trùng; bản lưu kiểu cũ được quy ra điểm theo phẩm món.
  const lines = await page.evaluate(async () => {
    const { createGear } = await import('/src/engine/systems/Gear.ts');
    const made = ['common', 'spirit', 'earth', 'heaven'].map((grade) => createGear('water_robe', grade, Math.random).lines);
    engine.saves.transact(0, { apply: (draft) => { draft.gear = { items: [{ ...createGear('fire_sword', 'earth', () => 0), uid: 1, lines: [['damage', 0.08], ['critChance', 0.001]] }], equipped: {}, overflow: [], nextUid: 2, pity: 0 }; } });
    return { made, old: engine.saves.loadSlot(0).gear.items[0].lines };
  });
  assert.deepEqual(lines.made.map((list) => list.map(([, , grade]) => grade)), [['common', 'common'], ['spirit', 'common', 'spirit'], ['earth', 'common', 'spirit', 'earth'], ['heaven', 'common', 'spirit', 'earth', 'heaven']]);
  const range = { common: [5, 15], spirit: [15, 25], earth: [25, 35], heaven: [35, 50] };
  for (const list of lines.made) {
    assert.equal(list[0][0], 'maxHp');
    assert.equal(new Set(list.map(([stat]) => stat)).size, list.length);
    for (const [stat, points, grade] of list) assert.ok(points >= range[grade][0] && points <= range[grade][1], `${stat} ${points} ${grade}`);
  }
  assert.deepEqual(lines.old, [['damage', 25, 'earth'], ['critChance', 25, 'earth']]);
  // Trang Trang bị của bảng Nhân vật: chọn ô, mặc món rồi tháo; chỉ số có màu riêng.
  await page.evaluate(async () => {
    const { createGear, lootDeal } = await import('/src/engine/systems/Gear.ts');
    engine.saves.transact(0, lootDeal([createGear('water_crown', 'spirit', () => 0.5)], 0));
    engine.run.enterVillage();
    engine.run.emitSave();
  });
  for (let i = 0; i < 6; i++) {
    if (await page.evaluate(() => engine.story.isFilmPlaying)) await page.keyboard.press('Escape');
    if (await page.locator('.dialogue').count()) await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  await page.waitForSelector('.village-bag');
  // Đồ có sẵn đạt thử thách trang bị thì thôn báo trước.
  await page.getByRole('button', { name: 'Đã hiểu' }).click({ timeout: 3000 }).catch(() => {});
  await page.keyboard.press('c');
  await page.getByRole('tab', { name: 'Trang bị' }).click();
  await page.locator('.gear-slot[data-slot="crown"]').click();
  await page.getByRole('button', { name: 'Mặc', exact: true }).click();
  await page.waitForFunction(() => engine.saves.loadSlot(0).gear.equipped.crown !== undefined);
  assert.ok((await page.locator('.gear-totals li[data-gear-stat]').count()) >= 2);
  await page.getByRole('button', { name: 'Tháo', exact: true }).click();
  await page.waitForFunction(() => engine.saves.loadSlot(0).gear.equipped.crown === undefined);
});

test('trang bị kích hoạt bộ và ghép phẩm: mốc 2 và 4, cháy nổ lan, đỡ hoàn hảo đóng băng, ba món ghép một, lực chiến và đồ rơi hiện ra', async (page) => {
  await startStage(page, 'rung_thon');
  const sets = await page.evaluate(async () => {
    const { createGear, setTiers, gearFuseDeal, fuseMaterials } = await import('/src/engine/systems/Gear.ts');
    const wear = (ids) => {
      const items = ids.map((id, index) => ({ ...createGear(id, 'common', () => 0.5), uid: index + 1 }));
      return { items, equipped: Object.fromEntries(ids.map((id, index) => [id.split('_')[1], index + 1])), overflow: [], nextUid: 10, pity: 0 };
    };
    const tiers = [setTiers(wear(['fire_sword'])), setTiers(wear(['fire_sword', 'fire_robe'])), setTiers(wear(['water_sword', 'water_robe', 'water_boots', 'water_crown']))];
    // Nổ lan và đóng băng: đặt mốc 4 rồi giết con đang cháy, đứng cạnh một con khác.
    engine.player.invulnerable = 1e6;
    engine.skills.isEnabled = false;
    engine.setBonus.setTiers({ fire: 4, water: 4 });
    for (let i = 0; i < 60 && engine.spawner.context.enemies.active.length < 2; i++) window.drive(0.5);
    const [victim, other] = engine.spawner.context.enemies.active;
    other.position.set(victim.position.x + 1, 0, victim.position.z);
    const before = other.currentHp;
    victim.afflictions.burn.start(0.01, 5, 1);
    engine.combat.hurt(victim, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0, isFixed: true }, 0xffffff, 'slash');
    window.drive(0.1);
    const burst = before - other.currentHp;
    let frozen = null;
    if (other.isAlive) {
      other.position.copy(engine.player.position).x += 1.5;
      engine.combat.context.events.emit('player:perfectBlock', null);
      window.drive(0.05);
      frozen = other.isIced;
    }
    // Ghép: ba kiếm Phàm ra một kiếm Linh, món đang mặc không được tính.
    const bag = { items: [1, 2, 3, 4].map((uid) => ({ ...createGear(uid === 3 ? 'water_sword' : 'fire_sword', 'common', () => 0.5), uid })), equipped: { sword: 4 }, overflow: [], nextUid: 5, pity: 0 };
    engine.saves.transact(0, { apply: (draft) => { draft.gear = bag; draft.stones = 400; } });
    const materials = fuseMaterials(bag, 1);
    const poor = engine.saves.transact(0, gearFuseDeal(bag, materials, () => 0)).isDone;
    engine.saves.transact(0, { gain: { stones: 100 } });
    const done = engine.saves.transact(0, gearFuseDeal(bag, materials, () => 0)).isDone;
    const save = engine.saves.loadSlot(0);
    return { tiers, burst, frozen, materials: materials.length, poor, done, stones: save.stones, items: save.gear.items.map((item) => `${item.id}:${item.grade}`) };
  });
  const none = { fire: 0, water: 0, phoenix: 0, ocean: 0 };
  assert.deepEqual(sets.tiers, [none, { ...none, fire: 2 }, { ...none, water: 4 }]);
  assert.ok(sets.burst > 0, `nổ lan ${sets.burst}`);
  if (sets.frozen !== null) assert.equal(sets.frozen, true);
  assert.equal(sets.materials, 3);
  assert.equal(sets.poor, false);
  assert.equal(sets.done, true);
  assert.equal(sets.stones, 0);
  assert.deepEqual(sets.items, ['fire_sword:common', 'fire_sword:spirit']);
});

/** Ghi sẵn các thử thách chế tạo và luyện đan là đã đạt, để bảng nhận thưởng và Linh Thạch thưởng không chen vào số đang đo. */
const skipCraftChallenges = (page) => page.evaluate(() => engine.saves.addMilestones(0, [
  'first_brew', 'brew_master', 'all_recipes', 'three_pills', 'no_pills', 'enhance_4', 'enhance_8', 'enhance_10', 'enhance_all', 'first_transfer', 'first_extract', 'crystal_5', 'crystal_10',
].map((id) => `challenge:${id}`)));

test('cường hóa: đập thành công và thất bại, ghép viên, chuyển, tách, Huyền Tinh rơi và được lưu, màn Chế tạo phím H', async (page) => {
  await skipCraftChallenges(page);
  const rules = await page.evaluate(async () => {
    const { createGear, gearTotals } = await import('/src/engine/systems/Gear.ts');
    const rules = await import('/src/engine/systems/Enhance.ts');
    const { noCrystals, ENHANCE } = await import('/src/data/enhance.ts');
    // Bài này kiểm tra luật, không kiểm tra số đang chỉnh: đưa hệ số điểm về 1.
    ENHANCE.needRate = 1;
    const sword = (realm, uid) => ({ ...createGear(realm === 2 ? 'phoenix_sword' : 'fire_sword', 'earth', () => 0, realm), uid, lines: [['damage', 10, 'earth']] });
    engine.saves.transact(0, { apply: (draft) => {
      draft.foundation = 'pham';
      draft.stones = 10000;
      draft.crystals = noCrystals();
      draft.crystals[1][0] = 60;
      draft.crystals[0][0] = 20;
      draft.gear = { items: [sword(2, 1), sword(1, 2), sword(2, 3)], equipped: { sword: 1 }, overflow: [], nextUid: 4, pity: 0 };
    } });
    const save = () => engine.saves.loadSlot(0);
    const bet = (count, realm = 2) => { const bag = noCrystals(); bag[realm - 1][0] = count; return bag; };
    const hit = (uid, crystals, roll) => {
      const { deal, isSuccess } = rules.enhanceDeal(save().gear, uid, crystals, roll);
      return [engine.saves.transact(0, deal).isDone, isSuccess];
    };
    const out = {};
    const base = gearTotals(save().gear).get('damage').value;
    // Viên Ngưng Khí không dùng được cho đồ Trúc Cơ; dưới 25% thì không đập được.
    out.wrongRealm = hit(1, bet(10, 1), 0)[0];
    out.tooFew = hit(1, bet(2), 0)[0];
    out.first = hit(1, bet(10), 0);
    out.stonesAfterWin = save().stones;
    out.boost = Math.round((gearTotals(save().gear).get('damage').value / base) * 1000) / 1000;
    // +2 cần 30 điểm: bỏ 15 viên là 50%. Thất bại giữ cấp, hoàn 70% và cộng 5%.
    out.miss = hit(1, bet(15), 0.9);
    const item = () => save().gear.items.find((each) => each.uid === 1);
    out.afterMiss = [item().level, save().crystals[1][0], save().stones, Math.round(rules.quoteEnhance(item(), bet(15)).rate * 1000) / 1000];
    // Hoàn theo bậc không thành lời: với mọi số điểm, trung bình lên một cấp tốn ít nhất bằng đập 100%.
    const { rateOf } = await import('/src/data/enhance.ts');
    out.noProfit = Array.from({ length: 999 }, (_, i) => (i + 1) / 1000).every((share) => {
      const { rate, refund } = rateOf(share);
      return share * (rate + (1 - rate) * (1 - refund)) / rate >= 1 - 1e-6;
    });
    // Tự bỏ viên: đủ đúng mức, dư ít nhất.
    const owned = noCrystals();
    owned[1] = [5, 5, 5, 0, 0, 0, 0, 0, 0, 0];
    out.filled = rules.pointsIn(rules.fillBet(owned, noCrystals(), 2, 30));
    out.fuse = [engine.saves.transact(0, rules.crystalFuseDeal(2, 1)).isDone, save().crystals[1][0], save().crystals[1][1]];
    // Chuyển: cùng bậc giữ cấp; không xuống bậc thấp.
    out.down = engine.saves.transact(0, rules.transferDeal(save().gear, 1, 2)).isDone;
    out.move = engine.saves.transact(0, rules.transferDeal(save().gear, 1, 3)).isDone;
    out.moved = [item().level, save().gear.items.find((each) => each.uid === 3).level];
    const beforeSplit = save().crystals[1][0];
    out.split = engine.saves.transact(0, rules.extractDeal(save().gear, 3)).isDone;
    out.splitGot = save().crystals[1][0] - beforeSplit;
    // Dòng kích hoạt: +3 chưa có, +4 cộng sát thương ngoài trần.
    const { bonusStats } = await import('/src/engine/systems/Gear.ts');
    const worn = (level) => bonusStats({ items: [{ ...sword(2, 9), level }], equipped: { sword: 9 }, overflow: [], nextUid: 10, pity: 0 });
    out.awaken = [worn(3).get('damage') ?? 0, worn(4).get('damage'), worn(10).get('finalAmp')];
    // Tách là ngược của ghép: một viên cấp 3 ra ba viên cấp 2; không đủ viên thì từ chối.
    const { crystalSplitDeal, crystalFuseDeal } = rules;
    const pouch = { crystals: noCrystals(), stones: 0 };
    pouch.crystals[1][2] = 2;
    out.splitOver = crystalSplitDeal(2, 3, 3).check(pouch);
    crystalSplitDeal(2, 3, 2).apply(pouch);
    crystalFuseDeal(2, 2, 2).apply(pouch);
    out.forge = pouch.crystals[1].slice(0, 3);
    // Đồ Ngưng Khí đập bằng cả hai bậc: tách trả đúng bậc đã bỏ vào.
    const mixed = { ...sword(1, 7), level: 3, spent: 100, spentHigh: 30 };
    out.extractBack = rules.extractYield(mixed).map((row) => rules.pointsIn([row]));
    out.half = rules.transferLevel({ ...sword(1, 5), level: 7 }, sword(2, 6));
    return out;
  });
  assert.deepEqual(rules, {
    wrongRealm: false, tooFew: false, first: [true, true], stonesAfterWin: 9900, boost: 1.04,
    miss: [true, false], afterMiss: [1, 36, 9760, 0.412], noProfit: true, filled: 30,
    fuse: [true, 33, 2], down: false, move: true, moved: [0, 1], split: true, splitGot: 1, extractBack: [49, 21], half: 3, awaken: [0, 0.06, 0.05], splitOver: false, forge: [0, 0, 2],
  });
  // Quái Chương 2 làm rơi Huyền Tinh; thắng hay thua đều được giữ.
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:co_dam', 'challenge:foundation']; } });
    for (const flag of ['chapter_bridge', 'film_chuong2_mo', 'ha_son_intro']) engine.saves.addStory(0, flag);
    engine.run.openSlot();
    engine.bus.emit('cmd:start', { stage: 'ha_son' });
  });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'ha_son');
  const dropped = await page.evaluate(() => {
    cancelAnimationFrame(engine.frame);
    const before = engine.saves.loadSlot(0).crystals[1].reduce((a, b) => a + b, 0);
    const enemy = engine.enemies.acquire();
    enemy.spawn('de_tu', 0, -10, { hp: 1, damage: 0, speed: 1 });
    enemy.isFinale = true;
    engine.run.dropCrystals(enemy);
    enemy.vanish();
    const loot = engine.run.crystalLoot.reduce((a, b) => a + b, 0);
    engine.run.finish('GAME_OVER');
    const saved = engine.saves.loadSlot(0).crystals[1].reduce((a, b) => a + b, 0) - before;
    engine.lastTime = performance.now();
    engine.frame = requestAnimationFrame(engine.tick);
    return { loot, saved };
  });
  assert.ok(dropped.loot >= 5 && dropped.saved === dropped.loot, JSON.stringify(dropped));
  // Ải cho đồ Ngưng Khí (Chương 1) rơi viên Ngưng Khí: chơi lại cùng ải, tạm coi là ải bậc 1.
  await page.evaluate(async () => {
    const { STAGES } = await import('/src/data/stages.ts');
    STAGES.ha_son.gearRealm = 1;
    engine.run.enterVillage();
    engine.bus.emit('cmd:start', { stage: 'ha_son' });
  });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  const low = await page.evaluate(() => {
    cancelAnimationFrame(engine.frame);
    const count = (realm) => engine.saves.loadSlot(0).crystals[realm - 1].reduce((a, b) => a + b, 0);
    const before = [count(1), count(2)];
    const enemy = engine.enemies.acquire();
    enemy.spawn('de_tu', 0, -10, { hp: 1, damage: 0, speed: 1 });
    enemy.isFinale = true;
    engine.run.dropCrystals(enemy);
    enemy.vanish();
    engine.run.finish('GAME_OVER');
    engine.lastTime = performance.now();
    engine.frame = requestAnimationFrame(engine.tick);
    return [count(1) - before[0], count(2) - before[1]];
  });
  assert.ok(low[0] >= 5 && low[1] === 0, JSON.stringify(low));
  await page.evaluate(async () => { (await import('/src/data/stages.ts')).STAGES.ha_son.gearRealm = 2; });
  await skipCraftChallenges(page);
  await page.evaluate(() => engine.run.enterVillage());
  await page.waitForSelector('.village-craft');
  await page.keyboard.press('h');
  await page.waitForSelector('.craft-furnace');
  await page.locator('.craft-stones button[aria-disabled="false"]').first().click();
  assert.equal(await page.locator('.craft-furnace button').count(), 1);
  // Bỏ dư điểm thì hỏi lại; điểm dư không tính vào phần tách được.
  await page.getByRole('button', { name: 'Xóa hết' }).click();
  await page.evaluate(() => { engine.saves.transact(0, { apply: (draft) => { draft.crystals[1][3] = 1; } }); engine.run.emitSave(); });
  await page.locator('.craft-stones button').nth(3).click();
  const uid = await page.evaluate(() => engine.saves.loadSlot(0).gear.equipped.sword);
  await page.getByRole('button', { name: 'Cường hóa', exact: true }).click();
  await page.getByRole('button', { name: 'Vẫn cường hóa' }).click();
  assert.equal(await page.evaluate((uid) => engine.saves.loadSlot(0).gear.items.find((each) => each.uid === uid).spent, uid), 10);
  // Chuyển hỏi lại trước; chuyển xong phím H vẫn đóng được.
  await page.getByRole('tab', { name: 'Chuyển' }).click();
  await page.getByRole('button', { name: 'Chuyển cường hóa' }).click();
  assert.equal(await page.evaluate((uid) => engine.saves.loadSlot(0).gear.items.find((each) => each.uid === uid).level, uid), 1);
  await page.getByRole('button', { name: 'Chuyển', exact: true }).last().click();
  await page.waitForSelector('.craft-move[data-done]');
  assert.equal(await page.evaluate((uid) => engine.saves.loadSlot(0).gear.items.find((each) => each.uid === uid).level, uid), 0);
  await page.keyboard.press('h');
  await page.waitForSelector('.craft-body', { state: 'detached' });
});

test('trang bị Trúc Cơ: hai bộ riêng, đồ cũ được chuyển, Thiên Hỏa sau 25 mạng, Thủy Thuẫn đỡ sát thương rồi vỡ', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await page.evaluate(async () => {
    const { rollGear, createGear, gearModifiers, setTiers } = await import('/src/engine/systems/Gear.ts');
    const rolled = [1, 2].map((realm) => Array.from({ length: 40 }, (_, i) => rollGear('normal', new Set(), 0, false, () => (i * 0.173) % 1, realm).drop.set));
    const wear = ['ocean_sword', 'ocean_robe'].map((id, index) => ({ ...createGear(id, 'common', () => 0.5), uid: index + 1 }));
    const bag = { items: wear, equipped: { sword: 1, robe: 2 }, overflow: [], nextUid: 3, pity: 0 };
    const reduce = gearModifiers(bag).find((line) => line.stat === 'finalReduce')?.add;
    engine.skills.isEnabled = false;
    engine.setBonus.setTiers({ fire: 0, water: 0, phoenix: 4, ocean: 4 });
    window.drive(0.1);
    const { player } = engine;
    const ward = player.ward;
    const hp = player.currentHp;
    player.invulnerable = 0;
    player.receiveHit({ damage: 1, knockback: 0, directionX: 1, directionZ: 0 });
    const soaked = { hp: player.currentHp === hp, ward: ward - player.ward };
    player.invulnerable = 1e6;
    for (let i = 0; i < 60 && engine.spawner.context.enemies.active.length < 3; i++) window.drive(0.5);
    // Kéo một con lại gần để chắc có chỗ cho cầu lửa rơi.
    engine.spawner.context.enemies.active[0].position.set(player.position.x + 3, 0, player.position.z);
    for (let i = 0; i < 25; i++) engine.combat.context.events.emit('enemy:killed', engine.spawner.context.enemies.active[0]);
    window.drive(0.05);
    const falling = engine.setBonus.meteors.filter((meteor) => meteor.left > 0).length;
    return { rolled: rolled.map((sets) => [...new Set(sets)].sort()), tiers: setTiers(bag).ocean, reduce, ward, soaked, falling };
  });
  assert.deepEqual(result.rolled, [['fire', 'water'], ['ocean', 'phoenix']]);
  assert.equal(result.tiers, 2);
  assert.ok(result.reduce >= 0.06, `giảm thương ${result.reduce}`);
  assert.ok(result.ward > 0);
  assert.deepEqual(result.soaked, { hp: true, ward: 1 });
  assert.ok(result.falling >= 1);
});

test('luyện đan: luyện thành và bại, mang ba loại, mua phương và bán dược, uống bằng phím 1 tới 3, đồ rơi được lưu, tab Luyện đan', async (page) => {
  await startStage(page, 'rung_thon');
  await skipCraftChallenges(page);
  const rules = await page.evaluate(async () => {
    const alchemy = await import('/src/engine/systems/Alchemy.ts');
    const save = () => engine.saves.loadSlot(0);
    const run = (deal) => engine.saves.transact(0, deal).isDone;
    run({ apply: (draft) => { draft.foundation = 'pham'; draft.stones = 50000; draft.recipes = []; draft.carried = [null, null, null]; draft.materials = { huyet_sam: 6, han_tam: 4, u_minh: 2, xich_duong: 2 }; } });
    const out = {};
    out.unlearned = run(alchemy.brewDeal('hoi_xuan', 0).deal);
    out.bought = [run(alchemy.recipeDeal('hoi_xuan')), run(alchemy.recipeDeal('hoi_xuan')), run(alchemy.recipeDeal('cuong_sat')), save().stones];
    run({ apply: (draft) => { draft.recipes = ['hoi_xuan', 'tinh_tam', 'cuong_sat', 'kim_cang']; } });
    out.fail = [run(alchemy.brewDeal('hoi_xuan', 0.9).deal), save().materials.huyet_sam, save().elixirs.hoi_xuan, save().stones];
    for (const id of ['hoi_xuan', 'tinh_tam', 'cuong_sat']) run(alchemy.brewDeal(id, 0).deal);
    out.brewed = [save().elixirs.hoi_xuan, save().materials.huyet_sam, save().carried];
    run(alchemy.brewDeal('kim_cang', 0).deal);
    out.fourth = [save().elixirs.kim_cang, save().carried.length, run(alchemy.carryDeal('kim_cang'))];
    const before = save().stones;
    out.sold = [run(alchemy.sellMaterialDeal('han_tam', 2)), run(alchemy.sellMaterialDeal('han_tam', 5)), save().stones - before];
    return out;
  });
  assert.equal(rules.unlearned, false);
  assert.deepEqual(rules.bought, [true, false, false, 47000]);
  assert.deepEqual(rules.fail, [true, 6, 0, 46700]);
  assert.deepEqual(rules.brewed, [1, 4, ['hoi_xuan', 'tinh_tam', 'cuong_sat']]);
  assert.deepEqual(rules.fourth, [1, 3, false]);
  assert.deepEqual(rules.sold, [true, false, 300]);

  // Ô đứng yên theo phím: tháo ô 1 thì ô 2, 3 giữ nguyên; bỏ loại đang ở ô khác thì nó chuyển ô.
  const slots = await page.evaluate(async () => {
    const alchemy = await import('/src/engine/systems/Alchemy.ts');
    const run = (deal) => engine.saves.transact(0, deal);
    const row = () => engine.saves.loadSlot(0).carried;
    const out = [];
    run(alchemy.slotDeal(0, null)); out.push(row());
    run(alchemy.slotDeal(0, 'cuong_sat')); out.push(row());
    for (const [slot, id] of [[0, 'hoi_xuan'], [1, 'tinh_tam'], [2, 'cuong_sat']]) run(alchemy.slotDeal(slot, id));
    return out;
  });
  assert.deepEqual(slots, [[null, 'tinh_tam', 'cuong_sat'], ['cuong_sat', 'tinh_tam', null]]);

  // Vào ải Chương 2 mang ba viên, uống bằng phím.
  await win(page);
  await page.evaluate(() => engine.loading.requestStart('no_cu'));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'no_cu');
  await page.waitForSelector('.elixirs');
  await page.evaluate(() => { engine.boons.isEnabled = false; engine.encounters.isEnabled = false; engine.player.invulnerable = 1e6; window.drive(0.1); });
  const count = () => page.evaluate(() => engine.saves.loadSlot(0).elixirs);
  await page.keyboard.press('1');
  assert.equal((await count()).hoi_xuan, 1, 'máu đầy thì giữ viên');
  const base = await page.evaluate(() => ({ damage: engine.statSheet.values.damage, spirit: engine.player.maxSpirit }));
  await page.keyboard.press('2');
  await page.keyboard.press('3');
  const buffed = await page.evaluate(() => ({ damage: engine.statSheet.values.damage, spirit: engine.player.maxSpirit }));
  assert.ok(Math.abs(buffed.damage / base.damage - 1.25) < 0.01);
  assert.ok(Math.abs(buffed.spirit / base.spirit - 1.3) < 0.01);
  assert.deepEqual(await page.locator('.elixir-status strong').allTextContents(), ['Tĩnh Tâm Đan', 'Cuồng Sát Đan']);
  await page.evaluate(() => engine.player.setHp(engine.player.maxHp * 0.3));
  await page.keyboard.press('1');
  assert.ok(await page.evaluate(() => engine.player.currentHp / engine.player.maxHp > 0.69));
  assert.deepEqual(Object.values(await count()).reduce((sum, each) => sum + each, 0), 1);
  const over = await page.evaluate(() => { window.drive(61); return { damage: engine.statSheet.values.damage, spirit: engine.player.maxSpirit }; });
  assert.ok(Math.abs(over.damage - base.damage) < 0.01 || over.damage > base.damage, 'buff hết giờ');
  assert.equal(over.spirit, base.spirit);
  await page.waitForSelector('.elixir-status', { state: 'detached' });

  // Đồ rơi: ép tỉ lệ lên 1 rồi báo một con chết.
  await page.evaluate(async () => {
    const { ALCHEMY } = await import('/src/data/alchemy.ts');
    ALCHEMY.drop.minion.material = ALCHEMY.drop.minion.recipe = 1;
    const enemies = engine.spawner.context.enemies.active;
    for (let i = 0; i < 60 && enemies.length === 0; i++) window.drive(0.5);
    engine.combat.context.events.emit('enemy:killed', enemies[0]);
    ALCHEMY.drop.minion.material = 0.003;
    ALCHEMY.drop.minion.recipe = 0.0002;
  });
  // Thắng ải boss: thêm phần của boss.
  await page.evaluate(() => { engine.run.finish('VICTORY'); window.drive(0.1); });
  await page.waitForSelector('.summary');
  const kept = await page.evaluate(() => { const save = engine.saves.loadSlot(0); return [save.materials.huyet_sam, save.recipes.length]; });
  assert.ok(kept[0] >= 5, `linh dược ${kept[0]}`);
  assert.ok(kept[1] >= 5, `đan phương ${kept[1]}`);

  // Màn Chế tạo: trang Luyện đan mở được và bấm luyện trừ phí.
  await page.waitForTimeout(700);
  await page.evaluate(() => engine.bus.emit('cmd:village', {}));
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  if (await page.evaluate(() => engine.story.isFilmPlaying)) {
    await page.keyboard.press('Escape');
    await page.waitForSelector('.dialogue');
    await page.keyboard.press('Escape');
  }
  await page.waitForSelector('.village-craft');
  // Bảng Nhân vật, tab Trang bị: ba ô đan, bỏ vào và tháo ra.
  await page.keyboard.press('c');
  await page.getByRole('tab', { name: 'Trang bị' }).click();
  assert.equal(await page.locator('.pill-slots button').count(), 3);
  await page.locator('.pill-slots button').nth(2).click();
  await page.locator('.gear-panel > .stage-enter').click();
  await page.waitForFunction(() => engine.saves.loadSlot(0).carried[2] === null);
  await page.evaluate(() => { engine.saves.transact(0, { apply: (draft) => { draft.elixirs.kim_cang = 1; } }); engine.run.emitSave(); });
  await page.locator('.pill-choices button', { hasText: 'Kim Cang' }).click();
  await page.waitForFunction(() => engine.saves.loadSlot(0).carried[2] === 'kim_cang');
  await page.keyboard.press('c');
  await page.waitForSelector('.pill-slots', { state: 'detached' });
  await page.keyboard.press('h');
  await page.getByRole('tab', { name: 'Luyện đan' }).click();
  const stones = await page.evaluate(() => engine.saves.loadSlot(0).stones);
  const pills = await page.locator('.alchemy-rows button b').allTextContents();
  await page.locator('.alchemy-stage .gear-main').click();
  // Đang luyện: kết quả chưa lộ trên danh sách, bấm vào lò thì bỏ qua.
  await page.waitForSelector('.alchemy-stage[data-phase="brewing"]');
  assert.deepEqual(await page.locator('.alchemy-rows button b').allTextContents(), pills);
  assert.equal(await page.locator('.brew-banner').count(), 0);
  await page.waitForTimeout(400);
  await page.locator('.alchemy-tree').click();
  await page.waitForSelector('.brew-banner');
  assert.equal(await page.evaluate(() => engine.saves.loadSlot(0).stones), stones - 300);
  await page.locator('.alchemy-filters button').nth(3).click();
  assert.equal(await page.locator('.alchemy-rows button[data-state="ready"]').count(), 0);
  await page.locator('.alchemy-filters button').nth(0).click();
  assert.equal(await page.locator('.alchemy-rows button').count(), 6);
  // Nút chính ghi đúng lý do bị khoá; đan chưa có viên nào thì không mang được.
  await page.evaluate(() => { engine.saves.transact(0, { apply: (draft) => { draft.materials.u_minh = 0; draft.elixirs.cuong_sat = 0; draft.carried = [null, null, null]; } }); engine.run.emitSave(); });
  await page.locator('.alchemy-rows button').nth(2).click();
  assert.equal(await page.locator('.alchemy-stage .gear-main').textContent(), 'Thiếu linh dược');
  assert.equal(await page.locator('.alchemy-carry').getAttribute('aria-disabled'), 'true');
  await page.keyboard.press('h');
  await page.waitForSelector('.craft-body', { state: 'detached' });
});

test('Yêu Hạch: thắng ải boss Chương 2 được một viên, hiện trong túi', async (page) => {
  await startStage(page, 'rung_thon');
  const first = await page.evaluate(() => { engine.run.finish('VICTORY'); return [engine.run.summary.yaoCores, engine.saves.loadSlot(0).yaoCores]; });
  assert.deepEqual(first, [0, 0]);
  await page.evaluate(() => engine.loading.requestStart('no_cu'));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'no_cu');
  const won = await page.evaluate(() => { engine.run.finish('VICTORY'); return [engine.run.summary.yaoCores, engine.saves.loadSlot(0).yaoCores]; });
  assert.deepEqual(won, [1, 1]);
  await page.evaluate(() => engine.run.enterVillage());
  await page.waitForSelector('.village-bag');
  await page.locator('.village-bag').click();
  await page.locator('#bag-slots [aria-label*="Yêu Hạch"]').first().click();
  assert.ok((await page.locator('.goods-panel h2').textContent()).includes('Yêu Hạch'));
});

test('Phường thị: ba người chào, F mở đúng bảng, sổ ký ức xem lại phim và thoại', async (page) => {
  await startStage(page, 'rung_thon');
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.foundation = 'pham'; draft.milestones = ['stage:rung_thon', 'stage:co_dam', 'challenge:foundation']; draft.story = ['prologue', 'film_thien_chau', 'situ_awaken', 'film_chuong2_mo', 'father_intro']; } });
    engine.run.openSlot();
    engine.bus.emit('cmd:village', { hub: 'market' });
  });
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE' && engine.run.hub === 'market');
  const stand = (x, z) => page.evaluate(([px, pz]) => { engine.player.blinkTo(px, pz + 1.2); }, [x, z]);
  const spots = await page.evaluate(async () => {
    const { MARKET_NPCS } = await import('/src/data/story.ts');
    return Object.values(MARKET_NPCS).map(({ position }) => [position.x, position.z]);
  });
  for (const [index, name] of ['Chưởng quầy', 'Người giao việc', 'Lão thuyết thư'].entries()) {
    await stand(...spots[index]);
    await page.locator('.village-greeting b', { hasText: name }).waitFor();
  }
  await page.keyboard.press('KeyF');
  await page.waitForSelector('.memory-list .memory-film');
  assert.ok(await page.locator('.memory-film').count() >= 2);
  await page.locator('.goods-panel .stage-enter').click();
  await page.waitForSelector('dialog.prologue');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.prologue', { state: 'detached', timeout: 20000 });
  await page.getByRole('tab', { name: 'Lời thoại' }).click();
  await page.locator('.memory-talk').first().click();
  assert.ok(await page.locator('.memory-lines li').count() >= 2);
});

test('Phường thị sống động: bồ câu bay khi tới gần, tu sĩ ngự kiếm bay qua, về thôn thì ẩn', async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.foundation = 'pham'; draft.milestones = ['stage:rung_thon', 'stage:co_dam', 'challenge:foundation']; draft.story = ['prologue', 'film_thien_chau', 'situ_awaken', 'film_chuong2_mo', 'father_intro']; } });
    engine.run.openSlot();
    engine.bus.emit('cmd:village', { hub: 'market' });
  });
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE' && engine.run.hub === 'market');
  assert.equal(await page.evaluate(() => engine.village.life.group.visible), true);
  await page.evaluate(() => { engine.village.life.decor.flightWait = 0; engine.player.blinkTo(-3.5, 9.5); });
  await page.waitForFunction(() => engine.village.life.fauna.pigeons.some((bird) => bird.mode === 'fly' || bird.mode === 'gone'));
  await page.waitForFunction(() => engine.village.life.decor.flyer.visible);
  // Người đi dạo đi theo đường của mình và dừng lại khi người chơi chắn trước mặt; người bán mời khi tới gần.
  await page.waitForFunction(() => [...engine.village.people.walkers, ...engine.village.people.vendors].every((p) => p.root.visible));
  await page.waitForFunction(() => engine.village.people.walkers[0].travelled > 0.5);
  await page.evaluate(() => {
    const { root, spec, next } = engine.village.people.walkers[0];
    const [x, z] = spec.route[next];
    const gap = Math.hypot(x - root.position.x, z - root.position.z) || 1;
    engine.player.blinkTo(root.position.x + ((x - root.position.x) / gap), root.position.z + ((z - root.position.z) / gap));
  });
  await page.waitForTimeout(500);
  const held = await page.evaluate(() => engine.village.people.walkers[0].travelled);
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => engine.village.people.walkers[0].travelled), held);
  await page.evaluate(() => { const { spec } = engine.village.people.vendors[0]; engine.player.blinkTo(spec.x + 1.5, spec.z); });
  await page.waitForFunction(() => engine.village.people.vendors[0].mesh.material.map.offset.x === 0.5);
  await page.evaluate(() => engine.run.enterVillage());
  await page.evaluate(() => engine.bus.emit('cmd:village', {}));
  await page.waitForFunction(() => engine.village.life.group.visible === false);
});

test('túi đồ và ghép tinh: ẩn món bằng 0, trạng thái trống, nút sang Chế tạo đúng viên, ghép và tách một chạm', async (page) => {
  await startStage(page, 'rung_thon');
  await page.evaluate(() => engine.run.enterVillage());
  await page.waitForSelector('.village-bag');
  const set = (crystals) => page.evaluate((row) => {
    engine.saves.transact(0, { apply: (draft) => { draft.crystals = [row.map(() => 0), row]; draft.herbs = { pham: 0, linh: 0, thuong: 0, tien: 0 }; } });
    engine.run.emitSave();
  }, crystals);
  await set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  await page.locator('.village-bag').click();
  assert.equal(await page.locator('#bag-slots .goods-slot').count(), 0);
  await page.waitForSelector('.bag-empty');
  await page.getByRole('tab', { name: 'Huyền Tinh' }).click();
  await page.waitForSelector('.bag-empty');
  assert.equal(await page.locator('.crystal-grid button').count(), 0);
  await page.locator('.bag-toggle input').check();
  assert.equal(await page.locator('.crystal-grid button').count(), 20);
  await page.locator('.bag-toggle input').uncheck();
  await set([0, 7, 0, 0, 0, 0, 0, 0, 0, 0]);
  await page.waitForSelector('.crystal-grid button');
  assert.equal(await page.locator('.crystal-grid button').count(), 1);
  assert.equal(await page.locator('.goods-panel .crystal-actions').count(), 0);
  await page.getByRole('button', { name: 'Tới Ghép tinh' }).click();
  await page.waitForSelector('.fusion-altar');
  assert.ok((await page.locator('.goods-panel h2').textContent()).includes('cấp 2'));
  const count = () => page.evaluate(() => engine.saves.loadSlot(0).crystals[1].slice(0, 3));
  await page.getByRole('button', { name: 'Ghép thành 1 viên cấp 3' }).click();
  assert.deepEqual(await count(), [0, 4, 1]);
  await page.getByRole('button', { name: 'Tách (1 → 3)' }).click();
  await page.getByRole('button', { name: 'Tách thành 3 viên cấp 1' }).click();
  assert.deepEqual(await count(), [3, 3, 1]);
  // Cấp 1 không tách được: chế độ tự về Ghép.
  await page.locator('.crystal-panel').nth(1).locator('.crystal-grid button').first().click();
  await page.waitForSelector('.forge-modes button[aria-pressed="true"]:has-text("Ghép")');
  await page.keyboard.press('h');
  await page.waitForSelector('.craft-body', { state: 'detached' });
  // Khung phải: linh dược ghi đan phương dùng nó và ải rơi; nút Sắp xếp đổi vòng.
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.materials.huyet_sam = 1; draft.materials.han_tam = 5; draft.recipes = ['hoi_xuan']; } });
    engine.run.emitSave();
  });
  await page.keyboard.press('b');
  await page.getByRole('tab', { name: 'Linh dược' }).click();
  await page.locator('#bag-slots .goods-slot').first().click();
  assert.match(await page.locator('.bag-usage').innerText(), /Hồi Xuân Đan\s*Đã học/);
  assert.deepEqual(await page.locator('.bag-sources li').allTextContents(), ['Rời Hằng Nhạc', 'Nợ cũ']);
  assert.equal(await page.locator('.bag-count').textContent(), '2 loại');
  await page.locator('.bag-sort').click();
  assert.equal(await page.locator('#bag-slots .goods-slot b').first().textContent(), '5');
  await page.keyboard.press('b');
  // Thử thách chế tạo và luyện đan: trao ngay ở thôn khi đủ điều kiện, mỗi cái một lần.
  const claimed = await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.crystals[1][4] = 1; draft.tally.brews = 1; } });
    engine.run.slotElixir(0, null);
    return engine.saves.loadSlot(0).milestones.filter((each) => /first_brew|crystal_|brew_master/.test(each));
  });
  assert.deepEqual(claimed, ['challenge:first_brew', 'challenge:crystal_5']);
});

test('linh dược: chỉ thắng Hậu sơn và Cổ Đàm mới rơi một gốc, ghép ba thành một, mua đan trừ đúng giá, không âm, tải lại vẫn còn', async (page) => {
  const countHerbs = () => page.evaluate(() => Object.values(engine.saves.loadSlot(0).herbs).reduce((sum, count) => sum + count, 0));
  await startStage(page, 'rung_thon');
  await win(page);
  assert.equal(await countHerbs(), 0, 'ải đầu không rơi linh dược');
  // Vào thẳng sân, bỏ qua thứ tự mở ải và phim giới thiệu.
  await page.evaluate(() => engine.loading.requestStart('stage_1'));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'stage_1');
  await page.waitForSelector('.summary', { state: 'detached' });
  await win(page);
  assert.equal(await countHerbs(), 1);
  await page.waitForTimeout(700);
  await page.evaluate(() => engine.bus.emit('cmd:village', {}));
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  if (await page.evaluate(() => engine.story.isFilmPlaying)) {
    await page.waitForSelector('.prologue');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.dialogue');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.dialogue', { state: 'detached' });
  }
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.herbs = { pham: 3, linh: 0, thuong: 0, tien: 0 }; draft.stones = 10500; } });
    engine.run.emitSave();
  });
  await page.waitForSelector('.village-bag'); // HUD của thôn đã dựng thì phím B mới có người nghe.
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'Ghép 3 → 1' }).first().click();
  // Chính cú bấm phải ghép được: lệnh gọi thừa phía dưới không được che việc nút không ăn.
  await page.waitForFunction(() => engine.saves.loadSlot(engine.saves.activeSlot).herbs.pham === 0);
  await page.keyboard.press('b');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await page.evaluate(() => engine.player.position.set(7.4, 0, 3.4));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Mua' }).click();
  await page.evaluate(() => { engine.bus.emit('cmd:pill-buy', {}); engine.bus.emit('cmd:herb-fuse', { grade: 'pham' }); });
  const held = () => page.evaluate(() => {
    const { herbs, foundationPills, stones } = engine.saves.loadSlot(0);
    return { herbs, foundationPills, stones };
  });
  const expected = { herbs: { pham: 0, linh: 1, thuong: 0, tien: 0 }, foundationPills: 1, stones: 500 };
  assert.deepEqual(await held(), expected);
  // Đủ tiền cũng không bán thêm khi đang có sẵn đan, hoặc đã đột phá rồi.
  const buyRich = (patch) => page.evaluate((values) => {
    engine.saves.transact(0, { apply: (draft) => Object.assign(draft, values) });
    engine.run.emitSave();
    engine.bus.emit('cmd:pill-buy', {});
    const { foundationPills, stones } = engine.saves.loadSlot(0);
    return { foundationPills, stones };
  }, patch);
  assert.deepEqual(await buyRich({ stones: 30000 }), { foundationPills: 1, stones: 30000 });
  await page.getByText('Đang có sẵn một viên').waitFor();
  assert.equal(await page.getByRole('button', { name: 'Mua' }).getAttribute('aria-disabled'), 'true');
  assert.deepEqual(await buyRich({ foundationPills: 0, foundation: 'pham' }), { foundationPills: 0, stones: 30000 });
  await page.getByText('Đã đột phá Trúc Cơ, không cần đan nữa.').waitFor();
  await page.reload();
  await openGame(page);
  assert.deepEqual(await held(), { ...expected, foundationPills: 0, stones: 30000 });
});

test('đột phá: đủ điều kiện thì trừ đúng một gốc và một đan, nâng phẩm không tốn đan, tải lại vẫn còn', async (page) => {
  await enterVillage(page);
  const give = (patch) => page.evaluate((values) => {
    engine.saves.transact(0, { apply: (draft) => Object.assign(draft, values) });
    engine.run.emitSave();
  }, patch);
  const read = () => page.evaluate(() => {
    const save = engine.saves.loadSlot(0);
    return { foundation: save.foundation, herbs: save.herbs, pills: save.foundationPills };
  });
  const breakThrough = async (notices = 0) => {
    await page.evaluate(() => engine.player.position.set(-21.5, 0, 0.4));
    await page.waitForSelector('.village-talk');
    await page.keyboard.press('f');
    await page.getByRole('button', { name: 'Đột phá', exact: true }).click();
    await page.getByRole('button', { name: 'Đột phá ngay' }).click();
    await page.getByRole('button', { name: 'Bỏ qua' }).click();
    // Chỉ lần đột phá vừa đạt thử thách mới báo.
    await page.waitForSelector('.foundation-done');
    assert.equal(await page.locator('.challenge-earned li').count(), notices);
    await page.getByRole('button', { name: 'Tiếp tục tu luyện' }).click();
    await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  };
  await give({ cultivation: 26, perksSeen: ['reroll', 'startCard', 'magnet'], tamMa: 'dia', foundationPills: 1, herbs: { pham: 1, linh: 0, thuong: 1, tien: 1 } });
  // Ô này cũng đủ điều kiện thử thách Tâm ma mà chưa trao, nên lần này báo cả hai.
  await breakThrough(2);
  assert.deepEqual(await read(), { foundation: 'dia', herbs: { pham: 1, linh: 0, thuong: 0, tien: 1 }, pills: 0 });
  assert.ok(await page.evaluate(() => engine.statSheet.listModifiers().some(({ from }) => from === 'foundation')));
  // Lệnh thừa khi chưa đủ điều kiện không được trừ gì.
  await page.evaluate(() => engine.bus.emit('cmd:breakthrough', {}));
  assert.equal((await read()).herbs.tien, 1);
  await give({ tamMa: 'thien' });
  await breakThrough();
  assert.deepEqual(await read(), { foundation: 'thien', herbs: { pham: 1, linh: 0, thuong: 0, tien: 0 }, pills: 0 });
  await page.reload();
  await openGame(page);
  assert.equal((await read()).foundation, 'thien');
  await page.evaluate(() => engine.bus.emit('cmd:village', {}));
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  // Người đã đột phá mở lại ô lưu là tự có chỉ số mới và hào quang.
  await page.waitForFunction(() => engine.statSheet.values.critChance > 0 && engine.player.rig.aura.group.visible);
});

test('tâm ma: từ đài bế quan, chỉ có bóng đen, đếm đòn trúng, thua thì thử lại, không ghi bản lưu', async (page) => {
  await enterVillage(page);
  await enterDuel(page);
  const before = await page.evaluate(() => JSON.stringify(engine.saves.loadSlot(0)));
  const state = await page.evaluate(() => {
    window.drive(8);
    const enemies = engine.enemies.active.map((enemy) => [enemy.isBoss, enemy.maxHp]);
    return { enemies, skills: engine.upgrades.hasPending, slots: engine.upgrades.loadout.length };
  });
  assert.deepEqual(state, { enemies: [[true, 6000]], skills: false, slots: 2 });
  // Đứng yên chịu đòn tới khi thua: số đòn đếm trên HUD phải lớn hơn 0.
  await page.evaluate(() => window.drive(120));
  await page.waitForSelector('.summary');
  assert.equal(await page.evaluate(() => engine.run.outcome !== null), true);
  assert.match(await page.locator('.summary').innerText(), /Trúng đòn\s+[1-9]/);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await page.waitForSelector('.duel-bar');
  assert.match(await page.locator('.duel-bar').innerText(), /Trúng đòn\s+0/);
  assert.equal(await page.evaluate(() => JSON.stringify(engine.saves.loadSlot(0))), before);
});

test('tâm ma: dịch chuyển ra sau lưng rồi chém, nửa máu thì gọi lôi kiếp và chém liền ba lần', async (page) => {
  await enterVillage(page);
  await enterDuel(page);
  const run = await page.evaluate(() => {
    window.drive(8);
    const boss = engine.boss.current;
    engine.player.isImmortal = true;
    const force = (kind, strikes) => {
      engine.enemyAttacks.reset();
      if (boss.specialPhase !== 'NONE') boss.endSpecial();
      boss.specialIndex = boss.specials.findIndex((special) => special.kind === kind && (!strikes || special.strikes === strikes));
      boss.specialCooldown = 0;
      for (let i = 0; i < 600 && !(boss.specialPhase === 'ACTIVE' && boss.special.kind === kind); i++) engine.simulate(1 / 60);
    };
    engine.player.position.set(0, 0, 0);
    boss.position.set(5, 0, 0);
    force('blink', 1);
    const behind = boss.position.x < engine.player.position.x;
    window.drive(1);
    engine.combat.hurt(boss, { damage: boss.maxHp * 0.6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    window.drive(2);
    let blinks = 0;
    engine.enemyAttacks.reset();
    force('blink', 3);
    let last = boss.position.clone();
    blinks = 1;
    for (let i = 0; i < 180 && boss.special.kind === 'blink' && boss.specialPhase === 'ACTIVE'; i++) {
      const before = boss.specialTime;
      engine.simulate(1 / 60);
      if (boss.specialPhase === 'ACTIVE' && boss.specialTime < before) blinks++;
    }
    let casts = 0;
    const cast = engine.enemyAttacks.context.strikes.cast;
    engine.enemyAttacks.context.strikes.cast = function (...args) { casts++; cast.apply(this, args); };
    force('thunder');
    window.drive(2);
    return { behind, phase: boss.phaseIndex, blinks, casts: casts >= 3 };
  });
  assert.deepEqual(run, { behind: true, phase: 1, blinks: 3, casts: true });
});

test('tâm ma: mượn hai chiêu đang mang, chiêu nào đứng yên cũng trúng đúng một lần, dây leo giữ chân ngắn', async (page) => {
  await enterVillage(page);
  await enterDuel(page);
  const run = await page.evaluate(() => {
    window.drive(8);
    const boss = engine.boss.current;
    const borrowed = [...new Set(boss.specials.filter(({ kind }) => kind === 'mimic').map(({ spell }) => spell))];
    const equipped = engine.upgrades.loadout.filter((id) => borrowed.includes(id)).length;
    const template = boss.specials.find(({ kind }) => kind === 'mimic');
    engine.player.isImmortal = true;
    const hits = {};
    for (const spell of ['sword', 'fireSnake', 'iceSpikes', 'vines', 'mountainSeal', 'soulSeal']) {
      window.drive(2);
      engine.enemyAttacks.reset();
      if (boss.specialPhase !== 'NONE') boss.endSpecial();
      engine.player.position.set(0, 0, 0);
      boss.position.set(2.5, 0, 0);
      boss.specials = [{ ...template, spell, maxRange: Infinity, damage: 1 }];
      boss.specialIndex = 0;
      boss.specialCooldown = 0;
      const before = engine.duel.hits;
      let started = false;
      let rooted = false;
      for (let i = 0; i < 600; i++) {
        engine.simulate(1 / 60);
        rooted ||= engine.player.rootTime > 0;
        if (boss.specialPhase !== 'NONE') started = true;
        else if (started) boss.specialCooldown = 100;
      }
      hits[spell] = [engine.duel.hits - before, rooted];
    }
    return { equipped, hits };
  });
  assert.deepEqual(run, {
    equipped: 2,
    hits: { sword: [1, false], fireSnake: [1, false], iceSpikes: [1, false], vines: [1, true], mountainSeal: [1, false], soulSeal: [1, false] },
  });
});

test('tâm ma: giữ khoảng cách vẫn bị đánh, vòng đỏ giữ tới lúc ấn chạm đất, bị ngắt thì cất hình, tên chiêu hiện trên đầu', async (page) => {
  await enterVillage(page);
  await enterDuel(page);
  const run = await page.evaluate(() => {
    window.drive(8);
    const boss = engine.boss.current;
    const { player } = engine;
    player.isImmortal = true;
    const all = boss.specials;
    const slam = all.find(({ kind }) => kind === 'slam');
    const seal = { ...all.find(({ kind }) => kind === 'mimic'), spell: 'mountainSeal', windup: 1, maxRange: Infinity };
    const prepare = (specials, distance) => {
      window.drive(2);
      engine.enemyAttacks.reset();
      engine.mimicArts.reset();
      if (boss.specialPhase !== 'NONE') boss.endSpecial();
      player.position.set(0, 0, 0);
      boss.position.set(distance, 0, 0);
      boss.specials = specials;
      boss.specialIndex = 0;
      boss.specialCooldown = 0;
    };
    const isWarning = () => engine.enemyAttacks.slots.some(({ warnings }) => warnings.some(({ mesh }) => mesh.visible));
    const sealArt = engine.mimicArts.seal.object.parent;

    prepare([slam, seal], 8);
    let skipped = false;
    for (let i = 0; i < 180; i++) {
      boss.position.set(player.position.x + 8, 0, player.position.z);
      engine.simulate(1 / 60);
      skipped ||= boss.specialPhase !== 'NONE' && boss.special.kind === 'mimic';
    }

    prepare([seal], 3);
    const before = engine.duel.hits;
    let warnedAtHit = false;
    for (let i = 0; i < 300 && engine.duel.hits === before; i++) {
      const warned = isWarning();
      engine.simulate(1 / 60);
      if (engine.duel.hits > before) warnedAtHit = warned;
    }

    prepare([seal], 3);
    for (let i = 0; i < 300 && boss.specialPhase !== 'ACTIVE'; i++) engine.simulate(1 / 60);
    const wasShown = sealArt.visible;
    boss.stun(2);
    engine.simulate(1 / 60);
    return { skipped, warnedAtHit, wasShown, isShown: sealArt.visible };
  });
  assert.deepEqual(run, { skipped: true, warnedAtHit: true, wasShown: true, isShown: false });
  await page.waitForSelector('.skill-foe', { state: 'attached' });
  assert.equal(await page.locator('.skill-foe').innerText(), 'Trấn Sơn Ấn');
});

test('menu: không ra quái, chỉ có một vòng lặp', async (page) => {
  await page.evaluate(() => window.drive(20));
  const { phase, enemies, loops } = await look(page, () => ({
    phase: engine.run.phase, enemies: engine.enemies.active.length, loops: engine.constructor.activeLoops,
  }));
  assert.deepEqual({ phase, enemies, loops }, { phase: 'MENU', enemies: 0, loops: 1 });
});

test('menu: hình nền tự đổi, hình cũ còn nguyên bên dưới, và sân vẫn được vẽ khi vào ván', async (page) => {
  const states = () => page.locator('.menu-backdrop img').evaluateAll((images) => images.map((image) => image.dataset.state));
  assert.deepEqual(await states(), ['current', 'idle', 'idle']);
  await page.waitForFunction(() => document.querySelectorAll('.menu-backdrop img')[1].dataset.state === 'current');
  assert.deepEqual(await states(), ['previous', 'current', 'idle']);
  const frame = await look(page, () => engine.renderer.info.render.frame);
  await start(page);
  await page.waitForFunction((before) => engine.renderer.info.render.frame > before, frame);
});

test('nhật ký: mở từ số version, không có dòng nội bộ, xem thêm được, đóng bằng Esc', async (page) => {
  await page.locator('.start-menu .version').click();
  await page.waitForSelector('.dialog .release');
  const releases = page.locator('.dialog .release');
  assert.equal(await releases.count(), 10);
  // Bản mới nhất chỉ có dòng nội bộ thì không hiện, nên cũng không có nhãn bản đang chạy.
  const [, latest] = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(/^## /m);
  const isShown = /^- \[(?!Công cụ dev|Tài liệu)/m.test(latest);
  assert.equal(await page.locator('.dialog .release-now').count(), isShown ? 1 : 0);
  while (await page.locator('.changelog-more').count()) await page.locator('.changelog-more').click();
  assert.ok(await releases.count() > 10);
  assert.equal(await page.locator('.dialog :is(.tag-dev, .tag-docs)').count(), 0);
  assert.ok(await page.locator('.dialog .tag-feature').count() > 0);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.dialog', { state: 'detached' });
});

test('skin: Hắc Bào khoá ở trang Skin, mở rồi mặc được, đứng yên chỗ cũ, đủ ảnh, có nội tại, tải lại vẫn nhớ', async (page) => {
  const read = () => page.evaluate(() => {
    const { preset } = window.engine.player;
    const { id, guardColor, spriteSheet, figure, weapon: { slashColor, slam: { color, ...slam }, ...weapon }, ...stats } = preset;
    return { id, numbers: { ...stats, weapon, slam } };
  });
  const mortal = await read();
  assert.equal(mortal.id, 'phamNhan');
  await enterVillage(page);
  await page.waitForSelector('.loading-screen', { state: 'detached' });
  await page.evaluate(() => engine.player.position.set(-6, 0, -4));
  await page.click('.village-character');
  await page.getByRole('tab', { name: 'Skin' }).click();
  await page.click('[data-skin="hacBao"]');
  assert.equal(await page.locator('.stage-panel .stage-enter').getAttribute('aria-disabled'), 'true');
  await page.evaluate(() => {
    engine.saves.transact(engine.saves.activeSlot, { apply: (draft) => { draft.skins = ['hacBao']; } });
    engine.run.refreshSlot();
  });
  await page.click('.stage-panel .stage-enter[aria-disabled="false"]');
  await page.waitForFunction(() => window.engine.player.preset.id === 'hacBao');
  assert.deepEqual(await look(page, () => [engine.run.phase, engine.player.position.x, engine.player.position.z]), ['VILLAGE', -6, -4]);
  await closeDialogs(page);
  // Máu gốc mỗi skin khác nhau là cố ý; mọi chỉ số còn lại phải giống Phàm Nhân.
  assert.deepEqual((await read()).numbers, { ...mortal.numbers, maxHp: 100 });
  assert.deepEqual(await look(page, () => [engine.stats.critChance, engine.stats.damage]), [0.03, 1.03]);
  await page.waitForFunction(() => window.engine.player.rig.sheet.data?.animations.MOVE.frames.length === 8);
  // Animator nhận sheet mới ở lượt cập nhật kế tiếp của thôn.
  await page.waitForFunction(() => window.engine.player.animator.sheet === window.engine.player.rig.sheetData);
  // Dáng đâm (ô 18) phải hiện đúng lúc đòn trúng, không sớm hay muộn hơn.
  assert.equal(await page.evaluate(() => {
    const { animator } = window.engine.player;
    const { frames } = animator.sheet.animations.ATTACK;
    return frames[Math.floor(0.35 * frames.length)];
  }), 18);
  await start(page);
  await openGame(page);
  assert.equal((await read()).id, 'hacBao');
});

test('sân: nạp được sân hậu sơn, file hỏng thì báo, thử lại được, hoặc chơi với sân vẽ bằng code', async (page) => {
  const arena = () => look(page, () => engine.arena.group.children.map(({ name, children }) => ({ name, parts: children.length })));
  await start(page);
  // Sân cũ phải được gỡ hẳn, còn lại sàn, trận đồ, nền đất, bóng bake sẵn và một nhóm vật thể.
  assert.deepEqual(await arena(), [{ name: 'arenaModel', parts: 5 }]);
  const names = await look(page, () => ['stone', 'bamboo', 'leaves', 'grass', 'glow'].filter((name) => !engine.arena.group.getObjectByName(name)));
  assert.deepEqual(names, []);

  // File hỏng chứ không chặn hẳn, vì lỗi mạng sẽ tự hiện trong console.
  await page.route('**/props.glb', (route) => route.fulfill({ body: 'broken' }));
  await openGame(page);
  const enter = () => page.evaluate((stage) => engine.bus.emit('cmd:start', { stage }), STAGE);
  await enter();
  await page.click('.loading-actions button:last-child');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.equal(await page.locator('.loading-screen').count(), 0);
  assert.ok((await arena())[0].parts > 20);
  // Về menu rồi vào lại: hết hỏng thì bấm Thử lại là có sân thật.
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  await enter();
  await page.waitForSelector('.loading-actions');
  assert.equal(await look(page, () => engine.run.phase), 'MENU');
  await page.unroute('**/props.glb');
  await page.click('.loading-actions .primary');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.deepEqual(await arena(), [{ name: 'arenaModel', parts: 5 }]);
});

test('sân: máy chủ không báo dung lượng thì thanh tiến độ vẫn chạy theo dữ liệu về, và không bị coi là đứng', async (page) => {
  const { hostname, port } = new URL(address);
  // Đứng giữa trang và dev server, trả mô hình theo từng khúc không kèm Content-Length, như Vercel khi nén file.
  const proxy = http.createServer((request, response) => {
    http.get({ hostname, port, path: request.url, headers: { ...request.headers, host: `${hostname}:${port}` } }, async (source) => {
      if (!request.url.includes('hau_son/props.glb')) {
        response.writeHead(source.statusCode, source.headers);
        source.pipe(response);
        return;
      }
      const chunks = [];
      for await (const chunk of source) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      response.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
      for (let i = 0; i < 10; i++) {
        response.write(body.subarray(Math.floor((body.length * i) / 10), Math.floor((body.length * (i + 1)) / 10)));
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      response.end();
    });
  });
  await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  try {
    await page.goto(`http://127.0.0.1:${proxy.address().port}/`);
    await openGame(page);
    const seen = await page.evaluate((stage) => new Promise((resolve) => {
      const steps = new Set();
      engine.bus.on('load:change', (state) => (state ? steps.add(state.progress) : engine.run.phase === 'PLAYING' && resolve([...steps])));
      engine.bus.emit('cmd:start', { stage });
    }), STAGE);
    assert.ok(seen.length >= 6, JSON.stringify(seen));
    assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
  } finally {
    proxy.closeAllConnections();
    proxy.close();
  }
});

test('loading: đang ở cửa sổ khác lúc tải xong thì ván và thôn bắt đầu ở trạng thái tạm dừng', async (page) => {
  await page.evaluate(() => { document.hasFocus = () => false; });
  await start(page);
  await page.waitForSelector('.pause-card');
  assert.deepEqual(await look(page, () => [engine.run.isPaused, engine.difficulty.time]), [true, 0]);
  await page.evaluate(() => engine.bus.emit('cmd:village', {}));
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  assert.equal(await look(page, () => engine.run.isPaused), true);
  await page.evaluate(() => { document.hasFocus = () => true; });
  await start(page);
  assert.equal(await look(page, () => engine.run.isPaused), false);
});

test('loading: ảnh dùng chung bị treo thì có nút thử lại, tải lại được hoặc ảnh về muộn đều vào game', async (page) => {
  const held = [];
  await page.route('**/yeu_lang.webp*', (route) => { held.push(route); });
  const stall = async () => {
    await openGame(page);
    assert.equal(await page.locator('.loading-actions').count(), 0);
    await page.evaluate(() => { engine.loading.context.shared.movedAt -= 21000; });
    await page.waitForSelector('.loading-actions');
  };
  await stall();
  await page.click('.loading-actions .primary');
  await page.waitForSelector('.loading-actions', { state: 'detached' });
  await page.waitForTimeout(200);
  assert.equal(held.length, 2);
  await held[1].continue();
  await page.waitForSelector('.loading-screen', { state: 'detached' });
  held.length = 0;
  await stall();
  await held[0].continue();
  await page.waitForSelector('.loading-screen', { state: 'detached' });
});

test('sân: bấm Bắt đầu khi sân chưa tải xong thì chờ, vào ván là thấy sân mới ngay', async (page) => {
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route('**/props.glb', async (route) => { await held; await route.continue(); });
  await openGame(page);
  await openStages(page);
  await page.click('.stage-enter');
  await page.waitForSelector('.loading-screen[data-map]');
  assert.match(await page.locator('.loading-body').innerText(), /Rừng gần thôn/);
  // Phím không đóng được màn hình này và không lọt tới menu.
  for (const key of ['Escape', 'Escape', 'Enter']) await page.keyboard.press(key);
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.loading-screen[open]').count(), 1);
  // Ba ảnh đã xong, file lớn còn bị giữ, nên thanh dừng giữa chừng.
  const ratio = Number(await page.locator('.loading-bar').getAttribute('aria-valuenow'));
  assert.ok(ratio > 20 && ratio < 50, `tiến độ ${ratio}`);
  assert.equal(await look(page, () => engine.run.phase), 'MENU');
  // Ghi lại sân đang hiện đúng lúc ván bắt đầu.
  await page.evaluate(() => engine.bus.on('flow:change', ({ phase }) => {
    window.arenaAtStart ??= phase === 'PLAYING' ? engine.arena.group.children.map(({ name }) => name) : undefined;
  }));
  release();
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.deepEqual(await look(page, () => window.arenaAtStart), ['arenaModel']);
});

test('sân: đổi qua lại giữa hai sân, đúng cỡ và vật cản, bộ nhớ GPU không tăng', async (page) => {
  // Mượn màn 1 cho một sân thử nhỏ hơn, không có cột, trời khác màu, và chỉ có Âm Hồn.
  await page.evaluate(async () => {
    const find = (name) => performance.getEntriesByType('resource').map((entry) => entry.name).find((url) => url.includes(name));
    const { ARENAS } = await import(find('/data/arenas.ts'));
    const { STAGES } = await import(find('/data/stages.ts'));
    ARENAS.small = { ...ARENAS.hau_son, halfSize: 14, pillars: [], buildings: [], skyColor: 0x402010 };
    Object.assign(STAGES.stage_1, { arena: 'small', enemies: ['am_hon'] });
  });
  await openCollection(page);
  const play = async (stage) => {
    await page.evaluate((id) => engine.bus.emit('cmd:start', { stage: id }), stage);
    await page.waitForFunction((id) => engine.run.phase === 'PLAYING' && engine.run.stage === id, stage);
    await page.waitForTimeout(150); // Vài khung hình, để mọi thứ của sân mới lên GPU.
    const seen = await look(page, () => {
      const { arena, difficulty, spawner, renderer, background } = engine;
      const counts = { ...spawner.queue };
      difficulty.composeWave(counts, 20);
      return {
        half: arena.halfSize, boxes: arena.boxes.length, children: arena.group.children.map(({ name }) => name), sky: background.getHex(),
        kinds: Object.keys(counts).filter((id) => counts[id] > 0), geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      };
    });
    await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
    return seen;
  };
  const rounds = [];
  for (let i = 0; i < 6; i++) rounds.push([await play('trial'), await play('stage_1')]);
  const shape = ({ geometries, textures, ...rest }) => rest;
  for (const [large, small] of rounds) {
    assert.deepEqual(shape(large), { half: 16.5, boxes: 14, children: ['arenaModel'], sky: 0x24594d, kinds: ['am_hon', 'yeu_lang', 'thach_ma'] });
    assert.deepEqual(shape(small), { half: 14, boxes: 0, children: ['arenaModel'], sky: 0x402010, kinds: ['am_hon'] });
  }
  // Hai lượt đầu còn nạp những thứ chỉ hiện lúc chơi, nên so từ lượt thứ ba.
  const memory = rounds.map((pair) => pair.map(({ geometries, textures }) => [geometries, textures]));
  assert.deepEqual(memory[5], memory[2], JSON.stringify(memory));
});

test('rào trận pháp: khép lại khi boss chạm đất, đẩy người và rương vào trong, chặn ở mép và mở ra khi boss chết', async (page) => {
  await openGame(page);
  await start(page);
  const result = await look(page, () => {
    const { player, chests, arena, barrier, bus } = engine;
    cancelAnimationFrame(engine.frame);
    player.isImmortal = true;
    engine.spawner.breather = Infinity;
    const run = (seconds) => { for (let i = 0; i < seconds * 60; i++) engine.simulate(1 / 60); };
    const full = arena.halfSize;
    player.position.set(15, 0, 9.5);
    chests.drop(-15, -3);
    bus.emit('cmd:boss', {});
    run(2);
    const marking = { phase: barrier.phase, half: arena.halfSize, x: player.position.x };
    run(3);
    const boss = engine.boss.current;
    const closed = {
      phase: barrier.phase, half: arena.halfSize, isPlayerIn: arena.isInside(player.position, player.preset.radius - 0.01),
      isChestIn: arena.isInside(chests.active[0].position, 0.5), isBossIn: arena.isInside(boss.position, boss.radius - 0.01),
    };
    player.position.set(0, 0, 10);
    engine.input.setVirtualMove(0, 1);
    run(1);
    engine.input.setVirtualMove(0, 0);
    const pushedOut = player.position.z;
    boss.definition = { ...boss.definition, phases: undefined };
    engine.combat.hurt(boss, { damage: 1e9, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    run(2);
    return { full, marking, closed, pushedOut, radius: player.preset.radius, after: { half: arena.halfSize, isVisible: barrier.group.visible } };
  });
  assert.deepEqual(result.marking, { phase: 'MARKING', half: result.full, x: 15 });
  assert.deepEqual(result.closed, { phase: 'STANDING', half: 11, isPlayerIn: true, isChestIn: true, isBossIn: true });
  assert.ok(result.pushedOut <= 11 - result.radius + 0.001, `đi xuyên rào tới ${result.pushedOut}`);
  assert.deepEqual(result.after, { half: result.full, isVisible: false });
});

test('nhà cửa: quái sinh sau nhà thì vòng qua và vào được sân', async (page) => {
  await openGame(page);
  await start(page);
  const slow = await look(page, () => {
    cancelAnimationFrame(engine.frame);
    engine.player.isImmortal = true;
    const late = [];
    for (const [x, z] of [[0, -30], [-30, -6], [30, -6], [-13.2, -28], [13.2, -28], [0, -21.7]]) {
      for (const playerX of [-9, 0, 9]) {
        engine.spawner.breather = Infinity;
        engine.difficulty.restart(); // Chạy lâu hơn một màn, không để boss ra giữa chừng.
        engine.player.position.set(playerX, 0, 0);
        const enemy = engine.enemies.acquire();
        enemy.spawn('thach_ma', x, z, { hp: 1e6, damage: 0, speed: 1 });
        let time = 0;
        for (; time < 12 && !enemy.isInside; time += 1 / 60) engine.simulate(1 / 60);
        if (!enemy.isInside) late.push([x, z, playerX]);
        enemy.vanish();
      }
    }
    return late;
  });
  assert.deepEqual(slow, []);
});

test('cài đặt: con trượt khớp số phần trăm, tắt tiếng làm mờ âm lượng, đóng được bằng cả bốn cách', async (page) => {
  const open = () => page.locator('.settings-button').click();
  const closed = () => page.waitForSelector('.dialog', { state: 'detached' });
  await open();
  const sliders = await page.locator('.dialog input[type=range]').evaluateAll((inputs) => inputs.map((input) => [
    Math.round(((input.value - input.min) / (input.max - input.min)) * 100),
    parseInt(input.parentElement.querySelector('output').textContent, 10),
  ]));
  // Thanh cuối là cỡ HUD, từ 70% nên vị trí con trượt không trùng số ghi. Cửa sổ thử rộng 960px chỉ cho tới 115%.
  assert.deepEqual(sliders, [[100, 100], [100, 100], [100, 100], [100, 100], [100, 100], [67, 100]]);
  await page.locator('.dialog .toggle input').first().check();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.volume-sliders')).opacity === '0.45');
  await page.locator('#setting-music').fill('0.5');
  assert.equal(await look(page, () => engine.settings.music), 0.5);
  await page.locator('.dialog-close').click();
  await closed();
  await open();
  await page.locator('.dialog-body > .primary').click();
  await closed();
  await open();
  await page.keyboard.press('Escape');
  await closed();
  await open();
  await page.mouse.click(5, 5);
  await closed();
});

test('cảnh báo chiêu boss: đổi mức khi tạm dừng và được lưu, chỉ vùng của boss đổi, vệt sét của rồng không có khung đỏ', async (page) => {
  await summonDragon(page);
  // Làn đỏ chỉ báo trước lúc rồng chưa ra: hiện khi đang báo, tắt lúc rồng lao, và không hiện lại khi thành vệt sét.
  const lanes = await look(page, () => {
    const boss = engine.boss.current;
    engine.combat.resolveContact = () => {};
    engine.combat.hurt(boss, { damage: boss.maxHp, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    engine.player.invulnerable = 1e6;
    const result = [];
    for (let i = 0; i < 1200 && result.length < 3; i++) {
      engine.simulate(1 / 60);
      const slot = engine.enemyAttacks.slots.find(({ enemy }) => enemy === boss);
      if (boss.special.kind === 'skyFall' && boss.specialPhase === 'ACTIVE' && slot?.volleys === result.length) result.push(slot.warnings.map(({ mesh }) => mesh.visible));
    }
    return result;
  });
  assert.deepEqual(lanes, [[true], [false], [false, true]]);
  await page.keyboard.press('Escape');
  await page.locator('.pause-card button').nth(2).click();
  const style = () => look(page, () => engine.vfx.bossStyle.value);
  for (const [name, id, value] of [['Tối giản', 'minimal', 1], ['Tắt', 'off', 2], ['Đầy đủ', 'full', 0], ['Tắt', 'off', 2]]) {
    await page.locator('.dialog button', { hasText: name }).click();
    assert.equal(await style(), value);
    assert.equal((await saved(page, 'settings')).data.bossWarning, id);
  }
  // Tải lại trang thì mức đã chọn vẫn còn.
  await page.reload();
  await openGame(page);
  assert.equal(await style(), 2);
  // Quái thường dùng lại vùng cảnh báo của boss thì phải trở về kiểu đầy đủ.
  await start(page);
  const isBoss = await look(page, () => {
    const slot = engine.enemyAttacks.slots[0];
    const marks = [];
    for (const id of ['cuu_u_yeu_vuong', 'thach_ma']) {
      const enemy = engine.enemies.acquire();
      enemy.spawn(id, 3, 0, { hp: 1, damage: 0, speed: 1 });
      slot.enemy = enemy;
      slot.warnCircle(0, 0, 2);
      marks.push(slot.warnings[0].mesh.material.uniforms.uIsBoss.value);
      slot.release();
      enemy.vanish();
    }
    return marks;
  });
  assert.deepEqual(isBoss, [1, 0]);
});

test('đồ hoạ: đổi mức ngay trong ván và được lưu, chỉ cảnh vật đi qua tone mapping, bóng nhân vật sau quái còn stencil', async (page) => {
  await start(page);
  const state = () => look(page, () => ({
    shadow: engine.view.sun.shadow.mapSize.x, bloom: engine.graphics.bloom.renderTargetBright.width > 2, stencil: engine.graphics.target.stencilBuffer,
  }));
  assert.deepEqual(await state(), { shadow: 2048, bloom: true, stencil: true });
  await page.keyboard.press('Escape');
  await page.locator('.pause-card button').nth(2).click();
  await page.locator('.dialog button', { hasText: 'Cân bằng' }).click();
  assert.deepEqual(await state(), { shadow: 1024, bloom: false, stencil: true });
  assert.equal((await saved(page, 'settings')).data.graphics, 'balanced');
  await page.locator('.dialog button', { hasText: 'Cao' }).click();
  assert.deepEqual(await state(), { shadow: 2048, bloom: true, stencil: true });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.dialog', { state: 'detached' });
  await page.keyboard.press('Escape');
  await page.evaluate(() => { engine.player.invulnerable = 1e6; engine.bus.emit('cmd:horde-burst', { count: 30 }); window.drive(3); engine.bus.emit('cmd:boss', {}); window.drive(6); });
  const { toned, lit } = await look(page, () => {
    const toned = [];
    let lit = 0;
    engine.scene.traverse((object) => {
      for (const material of [object.material].flat()) {
        if (!material) continue;
        let top = object;
        while (top.parent !== engine.scene) top = top.parent;
        if (top !== engine.arena.group && top !== engine.environment.group && material.toneMapped) toned.push(object.name || material.type);
        if (top === engine.arena.group && material.envMap === engine.graphics.environmentMap) lit++;
      }
    });
    return { toned, lit };
  });
  assert.deepEqual(toned, []);
  assert.ok(lit > 3, `chỉ ${lit} vật liệu của sân có phản chiếu môi trường`);
});

test('tạm dừng: đồng hồ đứng yên, cài đặt không làm game chạy tiếp', async (page) => {
  await start(page);
  await page.evaluate(() => window.drive(5));
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-card');
  const time = await look(page, () => engine.difficulty.time);
  assert.ok(time >= 4.9);
  await page.locator('.pause-card button').nth(2).click();
  await page.focus('#setting-volume');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await look(page, () => engine.settings.volume), 0.95);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.dialog', { state: 'detached' });
  await page.waitForTimeout(300);
  assert.equal(await look(page, () => engine.difficulty.time), time);
  assert.equal(await look(page, () => engine.run.isPaused), true);
  await page.keyboard.press('Escape');
  await page.waitForFunction((before) => engine.difficulty.time > before, time);
});

test('bảng chỉ số: Tab mở và đóng, số khớp với engine, ghi rõ nguồn, không mở lúc chọn thẻ', async (page) => {
  await start(page);
  await page.evaluate(() => {
    engine.player.invulnerable = 1e6;
    Object.assign(engine.upgrades.passiveLevels, { maxHp: 1, damage: 2 });
    engine.bus.emit('cmd:pact', {});
    window.drive(1);
  });
  await page.keyboard.press('Tab');
  await page.waitForSelector('.dialog[data-wide]');
  assert.equal(await page.locator('.pause-card').count(), 0);
  const time = await look(page, () => engine.difficulty.time);
  const state = await look(page, () => ({ maxHp: engine.player.maxHp, damage: Math.round(engine.statSheet.values.damage * 1000) / 10 }));
  // Trang mở đầu là Trận này: thẻ đã lấy, tu vi và cấp của nó. Tiêu đề ghi tên ải và cấp nhân vật.
  assert.match(await page.locator('.dialog[data-wide] h1, .dialog[data-wide] h2').first().innerText(), /Cấp \d+/i);
  assert.equal(await page.locator('.stats-card[data-kind="pact"]').count(), 1);
  assert.match(await page.locator('[data-pick="passive:damage"]').innerText(), /Cấp 2\/5[\s\S]*\+16%/);
  assert.match(await page.locator('.stats-tribulation').innerText(), /11 giây/);
  // Thẻ chiêu Q hiện sẵn đủ số, sát thương ghi cả số gốc lẫn số sau buff.
  assert.match(await page.locator('[data-pick="special:slam"] .stats-numbers').innerText(), /Sát thương\s+32 → [\d.]+[\s\S]*Hồi chiêu\s+4s[\s\S]*Bán kính\s+2\.8/);
  assert.equal(await page.locator('.stats-card[data-pick^="skill:"] p:not(.element-effect), .stats-card[data-pick^="special:"] p:not(.element-effect)').count(), 0);

  // Phím mũi tên đổi trang: Chỉ số chia ba cột.
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.stats-columns');
  assert.equal(await page.locator('.stats-columns > [data-group]').count(), 3);
  const hp = page.locator('[data-stat="maxHp"]');
  assert.equal(await hp.locator('.stats-value b').innerText(), String(state.maxHp));
  assert.deepEqual(await hp.locator('.stats-pill b').allInnerTexts(), ['+15%', '-20%']);
  assert.equal(await page.locator('[data-stat="damage"] .stats-value b').innerText(), `${state.damage}%`);

  // Bấm tiếp phím mũi tên vẫn đổi trang, kể cả khi thẻ đang focus vừa bị gỡ.
  await page.keyboard.press('ArrowRight');
  await page.focus('[data-pick="special:slam"]');
  await page.keyboard.press('ArrowLeft');
  await page.waitForSelector('.stats-columns');
  await page.click('.tabs [data-tab="run"]');

  // Ma Khu làm hồi chiêu lâu hơn: thẻ chiêu ghi số mới ngay.
  await page.evaluate(() => { for (let i = 0; i < 2; i++) engine.bus.emit('cmd:pact', {}); engine.statSheet.set('pacts', [{ stat: 'cooldown', multiply: 1.2, from: 'ma_khu' }]); engine.run.emitProgress(); });
  await page.locator('[data-pick="special:slam"]').getByText('4.8s').waitFor();
  assert.match(await page.locator('.stats-tribulation').innerText(), /6\.5 giây.*5 giây/s);
  // Giữ phím từ lúc mở thì không tự đóng.
  await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab', repeat: true, bubbles: true })));
  assert.equal(await page.locator('.dialog[data-wide]').count(), 1);
  assert.equal(await look(page, () => engine.difficulty.time), time);
  await page.keyboard.press('Tab');
  await page.waitForFunction((before) => engine.difficulty.time > before, time);
  assert.equal(await page.locator('.dialog').count(), 0);

  // Esc cũng đóng và chơi tiếp luôn, không để lại bảng tạm dừng.
  await page.keyboard.press('Tab');
  await page.waitForSelector('.dialog[data-wide]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !engine.run.isPaused && !document.querySelector('.pause-card, .dialog'));

  // Mở từ bảng tạm dừng thì đóng lại vẫn đang dừng.
  await page.keyboard.press('Escape');
  await page.locator('.pause-card button').nth(1).click();
  await page.waitForSelector('.dialog[data-wide]');
  await page.keyboard.press('Tab');
  await page.waitForSelector('.dialog', { state: 'detached' });
  assert.equal(await look(page, () => engine.run.isPaused), true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !engine.run.isPaused);

  await page.evaluate(() => engine.events.emit('xp:collected', engine.upgrades.xpNeeded));
  await page.waitForSelector('.levelup');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('.dialog').count(), 0);
  assert.equal(await look(page, () => engine.run.isPaused), false);
});

test('tạm dừng: sân ngừng vẽ, mất hình thì tự tạm dừng và chơi tiếp được', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.player.invulnerable = 1e6; window.drive(2); engine.bus.emit('cmd:pause', { isPaused: true }); });
  // Chờ camera trôi từ góc máy của menu về chỗ xong.
  await page.waitForFunction(() => engine.sinceRender > 0.2);
  const drawn = await page.evaluate(async () => {
    // Mỗi khung hình gồm nhiều lượt vẽ của renderer, nên đếm ở đường vẽ.
    window.drawn = 0;
    const { render } = engine.graphics;
    engine.graphics.render = function (...args) { window.drawn++; return render.apply(this, args); };
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return window.drawn;
  });
  assert.ok(drawn >= 1 && drawn <= 4, `vẽ ${drawn} lần trong một giây`);
  await page.evaluate(() => engine.bus.emit('cmd:pause', { isPaused: false }));
  const before = await look(page, () => window.drawn);
  await page.waitForFunction((count) => window.drawn > count + 10, before);

  await page.evaluate(() => { window.gpu = engine.renderer.getContext().getExtension('WEBGL_lose_context'); window.gpu.loseContext(); });
  await page.waitForSelector('.pause-card');
  const time = await look(page, () => engine.difficulty.time);
  await page.evaluate(() => window.gpu.restoreContext());
  await page.waitForFunction(() => !engine.renderer.getContext().isContextLost());
  assert.equal(await look(page, () => engine.difficulty.time), time);
  await page.keyboard.press('Escape');
  await page.waitForFunction((paused) => engine.difficulty.time > paused, time);
});

test('boss: chỉ ra khi hết giờ của màn', async (page) => {
  await start(page);
  await page.evaluate((seconds) => {
    engine.bus.emit('cmd:immortal', { isImmortal: true });
    window.drive(seconds - 2);
  }, STAGE_SECONDS);
  assert.equal(await look(page, () => engine.boss.current), null);
  await page.evaluate(() => window.drive(8));
  assert.equal(await look(page, () => engine.boss.current?.isBoss), true);
});

test('boss giai đoạn 2: máu dừng ở nửa, gầm thì không mất máu và đẩy lùi, sau tuyệt kỹ thì có thêm Huyết Trận', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, combat, skills, bullets, input } = engine;
    skills.update = () => {};
    engine.spawner.startBossPhase();
    player.invulnerable = 1e6;
    window.drive(6);
    const boss = engine.boss.current;
    const hit = () => combat.hurt(boss, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    // Mốc này tới giữa lúc boss đang ra đòn và đạn đang bay.
    bullets.fireRing(boss.position.x, boss.position.z, { count: 8, speed: 1, range: 16, bulletRadius: 0.3, knockback: 0 }, 1, 0, 0, boss);
    player.position.set(boss.position.x + 2, 0, boss.position.z);
    player.velocity.set(0, 0);
    hit();
    const atRoar = {
      ratio: boss.currentHp / boss.maxHp, isAlive: boss.isAlive, isRoaring: boss.isRoaring, phase: boss.specialPhase,
      bullets: bullets.bullets.active.length, isIgnored: !hit(),
    };
    const from = player.position.distanceTo(boss.position);
    window.drive(1);
    const pushed = player.position.distanceTo(boss.position) - from;
    // Giai đoạn này mở đầu bằng tuyệt kỹ, nên chờ nó xong hẳn rồi mới xem thứ tự đòn thường.
    const frenzy = engine.systems.find((system) => 'echoes' in system);
    window.drive(0.5);
    for (let i = 0; i < 60 * 12 && (frenzy.isActive || boss.isStunned); i++) window.drive(1 / 60);
    const kinds = [];
    const begin = boss.beginSpecial;
    boss.beginSpecial = function (...args) { kinds.push([this.special.kind, bullets.isThreatening]); begin.apply(this, args); };
    window.drive(20);
    delete boss.beginSpecial;
    // Đo riêng một lượt Huyết Trận: đứng yên thì trúng, chạy bộ quanh boss thì không. Vòng chạy nằm giữa các cột.
    const barrage = (isWalking) => {
      let hits = 0;
      const receive = player.receiveHit;
      player.receiveHit = () => { hits++; return 'IGNORED'; };
      for (let turn = 0; turn < 12; turn++) {
        engine.enemyAttacks.reset();
        bullets.reset();
        if (boss.specialPhase !== 'NONE') boss.endSpecial();
        boss.specialIndex = boss.specials.findIndex(({ kind }) => kind === 'barrage');
        boss.specialCooldown = boss.stunTime = 0;
        boss.position.set(0, 0, 0);
        const heading = turn * 0.5;
        player.position.set(Math.cos(heading) * 3.2, 0, Math.sin(heading) * 3.2);
        for (let i = 0; i < 260 && (i < 5 || boss.specialPhase !== 'NONE'); i++) {
          const angle = Math.atan2(player.position.z, player.position.x);
          input.setVirtualMove(isWalking ? -Math.sin(angle) : 0, isWalking ? Math.cos(angle) : 0);
          window.drive(1 / 60);
        }
      }
      input.setVirtualMove(0, 0);
      player.receiveHit = receive;
      return hits;
    };
    return { atRoar, pushed, kinds, still: barrage(false), walking: barrage(true) };
  });
  assert.deepEqual(run.atRoar, { ratio: 0.5, isAlive: true, isRoaring: true, phase: 'NONE', bullets: 0, isIgnored: true });
  assert.ok(run.pushed > 1, `chỉ bị đẩy ${run.pushed}`);
  assert.deepEqual(run.kinds.slice(0, 3).map(([kind]) => kind).sort(), ['barrage', 'nova', 'pounce']);
  assert.ok(run.kinds.every(([kind, isThreatening]) => kind !== 'barrage' || !isThreatening), JSON.stringify(run.kinds));
  assert.ok(run.still >= 12, `đứng yên chỉ trúng ${run.still} lần`);
  // Mỗi vòng rơi lệch ngẫu nhiên. Lệch hết cỡ đúng hướng đang chạy thì mép vòng sượt qua người, nên cho phép một lần trong 60 vòng.
  assert.ok(run.walking <= 1, `chạy bộ vẫn trúng ${run.walking} lần`);
  await page.waitForSelector('.boss-bar[data-enraged="true"]');
  assert.equal(await page.locator('.boss-mark').count(), 1);
});

test('tuyệt kỹ tối thượng: ở mốc 50% và 25% tung đòn liên tục 5 giây, không choáng, xong thì kiệt sức', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, combat, skills, tribulation } = engine;
    const frenzy = engine.systems.find((system) => 'echoes' in system);
    skills.update = () => {};
    engine.spawner.startBossPhase();
    player.invulnerable = 1e6;
    window.drive(6);
    const boss = engine.boss.current;
    const slow = boss.specials.map(({ kind, windup, speed, count }) => ({ kind, windup, speed, count }));
    const hit = () => combat.hurt(boss, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    const scale = boss.damageScale;
    let kinds = [];
    const cast = frenzy.cast;
    frenzy.cast = function (...args) { cast.apply(this, args); kinds.push(this.previous.kind); };
    const rounds = [];
    let fast;
    for (let round = 0; round < 2; round++) {
      kinds = [];
      hit();
      fast ??= boss.specials.map(({ kind, windup, speed, count, fuse }) => ({ kind, windup, speed, count, fuse }));
      const ratio = boss.currentHp / boss.maxHp;
      const isEarly = frenzy.isActive;
      window.drive(1.3);
      boss.stun(1.5);
      const during = { isFrenzied: boss.isFrenzied, isStunned: boss.isStunned, damage: boss.damageScale / scale, isBlocked: tribulation.context.isBlocked() };
      // Đo tới lúc boss gượng dậy.
      let casting = 0;
      let rest = 0;
      let most = 0;
      for (let i = 0; i < 60 * 12 && frenzy.isActive; i++) {
        window.drive(1 / 60);
        if (boss.isFrenzied) casting += 1 / 60;
        most = Math.max(most, frenzy.slots.filter(({ enemy }) => enemy).length);
      }
      while (boss.isStunned && rest < 5) {
        window.drive(1 / 60);
        rest += 1 / 60;
      }
      const after = boss.damageScale / scale;
      window.drive(8);
      rounds.push({ ratio, isEarly, during, casting, rest, most, after, isActive: frenzy.isActive, kinds: [...kinds] });
    }
    // Đặt lại ván ngay giữa tuyệt kỹ.
    boss.pendingFrenzy = boss.definition.phases[1].frenzy;
    window.drive(1);
    const wasActive = frenzy.isActive;
    frenzy.reset();
    return { slow, fast, rounds, wasActive, left: frenzy.slots.filter(({ enemy }) => enemy).length };
  });
  const [lunge, ring, quake] = run.fast;
  assert.deepEqual([lunge.speed, ring.speed, ring.count], [run.slow[0].speed * 1.5, run.slow[1].speed * 1.5, run.slow[1].count]);
  assert.ok(Math.abs(lunge.windup - run.slow[0].windup / 1.5) < 1e-6 && quake.fuse === 0.8, JSON.stringify(run.fast));
  assert.deepEqual(run.rounds.map(({ ratio }) => ratio), [0.5, 0.25]);
  for (const [round, { isEarly, during, casting, rest, most, after, isActive, kinds }] of run.rounds.entries()) {
    // Mỗi mốc nổi giận cộng thêm sát thương: 1,2 ở mốc 50% và 1,4 ở mốc 25%. Trong tuyệt kỹ còn nhân 0,8.
    const rage = [1.2, 1.4][round];
    assert.deepEqual([isEarly, isActive, kinds.length], [false, false, 10]);
    assert.ok(kinds.every((kind, i) => kind !== kinds[i - 1]), kinds.join());
    assert.ok(kinds.filter((kind) => kind === 'pounce').length <= 2, kinds.join());
    assert.deepEqual([during.isFrenzied, during.isStunned, during.isBlocked], [true, false, true]);
    assert.ok(Math.abs(during.damage - 0.8 * rage) < 1e-6 && Math.abs(after - rage) < 1e-6, JSON.stringify([during, after]));
    assert.ok(casting > 4.5 && casting < 6.5, `tung đòn ${casting} giây`);
    assert.ok(rest > 1.8 && rest < 2.1, `kiệt sức ${rest} giây`);
    assert.ok(most >= 2, `chỉ chồng ${most} đòn`);
  }
  assert.deepEqual([run.wasActive, run.left], [true, 0]);
});

test('tuyệt kỹ tối thượng: tới mốc 25% giữa lượt đầu hoặc lúc đang kiệt sức thì gầm rồi tung lượt hai trọn vẹn', async (page) => {
  await start(page);
  // 3 giây là giữa lượt đầu, 'rest' là lúc vừa kiệt sức.
  for (const moment of [3, 'rest']) {
    const run = await page.evaluate((moment) => {
      const { player, combat, skills, enemies } = engine;
      const frenzy = engine.systems.find((system) => 'echoes' in system);
      skills.update = () => {};
      player.invulnerable = 1e6;
      for (const enemy of [...enemies.active]) enemy.vanish();
      window.drive(1);
      const boss = enemies.acquire();
      boss.spawn('cuu_u_yeu_vuong', 3, 3, { hp: 1, damage: 1, speed: 1 });
      boss.isInside = true;
      const hit = () => combat.hurt(boss, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
      hit();
      window.drive(1.3);
      if (moment === 'rest') while (boss.isFrenzied) window.drive(1 / 60);
      else window.drive(moment);
      const before = { isFrenzied: boss.isFrenzied, isStunned: boss.isStunned };
      hit();
      window.drive(0.5);
      const roaring = { isRoaring: boss.isRoaring, isFrenzied: boss.isFrenzied, isStunned: boss.isStunned, damage: boss.damageScale, slots: frenzy.slots.filter(({ enemy }) => enemy).length };
      let casts = 0;
      const cast = frenzy.cast;
      frenzy.cast = function (...args) { casts++; cast.apply(this, args); };
      window.drive(1);
      const second = { isFrenzied: boss.isFrenzied, isStunned: boss.isStunned, damage: Math.round(boss.damageScale * 100) / 100 };
      while (frenzy.isActive) window.drive(1 / 60);
      delete frenzy.cast;
      const end = { damage: boss.damageScale, isStunned: boss.isStunned, casts };
      boss.vanish();
      window.drive(1);
      return { before, roaring, second, end };
    }, moment);
    assert.deepEqual(run, {
      before: { isFrenzied: moment === 3, isStunned: moment !== 3 },
      roaring: { isRoaring: true, isFrenzied: false, isStunned: false, damage: 1.4, slots: 0 },
      second: { isFrenzied: true, isStunned: false, damage: Math.round(0.8 * 1.4 * 100) / 100 },
      end: { damage: 1.4, isStunned: true, casts: 10 },
    });
  }
});

test('boss nổi giận: đòn đang ra không bị choáng hay định thân ngắt, quái từ đợt 10 mạnh thêm', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { difficulty, player, spawner } = engine;
    engine.skills.update = () => {};
    player.invulnerable = 1e6;
    difficulty.beginWave(9);
    const early = { ...difficulty.scaleFor('minion') };
    const storm = difficulty.stormDamage;
    difficulty.beginWave(10);
    const late = difficulty.scaleFor('minion');
    const ratios = [late.hp / early.hp, late.damage / early.damage, late.speed / early.speed, difficulty.stormDamage / storm].map((v) => Math.round(v * 100) / 100);
    spawner.startBossPhase();
    window.drive(6);
    const boss = engine.boss.current;
    const attack = () => {
      engine.enemyAttacks.reset();
      if (boss.specialPhase !== 'NONE') boss.endSpecial();
      boss.beginSpecial(player.position.x, player.position.z, 20, 0, () => {});
    };
    attack();
    boss.stun(2);
    const calm = boss.specialPhase;
    engine.combat.hurt(boss, { damage: boss.maxHp * 0.6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    window.drive(1.4);
    attack();
    boss.stun(2);
    const isFrozen = boss.freeze(2);
    return { ratios, calm, raging: boss.specialPhase, isFrozen, isStunned: boss.isStunned };
  });
  assert.deepEqual(run, { ratios: [1.2, 1.2, 1.1, 1], calm: 'NONE', raging: 'WINDUP', isFrozen: false, isStunned: false });
});

test('nhiều giai đoạn: dừng ở từng mốc, trường bỏ trống lấy mặc định, quái thường cũng nổi giận được', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, combat, skills, enemies, spawner } = engine;
    skills.update = () => {};
    spawner.startBossPhase();
    player.invulnerable = 1e6;
    window.drive(3.5);
    const boss = engine.boss.current;
    const [rage] = boss.definition.phases;
    const { specials, frenzy, ...defaults } = rage;
    // Thêm giai đoạn cho lượt chơi này: mốc 70% không có đòn mới, mốc 30% có Huyết Trận và chạy nhanh gấp đôi.
    const phases = [{ ...defaults, hpRatio: 0.7 }, { ...defaults, specials, hpRatio: 0.3, speed: 2, growth: 0.5 }];
    boss.definition = { ...boss.definition, phases };
    engine.emitBoss(boss);
    window.drive(2);
    const hit = (enemy) => combat.hurt(enemy, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    const steps = [];
    for (let i = 0; i < 3; i++) {
      hit(boss);
      steps.push({ ratio: Math.round((boss.currentHp / boss.maxHp) * 100) / 100, phase: boss.phaseIndex, next: boss.special.kind, isAlive: boss.isAlive });
      if (boss.isAlive) window.drive(1.25);
    }
    return { defaults, steps, size: boss.size };
  });
  assert.deepEqual(run.defaults, { hpRatio: 0.5, roar: 1.2, pushRadius: 7, push: 14, speed: 1.5, stride: 1.1, damage: 1.2, cooldown: 0.54, tempo: 1.5, flight: 1.5, growth: 0.14, glow: 0.2, embers: 20 });
  assert.deepEqual(run.steps.map(({ ratio, phase, isAlive }) => [ratio, phase, isAlive]), [[0.7, 1, true], [0.3, 2, true], [0, 2, false]]);
  assert.equal(run.steps[1].next, 'barrage');
  assert.ok(run.size > 1.4, `hình chỉ to ${run.size}`);
});

test('nổi giận: vạch trên thanh máu theo số giai đoạn, quái thường cũng dùng được', async (page) => {
  await start(page);
  const marks = () => page.locator('.boss-mark').count();
  await page.evaluate(() => {
    engine.skills.update = () => {};
    engine.player.invulnerable = 1e6;
    engine.spawner.startBossPhase();
    window.drive(6);
    const boss = engine.boss.current;
    const [rage] = boss.definition.phases;
    boss.definition = { ...boss.definition, phases: [{ ...rage, hpRatio: 0.7 }, { ...rage, hpRatio: 0.3 }] };
    engine.emitBoss(boss);
  });
  await page.waitForFunction(() => document.querySelectorAll('.boss-mark').length === 2);
  const wolf = await page.evaluate(() => {
    const { boss, enemies, combat } = engine;
    const hurt = (enemy, damage) => combat.hurt(enemy, { damage, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    hurt(boss.current, 1e6);
    const enemy = enemies.acquire();
    enemy.spawn('yeu_lang', 5, 5, { hp: 1, damage: 1, speed: 1 });
    enemy.definition = { ...enemy.definition, phases: boss.current.definition.phases };
    hurt(enemy, 1e6);
    const result = { hp: Math.round(enemy.currentHp / enemy.maxHp * 10) / 10, isRoaring: enemy.isRoaring, kinds: enemy.specials.map(({ kind }) => kind) };
    enemy.vanish();
    return result;
  });
  assert.deepEqual(wolf, { hp: 0.7, isRoaring: true, kinds: ['pounce', 'barrage'] });
  await page.waitForFunction(() => document.querySelectorAll('.boss-mark').length === 1);
  assert.equal(await marks(), 1);
});

test('vòng sáng dưới chân: boss có khi đã chạm đất và mất khi chơi lại, người chơi luôn có, trong thôn có cả người cha và viên châu', async (page) => {
  await start(page);
  const rings = () => page.evaluate(() => {
    const shown = [];
    engine.scene.traverseVisible((o) => o.name === 'footRing' && o.material.opacity > 0 && shown.push([o.getWorldPosition(o.position.clone()).x, o.material.color.getHex()]));
    return { shown, player: engine.player.position.x, boss: engine.enemies.active.find((e) => e.isBoss)?.position.x };
  });
  await page.waitForTimeout(500);
  assert.equal((await rings()).shown.length, 1);
  assert.equal(await page.evaluate(() => {
    engine.bus.emit('cmd:boss', {});
    for (let i = 0; i < 1200 && !engine.enemies.active.some((e) => e.isBoss); i++) engine.simulate(1 / 60);
    engine.simulate(1 / 60);
    return engine.enemies.active.some((e) => e.isBoss && e.isDropping) && engine.enemyRenderer.rings.every(({ ring }) => !ring.mesh.visible);
  }), true, 'còn đang rơi thì chưa có vòng');
  const { shown, boss } = await page.evaluate(() => {
    const boss = engine.enemies.active.find((e) => e.isBoss);
    engine.player.receiveHit = () => 'IGNORED';
    for (let i = 0; i < 600 && (boss.isDropping || i < 60); i++) engine.simulate(1 / 60);
    for (let i = 0; i < 40; i++) engine.simulate(1 / 60);
    const shown = engine.enemyRenderer.rings.filter(({ ring }) => ring.mesh.visible).map(({ id, ring }) => [id, ring.mesh.position.x]);
    return { shown, boss: [boss.id, boss.position.x] };
  });
  assert.deepEqual(shown, [boss]);
  await givePearl(page);
  await enterVillage(page);
  await page.waitForTimeout(600);
  const village = await rings();
  assert.equal(village.shown.length, 3, `người chơi, người cha và viên châu của Tư Đồ Nam: ${JSON.stringify(village)}`);
});

test('không chồng đòn: hai con cùng có đòn phủ rộng thì chờ nhau, và chờ đạn bay hết', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, skills, enemies, enemyAttacks, bullets, spawner } = engine;
    skills.update = () => {};
    player.isImmortal = true;
    spawner.startBossPhase();
    window.drive(6);
    const boss = engine.boss.current;
    const [rage] = boss.definition.phases;
    const twin = enemies.acquire();
    twin.spawn(boss.id, 5, 5, { hp: 1, damage: 1, speed: 1 });
    twin.isInside = true;
    // Cả hai chỉ còn đòn phủ rộng: một con Huyết Trận, một con xả đạn.
    boss.specials = rage.specials;
    twin.specials = boss.definition.specials.filter(({ kind }) => kind === 'nova');
    boss.specialIndex = twin.specialIndex = 0;
    let overlaps = 0;
    const started = { barrage: 0, nova: 0 };
    let last = [];
    for (let i = 0; i < 60 * 40; i++) {
      // Chạy vòng tròn. Đứng yên thì boss áp sát và đánh thường liên tục, không tới lượt đòn riêng.
      engine.input.setVirtualMove(Math.cos(i / 40), Math.sin(i / 40));
      window.drive(1 / 60);
      const active = enemyAttacks.slots.filter(({ enemy }) => enemy?.special?.isExclusive).map(({ enemy }) => enemy);
      if (active.length > 1 || (active.includes(boss) && bullets.isThreatening)) overlaps++;
      for (const enemy of active) if (!last.includes(enemy)) started[enemy.special.kind]++;
      last = active;
    }
    return { overlaps, started };
  });
  assert.equal(run.overlaps, 0);
  assert.ok(run.started.barrage >= 2 && run.started.nova >= 2, JSON.stringify(run.started));
});

test('tinh anh: ra đúng lịch, viền sáng, chết thì rơi rương cả khi sân đầy vật phẩm hay còn ở ngoài tường', async (page) => {
  await start(page);
  const run = await page.evaluate((half) => {
    const { player, skills, enemies, chests, items, difficulty, combat } = engine;
    skills.update = () => {};
    player.isImmortal = true;
    const alive = () => enemies.active.filter((enemy) => enemy.championId && enemy.isAlive);
    // Quái mạnh lên theo từng đợt, nên phải so với hệ số đúng lúc nó ra.
    let scale = 1;
    engine.run.context.events.on('champion:appeared', () => { scale = difficulty.scaleFor('champion').hp; });
    window.drive(half - 1);
    const early = alive().length;
    window.drive(2);
    const [champion] = alive();
    const minion = enemies.active.find((enemy) => !enemy.championId);
    const seen = {
      early, count: alive().length, id: champion.championId, kinds: champion.specials.map(({ kind }) => kind), size: champion.size,
      hp: Math.round(champion.maxHp / scale), minion: [minion?.championId ?? null, minion?.size ?? 1],
    };
    // Sân đã đủ vật phẩm, và tinh anh chết ở ngoài tường.
    while (items.items.acquire()) { /* lấp đầy */ }
    champion.position.set(40, 0, -40);
    combat.hurt(champion, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash', 'slash');
    const [chest] = chests.active;
    // Đứng ở góc đối diện thì rương mới nằm ngoài khung hình.
    player.position.set(-9, 0, 9);
    return { ...seen, chests: chests.active.length, isInside: engine.arena.isInside(chest.position, 0.5) };
  }, STAGE_SECONDS / 2);
  assert.deepEqual(run, {
    early: 0, count: 1, id: 'lang_vuong', kinds: ['pounce', 'pounce'], size: 1.6, hp: 220, minion: [null, 1], chests: 1, isInside: true,
  });
  await page.waitForFunction(() => engine.offscreen.indicators.chestAngle < 0);
  await page.waitForFunction(() => document.querySelector('.enemy-arrow[data-mark="chest"]').style.opacity === '1');
});

test('tinh anh có hình riêng: Huyết Lang Vương không vẽ chung với Yêu Lang, con chưa có hình riêng thì mượn hình con gốc', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, skills, enemies, enemyRenderer, spawner } = engine;
    skills.update = () => {};
    player.isImmortal = true;
    spawner.reset();
    enemies.releaseAll();
    const drawn = () => Object.fromEntries(Object.entries(enemyRenderer.batches).filter(([, { count }]) => count > 0).map(([id, { count }]) => [id, count]));
    const power = { hp: 50, damage: 0, speed: 0 };
    enemies.acquire().spawn('yeu_lang', 4, 4, power);
    enemies.acquire().spawnChampion('lang_vuong', 4, 4, power);
    enemies.acquire().spawnChampion('thach_vuong', 4, 4, power);
    enemyRenderer.update(0, enemies.active, engine.frameContext.billboard);
    return drawn();
  });
  assert.deepEqual(run, { yeu_lang: 1, lang_vuong: 1, thach_ma: 1 });
});

test('tinh anh: sân kín quái vẫn có chỗ, boss tới thì con chưa ra bị bỏ, chơi lại thì lịch về đầu', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, skills, enemies, spawner, champions, bus } = engine;
    skills.update = () => {};
    player.isImmortal = true;
    const alive = () => enemies.active.filter((enemy) => enemy.championId && enemy.isAlive).length;
    window.drive(3);
    spawner.burst(500);
    const isFull = enemies.active.length === enemies.capacity;
    bus.emit('cmd:champion', {});
    window.drive(1);
    const summoned = alive();
    spawner.startBossPhase();
    window.drive(6);
    engine.difficulty.advance(60);
    window.drive(1);
    const afterBoss = alive();
    bus.emit('cmd:restart', {});
    return { isFull, summoned, hasBoss: afterBoss === 1, next: champions.next, waiting: champions.waiting.length, chests: engine.chests.active.length };
  });
  assert.deepEqual(run, { isFull: true, summoned: 1, hasBoss: true, next: 0, waiting: 0, chests: 0 });
});

test('rương: nâng thứ đang có và tu vi, tối thượng trước, thẻ lên cấp đi trước, bỏ qua hiệu ứng không đổi thưởng', async (page) => {
  await start(page);
  await page.evaluate(() => {
    const { upgrades, chests, player, events, bus } = engine;
    engine.spawner.setEnabled(false);
    for (const id of Object.keys(upgrades.skillLevels)) upgrades.skillLevels[id] = 0;
    upgrades.skillLevels.ngu_kiem = 5;
    upgrades.skillLevels.thien_loi = 2;
    for (const id of Object.keys(upgrades.passiveLevels)) upgrades.passiveLevels[id] = 1;
    window.random = Math.random;
    // Số lớn nhất là bậc cao nhất.
    Math.random = () => 0.999;
    window.offers = [];
    bus.on('chest:change', (event) => event && window.offers.push(event));
    chests.drop(player.position.x, player.position.z);
    // Chạm rương đúng lúc lên cấp.
    window.setTimeout(() => events.emit('xp:collected', upgrades.xpNeeded), 0);
  });
  await page.waitForSelector('.levelup-card kbd');
  assert.equal(await page.locator('.chest').count(), 0);
  await page.waitForTimeout(450);
  await page.keyboard.press('Digit1');
  await page.waitForSelector('.chest');
  const opened = await look(page, () => ({
    time: engine.difficulty.time, frozen: engine.run.isFrozen, offer: window.offers[0], levels: { ...engine.upgrades.skillLevels, ...engine.upgrades.passiveLevels },
  }));
  assert.equal(opened.frozen, true);
  assert.equal(opened.offer.tier, 2);
  assert.equal(opened.offer.rewards.length, 3);
  assert.deepEqual(opened.offer.rewards[0], { kind: 'skill', id: 'ngu_kiem', level: 6 });
  assert.ok(opened.offer.rewards.every(({ level }) => level > 1));
  assert.equal(await page.locator('.chest .levelup-card').count(), 0);
  // Tạm dừng không được chen vào.
  await page.keyboard.press('Escape');
  assert.equal(await look(page, () => engine.run.isPaused), false);
  await page.waitForTimeout(450);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.chest .levelup-card').length === 3);
  const levels = await look(page, () => ({ ...engine.upgrades.skillLevels, ...engine.upgrades.passiveLevels }));
  assert.deepEqual(levels, opened.levels);
  await page.waitForTimeout(450);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('.chest') && !engine.run.isFrozen);
  assert.equal(await look(page, () => window.offers.length), 1);
});

test('rương: vòng quay chỉ gồm thứ có thể trúng, dừng đúng phần thưởng, tiếng theo từng nhịp', async (page) => {
  await start(page);
  await page.evaluate(() => {
    const { upgrades, chests, player, bus } = engine;
    engine.spawner.setEnabled(false);
    for (const id of Object.keys(upgrades.skillLevels)) upgrades.skillLevels[id] = 0;
    upgrades.skillLevels.ngu_kiem = 2;
    upgrades.skillLevels.thien_loi = 2;
    for (const id of Object.keys(upgrades.passiveLevels)) upgrades.passiveLevels[id] = 0;
    upgrades.passiveLevels.maxHp = 1;
    // Bậc Ngọc, hai phần thưởng.
    Math.random = () => 0.8;
    window.cues = [];
    window.landed = [];
    bus.on('chest:change', (event) => { if (event) window.offer = event; });
    bus.on('cmd:chest-cue', (cue) => {
      window.cues.push(cue.kind);
      if (cue.kind !== 'land') return;
      // Ô nằm cao nhất trên màn hình là ô kim đang chỉ.
      const slots = [...document.querySelectorAll('.chest-slot')].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      window.landed.push([slots[0].dataset.landed, slots[0].querySelector('image').getAttribute('href')]);
    });
    chests.drop(player.position.x, player.position.z);
  });
  await page.waitForSelector('.chest-wheel');
  assert.equal(await page.locator('.chest-slot').count(), 8);
  // Đang quay thì rương còn đóng, HUD của trận ẩn đi và tỉ lệ đang hiện.
  const state = () => page.evaluate(() => [
    document.querySelector('.chest-stage').dataset.open, getComputedStyle(document.querySelector('.battle-hud')).opacity,
    getComputedStyle(document.querySelector('.chest-odds')).visibility,
  ]);
  assert.deepEqual(await state(), ['false', '0', 'visible']);
  await page.waitForFunction(() => document.querySelectorAll('.chest .levelup-card').length === 2, null, { timeout: 15000 });
  const run = await look(page, () => ({
    cues: window.cues, ids: window.offer.candidates.map(({ id }) => id).sort(), landed: window.landed,
    won: [...document.querySelectorAll('.chest .levelup-card > .art-icon image')].map((image) => image.getAttribute('href')),
  }));
  assert.deepEqual(await state(), ['true', '0', 'hidden']);
  assert.deepEqual(run.cues, ['tier', 'tier', 'spin', 'land', 'spin', 'land', 'lid']);
  // Hai kỹ năng đang có và cả sáu tu vi, kể cả năm món chưa lấy. Không có kỹ năng chưa học.
  assert.deepEqual(run.ids, [...await look(page, () => Object.keys(engine.upgrades.passiveLevels)), 'ngu_kiem', 'thien_loi'].sort());
  assert.deepEqual(run.landed, run.won.map((path) => ['true', path]));
});

test('rương: tu vi chưa lấy vẫn trúng được và hiện thẻ cấp 1, không dạy kỹ năng mới', async (page) => {
  await start(page);
  await page.evaluate(() => {
    const { upgrades, chests, player, bus } = engine;
    engine.spawner.setEnabled(false);
    for (const id of Object.keys(upgrades.skillLevels)) upgrades.skillLevels[id] = 0;
    for (const id of Object.keys(upgrades.passiveLevels)) upgrades.passiveLevels[id] = 0;
    Math.random = () => 0.999;
    bus.on('chest:change', (event) => { if (event) window.offer = event; });
    chests.drop(player.position.x, player.position.z);
  });
  await page.waitForSelector('.chest');
  const run = await look(page, () => ({
    rewards: window.offer.rewards.map(({ kind, level }) => [kind, level]), ids: window.offer.candidates.map(({ kind }) => kind),
    skills: Object.values(engine.upgrades.skillLevels).filter((level) => level > 0).length,
  }));
  assert.equal(run.rewards.length, 3);
  assert.equal(run.rewards[0][0], 'passive');
  assert.equal(run.rewards[0][1], 1);
  assert.ok(run.ids.every((kind) => kind === 'passive'));
  assert.equal(run.skills, 0);
  await page.waitForTimeout(450);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.chest .levelup-card').length === 3);
});

test('rương: mọi thứ tối đa thì hồi máu, tự bật nắp, và chơi lại giữa lúc mở thì đóng bảng', async (page) => {
  await start(page);
  await page.evaluate(() => {
    const { upgrades, chests, player } = engine;
    engine.spawner.setEnabled(false);
    for (const id of Object.keys(upgrades.skillLevels)) upgrades.skillLevels[id] = upgrades.skillLevels[id] > 0 ? 6 : 0;
    for (const id of Object.keys(upgrades.passiveLevels)) upgrades.passiveLevels[id] = 5;
    player.refreshModifiers();
    player.receiveHit({ damage: 60, knockback: 0, directionX: 1, directionZ: 0 });
    window.hpBefore = player.currentHp;
    chests.drop(player.position.x, player.position.z);
  });
  await page.waitForSelector('.chest');
  await page.waitForSelector('.chest .levelup-hint');
  assert.ok(await look(page, () => engine.player.currentHp > window.hpBefore));
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForFunction(() => !document.querySelector('.chest'));
  assert.equal(await look(page, () => engine.run.isFrozen), false);
});

test('thẻ xem trước: trỏ vào thẻ hiện chỉ số trước và sau, đúng bằng số thật sau khi chọn, cả ở rương và Cơ Duyên', async (page) => {
  await start(page);
  await page.evaluate(() => {
    const { upgrades, run, player } = engine;
    engine.spawner.setEnabled(false);
    player.isImmortal = true;
    upgrades.skillLevels.ngu_kiem = 1;
    upgrades.setPact('huyet_te', true);
    upgrades.draw = () => [
      { kind: 'passive', id: 'damage', level: 1 },
      { kind: 'pact', id: 'phe_linh', level: 1 },
      { kind: 'skill', id: 'ngu_kiem', level: 2 },
    ];
    upgrades.addCard();
    run.offerUpgrades();
  });
  const tooltip = page.locator('.card-forecast');
  const rows = () => tooltip.locator('tbody tr').evaluateAll((all) => all.map((row) => [...row.children].map((cell) => cell.firstChild.textContent)));
  await page.waitForSelector('.levelup-card');
  assert.equal(await tooltip.count(), 0);
  await page.locator('.levelup-card').nth(0).hover();
  // Huyết Tế nhân 1,4 sau tu vi, nên +8% thành 140% lên 151.2%.
  assert.deepEqual(await rows(), [['Sát thương', '140%', '151.2%']]);
  await page.locator('.levelup-card').nth(1).focus();
  assert.deepEqual((await rows()).map(([label]) => label), ['Sát thương', 'Hồi máu', 'Hồi máu (trừ Đan Dược nhặt được)', 'Thiên Phạt']);
  await page.locator('.levelup-card').nth(2).hover();
  assert.ok((await rows()).length > 0);
  await page.waitForTimeout(450);
  await page.keyboard.press('Digit1');
  await page.waitForFunction(() => !document.querySelector('.levelup-card') && !document.querySelector('.card-forecast:not([hidden])'));
  assert.equal(await look(page, () => Math.round(engine.upgrades.statReport.values.damage * 1000)), 1512);

  await page.evaluate(() => {
    const { boons, run } = engine;
    boons.roll = () => (boons.offered = ['thua_thang', 'phap_thien', 'loi_bo']);
    run.offerBoons();
  });
  await page.waitForSelector('.draft-card[data-tier]');
  await page.locator('.draft-card').nth(0).hover();
  assert.deepEqual(await rows(), [['Sát thương', '151.2%', '189%']]);
  await page.locator('.draft-card').nth(1).hover();
  assert.equal((await rows()).length, 2);
  // Thẻ chỉ đổi lối chơi thì không có bảng.
  await page.locator('.draft-card').nth(2).hover();
  assert.equal(await tooltip.count(), 0);
  await page.evaluate(() => engine.bus.emit('cmd:boon', { index: 2 }));
  await page.waitForFunction(() => !document.querySelector('.draft-card'));

  await page.evaluate(() => {
    const { run } = engine;
    run.waitingChests = 1;
    run.openChest();
  });
  await page.waitForSelector('.chest');
  await page.waitForTimeout(450);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.chest .levelup-card');
  await page.locator('.chest .levelup-card').first().hover();
  assert.ok((await rows()).length > 0);
  assert.equal(await tooltip.locator('thead th').nth(1).textContent(), 'Trước');
});

test('thẻ Nghịch Thiên: tối đa một thẻ mỗi lần, luôn còn thẻ thường, lấy rồi không ra lại, chơi lại thì mất', async (page) => {
  await start(page);
  await learnSword(page);
  const run = await page.evaluate(() => {
    const { upgrades, player, bus } = engine;
    const { values } = engine.statSheet;
    const roll = () => { upgrades.pending = 1; return upgrades.roll(); };
    const count = (choices) => choices.filter(({ kind }) => kind === 'pact').length;
    let early = 0, most = 0, seen = 0, onlyPacts = 0;
    for (let i = 0; i < 200; i++) early += count(roll());
    upgrades.currentLevel = 10;
    for (let i = 0; i < 400; i++) {
      const choices = roll();
      most = Math.max(most, count(choices));
      seen += count(choices);
      if (count(choices) === choices.length || choices.length !== 3) onlyPacts++;
    }
    const before = { damage: values.damage, maxHp: player.maxHp };
    upgrades.offered = [{ kind: 'pact', id: 'huyet_te', level: 1 }];
    upgrades.pending = 1;
    engine.run.levelingUp = true;
    bus.emit('cmd:upgrade', { index: 0 });
    const after = { damage: values.damage / before.damage, maxHp: player.maxHp / before.maxHp, hp: player.currentHp <= player.maxHp };
    let again = 0;
    for (let i = 0; i < 400; i++) again += roll().filter(({ id }) => id === 'huyet_te').length;
    // Mọi thứ khác đã tối đa thì không đưa ra một mình thẻ này.
    Object.assign(upgrades.skillLevels, { ngu_kiem: 6, kiem_tran: 6, thanh_lien: 6, hoa_cau: 6 });
    for (const id of Object.keys(upgrades.passiveLevels)) upgrades.passiveLevels[id] = 5;
    let maxed = 0;
    for (let i = 0; i < 100; i++) maxed += roll().length;
    upgrades.pending = 0;
    upgrades.offered = [];
    bus.emit('cmd:restart', {});
    return { early, most, rate: seen / 400, onlyPacts, after, again, maxed, left: upgrades.pacts.length, damage: values.damage };
  });
  assert.ok(run.rate > 0.25 && run.rate < 0.45, `tỉ lệ ra thẻ ${run.rate}`);
  delete run.rate;
  assert.deepEqual(run, {
    early: 0, most: 1, onlyPacts: 0, after: { damage: 1.4, maxHp: 0.8, hp: true }, again: 0, maxed: 0, left: 0, damage: 1,
  });
});

test('Thiên Phạt: sét có cảnh báo và né được, không ra cùng đòn phủ rộng, HUD hiện bậc, chơi lại thì hết', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, skills, spawner, tribulation, combat, bus, enemyAttacks } = engine;
    const { strikes } = tribulation.context;
    const pending = () => strikes.strikes.filter(({ shape }) => shape);
    skills.update = () => {};
    spawner.setEnabled(false);
    spawner.update = () => {};
    combat.update = () => {};
    window.drive(20);
    const none = strikes.isActive;
    bus.emit('cmd:pact', {});
    // Nhịp của bậc 1.
    const interval = 11;
    window.drive(interval + 0.1);
    const [first] = pending();
    const warned = { count: pending().length, isVisible: first.telegraph.mesh.visible, gap: Math.hypot(first.x - player.position.x, first.z - player.position.z) };
    const full = player.currentHp;
    // Đứng yên thì trúng.
    window.drive(1.2);
    const lost = full - player.currentHp;
    // Bước ra khỏi vòng thì không.
    window.drive(interval - 1);
    const [second] = pending();
    const hp = player.currentHp;
    player.position.set(second.x > 0 ? second.x - 3 : second.x + 3, 0, second.z);
    window.drive(1.3);
    const dodged = player.currentHp >= hp; // Máu tự hồi nên có thể nhích lên.
    // Đang có đòn phủ rộng thì chờ.
    Object.defineProperty(enemyAttacks, 'isExclusiveActive', { get: () => true, configurable: true });
    window.drive(interval * 2);
    const blocked = strikes.isActive;
    delete enemyAttacks.isExclusiveActive;
    window.drive(0.1);
    const resumed = strikes.isActive;
    for (let i = 0; i < 6; i++) bus.emit('cmd:pact', {});
    const rank = engine.upgrades.pacts.length;
    return { none, warned, lost, dodged, blocked, resumed, rank };
  });
  assert.deepEqual(run, { none: false, warned: { count: 1, isVisible: true, gap: 0 }, lost: 14, dodged: true, blocked: false, resumed: true, rank: 5 });
  assert.match(await page.locator('.stage-bar .tribulation').innerText(), /5/);
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForFunction(() => !document.querySelector('.tribulation'));
  assert.equal(await look(page, () => engine.tribulation.context.strikes.isActive), false);
});

test('phản đạn: đỡ hoàn hảo thì đạn bay về boss, không ngắt đòn, đỡ thường thì đạn mất', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, combat, skills, bullets, input, enemyAttacks } = engine;
    skills.update = () => {};
    engine.spawner.startBossPhase();
    player.invulnerable = 1e6;
    window.drive(6);
    const boss = engine.boss.current;
    const shape = { count: 1, speed: 6, range: 16, bulletRadius: 0.32, knockback: 0 };
    /** Bắn một viên từ boss, giơ khiên trước khi trúng chừng này giây. */
    const shoot = (lead, count = 1) => {
      enemyAttacks.reset();
      bullets.reset();
      player.setPreset('phamNhan');
      if (boss.specialPhase !== 'NONE') boss.endSpecial();
      boss.position.set(-3, 0, 6);
      player.position.set(3, 0, 6);
      input.setVirtualBlock(false);
      window.drive(1 / 60);
      boss.specialCooldown = 100;
      // Đặt boss vào giữa một đòn, để thấy đạn phản có ngắt nó không.
      boss.beginSpecial(3, 6, 11, 0, null);
      const before = { hp: boss.currentHp, dealt: combat.ledger.report(1).find(({ source }) => source === 'reflect')?.amount ?? 0 };
      for (let i = 0; i < count; i++) bullets.fireRing(boss.position.x, boss.position.z, shape, 12, i * 0.05, 0, boss);
      for (let i = 0; i < 150; i++) {
        const isNear = ({ isReflected, position }) => !isReflected && player.position.x - position.x < 0.7 + lead * 6;
        if (bullets.bullets.active.some(isNear)) input.setVirtualBlock(true);
        boss.specialTime = 0;
        window.drive(1 / 60);
      }
      input.setVirtualBlock(false);
      const dealt = (combat.ledger.report(1).find(({ source }) => source === 'reflect')?.amount ?? 0) - before.dealt;
      return { lost: Math.round(before.hp - boss.currentHp), dealt: Math.round(dealt), phase: boss.specialPhase, left: bullets.bullets.active.length };
    };
    const perfect = shoot(0.03);
    const normal = shoot(0.5);
    // Viên phản làm boss nổi giận, hoặc viên thường hạ người chơi, đúng lúc còn nhiều viên khác đang bay.
    boss.hp = boss.maxHp * 0.5 + 1;
    const last = shoot(0.03, 6);
    const isEnraged = boss.phaseIndex > 0;
    player.setPreset('phamNhan');
    player.setHp(1);
    for (let i = 0; i < 6; i++) bullets.fireRing(player.position.x - 1, player.position.z, shape, 12, i * 0.05, 0, boss);
    window.drive(1);
    return { perfect, normal, isEnraged, left: last.left, outcome: engine.run.outcome };
  });
  assert.deepEqual(run.perfect, { lost: 96, dealt: 96, phase: 'WINDUP', left: 0 });
  assert.deepEqual(run.normal, { lost: 0, dealt: 0, phase: 'WINDUP', left: 0 });
  assert.deepEqual([run.isEnraged, run.left, run.outcome], [true, 0, 'GAME_OVER']);
});

/** Vào thôn thẳng qua engine, không xem phim. */
const enterVillage = async (page) => {
  await page.evaluate(() => engine.bus.emit('cmd:village', {}));
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
};
/** Trời ở thôn đang tối: đèn của cảnh và hình của sân phải cùng đổi. */
const isNight = (page) => look(page, () => {
  const { night } = engine.arena.current;
  const flags = [engine.view.sun.color.getHex() === night.sun.color, engine.background.getHex() === night.skyColor, engine.arena.night === night, engine.arena.model.ambience.power > 1];
  if (new Set(flags).size !== 1) throw new Error('half night: ' + flags);
  return flags[0];
});
/** Đứng cạnh cha rồi bấm F, trả về trọn câu đầu tiên, kể cả phần chữ chưa chạy tới. */
const talkToFather = async (page) => {
  await page.evaluate(() => engine.player.position.set(-15.9, 0, -10));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  return page.locator('.dialogue p').textContent();
};
/** Nghe hết đoạn thoại, trả về số câu. */
const hearAll = async (page) => {
  let lines = 0;
  while (await page.locator('.dialogue').count()) {
    lines++;
    if (!(await page.locator('.dialogue-next[data-ready]').count())) await page.keyboard.press('f'); // Chữ đang chạy: hiện hết câu.
    await page.waitForSelector('.dialogue-next[data-ready]');
    await page.keyboard.press('f');
    await page.waitForTimeout(60);
  }
  return lines;
};

test('khung thoại: chữ chạy dần, bấm lần đầu hiện hết câu, lần sau mới sang câu, giữ phím không tự sang, khung không đổi cỡ', async (page) => {
  await enterVillage(page);
  const box = () => page.evaluate(() => {
    const dialogue = document.querySelector('.dialogue');
    const [shown, rest] = [...dialogue.querySelectorAll('p span')].map((span) => span.textContent);
    return { shown, rest, isReady: dialogue.querySelector('.dialogue-next').hasAttribute('data-ready'), height: dialogue.offsetHeight };
  });
  const line = await talkToFather(page);
  const typing = await box();
  assert.equal(typing.isReady, false);
  assert.equal(typing.shown + typing.rest, line);
  assert.equal(await page.locator('.dialogue h2 small').innerText(), 'Cha · Thợ mộc trong thôn');
  await page.keyboard.down('f');
  for (let i = 0; i < 4; i++) await page.keyboard.down('f'); // Playwright gửi các lần sau như phím đang giữ.
  await page.keyboard.up('f');
  const full = await box();
  assert.deepEqual([full.shown, full.rest, full.isReady], [line, '', true]);
  // Khoảng trống trên hàng nút cũng nhận bấm như chỗ khác.
  await page.locator('.dialogue-actions').click({ position: { x: 5, y: 20 } });
  const second = await box();
  assert.ok(second.shown + second.rest !== line);
  assert.equal(await page.locator('.dialogue h2 small').count(), 0);
  assert.equal(second.height, full.height);
  await page.waitForSelector('.dialogue-next[data-ready]'); // Không bấm gì thì chữ tự chạy hết.
  await page.click('.dialogue-next');
  await page.click('.dialogue-actions button:first-child');
  await page.waitForFunction(() => !document.querySelector('.dialogue'));
});

test('cốt truyện: đi trọn một vòng thôn, thoại, cổng, rừng, thua rồi thắng, về thôn nghe câu mới, tải lại vẫn nhớ', async (page) => {
  await enterVillage(page);
  // Chưa nhặt được châu thì sân không có viên châu và không bấm được.
  const pearlShown = () => look(page, () => engine.village.pearl.group.visible);
  assert.equal(await pearlShown(), false);
  // Bài này kiểm tra trời theo truyện, còn mặc định là đêm.
  await page.evaluate(() => engine.bus.emit('cmd:settings', { villageTime: 'story' }));
  assert.equal(await page.locator('.battle-hud').count(), 0);
  assert.equal(await isNight(page), false);
  assert.match(await talkToFather(page), /Thiết Trụ/);
  assert.equal(await hearAll(page), 5);
  assert.match(await talkToFather(page), /Cổng thôn/);
  assert.equal(await hearAll(page), 1);
  const leave = async () => {
    await page.evaluate(() => engine.player.position.set(0, 0, -30));
    await page.keyboard.down('w');
    await page.waitForFunction(() => engine.run.phase === 'PLAYING');
    await page.keyboard.up('w');
    assert.equal(await look(page, () => engine.run.stage), 'rung_thon');
  };
  const goHome = async () => {
    await page.waitForTimeout(700); // Các nút của bảng tổng kết chờ một nhịp mới nhận bấm.
    await page.click('.summary-actions .primary');
    await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  };
  await leave();
  await lose(page);
  await goHome();
  assert.equal(await look(page, () => engine.enemies.active.length), 0);
  assert.equal(await isNight(page), false);
  assert.equal(await look(page, () => engine.arena.model.gate.visible), false);
  assert.match(await talkToFather(page), /Về được/);
  await hearAll(page);
  assert.match(await talkToFather(page), /Cổng thôn/);
  await hearAll(page);
  await leave();
  await win(page);
  await goHome();
  // Về thôn lần đầu sau khi thắng: phim nhặt châu, rồi Tư Đồ Nam ra mắt, rồi mới tới lời cha.
  await page.waitForSelector('.prologue');
  assert.equal(await pearlShown(), false);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.prologue', { state: 'detached' });
  assert.match(await page.locator('.dialogue h2').innerText(), /Tư Đồ Nam/);
  assert.equal(await hearAll(page), 7);
  assert.equal(await pearlShown(), true);
  assert.equal(await isNight(page), true);
  assert.match(await talkToFather(page), /Cả thôn/);
  await hearAll(page);
  // Thắng rồi thì cổng khoá: có cánh cổng, mũi tên chỉ tới truyền tống trận, đi tới sát cổng vẫn ở trong thôn.
  await page.evaluate(() => engine.player.position.set(0, 0, -28.5));
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  await page.keyboard.up('w');
  assert.deepEqual(await look(page, () => [engine.run.phase, engine.player.position.z < -30 && engine.player.position.z > -30.8, engine.arena.model.gate.visible, engine.village.arrow.mesh.visible]), ['VILLAGE', true, true, true]);
  assert.match(await page.locator('.village-goal').innerText(), /đã khoá/);
  assert.match(await talkToFather(page), /hậu sơn/);
  await page.reload();
  await openGame(page);
  await enterVillage(page);
  assert.equal(await isNight(page), true);
  assert.equal(await page.locator('.prologue').count(), 0);
  assert.match(await talkToFather(page), /hậu sơn/);
  // Ô lưu khác còn ở đầu truyện thì vẫn là chiều, dù thôn đã tải sẵn.
  await page.evaluate(() => { engine.bus.emit('cmd:menu', {}); engine.bus.emit('cmd:slot', { slot: 1 }); });
  await enterVillage(page);
  assert.equal(await isNight(page), false);
  assert.equal(await look(page, () => engine.arena.model.gate.visible), false);
});

test('thôn: mũi tên chỉ tới cha, mờ rồi ẩn khi tới gần, nghe xong thì chỉ ra cổng; nút tạm dừng ở góc phải trên và không đè nút Debug', async (page) => {
  await enterVillage(page);
  /** Mũi tên lệch bao nhiêu radian so với hướng tới đích, null là đang ẩn. */
  const arrow = (goal) => page.evaluate(({ x, z }) => {
    const { mesh } = engine.village.arrow;
    if (!mesh.visible) return null;
    const { position } = engine.player;
    const pointing = Math.atan2(mesh.position.x - position.x, mesh.position.z - position.z);
    const nose = Math.atan2(-Math.sin(mesh.rotation.y), -Math.cos(mesh.rotation.y));
    const wanted = Math.atan2(x - position.x, z - position.z);
    return { off: Math.max(Math.abs(pointing - wanted), Math.abs(nose - wanted)), opacity: mesh.material.opacity };
  }, goal);
  const stand = async (x, z) => {
    await page.evaluate(([x, z]) => engine.player.position.set(x, 0, z), [x, z]);
    await page.waitForTimeout(150);
  };
  const father = { x: -17.4, z: -10.2 };
  await stand(5, 4);
  const far = await arrow(father);
  assert.ok(far.off < 0.01 && far.opacity > 0.9, JSON.stringify(far));
  await stand(-13, -9);
  assert.ok((await arrow(father)).opacity < 0.6);
  await talkToFather(page);
  assert.equal(await arrow(father), null);
  await hearAll(page);
  await stand(5, 4);
  assert.ok((await arrow({ x: 0, z: -31 })).off < 0.01);
  const box = await page.locator('.pause-button').boundingBox();
  const { width } = page.viewportSize();
  assert.ok(box.y < 30 && width - box.x - box.width < 30, JSON.stringify(box));
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'rung_thon' }));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  for (const hudScale of [0.7, 1.3]) {
    await page.evaluate((hudScale) => engine.bus.emit('cmd:settings', { hudScale }), hudScale);
    await page.waitForTimeout(150);
    const pause = await page.locator('.pause-button').boundingBox();
    const debug = await page.locator('.debug-toggle').boundingBox();
    assert.ok(debug.y >= pause.y + pause.height, JSON.stringify({ hudScale, pause, debug }));
  }
});

test('thôn: đổi ngày đêm trong cài đặt có tác dụng ngay, được lưu, và không theo vào ải', async (page) => {
  await enterVillage(page);
  await page.waitForSelector('.pause-button');
  await page.keyboard.press('Escape');
  await page.locator('.pause-card button', { hasText: 'Cài đặt' }).click();
  const pick = (name) => page.locator('.dialog .lang button', { hasText: name }).click();
  await pick('Đêm');
  assert.equal(await isNight(page), true);
  await pick('Ngày');
  assert.equal(await isNight(page), false);
  await pick('Đêm');
  await page.reload();
  await openGame(page);
  await enterVillage(page);
  assert.equal(await isNight(page), true);
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'rung_thon' }));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  const { sky, shown } = await look(page, () => ({ sky: engine.arena.current.skyColor, shown: engine.background.getHex() }));
  assert.equal(shown, sky);
});

test('thôn: không đánh, không tung chiêu, lướt được, không có quái, tạm dừng được, nhà cửa và rào chặn đường', async (page) => {
  await enterVillage(page);
  await page.evaluate(() => engine.player.position.set(0, 0, 5));
  for (const key of ['j', 'q', 'e', 'r']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(80);
    assert.equal(await look(page, () => engine.player.animator.state), 'IDLE', key);
  }
  await page.mouse.click(300, 400);
  await page.waitForTimeout(80);
  assert.equal(await look(page, () => engine.player.animator.state), 'IDLE');
  await page.keyboard.down('d');
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => engine.player.position.x > 2);
  await page.keyboard.up('d');
  const { enemies, hp } = await look(page, () => ({ enemies: engine.enemies.active.length, hp: engine.player.currentHp === engine.player.maxHp }));
  assert.deepEqual({ enemies, hp }, { enemies: 0, hp: true });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-card');
  assert.equal(await page.locator('.pause-card button').count(), 3);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-card', { state: 'detached' });
  // Đi thẳng vào nhà của cha từ trước cửa: phải dừng ở tường.
  await page.evaluate(() => engine.player.position.set(-18, 0, -14.2));
  await page.keyboard.down('w');
  await page.waitForTimeout(700);
  await page.keyboard.up('w');
  assert.ok(await look(page, () => engine.player.position.z > -15.6));
});

test('thôn: đèn thật dời theo người chơi, mức nhẹ còn hai đèn, tạm dừng thì gió và nước đứng yên, đổi sân thì bỏ hết', async (page) => {
  await enterVillage(page);
  const lit = () => look(page, () => engine.arena.model.ambience.lamps.filter((lamp) => lamp.visible && lamp.intensity > 1).map(({ position }) => [position.x, position.z]));
  const near = (lamps, x, z) => lamps.some((lamp) => Math.hypot(lamp[0] - x, lamp[1] - z) < 1);
  await page.evaluate(() => engine.player.position.set(-14.6, 0, 12));
  await page.waitForTimeout(1500);
  const bridge = await lit();
  assert.equal(bridge.length, 4);
  assert.ok(near(bridge, -17.3, 12.4), JSON.stringify(bridge));
  await page.evaluate(() => engine.player.position.set(14, 0, -8));
  await page.waitForTimeout(1500);
  assert.ok(near(await lit(), 16.1, -9.4));
  await page.evaluate(() => engine.bus.emit('cmd:settings', { graphics: 'balanced' }));
  assert.equal((await lit()).length, 2);
  // Mọi cột đèn trong mô hình đều có va chạm.
  const open = await look(page, () => engine.arena.model.ambience.lanterns.filter(({ x, y, z }) => y < 1.9 && !engine.arena.boxes.some((box) => Math.hypot((box.minX + box.maxX) / 2 - x, (box.minZ + box.maxZ) / 2 - z) < 0.7)).length);
  assert.equal(open, 0);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-card');
  const time = await look(page, () => engine.arena.model.ambience.clock.value);
  await page.waitForTimeout(300);
  assert.equal(await look(page, () => engine.arena.model.ambience.clock.value), time);
  await page.keyboard.press('Escape');
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'rung_thon' }));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.equal(await look(page, () => engine.arena.model.ambience.lamps.length), 0);
});

test('thôn: ra cổng khi chưa chào cha thì nghe thoại trước, đang nghe thì đứng yên và không tạm dừng, Esc bỏ qua rồi đi luôn', async (page) => {
  await enterVillage(page);
  await page.evaluate(() => engine.player.position.set(0, 0, -30.5));
  await page.keyboard.down('w');
  await page.waitForSelector('.dialogue');
  const z = await look(page, () => engine.player.position.z);
  await page.evaluate(() => engine.bus.emit('cmd:pause', { isPaused: true }));
  await page.waitForTimeout(200);
  await page.keyboard.up('w');
  assert.deepEqual(await look(page, () => [engine.run.isPaused, engine.run.phase]), [false, 'VILLAGE']);
  assert.ok(Math.abs(await look(page, () => engine.player.position.z) - z) < 0.3);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.ok((await saved(page, 'slot-1')).data.story.includes('father_intro'));
});

test('phim mở đầu: phím sang cảnh, giọng đọc đổi theo cảnh, hết phim vào thôn, lần sau vào thẳng, xem lại rồi về menu', async (page) => {
  const subtitle = () => page.locator('.prologue-lines').innerText();
  const heard = () => look(page, () => engine.audio.voice?.playing?.source.buffer.duration ?? 0);
  await page.click('.story-button');
  const durations = new Set();
  const lines = new Set();
  for (let scene = 0; scene < 5; scene++) {
    await page.waitForFunction((known) => {
      const seconds = engine.audio.voice?.playing?.source.buffer.duration;
      return seconds && !known.includes(seconds);
    }, [...durations]);
    durations.add(await heard());
    lines.add(await subtitle());
    await page.keyboard.press('Space');
  }
  assert.equal(durations.size, 5);
  assert.equal(lines.size, 5);
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  await page.waitForSelector('.prologue-dawn', { state: 'detached' });
  assert.equal(await look(page, () => engine.audio.voice.isSpeaking), false);
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  await page.waitForSelector('.film-button');
  await page.click('.film-button');
  await page.waitForSelector('.prologue');
  await page.click('.prologue-skip');
  await page.waitForSelector('.prologue', { state: 'detached' });
  assert.equal(await look(page, () => engine.run.phase), 'MENU');
  await page.click('.story-button');
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  assert.equal(await page.locator('.prologue').count(), 0);
});

/** Ô lưu đã thắng Hậu sơn, và đã trải qua những chuyện này. */
const reachDragon = (page, story = []) => page.evaluate((flags) => {
  engine.saves.addMilestones(0, ['stage:rung_thon', 'stage:stage_1', 'stage:khe_linh_mach']);
  for (const flag of ['prologue', 'father_intro', 'forest_won', 'film_thien_chau', 'situ_awaken', 'father_won', ...flags]) engine.saves.addStory(0, flag);
  engine.run.openSlot();
}, story);

test('phim giới thiệu ải: chiếu lần đầu, ván chưa chạy, hết phim thì vào trận từ giây 0, lần sau và sau khi tải lại không chiếu nữa, xem lại được', async (page) => {
  await reachDragon(page);
  await page.mouse.click(5, 5); // Trình duyệt chỉ cho phát tiếng sau cú bấm đầu tiên.
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'co_dam' }));
  await page.waitForSelector('.prologue');
  const lines = new Set();
  const voices = [];
  for (let scene = 0; scene < 5; scene++) {
    await page.waitForTimeout(250);
    lines.add(await page.locator('.prologue-lines').innerText());
    assert.equal(await page.locator('.prologue > img[data-state="current"]').evaluate((image) => image.naturalWidth > 0), true);
    assert.equal(await look(page, () => engine.run.phase), 'MENU');
    assert.ok(!(await saved(page, 'slot-1')).data.story.includes('film_co_dam'));
    await page.waitForFunction((known) => {
      const seconds = engine.audio.voice?.playing?.source.buffer.duration;
      return seconds && !known.includes(seconds);
    }, voices);
    voices.push(await look(page, () => engine.audio.voice.playing.source.buffer.duration));
    await page.keyboard.press('Space');
  }
  assert.equal(lines.size, 5);
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'co_dam');
  assert.ok(await look(page, () => engine.difficulty.time) < 1);
  assert.equal(await look(page, () => engine.arena.group.children[0].name), 'arenaModel');
  assert.match(await page.locator('.battle-line').innerText(), /Vương Lâm\s*Nước trong đầm đang chảy ngược/);
  await page.waitForSelector('.prologue-dawn', { state: 'detached' });
  assert.ok((await saved(page, 'slot-1')).data.story.includes('film_co_dam'));
  await page.reload();
  await openGame(page);
  await startStage(page, 'co_dam');
  assert.equal(await page.locator('.prologue').count(), 0);
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  await page.click('.film-button');
  assert.deepEqual(await page.locator('.film-list button').allInnerTexts(), ['Phim mở đầu', 'Viên châu trong hang sói', 'Linh Mạch Cổ Đàm']);
  await page.click('.film-list button:nth-child(3)');
  await page.waitForSelector('.prologue');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.prologue', { state: 'detached' });
  assert.equal(await look(page, () => engine.run.phase), 'MENU');
});

test('phim giới thiệu ải: bỏ qua ngay thì vào trận, thiếu ảnh và tiếng vẫn vào được, trong thôn thì nhân vật đứng yên', async (page) => {
  await page.route(/audio\/co_dam|story\/(dam_co|rong_|nui_|buoc_)/, (route) => route.fulfill({ body: 'broken' }));
  await reachDragon(page, ['situ_omen']);
  await enterVillage(page);
  await page.keyboard.down('s');
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'co_dam' }));
  await page.waitForSelector('.prologue');
  const z = await look(page, () => engine.player.position.z);
  await page.waitForTimeout(300);
  assert.equal(await look(page, () => engine.player.position.z), z);
  await page.keyboard.up('s');
  await page.click('.prologue-skip');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'co_dam');
  assert.equal(await look(page, () => engine.audio.voice?.isSpeaking ?? false), false);
});

test('lời boss giữa trận: rồng nói lúc nổi giận, tung tuyệt kỹ và lúc bị hạ, trận không dừng, thắng thì mở hai chiêu', async (page) => {
  await reachDragon(page, ['film_co_dam']);
  await startStage(page, 'co_dam');
  await page.evaluate(() => {
    engine.boss.summon('thanh_moc_giao_long');
    window.drive(7);
    engine.player.isImmortal = true;
    const boss = engine.enemies.active.find((enemy) => enemy.isBoss);
    engine.combat.hurt(boss, { damage: boss.maxHp * 0.55, knockback: 0, directionX: 1, directionZ: 0, isFixed: true }, 0xffffff, 'slash');
  });
  const said = (text) => page.waitForFunction((wanted) => document.querySelector('.battle-line')?.innerText.includes(wanted), text, { timeout: 12000 });
  await said('Cút ra, hoặc chết cùng ta!');
  const before = await look(page, () => engine.elapsed);
  await said('Cửu thiên, nghe lệnh ta!');
  assert.ok(await look(page, () => engine.elapsed) > before);
  // Đang bay trên trời thì không trúng đòn, nên chém tới khi trúng.
  await page.waitForFunction(() => {
    const boss = engine.enemies.active.find((enemy) => enemy.isBoss);
    if (boss) engine.combat.hurt(boss, { damage: 1e7, knockback: 0, directionX: 1, directionZ: 0, isFixed: true }, 0xffffff, 'slash');
    return engine.run.outcome === 'VICTORY';
  }, null, { timeout: 30000 });
  await said('mà không lùi một bước');
  await page.waitForSelector('.summary');
  assert.match(await page.locator('.boss-farewell').innerText(), /chưởng của tộc ta/);
  // Định Thân Thuật đang cất đi nên không còn mở cùng Giáng Long Chưởng.
  assert.match(await page.locator('.summary').innerText(), /Giáng Long Chưởng/);
  assert.doesNotMatch(await page.locator('.summary').innerText(), /Định Thân Thuật/);
});

test('kho kỹ năng: ô lưu cũ đã có Giáng Long Chưởng nhờ Luyện tập thì vẫn giữ, hạ rồng không báo là vừa mở', async (page) => {
  await reachDragon(page, ['film_co_dam']);
  await page.evaluate(() => { engine.saves.addMilestones(0, ['stage:trial']); engine.run.openSlot(); engine.bus.emit('cmd:loadout', { loadout: ['dragon', 'fireSnake'] }); });
  assert.deepEqual(await look(page, () => [...engine.upgrades.loadout]), ['dragon', 'fireSnake']);
  await startStage(page, 'co_dam');
  await win(page);
  // Thắng Cổ Đàm mở Thiên Lôi Phù, còn Giáng Long Chưởng đã có từ trước nên không báo lại.
  assert.doesNotMatch(await page.locator('.summary').innerText(), /Kỹ năng vừa mở:[^\n]*Giáng Long/);
});

test('thôn: thắng Hậu sơn thì Tư Đồ Nam báo trước về rồng, nghe xong phím F mở lại trang Tu luyện, hạ rồng thì có đoạn mới', async (page) => {
  await reachDragon(page);
  await enterVillage(page);
  assert.match(await page.locator('.village-goal').innerText(), /Tư Đồ Nam/);
  await page.evaluate(() => engine.player.position.set(-13, 0, -8));
  await page.waitForSelector('.village-talk');
  assert.match(await page.locator('.village-talk').innerText(), /Nói chuyện/);
  await page.keyboard.press('f');
  await page.waitForSelector('.dialogue');
  assert.match(await page.locator('.dialogue h2').innerText(), /Tư Đồ Nam/);
  assert.equal(await page.locator('.dialogue > img').evaluate((image) => image.decode().then(() => image.naturalWidth > 0)), true);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.dialogue', { state: 'detached' });
  assert.match(await page.locator('.village-goal').innerText(), /truyền tống trận/);
  await page.keyboard.press('f');
  await page.waitForSelector('.character-panel');
  await page.keyboard.press('Escape');
  await page.evaluate(() => { engine.saves.addMilestones(0, ['stage:co_dam']); engine.bus.emit('cmd:menu', {}); });
  await enterVillage(page);
  await page.evaluate(() => engine.player.position.set(-13, 0, -8));
  await page.waitForFunction(() => document.querySelector('.village-talk')?.innerText.includes('Nói chuyện'));
  await page.keyboard.press('f');
  await page.waitForFunction(() => document.querySelector('.dialogue')?.innerText.includes('Giáng Long Chưởng'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => engine.story.omen === null);
});

test('phim mở đầu: thiếu file tiếng vẫn tự sang cảnh', async (page) => {
  await page.route('**/audio/intro/**', (route) => route.fulfill({ body: 'broken' }));
  await page.click('.story-button');
  const first = await page.locator('.prologue-lines').innerText();
  await page.waitForFunction((text) => document.querySelector('.prologue-lines').innerText !== text, first, { timeout: 15000 });
});

test('giọng nói: mỗi lúc một giọng, tiếng hô không chen vào thoại và phải cách nhau, thoại hạ nhạc còn 30% rồi trả lại', async (page) => {
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => engine.audio.music?.playing);
  const files = [1, 2, 3].map((index) => `assets/audio/intro/intro_${index}.mp3`);
  const say = (file, kind) => page.evaluate(([name, type]) => engine.audio.playVoice(name, type), [file, kind]);
  const gain = () => look(page, () => engine.audio.music.output.gain.value);
  const speaking = () => page.waitForFunction(() => engine.audio.voice.playing);
  await page.waitForTimeout(400);
  const full = await gain();
  // Tiếng hô không hạ nhạc, và không chồng lên tiếng hô trước.
  assert.equal(await say(files[0], 'shout'), true);
  await speaking();
  assert.equal(await say(files[1], 'shout'), false);
  await page.waitForTimeout(300);
  assert.ok(await gain() > full * 0.95);
  // Thoại cốt truyện ngắt tiếng hô, và hạ nhạc.
  const before = await look(page, () => (window.shout = engine.audio.voice.playing).source.buffer.duration);
  assert.equal(await say(files[1], 'story'), true);
  await page.waitForFunction((old) => engine.audio.voice.playing && engine.audio.voice.playing.source.buffer.duration !== old, before);
  await page.waitForTimeout(500);
  const low = await gain();
  assert.ok(Math.abs(low / full - 0.3) < 0.03, `nhạc còn ${low / full}`);
  assert.ok(await look(page, () => window.shout.fade.gain.value) < 0.05);
  assert.equal(await say(files[2], 'shout'), false);
  // Tạm dừng cùng lúc thì không nhân chồng hai mức.
  await page.evaluate(() => engine.audio.setMusicDucked(true));
  await page.waitForTimeout(400);
  assert.ok(Math.abs(await gain() / full - 0.3) < 0.03);
  await page.evaluate(() => { engine.audio.setMusicDucked(false); engine.audio.stopVoice(); });
  await page.waitForFunction((value) => engine.audio.music.output.gain.value > value * 0.95, full);
  assert.equal(await say(files[2], 'shout'), false);
  await page.waitForTimeout(2600);
  assert.equal(await say(files[2], 'shout'), true);
});

test('nhạc: đổi bản theo menu, trong màn và boss, nhỏ lại khi tạm dừng, dừng khi thua', async (page) => {
  /** Chờ bản nhạc phát thật, rồi trả về độ to đang phát và thời lượng vòng lặp. */
  const hear = async (track) => {
    await page.waitForFunction((id) => engine.audio.track === id && engine.audio.music?.playing, track);
    return look(page, () => {
      const { source } = engine.audio.music.playing;
      return { loop: source.loopEnd - source.loopStart, isLongEnough: source.buffer.duration >= source.loopEnd };
    });
  };
  await page.mouse.click(5, 5);
  const menu = await hear('menu');
  await start(page);
  const stage = await hear('stage');
  assert.ok(menu.isLongEnough && stage.isLongEnough && menu.loop !== stage.loop);
  // Đổi bản giữa lúc đang to dần thì không được tụt đột ngột về 0.
  const kept = await page.evaluate(async () => {
    const { fade } = engine.audio.music.playing;
    while (fade.gain.value < 0.3) await new Promise((resolve) => setTimeout(resolve, 10));
    engine.audio.playMusic('menu');
    await new Promise((resolve) => setTimeout(resolve, 40));
    const { value } = fade.gain;
    engine.audio.playMusic('stage');
    return value;
  });
  assert.ok(kept > 0.1, `độ to tụt còn ${kept}`);
  await hear('stage');
  const loud = await look(page, () => engine.audio.music.output.gain.value);
  await page.keyboard.press('Escape');
  await page.waitForFunction((before) => engine.audio.music.output.gain.value < before / 2, loud);
  await page.keyboard.press('Escape');
  await page.waitForFunction((before) => engine.audio.music.output.gain.value > before * 0.9, loud);
  await page.evaluate(() => { engine.player.invulnerable = 1e6; engine.spawner.startBossPhase(); });
  assert.ok((await hear('boss')).isLongEnough);
  await lose(page);
  assert.equal(await look(page, () => engine.audio.music.playing), null);
});

test('thắng: bảng sát thương khớp với máu quái đã mất, có kỷ lục', async (page) => {
  await startWith(page, ['dragon', 'bagua']);
  await page.evaluate(() => {
    engine.player.invulnerable = 1e6;
    const { player, input, enemies } = engine;
    const gap = ({ position }) => position.distanceTo(player.position);
    for (let i = 0; i < 80; i++) {
      // Chưởng bay theo hướng đi, nên phải đi về phía quái gần nhất thì mới chắc trúng.
      const near = [...enemies.active].sort((a, b) => gap(a) - gap(b))[0];
      const length = near ? gap(near) || 1 : 1;
      if (near) input.setVirtualMove((near.position.x - player.position.x) / length, (near.position.z - player.position.z) / length);
      // Có quái ở gần mới tung chiêu. Bát Hoang Lục Hợp nổ sau hơn một giây, nên phải đủ đông để còn con mà trúng.
      const isCrowded = enemies.active.filter((enemy) => gap(enemy) < 5).length >= 3;
      if (!near || length > 3) input.press('attack');
      else input.press(player.cooldownOf('bagua') <= 0 && isCrowded ? 'bagua' : player.cooldownOf('dragon') <= 0 ? 'dragon' : player.cooldownOf('slam') <= 0 ? 'slam' : 'attack');
      window.drive(0.5);
    }
  });
  await win(page);
  const { summary, hpLost, outcome } = await look(page, () => ({ summary: engine.run.summary, hpLost, outcome: engine.run.outcome }));
  assert.equal(outcome, 'VICTORY');
  const total = summary.damage.reduce((sum, { amount }) => sum + amount, 0);
  assert.ok(Math.abs(total - hpLost) < 0.01, `bảng ghi ${total}, quái mất ${hpLost}`);
  for (const source of ['slash', 'slam', 'dragon', 'bagua']) {
    assert.ok(summary.damage.some((entry) => entry.source === source), `thiếu ${source}`);
  }
  assert.equal(summary.isAssisted, false);
  assert.ok(summary.newRecords.includes('fastestWin'));
  assert.equal(await page.locator('.damage-table tbody tr').count(), summary.damage.length);
  const { data } = await saved(page, 'slot-1');
  assert.equal(data.records[STAGE].phamNhan.wins, 1);
});

test('dị tượng: có cả ở ải chưa thắng và bậc Hiểm, Trăng máu đổi tốc độ, sát thương và Linh Thạch, Sương mù phủ sân, về menu thì hết', async (page) => {
  const enter = async () => {
    await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'rung_thon' }));
    await page.waitForFunction(() => engine.run.phase === 'PLAYING');
    await page.waitForSelector('.battle-hud', { state: 'attached' });
  };
  const read = () => page.evaluate(() => ({
    ...engine.difficulty.scaleFor('minion'), mist: engine.mist.mesh.visible, stones: (engine.run.earned = 0, engine.run.addStones(100), engine.run.stones),
  }));
  /** Máu một con sói mất khi trúng đòn 10 sát thương từ kỹ năng này. */
  const hitBy = (source) => page.evaluate((source) => {
    const wolf = engine.enemies.acquire();
    wolf.spawn('yeu_lang', 6, 6, engine.difficulty.scaleFor('minion'));
    wolf.isInside = true;
    const before = wolf.currentHp;
    engine.combat.hurt(wolf, { damage: 10, directionX: 1, directionZ: 0, knockback: 0, noAffliction: true }, 0xffffff, source);
    return before - wolf.currentHp;
  }, source);
  await enter();
  const plain = await read();
  const burnt = await hitBy('hoa_cau');
  const chilled = await hitBy('tich_diet_chi');
  // Chơi lại giữ kết quả cũ, ở đây là không có dị tượng; vào ải lại mới bốc mới, ải chưa thắng cũng có.
  await page.evaluate(() => { engine.run.isAnomalyEnabled = true; Math.random = () => 0; engine.bus.emit('cmd:restart', {}); });
  assert.equal(await page.locator('.anomaly-badge').count(), 0);
  assert.equal(await page.evaluate(() => engine.run.currentAnomaly), null);
  await enter();
  await page.waitForSelector('.anomaly-banner[data-anomaly="bloodMoon"]');
  const blood = await read();
  assert.ok(Math.abs(blood.speed / plain.speed - 1.1) < 0.001);
  assert.ok(Math.abs(blood.damage / plain.damage - 1.2) < 0.001);
  assert.equal(blood.hp, plain.hp);
  assert.equal(blood.stones, 198);
  assert.equal(await page.locator('.stage-bar .anomaly-badge').count(), 1);
  await page.evaluate(() => { let calls = 0; Math.random = () => (calls++ === 0 ? 0 : 0.99); engine.bus.emit('cmd:restart', {}); });
  assert.equal(await page.evaluate(() => engine.run.currentAnomaly), 'bloodMoon');
  await page.evaluate(() => { let calls = 0; Math.random = () => (calls++ === 0 ? 0 : 0.3); engine.bus.emit('cmd:start', { stage: 'rung_thon' }); });
  await page.waitForSelector('.anomaly-banner[data-anomaly="mist"]');
  await page.waitForFunction(() => engine.mist.mesh.visible);
  const mist = await read();
  assert.ok(Math.abs(mist.speed - plain.speed) < 0.001 && Math.abs(mist.damage - plain.damage) < 0.001);
  assert.equal(mist.stones, 165);
  assert.ok(Math.abs(await hitBy('hoa_cau') - burnt * 0.8) < 0.01);
  assert.ok(Math.abs(await hitBy('tich_diet_chi') - chilled * 1.2) < 0.01);
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  assert.equal(await page.evaluate(() => engine.run.currentAnomaly), null);
  // Bậc Hiểm cũng có dị tượng.
  await page.evaluate(() => { Math.random = () => 0; engine.run.fitTier = () => 'perilous'; });
  await enter();
  assert.equal(await page.evaluate(() => engine.run.currentAnomaly), 'bloodMoon');
});

test('bậc độ khó: chỉ mở theo thứ tự, Khó nhân máu và Linh Thạch, chơi lại giữ bậc, thắng thì lưu sao riêng và không ghi kỷ lục', async (page) => {
  const enter = async (tier) => {
    await page.evaluate((id) => engine.bus.emit('cmd:start', { stage: 'rung_thon', tier: id }), tier);
    await page.waitForFunction(() => engine.run.phase === 'PLAYING');
    await page.waitForSelector('.battle-hud', { state: 'attached' });
  };
  const bossHp = () => page.evaluate(() => engine.difficulty.scaleFor('boss').hp);
  // Ô chưa thắng ải thì xin bậc Khó cũng chỉ vào bậc Thường.
  await enter('hard');
  assert.equal(await page.locator('.stage-bar .tier-badge').count(), 0);
  const base = await bossHp();
  const speed = () => page.evaluate(() => engine.difficulty.scaleFor('minion').speed);
  const pace = await speed();
  // Trần cấp và XP cần của các cấp cũ: bậc cao chỉ kéo dài thêm ở đuôi.
  const levels = () => page.evaluate(() => {
    const { difficulty } = engine;
    return { max: difficulty.maxLevel, need: Array.from({ length: difficulty.maxLevel }, (_, i) => difficulty.xpNeeded(i + 1)) };
  });
  const normal = await levels();
  await win(page);
  let { data } = await saved(page, 'slot-1');
  const { wins } = data.records.rung_thon.phamNhan;

  await enter('perilous'); // Chưa thắng Khó nên Hiểm còn khoá.
  assert.equal(await page.locator('.stage-bar .tier-badge').count(), 0);
  await enter('hard');
  assert.equal(await page.locator('.stage-bar .tier-badge').textContent(), 'Bậc Khó');
  assert.ok(Math.abs(await bossHp() - base * 1.4) < 0.01);
  assert.ok(Math.abs(await speed() - pace * 1.05) < 0.001);
  const hard = await levels();
  assert.equal(hard.max, 18);
  assert.equal(await page.evaluate(() => engine.difficulty.durationMinutes), 6);
  assert.deepEqual(hard.need.slice(0, normal.max - 1), normal.need.slice(0, -1));
  assert.ok(hard.need.slice(normal.max - 1, -1).every((need) => need > 0) && hard.need.at(-1) === 0);
  assert.equal(await page.evaluate(() => engine.difficulty.champions.length), 2);
  assert.equal(await page.evaluate(() => { engine.run.addStones(100); return engine.run.stones; }), 165);
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  assert.equal(await page.locator('.stage-bar .tier-badge').count(), 1);
  await win(page);
  const summary = await look(page, () => engine.run.summary);
  assert.deepEqual([summary.tier, summary.openedTier, summary.firstClear, summary.newRecords], ['hard', 'perilous', 0, []]);
  ({ data } = await saved(page, 'slot-1'));
  assert.ok(data.tierStars.hard.rung_thon >= 1);
  assert.equal(data.records.rung_thon.phamNhan.wins, wins);
  await enter('perilous');
  assert.ok(Math.abs(await bossHp() - base * 1.7) < 0.01);
  assert.ok(Math.abs(await speed() - pace * 1.1) < 0.001);
  assert.equal((await levels()).max, 21);
  assert.equal(await page.evaluate(() => engine.difficulty.durationMinutes), 7);
});

test('thua rồi chơi lại: mọi thứ của ván được đặt lại', async (page) => {
  await start(page);
  await learnSword(page);
  await page.evaluate(() => { engine.player.invulnerable = 1e6; window.drive(30); });
  assert.ok(await look(page, () => engine.combat.kills > 0));
  await lose(page);
  assert.equal(await look(page, () => engine.run.outcome), 'GAME_OVER');
  await page.evaluate(() => {
    const { player, combat, enemyAttacks } = engine;
    combat.grace = enemyAttacks.gap = player.invulnerable = 100;
    player.knockback.set(5, 0);
    player.velocity.set(3, 0);
  });
  await page.waitForTimeout(450);
  await page.click('.summary .primary');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  const run = await look(page, () => ({
    kills: engine.combat.kills, level: engine.upgrades.level, damage: engine.combat.ledger.report(1).length,
    orbs: engine.pickups.orbs.active.length, isFresh: engine.difficulty.time < 2, isFull: engine.player.currentHp === engine.player.maxHp,
    boss: engine.boss.current, outcome: engine.run.outcome,
    hasLeftovers: Math.max(engine.combat.grace, engine.enemyAttacks.gap, engine.player.invulnerable) > 10
      || engine.player.knockback.length() + engine.player.velocity.length() > 0.01,
  }));
  assert.deepEqual(run, { kills: 0, level: 1, damage: 0, orbs: 0, isFresh: true, isFull: true, boss: null, outcome: null, hasLeftovers: false });
});

test('đạn: trúng thì mất máu, đỡ thì giảm, lướt thì xuyên qua', async (page) => {
  await start(page);
  const lost = await page.evaluate(() => {
    // Tắt bầy quái, để máu chỉ mất vì đạn.
    engine.bus.emit('cmd:horde', { isEnabled: false });
    const { player, bullets, input } = engine;
    const shape = { kind: 'nova', count: 1, speed: 6, range: 16, bulletRadius: 0.32, knockback: 0 };
    const shoot = (prepare, distance) => {
      player.setPreset('phamNhan');
      player.invulnerable = 0;
      prepare();
      const before = player.currentHp;
      bullets.reset();
      bullets.fireRing(player.position.x - distance, player.position.z, shape, 12, 0, 0);
      window.drive(0.7);
      input.releaseAll();
      return before - player.currentHp;
    };
    return {
      hit: shoot(() => {}, 1.5),
      // Dựng trận từ sớm, để không thành đỡ hoàn hảo.
      blocked: shoot(() => { input.setVirtualBlock(true); window.drive(0.8); }, 1.5),
      dashed: shoot(() => { input.setVirtualMove(-1, 0); input.press('dash'); }, 1.2),
    };
  });
  assert.equal(lost.hit, 12);
  assert.ok(lost.blocked > 0 && lost.blocked < 12, `đỡ vẫn mất ${lost.blocked}`);
  assert.equal(lost.dashed, 0);
});

test('ngắm: E và chuột trái theo con trỏ, U và J theo hướng đi, có vệt chỉ hướng lúc vận chưởng', async (page) => {
  await startWith(page, ['dragon', 'bagua']);
  await page.evaluate(() => { engine.bus.emit('cmd:horde', { isEnabled: false }); });
  /** Trỏ chuột vào một điểm trên sàn cách nhân vật chừng này, tính bằng đúng camera của game. */
  const pointAt = async (x, z) => {
    const spot = await page.evaluate(([dx, dz]) => {
      const { player, view, canvas } = engine;
      const point = player.position.clone();
      point.x += dx; point.z += dz; point.y = 0.6;
      point.project(view.camera);
      const { left, top, width, height } = canvas.getBoundingClientRect();
      return { x: left + ((point.x + 1) / 2) * width, y: top + ((1 - point.y) / 2) * height };
    }, [x, z]);
    await page.mouse.move(spot.x, spot.y);
  };
  /** Bấm phím chiêu trong lúc đang đi sang phải, trả về hướng rồng bay. */
  const cast = async (key) => {
    await page.evaluate(() => {
      const { player, dragon, input } = engine;
      player.setPreset('phamNhan');
      player.position.set(0, 0, 0);
      input.setVirtualMove(1, 0);
      dragon.reset();
      cancelAnimationFrame(engine.frame); // `drive` chạy tiếp, nên máy bận cũng không làm trận đi trước lúc đo.
    });
    await page.keyboard.press(key);
    return page.evaluate(() => {
      window.drive(0.2);
      const isLaneShown = engine.dragon.aimLane.mesh.visible;
      window.drive(0.4);
      engine.input.releaseAll();
      // Vệt chỉ hướng còn hiện trong lúc rồng xoay, và tắt khi rồng lao đi.
      const isLaneHeld = engine.dragon.isOrbiting && engine.dragon.aimLane.mesh.visible;
      window.drive(2);
      const { x, z } = engine.dragon.aim;
      return { x, z, isLaneShown, isLaneHeld, isLaneLeft: engine.dragon.aimLane.mesh.visible, facing: engine.player.facing };
    });
  };
  // Đợi camera đứng yên, để điểm trỏ không trôi.
  await page.waitForFunction(() => engine.view.menuBlend < 0.001);
  await page.evaluate(() => { engine.player.position.set(0, 0, 0); });
  await page.waitForTimeout(1200);
  await pointAt(-3, -4);
  const aimed = await cast('KeyE');
  assert.ok(Math.abs(aimed.x + 0.6) < 0.06 && Math.abs(aimed.z + 0.8) < 0.06, `rồng bay về ${aimed.x}, ${aimed.z}`);
  assert.deepEqual([aimed.isLaneShown, aimed.isLaneHeld, aimed.isLaneLeft, aimed.facing], [true, true, false, -1]);
  const moving = await cast('KeyU');
  assert.deepEqual([moving.x, moving.z, moving.facing], [1, 0, 1]);

  /** Giữ nút chém khi đang chạy sang phải, trả về các hướng mặt lúc ra đòn. */
  const slash = () => page.evaluate(() => {
    const { player, input, actions } = engine;
    const sides = new Set();
    // Bỏ nhát chém còn dở từ lúc trang tự chạy.
    player.animator.reset();
    const attack = actions.attack;
    actions.attack = function (...args) { sides.add(player.facing); attack.apply(this, args); };
    input.setVirtualMove(1, 0);
    window.drive(1.5);
    delete actions.attack;
    return [...sides];
  });
  await pointAt(-4, 0);
  await page.mouse.down();
  assert.deepEqual(await slash(), [-1]);
  await page.mouse.up();
  await page.waitForTimeout(100);
  await page.keyboard.down('KeyJ');
  assert.deepEqual(await slash(), [1]);
  await page.keyboard.up('KeyJ');
});

test('chém: trúng đúng hướng ngắm ở cả tám hướng, không trúng phía sau, vệt kiếm khí xoay theo', async (page) => {
  await start(page);
  const wrong = await page.evaluate(() => {
    const { player, input, combat, vfx, view, skills } = engine;
    engine.bus.emit('cmd:horde', { isEnabled: false });
    skills.update = () => {};
    const targets = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const angle = (i / 8) * Math.PI * 2;
      const position = player.position.clone().set(Math.cos(angle) * 1.5, 0, Math.sin(angle) * 1.5);
      return { position, radius: 0.1, isHit: false, receiveHit() { this.isHit = true; return true; } };
    });
    for (const target of targets) combat.addTarget(target);
    const problems = [];
    // Tám hướng chỉ cần nhìn thẳng vào trạng thái, nên lái bằng hướng đi như phím J.
    targets.forEach(({ position }, i) => {
      player.setPreset('phamNhan');
      player.position.set(0, 0, 0);
      player.config = { ...player.config, moveSpeed: 0.001 };
      for (const target of targets) target.isHit = false;
      input.setVirtualMove(position.x / 1.5, position.z / 1.5);
      input.press('attack');
      const { nextSlash } = vfx;
      for (let step = 0; step < 60 && vfx.nextSlash === nextSlash; step++) window.drive(1 / 60);
      input.releaseAll();
      const hits = targets.flatMap((target, at) => (target.isHit ? [(at - i + 8) % 8] : [])).sort();
      if (hits.join() !== '0,1,7') problems.push(`hướng ${i} trúng ${hits}`);
      const drift = vfx.slashDrift[nextSlash].clone().applyQuaternion(view.camera.quaternion.clone().invert());
      const shown = position.clone().applyQuaternion(view.camera.quaternion.clone().invert());
      const gap = Math.abs(Math.atan2(drift.x * shown.y - drift.y * shown.x, drift.x * shown.x + drift.y * shown.y));
      if (gap > 0.05) problems.push(`vệt ở hướng ${i} lệch ${gap}`);
    });
    return problems;
  });
  assert.deepEqual(wrong, []);
});

test('lướt: tốn linh lực, giữ phím thì xa thêm 50%, thiếu linh lực thì không lướt và không vỡ trận', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    engine.bus.emit('cmd:horde', { isEnabled: false });
    const { player, input } = engine;
    const hold = (isHeld) => (isHeld ? input.held.add('ShiftLeft') : input.held.delete('ShiftLeft'));
    /** Lướt một cú rồi trả về quãng đường và linh lực đã tốn. */
    const dash = (heldSeconds, spirit = 100) => {
      player.setPreset('phamNhan');
      player.position.set(-4, 0, 0);
      player.spirit = spirit;
      hold(heldSeconds > 0);
      input.press('dash');
      let time = 0;
      do {
        if (time >= heldSeconds) hold(false);
        window.drive(1 / 60);
        time += 1 / 60;
      } while (player.isDashing);
      hold(false);
      const distance = player.position.x + 4;
      return { distance: Math.round(distance * 100) / 100, spent: Math.round(spirit - player.spirit) || 0, isBroken: player.isGuardBroken };
    };
    const tap = dash(0);
    const half = dash(0.22);
    const full = dash(1);
    const short = dash(1, 43);
    const refused = dash(1, 34);
    /** Lướt liên tục mỗi khi hồi xong, đếm số cú trước lần đầu bị từ chối. */
    const chain = (isHeld) => {
      player.setPreset('phamNhan');
      let count = 0;
      for (; count < 50; count++) {
        while (player.dashCooldown > 0) window.drive(1 / 60);
        player.position.set(0, 0, 0);
        hold(isHeld);
        input.press('dash');
        window.drive(1 / 60);
        if (!player.isDashing) break;
        window.drive(0.4);
        hold(false);
      }
      hold(false);
      return count;
    };
    return { tap, half, full, short, refused, taps: chain(false), holds: chain(true) };
  });
  const { tap, half, full, short, refused } = run;
  assert.deepEqual(tap, { distance: 2.88, spent: 35, isBroken: false });
  assert.ok(half.distance > 3.04 && half.distance < 4.16, `giữ nửa chừng đi được ${half.distance}`);
  assert.deepEqual(full, { distance: 4.32, spent: 50, isBroken: false });
  assert.ok(short.distance > 2.88 && short.distance < 4.32 && short.spent === 43 && !short.isBroken, JSON.stringify(short));
  assert.deepEqual(refused, { distance: 0, spent: 0, isBroken: false });
  // Ngưỡng rộng, chỉ để biết khi chi phí hay tốc độ hồi bị đổi quá tay.
  assert.ok(run.taps >= 11 && run.taps <= 18 && run.holds >= 4 && run.holds <= 7, `lướt liên tục được ${run.taps} và ${run.holds} cú`);
  await page.evaluate(() => { engine.player.spirit = 5; });
  await page.waitForSelector('.battle-action[data-action="dash"][data-starved="true"]');
});

test('linh lực: tu luyện tăng tối đa, giá lướt giữ nguyên điểm, hồi đầy không lâu hơn', async (page) => {
  await start(page);
  const run = await look(page, () => {
    const { player, saves, input } = engine;
    const base = player.maxSpirit;
    saves.transact(saves.activeSlot, { apply: (draft) => { draft.cultivation = 26; draft.foundation = 'pham'; draft.foundationStep = 9; } });
    engine.run.applyCultivation();
    const full = player.maxSpirit;
    player.refillGuard();
    input.press('dash');
    window.drive(1 / 60);
    const spent = Math.round(full - player.spirit);
    window.drive(0.4);
    player.spirit = 0;
    window.drive(5);
    return { base, full, spent, refilled: Math.round(player.spirit) };
  });
  assert.deepEqual(run, { base: 100, full: 185, spent: 35, refilled: 185 });
  await page.waitForFunction(() => document.querySelector('.orb-guard .orb-text span').textContent === '185/185');
});

test('thanh máu quái: hiện khi trúng đòn mà còn sống, tự ẩn, boss không có', async (page) => {
  await start(page);
  const shown = await page.evaluate(() => {
    const { combat, spawner, player, enemyRenderer, enemies, skills } = engine;
    spawner.burst(20);
    skills.update = () => {};
    player.isImmortal = true;
    const bars = () => enemyRenderer.healthBars.mesh.count;
    const hurt = (enemy, damage) => combat.hurt(enemy, { damage, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    const [first, second] = enemies.active;
    window.drive(1 / 60);
    const before = bars();
    hurt(first, first.maxHp / 2);
    hurt(second, 1e6);
    window.drive(1 / 60);
    const ratio = enemyRenderer.healthBars.bars.getX(0);
    const after = bars();
    window.drive(2.1);
    const later = bars();
    engine.boss.summon(engine.difficulty.boss);
    window.drive(6);
    hurt(engine.boss.current, 10);
    window.drive(1 / 60);
    return { before, after, ratio, later, boss: engine.boss.current.healthBarTime };
  });
  assert.deepEqual(shown, { before: 0, after: 1, ratio: 0.5, later: 0, boss: 0 });
});

test('bát quái: qua đủ tám góc, bất tử, nổ một lần rồi về tâm, và hiện tên từng chiêu', async (page) => {
  await startWith(page, ['dragon', 'bagua']);
  const run = await page.evaluate(() => {
    engine.bus.emit('cmd:horde', { isEnabled: false });
    const { player, bagua, input, combat } = engine;
    const titles = [];
    engine.bus.on('skill:title', ({ title }) => titles.push(title));
    let blasts = 0;
    const explode = bagua.explode;
    bagua.explode = function () { blasts++; explode.call(this); };
    const corners = new Set();
    let hits = 0;
    const cast = (x, z) => {
      player.position.set(x, 0, z);
      input.press('bagua');
      for (let i = 0; i < 210; i++) {
        window.drive(1 / 60);
        if (bagua.phase !== 'BLINK' && bagua.phase !== 'LINK') continue;
        corners.add(bagua.visited);
        player.invulnerable = 0;
        if (combat.hitPlayer({ damage: 10, knockback: 5, directionX: 1, directionZ: 0 }) !== 'IGNORED') hits++;
      }
    };
    cast(0, 0);
    const open = { corners: corners.size, hits, blasts, gap: player.position.length(), rest: player.cooldownOf('bagua'), phase: bagua.phase };
    // Ở góc sân, trận phải dời vào trong.
    player.refreshSpecials();
    cast(16, 16);
    const edge = Math.max(Math.abs(bagua.center.x), Math.abs(bagua.center.z));
    // Bỏ chiêu giữa chừng thì không được nổ.
    player.refreshSpecials();
    input.press('bagua');
    window.drive(0.8);
    const wasActive = bagua.phase !== 'IDLE';
    player.trigger('IDLE');
    window.drive(2);
    const cancelled = { wasActive, blasts, phase: bagua.phase, isVisible: bagua.group.visible };
    input.press('slam');
    window.drive(1.2);
    input.press('dragon');
    window.drive(1.2);
    return { open, edge, cancelled, titles };
  });
  const { gap, rest, ...open } = run.open;
  assert.deepEqual(open, { corners: 8, hits: 0, blasts: 1, phase: 'IDLE' });
  assert.ok(gap < 0.01 && rest > 5, `lệch tâm ${gap}, còn hồi ${rest}`);
  assert.ok(run.edge < 11.5, `tâm trận ở ${run.edge}`);
  assert.deepEqual(run.cancelled, { wasActive: true, blasts: 2, phase: 'IDLE', isVisible: false });
  assert.deepEqual(run.titles, ['bagua', 'baguaBlast', 'bagua', 'baguaBlast', 'bagua', 'slam', 'palm']);
  await page.waitForFunction(() => document.querySelector('.skill-title')?.textContent === 'Giáng Long Chưởng');
});

test('mở kỹ năng đặc biệt: kiếm khí ở cấp 3, rắn lửa ở cấp 5, báo đúng một lần, chơi lại thì khoá lại', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.bus.emit('cmd:horde', { isEnabled: false }); });
  const locked = () => page.locator('.battle-action[data-locked]').evaluateAll((slots) => slots.map((slot) => slot.dataset.action));
  /** Bấm cả hai phím, trả về những chiêu đã vào hồi. */
  const tryCast = () => page.evaluate(() => ['sword', 'fireSnake'].filter((action) => {
    engine.input.press(action);
    window.drive(3);
    return engine.player.cooldownOf(action) > 0;
  }));
  /** Lên thêm chừng này cấp cùng lúc, trả về dòng báo mở ở từng lần chọn thẻ. */
  const levelUp = async (count) => {
    const notes = [];
    await page.evaluate((levels) => {
      const { upgrades, events } = engine;
      let xp = 0;
      for (let i = 0; i < levels; i++) xp += engine.difficulty.xpNeeded(upgrades.level + i);
      events.emit('xp:collected', xp - upgrades.xp);
    }, count);
    for (let i = 0; i < count; i++) {
      await page.waitForFunction(() => engine.run.isLevelingUp && document.querySelector('.levelup'));
      await page.waitForTimeout(500);
      notes.push(await page.locator('.levelup-unlocked strong').allTextContents());
      await page.keyboard.press('1');
      await page.waitForTimeout(50);
    }
    await page.waitForFunction(() => !engine.run.isLevelingUp);
    return notes;
  };
  assert.deepEqual(await locked(), ['sword', 'fireSnake']);
  assert.deepEqual(await tryCast(), []);
  assert.deepEqual(await levelUp(1), [[]]);
  assert.deepEqual(await levelUp(1), [['Nhất Kiếm Trảm']]);
  assert.deepEqual(await locked(), ['fireSnake']);
  assert.deepEqual(await tryCast(), ['sword']);
  // Lên hai cấp một lúc: chỉ báo ở lần chọn đầu.
  assert.deepEqual(await levelUp(2), [['Hoả Xà Thuật'], []]);
  assert.deepEqual(await locked(), []);
  assert.ok((await tryCast()).includes('fireSnake'));
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'trial' }));
  await page.waitForFunction(() => document.querySelectorAll('.battle-action[data-locked]').length === 2);
  assert.deepEqual(await tryCast(), []);
});

test('HUD: Q, E, R và bấm ô đều tung chiêu, ô quét hồi chiêu, R không đổi thẻ lúc lên cấp', async (page) => {
  await start(page);
  await unlockSpecials(page);
  const cooling = (action) => page.waitForSelector(`.battle-action[data-action="${action}"][data-cooling="true"]`);
  const idle = () => page.waitForFunction(() => ['IDLE', 'MOVE'].includes(engine.player.animator.state));
  await page.evaluate(() => { engine.player.invulnerable = 1e6; });
  await page.keyboard.press('KeyQ');
  await cooling('slam');
  await idle();
  await page.keyboard.press('KeyE');
  await cooling('sword');
  await idle();
  await page.keyboard.press('KeyR');
  await cooling('fireSnake');
  await idle();
  await page.locator('.battle-action[data-action="dash"]').click();
  await cooling('dash');
  // Quét lùi dần rồi tắt hẳn.
  await page.waitForSelector('.battle-action[data-action="dash"][data-cooling="false"]');
  assert.equal(await page.locator('.action-pad').isVisible(), false);
  // Sau cấp 5 thẻ được gom, nên lên hai cấp thì bảng mới tự mở.
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) engine.events.emit('xp:collected', engine.upgrades.xpNeeded);
  });
  await page.waitForSelector('.levelup');
  await page.waitForTimeout(500);
  const before = await look(page, () => engine.upgrades.rerollsLeft);
  await page.keyboard.press('KeyR');
  assert.equal(await look(page, () => engine.upgrades.rerollsLeft), before);
  await page.keyboard.press('KeyC');
  assert.equal(await look(page, () => engine.upgrades.rerollsLeft), before - 1);
});

test('gom thẻ: sau cấp 5 đủ hai thẻ mới tự mở, F mở sớm, boss sắp ra thì mở thẻ lẻ', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.bus.emit('cmd:horde', { isEnabled: false }); engine.player.invulnerable = 1e6; });
  const gain = () => page.evaluate(() => engine.events.emit('xp:collected', engine.upgrades.xpNeeded - engine.upgrades.xp));
  const pick = async () => {
    await page.waitForFunction(() => engine.run.isLevelingUp && document.querySelector('.levelup'));
    await page.waitForTimeout(500);
    await page.keyboard.press('1');
    await page.waitForTimeout(50);
  };
  const count = () => page.locator('.battle-cards .slot-level').textContent();
  assert.equal(await page.locator('.battle-cards kbd').textContent(), 'Cấp 5');
  for (let level = 2; level <= 5; level++) {
    await gain();
    await pick();
  }
  assert.equal(await count(), '0/2');
  // Chưa có thẻ thì F không làm gì.
  await page.keyboard.press('KeyF');
  await gain();
  await page.waitForTimeout(300);
  assert.deepEqual([await look(page, () => engine.run.isLevelingUp), await count()], [false, '1/2']);
  await page.keyboard.press('KeyF');
  await pick();
  assert.deepEqual([await look(page, () => engine.run.isLevelingUp), await count()], [false, '0/2']);
  // Thẻ lẻ của cấp 7 phải chờ, cho tới khi boss sắp ra.
  await gain();
  await page.waitForTimeout(300);
  assert.equal(await look(page, () => engine.run.isLevelingUp), false);
  await page.evaluate(() => {
    engine.bus.emit('cmd:horde', { isEnabled: true });
    engine.bus.emit('cmd:boss', {});
  });
  await pick();
  assert.equal(await look(page, () => engine.upgrades.pendingCount), 0);
});

test('gom thẻ: đủ hai thẻ thì chọn liền hai lần', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.bus.emit('cmd:horde', { isEnabled: false }); engine.upgrades.currentLevel = 5; });
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) engine.events.emit('xp:collected', engine.upgrades.xpNeeded - engine.upgrades.xp);
  });
  await page.waitForSelector('.levelup');
  assert.match(await page.locator('.levelup-hint').first().textContent(), /Còn lượt chọn sau: 1/);
  await page.waitForTimeout(500);
  await page.keyboard.press('1');
  await page.waitForFunction(() => engine.run.isLevelingUp && engine.upgrades.pendingCount === 1);
  await page.waitForTimeout(500);
  await page.keyboard.press('1');
  await page.waitForFunction(() => !engine.run.isLevelingUp);
});

test('hồi máu: 0,2 máu mỗi giây, tu vi cộng thêm, đầy thì dừng', async (page) => {
  await start(page);
  const healed = await page.evaluate(() => {
    engine.bus.emit('cmd:horde', { isEnabled: false });
    const { player, upgrades } = engine;
    const measure = () => {
      player.setHp(50);
      window.drive(20.1);
      return player.currentHp - 50;
    };
    const base = measure();
    upgrades.passiveLevels.regen = 5;
    upgrades.refreshStats();
    const full = measure();
    player.setHp(player.maxHp - 1);
    window.drive(5);
    return [base, full, player.currentHp === player.maxHp];
  });
  assert.deepEqual(healed, [4, 24, true]);
});

test('mô tả và mẹo chơi: rê chuột hiện mô tả, chiêu vừa mở có thẻ giới thiệu, mẹo tắt được', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.player.invulnerable = 1e6; engine.spawner.burst = () => {}; });
  // Mặc định tắt.
  await page.locator('.battle-action[data-action="sword"]').hover();
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.slot-info').count(), 0);
  await page.evaluate(() => engine.bus.emit('cmd:settings', { isInfoEnabled: true }));
  assert.match(await page.locator('.slot-info').innerText(), /Nhất Kiếm Trảm[\s\S]*mở ở cấp 3[\s\S]*Sát thương/);
  await page.locator('.battle-cards').hover();
  assert.match(await page.locator('.slot-info').innerText(), /Thẻ đang chờ/);
  await page.mouse.move(400, 200);
  await page.waitForSelector('.slot-info', { state: 'detached' });
  // Chơi lại thì khung mô tả đóng, dù con trỏ chưa rời ô.
  await learnSword(page);
  await page.locator('.battle-slots [data-skill]').first().hover();
  await page.waitForSelector('.slot-info');
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForSelector('.slot-info', { state: 'detached' });
  await page.mouse.move(400, 200);
  // `GameTips` nhận ra ván mới ở nhịp telemetry kế tiếp và xoá hàng chờ, nên lên cấp phải sau nhịp đó.
  await page.waitForFunction(() => engine.difficulty.time > 0.3);
  await page.evaluate(() => { engine.player.invulnerable = 1e6; });
  await page.evaluate(() => {
    engine.events.emit('xp:collected', engine.upgrades.xpNeeded + engine.difficulty.xpNeeded(2));
    window.drive(0.1);
  });
  await page.waitForSelector('.skill-unlock[data-action="sword"]');
  assert.match(await page.locator('.skill-unlock').innerText(), /Vừa mở · Phím E/);
  await page.evaluate(() => window.drive(6));
  await page.waitForSelector('.skill-unlock', { state: 'detached' });
  await page.evaluate(() => window.drive(45));
  await page.waitForSelector('.game-tip');
  await page.evaluate(() => engine.bus.emit('cmd:settings', { isTipsEnabled: false }));
  await page.waitForSelector('.game-tip', { state: 'detached' });
  assert.equal((await saved(page, 'settings')).data.isTipsEnabled, false);
});

test('cỡ HUD: mọi phần phóng theo, bám đúng mép, không tràn màn hình, mô tả nằm đúng trên ô', async (page) => {
  await start(page);
  await page.evaluate(() => engine.bus.emit('cmd:settings', { isInfoEnabled: true }));
  const measure = async (hudScale, width) => {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate((value) => engine.bus.emit('cmd:settings', { hudScale: value }), hudScale);
    await page.mouse.move(400, 300);
    await page.waitForTimeout(150);
    await page.locator('.battle-cards').hover();
    await page.waitForSelector('.slot-info');
    return page.evaluate(() => {
      const box = (query) => document.querySelector(query).getBoundingClientRect();
      const bar = box('.battle-bar'), stage = box('.stage-bar'), info = box('.slot-info'), slot = box('.battle-cards');
      const middle = (rect) => rect.left + rect.width / 2;
      return {
        width: Math.round(bar.width), isInside: bar.left >= 0 && bar.right <= innerWidth && bar.bottom <= innerHeight,
        offCenter: Math.round(Math.abs(middle(bar) - innerWidth / 2) + Math.abs(middle(stage) - innerWidth / 2)),
        infoOffset: Math.round(Math.abs(middle(info) - middle(slot))), stage: Math.round(stage.width),
      };
    });
  };
  const base = await measure(1, 1600);
  assert.deepEqual([base.isInside, base.offCenter, base.infoOffset], [true, 0, 0]);
  const large = await measure(1.3, 1600);
  // Cho lệch vài px vì trình duyệt làm tròn từng ô.
  const isNear = (size, wanted) => Math.abs(size - wanted) <= 3;
  assert.deepEqual([large.isInside, large.offCenter, large.infoOffset], [true, 0, 0]);
  assert.ok(isNear(large.width, base.width * 1.3) && isNear(large.stage, base.stage * 1.3), JSON.stringify({ base, large }));
  const small = await measure(0.7, 1600);
  assert.ok(isNear(small.width, base.width * 0.7));
  // Cửa sổ hẹp thì dừng ở mức vừa, nhưng vẫn nhớ mức đã chọn.
  const narrow = await measure(1.3, 960);
  assert.deepEqual([narrow.isInside, isNear(narrow.width, base.width * 1.05)], [true, true]);
  assert.equal((await saved(page, 'settings')).data.hudScale, 1.3);
});

test('mẹo chơi: đổi chiêu ở menu thì chỉ nhắc chiêu đang mang, bật tắt giữa ván không hiện lại mẹo cũ', async (page) => {
  await page.waitForTimeout(500);
  await openCollection(page);
  await page.evaluate(() => engine.bus.emit('cmd:loadout', { loadout: ['freeze', 'rain'] }));
  await startStage(page, 'stage_1'); // Luyện tập quá ngắn để hiện vài mẹo.
  await page.evaluate(() => {
    engine.player.invulnerable = 1e6;
    window.tips = [];
    new MutationObserver(() => {
      const text = document.querySelector('.game-tip')?.textContent;
      if (text && window.tips.at(-1) !== text) window.tips.push(text);
    }).observe(document.querySelector('.game-tips'), { childList: true, subtree: true, characterData: true });
  });
  for (let i = 0; i < 30; i++) {
    await page.evaluate(() => window.drive(6));
    await page.waitForTimeout(120);
    if (i === 8) for (const isTipsEnabled of [false, true]) {
      await page.evaluate((value) => engine.bus.emit('cmd:settings', { isTipsEnabled: value }), isTipsEnabled);
      await page.waitForTimeout(100);
    }
  }
  const tips = await look(page, () => window.tips);
  assert.ok(tips.length >= 2, tips.join(' | '));
  assert.equal(new Set(tips).size, tips.length, tips.join(' | '));
  assert.ok(!tips.some((text) => /Giáng Long|Bát Hoang/.test(text)), tips.join(' | '));
});

test('bảng lên cấp: hàng đang có, chỉ số cộng dồn, dòng Tối thượng sáng khi đã có món đi kèm', async (page) => {
  await start(page);
  /** Mở bảng với đúng các thẻ này, trả về chữ trên từng thẻ. */
  const offer = async (choices) => {
    await page.evaluate((cards) => {
      const { run, upgrades } = engine;
      run.emitProgress();
      run.levelingUp = true;
      upgrades.offered = cards;
      run.emitOffer(cards);
    }, choices);
    await page.waitForFunction((count) => document.querySelectorAll('.levelup-card').length === count, choices.length);
    return page.locator('.levelup-card').evaluateAll((cards) => cards.map((card) => ({
      pill: card.querySelector('em').textContent,
      stats: [...card.querySelectorAll('li')].map((line) => line.textContent),
      partner: card.querySelector('small')?.textContent ?? null,
      isLit: card.querySelector('small')?.dataset.owned === 'true',
    })));
  };
  const cards = await page.evaluate(() => {
    engine.bus.emit('cmd:horde', { isEnabled: false });
    Object.assign(engine.upgrades.skillLevels, { ngu_kiem: 1, kiem_tran: 0, thanh_lien: 0, thien_loi: 0, phong_luan: 0, tich_diet_chi: 0, dia_liet: 0, hoa_cau: 0, pha_diet_cam: 0, luyen_hon: 0 });
    engine.upgrades.passiveLevels.damage = 1;
    return [{ kind: 'skill', id: 'ngu_kiem', level: 2 }, { kind: 'passive', id: 'damage', level: 2 }, { kind: 'passive', id: 'maxHp', level: 1 }];
  });
  const [skill, owned, fresh] = await offer(cards);
  assert.deepEqual([skill.pill, skill.partner, skill.isLit], ['Cấp 1 → 2', 'Tối thượng cùng Kiếm Ý (đã có)', true]);
  assert.deepEqual(owned, { pill: 'Cấp 1 → 2', stats: ['Sát thương +8% → +16%'], partner: 'Tối thượng cùng Ngự Kiếm Thuật (đã có)', isLit: true });
  assert.deepEqual([fresh.pill, fresh.stats, fresh.isLit], ['Mới', ['Máu tối đa +15%'], false]);
  // Hai kỹ năng cùng cần Kim Thân: chưa có cái nào thì nhắc cả hai, đang có cái nào thì chỉ nhắc cái đó.
  assert.equal(fresh.partner, 'Tối thượng cùng Hộ Thân Kiếm Trận, Địa Liệt');
  await page.evaluate(() => { engine.upgrades.skillLevels.dia_liet = 1; });
  assert.equal((await offer(cards))[2].partner, 'Tối thượng cùng Địa Liệt (đã có)');
  await page.evaluate(() => { engine.upgrades.skillLevels.dia_liet = 0; });
  await offer(cards);
  assert.deepEqual(await page.locator('.levelup-owned li').evaluateAll((items) => items.map((item) => item.title)), ['Ngự Kiếm Thuật', 'Kiếm Ý']);
  // Mọi kỹ năng cần Kiếm Ý đã lên tối thượng thì tu vi này không còn gì để nhắc.
  await page.evaluate(() => { engine.upgrades.skillLevels.ngu_kiem = engine.upgrades.skillLevels.hoa_cau = 99; });
  assert.equal((await offer(cards.slice(1)))[0].partner, null);
});

test('thanh tiến trình: khớp với đồng hồ, đầy khi tới boss, panel trái mặc định thu gọn', async (page) => {
  await start(page);
  assert.equal(await page.locator('.hud-toggle, .left-column .version').count(), 0);
  assert.equal(await page.locator('.hud').isVisible(), false);
  const progress = () => page.locator('.stage-track').evaluate((track) => Number(track.style.getPropertyValue('--progress')));
  await page.evaluate((seconds) => { engine.player.invulnerable = 1e6; window.drive(seconds); }, STAGE_SECONDS / 2);
  await page.waitForFunction(() => Number(document.querySelector('.stage-track').style.getPropertyValue('--progress')) >= 0.5);
  assert.ok((await progress()) < 0.56);
  await page.evaluate((seconds) => window.drive(seconds), STAGE_SECONDS / 2);
  await page.waitForSelector('.stage-track[data-boss="true"]');
  assert.equal(await progress(), 1);
});

test('chiêu đặc biệt: trúng đòn vẫn mất máu nhưng không bị ngắt, chiêu riêng thì bị ngắt, chết thì thôi', async (page) => {
  await startWith(page, ['dragon', 'bagua']);
  const run = await page.evaluate(() => {
    engine.bus.emit('cmd:horde', { isEnabled: false });
    const { player, input, combat } = engine;
    const released = [];
    const { hooks } = player;
    for (const name of ['onSlam', 'onDragonPalm', 'onBaguaBlast']) {
      const original = hooks[name];
      hooks[name] = (...args) => { released.push(name); original(...args); };
    }
    const cast = (action, damage) => {
      player.setPreset('phamNhan');
      input.press(action);
      window.drive(0.2);
      player.invulnerable = 0;
      const before = player.currentHp;
      combat.hitPlayer({ damage, knockback: 8, directionX: 1, directionZ: 0 });
      const result = { lost: before - player.currentHp, state: player.animator.state, push: player.knockback.length() };
      window.drive(3);
      return result;
    };
    return { slam: cast('slam', 10), dragon: cast('dragon', 10), bagua: cast('bagua', 10), dead: cast('dragon', 1000).state, released };
  });
  assert.deepEqual([run.slam.lost, run.slam.state], [10, 'HIT']);
  for (const id of ['dragon', 'bagua']) assert.deepEqual(run[id], { lost: 10, state: 'CAST_SKILL', push: 0 }, id);
  assert.equal(run.dead, 'HIT');
  assert.deepEqual(run.released, ['onDragonPalm', 'onBaguaBlast']);
});

test('Giáng Long Chưởng: rồng xoay đúng số vòng quanh người, đi theo người, rồi lao ra và nổ', async (page) => {
  await startWith(page, ['dragon', 'bagua']);
  const fly = (turns) => page.evaluate((count) => {
    const { bus, player, dragon, input, combat } = engine;
    bus.emit('cmd:horde', { isEnabled: false });
    bus.emit('cmd:dragon-turns', { turns: count });
    player.setPreset('phamNhan');
    player.position.set(-14, 0, 0);
    player.animator.reset();
    dragon.reset();
    const blasts = [];
    const blast = combat.blast;
    combat.blast = function (hit, ...rest) { blasts.push({ x: hit.x, z: hit.z }); return blast.call(this, hit, ...rest); };
    input.press('dragon');
    const head = player.position.clone();
    let angle = 0, last = null, farthest = 0, step = 0, jump = 0;
    const before = head.clone();
    for (let i = 0; i < 480 && blasts.length === 0; i++) {
      // Chạy sang phải khi rồng đã ra, để thấy vòng xoay đi theo.
      input.setVirtualMove(dragon.isOrbiting ? 1 : 0, 0);
      window.drive(1 / 60);
      if (!dragon.isFlying) continue;
      dragon.pathAt(dragon.travelled, head);
      if (step++ > 0) jump = Math.max(jump, head.distanceTo(before));
      before.copy(head);
      if (!dragon.isOrbiting) continue;
      const x = head.x - player.position.x, z = head.z - player.position.z;
      farthest = Math.max(farthest, Math.hypot(x, z));
      const now = Math.atan2(z, x);
      if (last !== null) angle += Math.atan2(Math.sin(now - last), Math.cos(now - last));
      last = now;
    }
    delete combat.blast;
    input.releaseAll();
    return { turned: angle / (Math.PI * 2), farthest, jump, blast: blasts[0], x: player.position.x };
  }, turns);
  const [none, one, two] = [await fly(0), await fly(1), await fly(2)];
  assert.equal(none.turned, 0);
  // Đoạn xoắn ra thêm một phần tư vòng; frame đầu và cuối làm lệch một chút.
  assert.ok(Math.abs(one.turned - 1.25) < 0.1, `xoay ${one.turned} vòng`);
  assert.ok(Math.abs(two.turned - 2.25) < 0.1, `xoay ${two.turned} vòng`);
  for (const run of [one, two]) {
    assert.ok(Math.abs(run.farthest - 2.6) < 0.05, `cách người ${run.farthest}`);
    assert.ok(run.x > -13, 'người chơi chạy được khi rồng xoay');
    assert.ok(run.blast.x > run.x + 5 && Math.abs(run.blast.z) < 1.5, `nổ ở ${run.blast.x}, ${run.blast.z}`);
  }
  // Rồng không nhảy cóc lúc xoắn ra hay lúc rời vòng.
  for (const run of [none, one, two]) assert.ok(run.jump < 0.5, `nhảy ${run.jump}`);
});

test('lưu: tải lại trang vẫn giữ cài đặt, màn đã chọn và kỷ lục', async (page) => {
  await page.click('.settings-button');
  await page.locator('.dialog .lang button').last().click();
  await page.locator('#setting-sfx').fill('0.4');
  await page.locator('#setting-shake').fill('0');
  await page.keyboard.press('Escape');
  await chooseStage(page, 'practice');
  await page.click('.stage-enter');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  await page.evaluate(() => { engine.player.invulnerable = 1e6; window.drive(20); });
  await lose(page);
  await page.reload();
  await openGame(page);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  const settings = await look(page, () => engine.settings);
  assert.deepEqual([settings.sfx, settings.shake], [0.4, 0]);
  assert.equal(await look(page, () => engine.run.stage), 'trial');
  await chooseStage(page, 'practice', 'trial');
  assert.match(await page.locator('.record-list').innerText(), /0:2\d/);
});

test('lưu: ván dùng công cụ Debug không tính kỷ lục', async (page) => {
  await start(page);
  await page.evaluate(() => {
    engine.bus.emit('cmd:level-up', {});
    window.drive(3);
  });
  await lose(page);
  assert.equal(await look(page, () => engine.run.summary.isAssisted), true);
  assert.deepEqual((await saved(page, 'slot-1')).data.records, {});
  const isAssisted = await page.evaluate(() => {
    engine.bus.emit('cmd:restart', {});
    const before = engine.run.isAssisted;
    engine.bus.emit('cmd:trigger', { action: 'CAST_SKILL' });
    return [before, engine.run.isAssisted];
  });
  assert.deepEqual(isAssisted, [false, true]);
});

test('lưu: hai tab cùng mở không ghi đè cài đặt và ô lưu của nhau', async (page) => {
  const other = await page.context().newPage();
  await openGame(other);
  await page.evaluate(() => engine.bus.emit('cmd:settings', { music: 0.3 }));
  await other.evaluate(() => engine.bus.emit('cmd:settings', { shake: 0.5 }));
  // Trình duyệt cần một lúc mới chuyển bản ghi của tab kia sang tab này.
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).data.shake === 0.5, `${PREFIX}settings`);
  const { data } = await saved(page, 'settings');
  assert.deepEqual([data.music, data.shake], [0.3, 0.5]);
  await page.bringToFront();
  await start(page);
  await other.evaluate(() => engine.bus.emit('cmd:slot', { slot: 1 }));
  await lose(page);
  assert.ok((await saved(page, 'slot-1')).data.records[STAGE]);
  assert.equal(await saved(page, 'slot-2'), null);
});

test('lưu: đổi ô, xoá ô, cài đặt còn nguyên', async (page) => {
  await page.evaluate(() => engine.bus.emit('cmd:settings', { volume: 0.5 }));
  await start(page);
  await lose(page);
  await page.waitForTimeout(450);
  await page.locator('.summary-actions button').first().click();
  await page.click('.slot-button');
  await page.locator('.slot-list li').nth(1).locator('button').first().click();
  assert.equal(await look(page, () => engine.saves.activeSlot), 1);
  assert.equal(await look(page, () => engine.saves.loadSlot(1)), null);
  const remove = page.locator('.slot-list li').first().locator('.slot-actions button');
  await remove.filter({ hasText: 'Xoá' }).click();
  assert.notEqual(await saved(page, 'slot-1'), null, 'chưa xác nhận thì chưa được xoá');
  await page.locator('.slot-list li').first().locator('.slot-actions .danger').click();
  assert.equal(await saved(page, 'slot-1'), null);
  assert.equal((await saved(page, 'settings')).data.volume, 0.5);
});

/** Ô lưu đầu tiên đạt mọi mốc, nên mọi kỹ năng trong kho đều mở. */
const openCollection = (page) => page.evaluate(() => {
  engine.saves.addMilestones(0, ['stage:trial', 'stage:rung_thon', 'stage:duong_nui', 'stage:khao_hach', 'stage:ngoai_mon', 'stage:loi_hau_son', 'stage:stage_1', 'stage:khe_linh_mach', 'stage:co_dam', 'champion:lang_vuong', 'champion:chu_vuong', 'champion:thach_vuong', 'champion:hon_vuong']);
  engine.run.openSlot();
});

/** `unlockSpecials` đưa nhân vật lên cấp 5, nên chiêu E, R mạnh thêm 4 lần 5%. */
const SPECIAL_AT_UNLOCK = 1.2;

/** Vào ván với hai chiêu này ở E và R, đã mở cả hai. Bát Hoang Lục Hợp và Định Thân Thuật đang khoá hoặc cất đi, nên phải mở tạm. */
const startWith = async (page, loadout) => {
  for (const id of ['bagua', 'freeze']) if (loadout.includes(id)) await page.evaluate((hidden) => { SKILL_UNLOCKS[hidden] = null; }, id);
  await openCollection(page);
  await page.evaluate((pair) => engine.bus.emit('cmd:loadout', { loadout: pair }), loadout);
  await start(page);
  await unlockSpecials(page);
};

test('chọn chiêu: đổi ở menu, hai ô không trùng, vào ván đúng phím, tải lại vẫn nhớ, ô lưu cũ dùng bộ mặc định', async (page) => {
  const row = () => look(page, () => [...engine.upgrades.loadout]);
  await openCollection(page);
  assert.deepEqual(await row(), ['sword', 'fireSnake']);
  await openLoadout(page);
  await page.locator('.loadout-tiles').first().locator('button').first().click();
  // Bấm chiêu đang ở ô kia thì hai ô đổi chỗ.
  await page.locator('.skill-grid [data-action="fireSnake"]').click();
  assert.deepEqual(await row(), ['fireSnake', 'sword']);
  await page.locator('.skill-grid [data-action="iceSpikes"]').click();
  await page.locator('.loadout-tiles').first().locator('button').nth(1).click();
  await page.locator('.skill-grid [data-action="rain"]').click();
  assert.deepEqual(await row(), ['iceSpikes', 'rain']);
  await closeDialogs(page);
  await start(page);
  await unlockSpecials(page);
  await page.evaluate(() => { engine.player.invulnerable = 1e6; });
  await page.keyboard.press('KeyE');
  await page.waitForSelector('.battle-action[data-action="iceSpikes"][data-cooling="true"]');
  await page.waitForFunction(() => ['IDLE', 'MOVE'].includes(engine.player.animator.state));
  await page.keyboard.press('KeyR');
  await page.waitForSelector('.battle-action[data-action="rain"][data-cooling="true"]');
  // Chiêu không mang theo thì bấm cũng không ra.
  assert.equal(await page.evaluate(() => {
    engine.input.press('dragon');
    window.drive(2);
    return engine.player.cooldownOf('dragon');
  }), 0);
  await page.reload();
  await openGame(page);
  assert.deepEqual(await row(), ['iceSpikes', 'rain']);
  await page.evaluate((key) => {
    const slot = window.storedJson(key);
    delete slot.data.loadout;
    window.writeLegacy(key, JSON.stringify(slot));
  }, `${PREFIX}slot-1`);
  await page.reload();
  await openGame(page);
  assert.deepEqual(await row(), ['sword', 'fireSnake']);
});

test('Nhất Kiếm Trảm: bay thẳng theo con trỏ, xuyên mọi con trên đường mỗi con một lần, không trúng con đứng ngoài', async (page) => {
  await start(page);
  await unlockSpecials(page);
  const run = await page.evaluate(() => {
    const { player, enemies, spawner, input, sword, combat, arena } = engine;
    engine.skills.update = () => {};
    engine.bus.emit('cmd:horde', { isEnabled: false });
    player.position.set(0, 0, 0);
    // Ba con trên đường, một con lệch hẳn sang bên, một con sau lưng, một con ngoài tầm.
    const spots = [[2, 0], [5, 0.6], [8, -0.6], [5, 3], [-2, 0], [12, 0]];
    enemies.active.forEach((enemy) => enemy.position.set(15, 0, 15));
    const rows = spots.map(([x, z]) => {
      const enemy = enemies.acquire();
      enemy.spawn('am_hon', x, z, { hp: 1, damage: 1, speed: 1 });
      enemy.dropTime = 0;
      enemy.fullHp = enemy.hp = 1000;
      enemy.freeze(30);
      return enemy;
    });
    player.invulnerable = 1e6;
    input.setVirtualMove(1, 0);
    input.press('sword');
    window.drive(0.2);
    const isLaneShown = sword.aimLane.mesh.visible;
    window.drive(1.6);
    input.releaseAll();
    const lost = rows.map((enemy) => Math.round(1000 - enemy.currentHp));
    const after = { isLaneShown, isLaneLeft: sword.aimLane.mesh.visible, isVisible: sword.group.visible, rest: player.cooldownOf('sword') > 0 };
    // Đứng sát mép thì kiếm khí dừng trong sân.
    player.position.set(arena.halfSize - 3, 0, 0);
    sword.launch(1, 0, 1);
    window.drive(1);
    const edge = sword.shot.position.x < arena.halfSize;
    sword.launch(-1, 0, 1);
    const credited = combat.ledger.report(1).find(({ source }) => source === 'sword')?.amount;
    engine.onPlayerDeath();
    return { lost, after, edge, credited: Math.round(credited), isCleared: !sword.group.visible };
  });
  const [damage] = run.lost;
  assert.ok(damage > 0);
  assert.deepEqual(run, {
    lost: [damage, damage, damage, 0, 0, 0], after: { isLaneShown: true, isLaneLeft: false, isVisible: false, rest: true },
    edge: true, credited: damage * 3, isCleared: true,
  });
});

/** Đặt người ở giữa sân trống và thả một con Âm Hồn đứng yên, 1000 máu, ở mỗi chỗ trong `spots`. Giữ trong `window.rows`. */
const placeRows = (page, spots) => page.evaluate((places) => {
  const { player, enemies } = engine;
  engine.skills.update = () => {};
  engine.bus.emit('cmd:horde', { isEnabled: false });
  player.position.set(0, 0, 0);
  player.invulnerable = 1e6;
  enemies.active.forEach((enemy) => enemy.position.set(15, 0, 15));
  window.rows = places.map(([x, z]) => {
    const enemy = enemies.acquire();
    enemy.spawn('am_hon', x, z, { hp: 1, damage: 1, speed: 1 });
    enemy.dropTime = 0;
    enemy.fullHp = enemy.hp = 1000;
    enemy.stun(30);
    return enemy;
  });
}, spots);

test('Hoả Xà Thuật: ba nhịp trong hình quạt, để lại thiêu đốt, không trúng con đứng ngoài, chết thì cất chiêu', async (page) => {
  await startWith(page, ['fireSnake', 'iceSpikes']);
  // Hai con trong quạt; một con lệch quá góc, một con sau lưng, một con ngoài tầm.
  await placeRows(page, [[2, 0], [4, 1.2], [1.5, 3], [-2, 0], [10, 0]]);
  const run = await page.evaluate(() => {
    const { player, input, spells, combat } = engine;
    const { aimZone, group } = spells.behaviors.get('fireSnake');
    let pulses = 0;
    const strike = combat.strike;
    combat.strike = function (hit) { pulses += hit.source === 'fireSnake' ? 1 : 0; return strike.call(this, hit); };
    input.setVirtualMove(1, 0);
    input.press('fireSnake');
    window.drive(0.05);
    input.setVirtualMove(0, 0);
    window.drive(0.2);
    const isAimShown = aimZone.mesh.visible;
    window.drive(0.7);
    const isBurning = rows.map((enemy) => enemy.afflictions.burn.isActive);
    const state = { isAimShown, isAimLeft: aimZone.mesh.visible, isVisible: group.visible, pulses, rest: player.cooldownOf('fireSnake') > 6 };
    window.drive(3);
    const lost = rows.map((enemy) => Math.round(1000 - enemy.currentHp));
    const credited = Math.round(combat.ledger.report(1).find(({ source }) => source === 'fireSnake')?.amount ?? 0);
    const isTidy = !group.visible;
    spells.cast('fireSnake', 1, 0, 1);
    window.drive(0.05);
    const wasCast = group.visible;
    engine.onPlayerDeath();
    combat.strike = strike;
    return { state, lost, credited, isTidy, wasCast, isCleared: !group.visible, isBurning };
  });
  assert.deepEqual(run.state, { isAimShown: true, isAimLeft: false, isVisible: true, pulses: 3, rest: true });
  assert.deepEqual(run.isBurning, [true, true, false, false, false]);
  const [near, wide, ...outside] = run.lost;
  // Âm Hồn (Thủy) khắc Hỏa nên mỗi nhịp chỉ còn 85%; phần dư là máu mất vì cháy.
  assert.ok(near > 14 * 3 * 0.85 + 2 && Math.abs(near - wide) <= 1, `mất ${run.lost}`);
  assert.deepEqual(outside, [0, 0, 0]);
  assert.ok(Math.abs(run.credited - near - wide) <= 1, `ghi công ${run.credited}`);
  assert.deepEqual([run.isTidy, run.wasCast, run.isCleared], [true, true, true]);
});

test('công pháp: Tam Xà rộng hơn và nổ đầu làn, trang Kỹ năng (phím G) tiến hóa và lưu lại', async (page) => {
  await startWith(page, ['fireSnake', 'iceSpikes']);
  // Một con lệch 40 độ (ngoài quạt gốc 35 độ), một con ở đầu làn giữa.
  await placeRows(page, [[3.06, 2.57], [6.5, 0]]);
  const hits = await page.evaluate(() => {
    const cast = (isEvolved) => {
      engine.run.isEvolutionForced = isEvolved;
      for (const enemy of rows) { enemy.currentHp = 1000; }
      engine.spells.cast('fireSnake', 1, 0, 1);
      window.drive(0.55);
      const lost = rows.map((enemy) => 1000 - enemy.currentHp);
      window.drive(4);
      return lost;
    };
    return { base: cast(false), evolved: cast(true) };
  });
  assert.equal(hits.base[0], 0);
  assert.ok(hits.evolved[0] > 0, `con lệch không trúng: ${hits.evolved}`);
  assert.ok(hits.evolved[1] > hits.base[1] + 5, `đầu làn không nổ: ${hits.base} / ${hits.evolved}`);

  await startStage(page, 'rung_thon');
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.foundation = 'pham'; draft.milestones = ['stage:rung_thon', 'stage:co_dam', 'challenge:foundation']; draft.story = ['prologue', 'film_thien_chau', 'situ_awaken', 'film_chuong2_mo', 'father_intro']; draft.manuals.fire = 45; draft.bounties.champions = 99; } });
    engine.run.openSlot();
    engine.bus.emit('cmd:village', { hub: 'market' });
  });
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE' && engine.run.hub === 'market');
  await page.locator('.village-arts').waitFor();
  await page.keyboard.press('g');
  await page.getByRole('tab', { name: 'Tiến hóa' }).click();
  await page.getByRole('button', { name: 'Hoả Xà Thuật' }).click();
  await page.locator('.goods-panel .stage-enter', { hasText: 'Tiến hóa (40 mảnh)' }).click();
  await page.locator('.goods-panel .stage-enter', { hasText: 'Đã tiến hóa' }).waitFor();
  const saved = await page.evaluate(() => {
    engine.run.claimBounty('champions', 'metal');
    const { manuals, evolved } = engine.saves.loadSlot(0);
    return { fire: manuals.fire, metal: manuals.metal, tier: evolved.fireSnake };
  });
  assert.deepEqual(saved, { fire: 5, metal: 10, tier: 1 });
});

test('công pháp: thắng ải Chương 2 được 6 mảnh đúng hệ, vào bảng tổng kết và ô lưu', async (page) => {
  await startStage(page, 'rung_thon');
  await page.evaluate(() => engine.loading.requestStart('ha_son'));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'ha_son');
  const won = await page.evaluate(() => { engine.run.finish('VICTORY'); return [engine.run.summary.manuals.fire, engine.saves.loadSlot(0).manuals.fire]; });
  assert.deepEqual(won, [6, 6]);
});

test('công pháp: bốn chiêu còn lại tiến hóa thì với xa hơn bản gốc', async (page) => {
  await startWith(page, ['iceSpikes', 'vines']);
  // Mỗi con đứng ngoài tầm bản gốc nhưng trong tầm bản tiến hóa. Gọi thẳng `cast` nên chiêu đánh vào chỗ (0, 0).
  const cases = { iceSpikes: [0, -5.3], vines: [3.1, 0], mountainSeal: [0, 5.3], sword: [5.56, 2.25] };
  for (const [id, spot] of Object.entries(cases)) {
    await placeRows(page, [spot]);
    const lost = await page.evaluate((spell) => {
      const cast = (isEvolved) => {
        engine.run.isEvolutionForced = isEvolved;
        for (const enemy of rows) enemy.currentHp = 1000;
        if (spell === 'sword') engine.sword.launch(1, 0, 1);
        else engine.spells.cast(spell, 1, 0, 1);
        window.drive(3);
        const result = 1000 - rows[0].currentHp;
        window.drive(1);
        return result;
      };
      return { base: cast(false), evolved: cast(true) };
    }, id);
    assert.equal(lost.base, 0, `${id} bản gốc: ${lost.base}`);
    assert.ok(lost.evolved > 0, `${id} tiến hóa không trúng`);
  }
});

test('Băng Trùy Thuật: ba đợt quanh chỗ tung chiêu, đủ ba tầng lạnh thì đóng băng, tâm không đi theo người', async (page) => {
  await startWith(page, ['iceSpikes', 'fireSnake']);
  await placeRows(page, [[2, 0], [-1.5, 2.5], [0, -3.4], [6, 0]]);
  const run = await page.evaluate(() => {
    const { player, input, spells, combat } = engine;
    const { aimZone, group, art } = spells.behaviors.get('iceSpikes');
    input.press('iceSpikes');
    window.drive(0.25);
    const isAimShown = aimZone.mesh.visible;
    window.drive(0.25);
    const first = rows.map((enemy) => Math.round(1000 - enemy.currentHp));
    // Rời đi giữa các đợt: đợt sau vẫn nổ ở chỗ cũ.
    player.position.set(-9, 0, 0);
    window.drive(0.8);
    const center = [art.object.position.x, art.object.position.z];
    const lost = rows.map((enemy) => Math.round(1000 - enemy.currentHp));
    const chill = rows.map((enemy) => enemy.afflictions.chillStacks);
    // Đóng băng của hệ Thủy, không phải Định Thân Thuật.
    const iced = rows.map((enemy) => enemy.isIced);
    const isFrozen = rows.some((enemy) => enemy.isFrozen);
    window.drive(2);
    const credited = Math.round(combat.ledger.report(1).find(({ source }) => source === 'iceSpikes')?.amount ?? 0);
    return { isAimShown, first, lost, center, chill, iced, isFrozen, credited, isTidy: !group.visible };
  });
  assert.deepEqual(run.first, [22, 22, 22, 0]);
  assert.deepEqual(run.lost, [65, 65, 65, 0]);
  assert.deepEqual(run.center, [0, 0]);
  assert.deepEqual(run.chill, [0, 0, 0, 0]);
  assert.deepEqual(run.iced, [true, true, true, false]);
  assert.deepEqual([run.isAimShown, run.isFrozen, run.credited, run.isTidy], [true, true, 194, true]);
});

test('chiêu mới: Hoả Xà có sẵn, Băng Trùy mở khi thắng Rừng gần thôn, bộ mặc định là kiếm và rắn lửa', async (page) => {
  const read = () => look(page, () => ({ loadout: [...engine.upgrades.loadout] }));
  assert.deepEqual((await read()).loadout, ['sword', 'fireSnake']);
  const pick = (pair) => page.evaluate((loadout) => { engine.bus.emit('cmd:loadout', { loadout }); return [...engine.upgrades.loadout]; }, pair);
  assert.deepEqual(await pick(['sword', 'fireSnake']), ['sword', 'fireSnake']);
  assert.ok(!(await pick(['iceSpikes', 'fireSnake'])).includes('iceSpikes'));
  await page.evaluate(() => { engine.saves.addMilestones(0, ['stage:rung_thon']); engine.run.openSlot(); });
  assert.deepEqual(await pick(['iceSpikes', 'fireSnake']), ['iceSpikes', 'fireSnake']);
});

test('Thanh Đằng Thuật: ngắm vào chỗ con trỏ, giữ chân 1,2 giây rồi thả, 4 tầng độc, không giữ được tinh anh, Hoả Xà kích Độc bạo', async (page) => {
  await startWith(page, ['vines', 'fireSnake']);
  await placeRows(page, [[4, 0], [5, 1], [-3, 0]]);
  const run = await page.evaluate(() => {
    const { player, input, spells, enemies } = engine;
    const { aimZone, group } = spells.behaviors.get('vines');
    const champion = enemies.acquire();
    champion.spawnChampion('lang_vuong', 4, -1.5, { hp: 1, damage: 1, speed: 1 });
    champion.dropTime = 0;
    // Không cho tinh anh tự vồ ra khỏi vùng dây leo giữa lúc đang đếm tầng độc.
    champion.specialCooldown = 30;
    champion.fullHp = champion.hp = 1000;
    rows.forEach((enemy) => { enemy.stunTime = 0; });
    // Con trỏ ở (4, 0), như bấm bằng chuột.
    input.readSpot = (_, out) => { out.set(4, 0); return true; };
    input.press('vines');
    window.drive(0.3);
    const aim = [aimZone.mesh.visible, aimZone.mesh.position.x, aimZone.mesh.position.z];
    window.drive(0.2);
    const rooted = rows.map((enemy) => enemy.isRooted);
    const from = rows.map((enemy) => enemy.position.clone());
    const isChampionRooted = champion.isRooted;
    window.drive(0.95);
    const moved = rows.map((enemy, i) => enemy.position.distanceTo(from[i]));
    const stacks = [...rows, champion].map((enemy) => enemy.afflictions.poisonStacks);
    window.drive(0.5);
    const isFree = !rows[0].isRooted && !rows[0].root(1.2);
    const venom = rows[0].afflictions.poison.perSecond;
    const near = rows[0];
    const at = near.position;
    player.position.set(at.x - 2, 0, at.z);
    let blasts = 0;
    const { onReact } = engine.combat.reactions;
    engine.combat.reactions.onReact = (enemy, id) => { blasts += id === 'toxicBlast' ? 1 : 0; onReact(enemy, id); };
    spells.cast('fireSnake', 1, 0, 1);
    window.drive(0.1);
    window.drive(2);
    return { aim, rooted, isChampionRooted, moved, stacks, isFree, venom, blasts, isTidy: !group.visible };
  });
  assert.deepEqual(run.aim, [true, 4, 0]);
  assert.deepEqual(run.rooted, [true, true, false]);
  assert.equal(run.isChampionRooted, false);
  assert.ok(run.moved[0] < 0.01 && run.moved[1] < 0.01 && run.moved[2] > 0.5, `đi ${run.moved}`);
  assert.deepEqual(run.stacks, [4, 4, 0, 4]);
  assert.ok(run.venom > 0 && run.blasts >= 1, `độc ${run.venom}, nổ ${run.blasts}`);
  assert.deepEqual([run.isFree, run.isTidy], [true, true]);
});

test('Trấn Sơn Ấn: rơi xong mới trúng, 60 sát thương, choáng, Băng Trùy trước thì Vỡ băng, chỗ ngắm không quá tầm và không ra ngoài sân', async (page) => {
  await startWith(page, ['mountainSeal', 'iceSpikes']);
  // Con thứ hai nằm trong vùng ấn nhưng ngoài vùng gai, nên chỉ con đầu vỡ băng.
  await placeRows(page, [[2.5, 0], [7.6, 0]]);
  const run = await page.evaluate(() => {
    const { player, input, spells, arena } = engine;
    const lost = () => rows.map((enemy) => Math.round(1000 - enemy.currentHp));
    let shatters = 0;
    const { onReact } = engine.combat.reactions;
    engine.combat.reactions.onReact = (enemy, id) => { shatters += id === 'shatter' ? 1 : 0; onReact(enemy, id); };
    // Không có chuột: đánh vào chỗ phía trước theo hướng đi.
    input.setVirtualMove(1, 0);
    input.press('mountainSeal');
    window.drive(0.1);
    input.setVirtualMove(0, 0);
    window.drive(0.4);
    const spot = [player.aimSpot.x - player.position.x, player.aimSpot.y - player.position.z];
    const falling = lost();
    window.drive(0.5);
    const landed = lost();
    const isStunned = rows[0].afflictions.strengthOf('stun') > 0;
    window.drive(4);
    rows.forEach((enemy) => { enemy.hp = 1000; enemy.stun(30); });
    player.position.set(2.5, 0, 1);
    spells.cast('iceSpikes', 1, 0, 1);
    // Đủ cả ba đợt, để đợt cuối không lẫn vào sát thương của ấn. Ba tầng lạnh là đóng băng.
    window.drive(0.9);
    const isIced = rows[0].isIced;
    rows.forEach((enemy) => { enemy.hp = 1000; });
    player.aimSpot.set(2.5, 0);
    spells.cast('mountainSeal', 1, 0, 1);
    window.drive(0.6);
    const shattered = lost();
    // Con trỏ ở rất xa, người đứng sát góc.
    window.drive(2);
    player.position.set(arena.halfSize - 1, 0, 0);
    player.rests.mountainSeal = 0;
    input.readSpot = (_, out) => { out.set(100, 0); return true; };
    input.press('mountainSeal');
    window.drive(0.3);
    const edge = player.aimSpot.x <= arena.halfSize;
    player.position.set(0, 0, 0);
    window.drive(0.02);
    const reach = Math.hypot(player.aimSpot.x - player.position.x, player.aimSpot.y - player.position.z);
    return { spot, falling, landed, isStunned, isIced, shattered, shatters, edge, reach };
  });
  assert.ok(run.spot[0] > 2 && Math.abs(run.spot[1]) < 0.1, `chỗ ngắm ${run.spot}`);
  assert.deepEqual(run.falling, [0, 0]);
  const weak = run.landed[0];
  assert.ok(weak >= 60 && run.landed[1] === weak && run.isStunned, `mất ${run.landed}`);
  assert.equal(run.isIced, true);
  assert.ok(Math.abs(run.shattered[0] - weak * 1.6) <= 1, `vỡ băng ${run.shattered}`);
  assert.equal(run.shatters, 1);
  assert.ok(run.edge && run.reach < 7.1, `tầm ${run.reach}`);
});

test('Cơ Duyên: mở ở 10%, 40%, 65% màn, game đứng yên, đổi một lần, thẻ lên cấp mở ngay sau, ván mới thì xoá', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.boons.isEnabled = true; engine.boons.chance = 1; engine.player.isImmortal = true; });
  const run = await page.evaluate(() => {
    const { run, boons, difficulty, upgrades, bus } = engine;
    const seconds = difficulty.durationMinutes * 60;
    let offer = null;
    bus.on('boon:change', (next) => { offer = next; });
    // Ép ra phẩm Phàm, vì phẩm Tiên không đổi được.
    const real = Math.random;
    const at = (share) => {
      difficulty.elapsed = seconds * share;
      Math.random = () => 0.99;
      run.offerPending();
      Math.random = real;
      return run.isChoosingBoon;
    };
    const early = at(0.09);
    const first = { isOpen: at(0.11), isFrozen: run.isFrozen, step: offer.step, count: new Set(offer.choices).size };
    const before = [...offer.choices];
    bus.emit('cmd:boon-reroll', {});
    const rerolled = { changed: offer.choices.some((id) => !before.includes(id)), left: offer.rerolls, canAgain: offer.canReroll };
    upgrades.pending = 1;
    const picked = offer.choices[0];
    bus.emit('cmd:boon', { index: 0 });
    const after = { isClosed: offer === null, isLevelingUp: run.isLevelingUp, taken: boons.taken.join() === picked };
    bus.emit('cmd:upgrade', { index: 0 });
    const resumed = !run.isFrozen;
    const second = [at(0.39), at(0.41)];
    bus.emit('cmd:boon', { index: 0 });
    while (upgrades.hasPending) bus.emit('cmd:upgrade', { index: 0 });
    const third = at(0.66);
    bus.emit('cmd:boon', { index: 0 });
    while (upgrades.hasPending) bus.emit('cmd:upgrade', { index: 0 });
    const done = { owned: new Set(boons.taken).size, points: boons.points, fourth: at(0.99) };
    run.start();
    return { early, first, rerolled, after, resumed, second, third, done, cleared: [boons.taken.length, boons.points, boons.rerollsLeft] };
  });
  assert.deepEqual(run, {
    early: false, first: { isOpen: true, isFrozen: true, step: 1, count: 3 }, rerolled: { changed: true, left: 0, canAgain: false },
    after: { isClosed: true, isLevelingUp: true, taken: true }, resumed: true, second: [false, true], third: true,
    done: { owned: 3, points: run.done.points, fourth: false }, cleared: [0, 0, 1],
  });
  assert.equal(run.done.points, 3);
});

test('Cơ Duyên: năm thẻ Phàm có tác dụng, quái đông và trâu thêm từ đợt kế, XP chia theo số quái', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.spawner.setEnabled(false); });
  const run = await page.evaluate(() => {
    const { boons, player, difficulty, stats, statSheet, combat } = engine;
    const frame = { canFight: true };
    const take = (id) => { boons.offered = [id]; boons.choose(0); };
    const hit = () => { player.invulnerable = 0; const hp = player.currentHp; player.receiveHit({ damage: 20, knockback: 0, directionX: 1, directionZ: 0 }); return hp - player.currentHp; };
    const pressure = () => {
      difficulty.beginWave();
      const counts = { ...engine.spawner.queue };
      difficulty.composeWave(counts, 10);
      return { count: Object.values(counts).reduce((a, b) => a + b, 0), hp: difficulty.scaleFor('minion').hp, boss: difficulty.scaleFor('boss').hp, xp: difficulty.xpShare };
    };
    const base = pressure();
    // Cố Thủ: máu cao thì như cũ, máu thấp thì ít hơn 25%.
    take('co_thu');
    const high = hit();
    player.setHp(player.maxHp * 0.3);
    const low = hit();
    take('khinh_than');
    const cost = player.perks.dashCost;
    take('pha_dich');
    const bane = player.perks.eliteBane;
    // Thừa Thắng: chỉ tăng sát thương trong 1,5 giây sau cú lướt.
    take('thua_thang');
    const calm = statSheet.values.damage;
    player.dashTime = 0.1; boons.update(0.01, frame);
    player.dashTime = 0; boons.update(0.01, frame);
    const fury = statSheet.values.damage / calm;
    boons.update(1.6, frame);
    const spent = statSheet.values.damage / calm;
    // Dưỡng Khí: 5 giây yên thì hồi 1% mỗi giây, mất máu thì đếm lại.
    take('duong_khi');
    player.setHp(50);
    boons.update(0.1, frame);
    for (let i = 0; i < 40; i++) boons.update(0.1, frame);
    const before = player.currentHp;
    for (let i = 0; i < 40; i++) boons.update(0.1, frame);
    const healed = player.currentHp - before;
    const full = pressure();
    boons.reset();
    player.resetPerks();
    return { high, low, cost, bane, fury, spent, early: before - 50, healed, base, full, after: pressure(), perks: player.perks.dashCost };
  });
  assert.deepEqual([run.high, run.low, run.cost, run.bane, run.fury, run.spent, run.early], [20, 15, 20, 0.15, 1.25, 1, 0]);
  assert.ok(run.healed > 1.5 && run.healed < 4, `hồi ${run.healed}`);
  // Năm thẻ Phàm: 5 điểm, quái đông thêm 15%, máu quái thường thêm 7,5%, boss giữ nguyên.
  assert.ok(Math.abs(run.full.count / run.base.count - 1.15) < 0.05, `số quái ${run.base.count} -> ${run.full.count}`);
  assert.ok(Math.abs(run.full.hp / run.base.hp - 1.075) < 1e-9 && run.full.boss === run.base.boss, `máu ${run.base.hp} -> ${run.full.hp}`);
  assert.ok(Math.abs(run.full.xp - 1 / 1.15) < 1e-9 && run.after.xp === 1 && run.after.count === run.base.count && run.perks === 35);
});

test('Cơ Duyên: sáu thẻ Linh đánh được, bảng sát thương ghi đúng tên thẻ, đủ 6 điểm thì thêm một tinh anh', async (page) => {
  await start(page);
  await placeRows(page, [[1.5, 0], [3, 0], [4.5, 0], [0, 6]]);
  // Chờ lưới không gian dựng lại, có mấy con vừa đặt.
  await page.waitForFunction(() => engine.combat.findTargets(1.5, 0, 0.5, []) > 0);
  const run = await page.evaluate(() => {
    const { boons, boonAttacks, player, combat, champions, difficulty } = engine;
    const [first, second, third, far] = window.rows;
    const frame = { canFight: true, billboard: engine.view.camera.quaternion };
    const step = (seconds) => { for (let t = 0; t < seconds; t += 0.05) boonAttacks.update(0.05, frame); };
    const take = (id) => { boons.offered = [id]; boons.choose(0); };
    const lost = (enemy) => 1000 - enemy.hp;
    const heal = () => window.rows.forEach((enemy) => { enemy.hp = 1000; });

    // Kiếm Khí: hai nhát đầu chưa có gì, nhát thứ ba xuyên cả hàng.
    take('kiem_khi');
    boonAttacks.onAttack(1, 0); step(0.3); boonAttacks.onAttack(1, 0); step(0.3);
    const beforeThird = lost(first);
    boonAttacks.onAttack(1, 0); step(1);
    const blade = [beforeThird, lost(first) > 0, lost(third) > 0, lost(far)];
    heal();

    // Lôi Bộ: lướt ngang chỗ con đứng thì vệt sét đánh nó.
    take('loi_bo');
    player.position.set(1.5, 0, 0); player.dashTime = 0.1; step(0.05);
    player.dashTime = 0; player.position.set(0, 0, 0); step(1.2);
    const trail = [lost(first) > 0, lost(far)];
    heal();

    // Hồi Phong.
    take('hoi_phong');
    player.rests.slam = 5; player.dashRest = 1;
    boonAttacks.onPerfectBlock();
    const haste = [player.rests.slam, player.dashRest];

    // Tàn Hồn: ép tỉ lệ để chắc chắn ra hồn.
    take('tan_hon');
    const random = Math.random;
    Math.random = () => 0;
    const prey = engine.enemies.acquire();
    prey.spawn('am_hon', 0, 5, { hp: 1, damage: 1, speed: 1 });
    prey.dropTime = 0;
    combat.hurt(prey, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    Math.random = random;
    step(1);
    const soul = lost(far) > 0;
    heal();

    const sources = combat.ledger.report(60).map((row) => row.source).filter((source) => ['loi_bo', 'kiem_khi', 'tan_hon'].includes(source)).sort();

    // Tinh anh thêm: đủ điểm và màn đã qua 88%.
    let extra = 0;
    champions.summonExtra = () => { extra++; };
    difficulty.elapsed = difficulty.durationMinutes * 60 * 0.87; boons.update(0.01, frame);
    const early88 = extra;
    difficulty.elapsed = difficulty.durationMinutes * 60 * 0.89; boons.update(0.01, frame); boons.update(0.01, frame);
    return { blade, trail, haste, soul, points: boons.points, extra: [early88, extra], sources };
  });
  assert.deepEqual(run.blade, [0, true, true, 0]);
  assert.deepEqual(run.trail, [true, 0]);
  assert.deepEqual(run.haste, [2, 0]);
  assert.ok(run.soul, 'hồn không đánh trúng');
  assert.deepEqual(run.extra, [0, 1]);
  assert.deepEqual(run.sources, ['kiem_khi', 'loi_bo', 'tan_hon']);
});

test('Cơ Duyên: thẻ Tiên, cặp mạnh cộng điểm, cặp bị cấm không ra, phẩm Tiên một lần, kỷ lục ghi số điểm', async (page) => {
  await start(page);
  await placeRows(page, [[4, 0], [5.5, 0], [7, 0], [0.8, 0]]);
  await page.waitForFunction(() => engine.combat.findTargets(4, 0, 0.5, []) > 0);
  const run = await page.evaluate(() => {
    const { boons, boonAttacks, player, combat, statSheet, saves } = engine;
    const [first, second, third, close] = window.rows;
    const frame = { canFight: true, billboard: engine.view.camera.quaternion };
    const step = (seconds) => { for (let t = 0; t < seconds; t += 0.05) boonAttacks.update(0.05, frame); };
    const take = (id) => { boons.offered = [id]; boons.choose(0); };
    const lost = (enemy) => 1000 - enemy.hp;

    // Phẩm Tiên: đúng 3 thẻ, không đổi được; lần sau không ra Tiên nữa dù xúc xắc rơi vào phần đó.
    boons.force('immortal');
    const offer = [boons.roll().length, boons.canReroll];
    const real = Math.random;
    Math.random = () => 0;
    const again = boons.roll().every((id) => ['loi_bo', 'kiem_khi', 'hoi_phong', 'tan_hon', 'hap_tinh', 'tat_phong', 'cong_minh', 'loi_dan'].includes(id));
    Math.random = real;

    // Liên Hoàn Bạo: giết một con thì nổ lan sang con bên cạnh, dừng sau 2 đời.
    take('lien_hoan_bao');
    const prey = engine.enemies.acquire();
    prey.spawn('am_hon', 2.5, 0, { hp: 1, damage: 1, speed: 1 });
    prey.dropTime = 0;
    second.hp = 10;
    first.hp = 10;
    // Ép luôn phát nổ, vì mỗi cái chết chỉ có 50%.
    Math.random = () => 0;
    combat.hurt(prey, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    step(1);
    Math.random = real;
    const chain = [first.hp <= 0, second.hp <= 0, lost(third) > 0];

    // Huyết Chú: chiêu chưa hồi vẫn tung được, mất 15% máu tối đa; còn ít máu thì thôi.
    take('huyet_chu');
    const cast = () => {
      player.rests.slam = 5;
      player.castBuffers.slam = 1;
      player.animator.setState?.('IDLE');
      player.animator.current = 'IDLE';
      const hp = player.currentHp;
      player.tryCast('slam');
      return hp - player.currentHp;
    };
    player.setHp(player.maxHp);
    const paid = cast() / player.maxHp;
    player.setHp(player.maxHp * 0.1);
    const refused = cast();

    // Pháp Thiên: to gấp rưỡi, đi chậm 20%, húc quái thường đứng sát.
    const speed = statSheet.values.moveSpeed;
    player.setHp(player.maxHp);
    const hp = [player.maxHp, player.currentHp];
    close.hp = 1000;
    player.position.set(0, 0, 0);
    take('phap_thien');
    step(0.05);
    const giant = [player.rig.root.scale.x, statSheet.values.moveSpeed / speed, lost(close) > 0, [player.maxHp / hp[0], player.currentHp / hp[1]]];

    boons.reset();
    const cleared = [player.rig.root.scale.x, statSheet.values.moveSpeed / speed, player.perks.bloodCost];

    // Cặp mạnh cộng 2 điểm.
    take('khinh_than'); take('loi_bo');
    const pair = boons.points;
    boons.reset();
    // Cặp bị cấm: đã có Liên Hoàn Bạo thì không còn Tàn Hồn, có Pháp Thiên thì không còn Tật Phong.
    take('lien_hoan_bao'); take('phap_thien');
    const left = boons.listLeft();
    const banned = [left.includes('tan_hon'), left.includes('tat_phong'), left.includes('huyet_chu')];
    const capped = boons.points;

    // Kỷ lục mới ghi số điểm của ván lập ra nó.
    const result = { stage: 'rung_thon', preset: player.preset.id, isVictory: true, seconds: 100, kills: 5 };
    saves.recordRun(saves.activeSlot, { ...result, boonPoints: 4 });
    saves.recordRun(saves.activeSlot, { ...result, seconds: 120, kills: 9, boonPoints: 7 });
    const record = saves.loadSlot(saves.activeSlot).records.rung_thon[player.preset.id];
    boons.reset();
    return { offer, again, chain, paid, refused, giant, cleared, pair, banned, capped, record: record.boonPoints };
  });
  assert.deepEqual(run.offer, [3, false]);
  assert.ok(run.again, 'phẩm Tiên ra lần hai');
  assert.deepEqual(run.chain, [true, true, false]);
  assert.ok(Math.abs(run.paid - 0.15) < 0.01 && run.refused === 0, `trả ${run.paid}, máu ít trả ${run.refused}`);
  assert.deepEqual([run.giant[0], Math.round(run.giant[1] * 100), run.giant[2], run.giant[3]], [1.5, 115, true, [1.2, 1.2]]);
  assert.deepEqual(run.cleared, [1, 1, 0]);
  assert.deepEqual([run.pair, run.banned, run.capped], [5, [false, false, true], 8]);
  assert.deepEqual(run.record, { fastestWin: 4, longestRun: 7, mostKills: 7 });
});

test('Nghịch Thiên mới: bốn thẻ đổi đúng chỉ số, Bất Diệt đứng dậy đúng một lần, tối đa 5 thẻ', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { upgrades, player, statSheet, bus } = engine;
    const { values } = statSheet;
    const take = (id) => bus.emit('cmd:trainer-pact', { id, isOn: true });
    const drop = (id) => bus.emit('cmd:trainer-pact', { id, isOn: false });
    const hp = player.maxHp;
    take('sat_luc_dao'); const crit = [values.critChance, player.maxHp / hp]; drop('sat_luc_dao');
    take('hu_anh'); const dodge = [values.dodge, values.damage]; drop('hu_anh');
    take('phe_linh'); const regen = [values.damage, values.regen];
    player.setHp(player.maxHp * 0.5); const blocked = player.heal(0.2); drop('phe_linh');
    const healed = [blocked, player.heal(0.2) > 0];
    // Phệ Linh không chặn máu từ Đan Dược nhặt được.
    take('phe_linh'); player.setHp(player.maxHp * 0.5); const potion = player.heal(0.2, true) > 0; drop('phe_linh');
    player.setHp(player.maxHp);
    take('bat_diet');
    const kill = () => { player.invulnerable = player.rewindGuard = 0; player.receiveHit({ damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }); };
    kill();
    const first = [player.isDead, player.currentHp / player.maxHp, player.rewindGuard > 0];
    // Bỏ thẻ rồi lấy lại cũng không có thêm lượt.
    drop('bat_diet'); take('bat_diet');
    const again = upgrades.useRevive();
    for (const id of ['huyet_te', 'cuong_tam', 'ma_khu', 'pha_khong', 'nghich_menh']) take(id);
    const limit = [upgrades.pacts.length, upgrades.takeNextPact()];
    kill();
    return { crit, dodge, regen, healed, potion, first, again, limit, dead: player.isDead };
  });
  assert.deepEqual(run.crit, [0.15, 0.75]);
  assert.deepEqual(run.dodge, [0.22, 0.85]);
  assert.deepEqual(run.regen, [1.6, 0]);
  assert.equal(run.potion, true);
  assert.deepEqual(run.healed, [0, true]);
  assert.deepEqual([run.first[0], Math.round(run.first[1] * 10), run.first[2]], [false, 5, true]);
  assert.deepEqual([run.again, run.limit, run.dead], [0, [5, false], true]);
});

test('Cơ Duyên mới: phân thân tung theo chiêu Q, E, R bằng 40% lực, ghi công riêng và không kích hoạt thẻ khác', async (page) => {
  await start(page);
  // Đứng giữa đường bay của người chơi (z = 0) và của phân thân (z = -1,4).
  await placeRows(page, [[1.2, -0.7], [3, -0.7], [2, 0]]);
  await page.waitForFunction(() => engine.combat.findTargets(1.2, 0, 0.5, []) > 0);
  const run = await page.evaluate(() => {
    const { boons, boonAttacks, cloneArts, player, combat } = engine;
    const frame = { canFight: true, billboard: engine.view.camera.quaternion, camera: engine.view.camera };
    const take = (id) => { boons.offered = [id]; boons.choose(0); };
    const total = () => window.rows.reduce((sum, enemy) => sum + 1000 - enemy.hp, 0);
    const heal = () => window.rows.forEach((enemy) => { enemy.hp = 1000; enemy.rootTime = enemy.stunTime = 0; });
    const step = (system) => { for (let i = 0; i < 100; i++) system.update(0.05, frame); };
    heal();
    cloneArts.swordStrike(1, 0); step(cloneArts);
    const without = total();
    take('than_ngoai'); take('tan_hon');
    for (let i = 0; i < 20; i++) boonAttacks.update(0.05, frame);
    engine.sword.launch(1, 0, engine.statSheet.values.damage); step(engine.sword);
    const own = 1000 - window.rows[0].hp; heal();
    const damage = {};
    combat.ledger.reset();
    const cast = (name, call) => { heal(); player.aimSpot.set(2.9, 0.7); call(); step(cloneArts); damage[name] = total(); cloneArts.reset(); };
    cast('sword', () => cloneArts.swordStrike(1, 0));
    const copy = 1000 - window.rows[0].hp;
    cast('dragon', () => cloneArts.dragonPalm(1, 0));
    cast('slam', () => cloneArts.slam(1, 0));
    for (const id of ['fireSnake', 'iceSpikes', 'vines', 'mountainSeal', 'soulSeal']) cast(id, () => cloneArts.castSpell(id, 1, 0));
    return { without, own, copy, damage, sources: combat.ledger.report(1).map((row) => row.source), dealing: boonAttacks.isDealing, pending: combat.credit };
  });
  assert.equal(run.without, 0, 'không có thẻ mà phân thân vẫn tung chiêu');
  for (const [name, value] of Object.entries(run.damage)) assert.ok(value > 0, `phân thân không trúng bằng ${name}`);
  assert.ok(Math.abs(run.copy / run.own - 0.4) < 0.05, `tỉ lệ ${run.copy / run.own}`);
  assert.deepEqual(run.sources, ['than_ngoai']);
  assert.deepEqual([run.dealing, run.pending], [false, null]);
});

test('Cơ Duyên mới: Tụ Khí, Hấp Tinh, Tật Phong, phân thân và mưa kiếm có tác dụng', async (page) => {
  await start(page);
  await placeRows(page, [[1.2, 0], [3, 0], [0, 6], [-2.8, -1.4]]);
  await page.waitForFunction(() => engine.combat.findTargets(1.2, 0, 0.5, []) > 0);
  const run = await page.evaluate(() => {
    const { boons, boonAttacks, player, combat, statSheet } = engine;
    const [near, , , beside] = window.rows;
    const frame = { canFight: true, billboard: engine.view.camera.quaternion };
    const step = (seconds) => { for (let t = 0; t < seconds - 1e-9; t += 0.05) { boons.update(0.05, frame); boonAttacks.update(0.05, frame); } };
    const take = (id) => { boons.offered = [id]; boons.choose(0); };
    const lost = (enemy) => 1000 - enemy.hp;
    const heal = () => window.rows.forEach((enemy) => { enemy.hp = 1000; });
    const base = statSheet.values.damage;

    take('tu_khi');
    player.heading.set(0, 0);
    step(0.5); const early = statSheet.values.damage / base;
    step(0.6); const charged = statSheet.values.damage / base;
    player.heading.set(3, 0); step(0.05); const moved = statSheet.values.damage / base;
    player.heading.set(0, 0);
    const still = [early, charged, moved];
    boons.reset();

    take('hap_tinh');
    player.setHp(player.maxHp * 0.5);
    const hp = () => player.currentHp / player.maxHp;
    const slay = () => {
      const prey = engine.enemies.acquire();
      prey.spawn('am_hon', 9, 9, { hp: 1, damage: 1, speed: 1 });
      prey.dropTime = 0;
      combat.hurt(prey, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    };
    for (let i = 0; i < 29; i++) slay();
    step(0.05); const under = hp();
    slay();
    step(0.05); const healed = hp() - under;
    boons.reset();

    take('than_ngoai');
    // Đợi phân thân lùi về chỗ của nó rồi mới chém. Con này ở sau lưng phân thân, nên phải quay lại mới trúng.
    step(0.6); boonAttacks.onAttack(1, 0); step(0.5);
    const phantom = lost(beside);
    boons.reset(); heal();

    take('van_kiem');
    // Q bị ngắt giữa chừng thì không có kiếm; lúc tung ra thật mới có.
    player.hooks.onCast('slam'); step(1.2);
    const cut = window.rows.reduce((sum, enemy) => sum + lost(enemy), 0);
    boonAttacks.onSkillCast(); step(1.2);
    // Ba con đều trong tầm 7, nên tám kiếm chia vòng cho cả ba.
    const total = () => window.rows.reduce((sum, enemy) => sum + lost(enemy), 0);
    const rain = total();
    heal();
    boonAttacks.onSkillCast(); step(1.2);
    const resting = total();
    boons.reset(); heal();

    take('tat_phong');
    near.knockback.set(0, 0);
    player.heading.set(4, 0); step(1.9); const calm = near.knockback.x;
    step(0.2); const gust = near.knockback.x > 0;
    player.heading.set(0, 0);
    boons.reset();
    take('phap_thien');
    return { still, under, healed, phantom, cut, rain, resting, gust: [calm, gust], banned: boons.listLeft().includes('tat_phong') };
  });
  assert.deepEqual(run.still, [1, 1.25, 1]);
  assert.ok(Math.abs(run.under - 0.5) < 0.02 && Math.abs(run.healed - 0.08) < 0.01, `hồi ${run.healed}`);
  assert.ok(run.phantom > 0, 'phân thân không chém trúng');
  // Bốn con, tám kiếm: mỗi con một kiếm đủ lực và một kiếm nửa lực.
  assert.equal(run.cut, 0);
  assert.ok(Math.abs(run.rain - 4 * 45) < 4, `mưa kiếm ${run.rain}`);
  assert.equal(run.resting, 0);
  assert.deepEqual([run.gust, run.banned], [[0, true], false]);
});

test('Cơ Duyên đợt 2027: Phá Địch, Hộ Thể, Cộng Minh, Lôi Dẫn, Kiếm Vực, Tật Phong và hai tu vi mới có tác dụng', async (page) => {
  await start(page);
  await placeRows(page, [[1.5, 0], [6, 0]]);
  await page.waitForFunction(() => engine.combat.findTargets(1.5, 0, 0.5, []) > 0);
  const run = await page.evaluate(() => {
    const { boons, boonAttacks, player, combat, statSheet, upgrades } = engine;
    const [first, far] = window.rows;
    const frame = { canFight: true, billboard: engine.view.camera.quaternion };
    const step = (seconds) => { for (let t = 0; t < seconds; t += 0.05) boonAttacks.update(0.05, frame); };
    const take = (id) => { boons.offered = [id]; boons.choose(0); };
    const heal = () => window.rows.forEach((enemy) => { enemy.hp = 1000; });
    player.position.set(0, 0, 0);
    const hit = () => { player.invulnerable = 0; return player.receiveHit({ damage: 20, knockback: 0, directionX: 1, directionZ: 0 }); };

    // Hộ Thể: cấp 1 thì tụ sau 34 giây, chặn đúng một đòn.
    take('ho_the');
    step(33.5); const early = player.aegis;
    step(1); const ready = player.aegis;
    const blocked = [hit(), player.currentHp === player.maxHp, player.aegis, hit()];
    boons.reset(); player.setHp(player.maxHp);

    // Kiếm Vực chỉ chém con trong vòng.
    take('kiem_vuc');
    step(0.1);
    const domain = [1000 - first.hp > 0, 1000 - far.hp];
    boons.reset(); heal();

    // Lôi Dẫn: sau 10 giây giáng xuống con đứng trong tầm.
    take('loi_dan');
    step(9.5); const before = (1000 - first.hp) + (1000 - far.hp);
    step(1.2); const struck = (1000 - first.hp) + (1000 - far.hp);
    boons.reset(); heal();

    take('tat_phong');
    player.heading.set(4, 0); step(2.1); player.heading.set(0, 0);
    const gust = 1000 - first.hp;
    boons.reset(); heal();

    take('cong_minh');
    const resonance = player.perks.resonance;

    upgrades.passiveLevels.critChance = 2; upgrades.passiveLevels.spirit = 3; upgrades.refreshStats(); player.refreshModifiers();
    return {
      early, ready, blocked, domain, before, struck, gust, resonance,
      crit: statSheet.values.critChance, spirit: player.maxSpirit / player.baseMaxSpirit,
      sources: combat.ledger.report(60).map((row) => row.source).filter((source) => ['kiem_vuc', 'loi_dan', 'tat_phong'].includes(source)).sort(),
    };
  });
  assert.deepEqual([run.early, run.ready, run.blocked], [false, true, ['IGNORED', true, false, 'HIT']]);
  assert.ok(run.domain[0] && run.domain[1] === 0, `kiếm vực ${run.domain}`);
  assert.ok(run.before === 0 && run.struck > 0 && run.gust > 0 && run.resonance === 0.3, JSON.stringify(run));
  assert.ok(run.crit >= 0.06 && Math.abs(run.spirit - 1.3) < 1e-9, `chỉ số ${run.crit} ${run.spirit}`);
  assert.deepEqual(run.sources, ['kiem_vuc', 'loi_dan', 'tat_phong']);
});

test('dị tượng mới: Mưa Sét đánh cả người lẫn quái, Linh Triều thêm XP và hồi chiêu nhanh hơn', async (page) => {
  await start(page);
  await page.evaluate(() => engine.spawner.setEnabled(false));
  await placeRows(page, [[2, 0]]);
  await page.waitForFunction(() => engine.combat.findTargets(2, 0, 0.5, []) > 0);
  const run = await page.evaluate(() => {
    const { run, anomalies, statSheet, upgrades, player } = engine;
    const cooldown = statSheet.values.cooldown;
    run.setAnomaly('tide');
    const faster = statSheet.values.cooldown - cooldown;
    const before = upgrades.xp;
    run.addXp(5);
    const gained = upgrades.xp - before;
    run.setAnomaly('thunder');
    const restored = statSheet.values.cooldown - cooldown;
    const [wolf] = window.rows;
    anomalies.strikeHorde(wolf.position.x, wolf.position.z, 1);
    const wolfLost = 1000 - wolf.hp;
    player.position.set(0, 0, 0);
    anomalies.update(5, { canFight: true, billboard: engine.view.camera.quaternion });
    const warned = anomalies.isStriking;
    const raining = anomalies.rainLevel > 0 && anomalies.wind > 0;
    run.setAnomaly(null);
    return { faster, gained, restored, wolfLost, warned, raining, dry: anomalies.rainLevel === 0 && anomalies.wind === 0, cleared: anomalies.isStriking };
  });
  assert.ok(Math.abs(run.faster + 0.15) < 1e-9 && run.restored === 0, `hồi chiêu ${run.faster}`);
  assert.ok(Math.abs(run.gained - 6) < 1e-9, `XP ${run.gained}`);
  assert.ok(run.wolfLost > 0 && run.warned && run.raining && run.dry && !run.cleared, JSON.stringify(run));
});

test('Cơ Duyên: Trainer F8 thêm và bỏ thẻ giữa trận, hiện mức bù, khoá thẻ bị cấm', async (page) => {
  await start(page);
  // Bảng nạp riêng, đợi nó có mặt rồi mới bấm phím.
  await page.waitForSelector('.trainer-boons');
  await page.keyboard.press('F8');
  const box = (id) => page.locator(`.trainer-boons input[data-boon="${id}"]`);
  const state = () => look(page, () => ({ taken: [...engine.boons.taken], points: engine.boons.points, scale: engine.player.rig.root.scale.x, cost: engine.player.perks.dashCost }));
  await box('phap_thien').check();
  await box('khinh_than').check();
  assert.deepEqual(await state(), { taken: ['phap_thien', 'khinh_than'], points: 5, scale: 1.5, cost: 20 });
  assert.ok(await box('tat_phong').isDisabled(), 'thẻ bị cấm vẫn tích được');
  assert.match(await page.locator('.trainer-boons p').first().innerText(), /\+15%/);
  await box('phap_thien').uncheck();
  assert.deepEqual(await state(), { taken: ['khinh_than'], points: 1, scale: 1, cost: 20 });
  // Chọn tất cả: phẩm cao trước, hai thẻ bị cấm đi cùng thì bỏ qua.
  await page.getByRole('button', { name: 'Chọn tất cả' }).click();
  const all = await state();
  assert.equal(all.taken.length, 19);
  assert.ok(!all.taken.includes('tan_hon') && !all.taken.includes('tat_phong') && all.taken.includes('phap_thien'));
  await page.getByRole('button', { name: 'Bỏ tất cả' }).click();
  assert.deepEqual(await state(), { taken: [], points: 0, scale: 1, cost: 35 });
});

test('Cơ Duyên: mỗi mốc chỉ 35% gặp, trượt thì mốc đó qua luôn', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { boons, difficulty } = engine;
    boons.isEnabled = true;
    const seconds = difficulty.durationMinutes * 60;
    const real = Math.random;
    const at = (share, roll) => {
      difficulty.elapsed = seconds * share;
      Math.random = () => roll;
      const isDue = boons.checkDue();
      Math.random = real;
      return isDue;
    };
    // Trượt ở 10% thì xét lại cũng không ra; mốc 40% trúng.
    const result = [boons.chance, at(0.11, 0.35), at(0.2, 0), at(0.41, 0.34), boons.turn];
    return result;
  });
  assert.deepEqual(run, [0.35, false, false, true, 2]);
});

test('Cửu U Trấn Hồn: chín ấn kéo quái vào giữa rồi nổ, không chồng khít, tinh anh không bị kéo', async (page) => {
  await startWith(page, ['soulSeal', 'fireSnake']);
  await placeRows(page, [[7.5, 0], [4, 3.4], [4, -3.4], [1.2, 1.5], [6, 2], [-3, 0]]);
  const run = await page.evaluate(() => {
    const { player, input, spells, enemies, combat, arena } = engine;
    const { aimZone, group } = spells.behaviors.get('soulSeal');
    const champion = enemies.acquire();
    champion.spawnChampion('lang_vuong', 2, -2, { hp: 1, damage: 1, speed: 1 });
    champion.dropTime = 0;
    champion.fullHp = champion.hp = 1000;
    champion.stun(60);
    const away = ({ position }) => Math.hypot(position.x - 4, position.z);
    const lost = () => [...rows, champion].map((enemy) => Math.round(1000 - enemy.currentHp));
    input.readSpot = (_, out) => { out.set(4, 0); return true; };
    input.press('soulSeal');
    window.drive(0.3);
    const isAimShown = aimZone.mesh.visible;
    const before = [...rows, champion].map(away);
    const start = lost();
    let ticks = 0;
    while (group.visible === false && ticks++ < 60) window.drive(1 / 60);
    // Chạy tới khi đủ chín ấn, không đếm giây cứng.
    for (let tick = 0; tick < 200 && lost()[0] < 64; tick++) window.drive(1 / 60);
    const pulled = [...rows, champion].map(away);
    const drained = lost();
    window.drive(0.4);
    const total = lost();
    let gap = Infinity;
    for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) gap = Math.min(gap, rows[i].position.distanceTo(rows[j].position) / (rows[i].radius + rows[j].radius));
    window.drive(1.5);
    const credited = Math.round(combat.ledger.report(1).find(({ source }) => source === 'soulSeal')?.amount ?? 0);
    return { isAimShown, before, start, pulled, drained, total, gap, credited, isTidy: !group.visible };
  });
  assert.equal(run.isAimShown, true);
  assert.deepEqual(run.start, [0, 0, 0, 0, 0, 0, 0]);
  for (let i = 0; i < 5; i++) assert.ok(run.pulled[i] < run.before[i] - 0.9 && run.pulled[i] < 2.2, `con ${i}: ${run.before[i]} còn ${run.pulled[i]}`);
  assert.ok(Math.abs(run.pulled[5] - run.before[5]) < 0.1, 'con ngoài vòng không bị kéo');
  assert.ok(Math.abs(run.pulled[6] - run.before[6]) < 0.8, `tinh anh bị kéo từ ${run.before[6]} còn ${run.pulled[6]}`);
  assert.deepEqual(run.drained.slice(0, 5), [65, 65, 65, 65, 65]);
  assert.deepEqual(run.total, [149, 149, 149, 149, 149, 0, 149]);
  assert.ok(run.gap > 0.6, `chồng lên nhau, ${run.gap}`);
  assert.deepEqual([run.credited, run.isTidy], [893, true]);
});

test('Cửu U Trấn Hồn thu hồn: quái chết trong trận làm cú nổ mạnh thêm, con ngoài vùng không tính', async (page) => {
  await startWith(page, ['soulSeal', 'fireSnake']);
  await placeRows(page, [[4, 0], [4.5, 1], [3.5, -1], [4, 1.5], [-6, 0]]);
  const run = await page.evaluate(() => {
    const { input, combat } = engine;
    input.readSpot = (_, out) => { out.set(4, 0); return true; };
    // Hai con yếu chết ngay dưới ấn đầu, một con yếu đứng ngoài vùng bị giết bằng tay.
    rows[1].hp = rows[2].hp = 1;
    input.press('soulSeal');
    window.drive(0.3);
    for (let tick = 0; tick < 200 && 1000 - rows[0].currentHp < 64; tick++) window.drive(1 / 60);
    combat.hurt(rows[4], { x: -6, z: 0, damage: 5000, knockback: 0 }, 0xffffff, 'sword');
    const before = rows[0].currentHp;
    window.drive(0.4);
    return { blast: Math.round(before - rows[0].currentHp), dead: [rows[1].isAlive, rows[2].isAlive] };
  });
  assert.deepEqual(run.dead, [false, false]);
  assert.equal(run.blast, Math.round(70 * (1 + 2 * 0.06) * SPECIAL_AT_UNLOCK));
});

test('kéo quái: tường và cột vẫn cản, con bị giữ chân hoặc đóng băng thì không bị kéo', async (page) => {
  await startWith(page, ['soulSeal', 'fireSnake']);
  await placeRows(page, [[2, 0], [-2, 0], [0, 3]]);
  const run = await page.evaluate(() => {
    const { arena, player } = engine;
    player.position.set(0, 0, -12);
    rows.forEach((enemy) => { enemy.isIdle = true; });
    const [a, b, c] = rows;
    // Tìm một cột rồi đặt quái một bên, tâm kéo ở bên kia.
    const [px, pz] = arena.definition.pillars[0];
    a.position.set(px + 1.6, 0, pz);
    b.root(5);
    c.freeze(5);
    const held = [b, c].map(({ position }) => position.clone());
    let nearest = Infinity;
    for (let i = 0; i < 30; i++) {
      a.pull(px, pz, 0.5, 0.12);
      b.pull(6, 6, 0.5, 0.12);
      c.pull(6, 6, 0.5, 0.12);
      window.drive(0.05);
      nearest = Math.min(nearest, Math.hypot(a.position.x - px, a.position.z - pz));
    }
    const probe = a.position.clone().set(px + 0.01, 0, pz);
    arena.resolvePillars(probe, a.radius);
    const edge = Math.hypot(probe.x - px, probe.z - pz);
    a.position.set(arena.halfSize - 2, 0, 0);
    a.isInside = true;
    for (let i = 0; i < 30; i++) { a.pull(arena.halfSize + 6, 0, 0.5, 0.12); window.drive(0.05); }
    return { nearest, edge, wall: a.position.x <= arena.halfSize, held: [b, c].map(({ position }, i) => position.distanceTo(held[i])) };
  });
  assert.ok(run.edge > 0.3 && run.nearest > run.edge * 0.8, `lọt vào cột: ${run.nearest}, mép ${run.edge}`);
  assert.equal(run.wall, true);
  assert.ok(run.held.every((moved) => moved < 0.05), `đi ${run.held}`);
});

test('Cửu U Trấn Hồn gặp Cửu U Yêu Vương: miễn nhiễm, không mất máu, có báo cho người chơi', async (page) => {
  await startWith(page, ['soulSeal', 'fireSnake']);
  const run = await page.evaluate(() => {
    const { enemies, spells, player, bus } = engine;
    bus.emit('cmd:horde', { isEnabled: false });
    player.invulnerable = 1e6;
    engine.skills.update = () => {};
    const boss = enemies.acquire();
    boss.spawn('cuu_u_yeu_vuong', 4, 0, { hp: 1, damage: 1, speed: 1 });
    boss.dropTime = 0;
    boss.stun(60);
    window.drive(1 / 60);
    let notices = 0;
    bus.on('boss:immune', ({ element }) => { notices += element === 'dark' ? 1 : 0; });
    const full = boss.currentHp;
    player.aimSpot.set(4, 0);
    spells.cast('soulSeal', 1, 0, 1);
    window.drive(2);
    return { lost: full - boss.currentHp, notices };
  });
  assert.equal(run.lost, 0);
  assert.ok(run.notices >= 1);
});

test('hai chỉnh số: độc của Thanh Đằng gấp đôi, của kỹ năng khác giữ nguyên; Hoả Xà bớt 40% sát thương chỉ trong lúc phun', async (page) => {
  await startWith(page, ['vines', 'fireSnake']);
  await placeRows(page, [[3, 0], [-3, 0]]);
  const run = await page.evaluate(() => {
    const { combat, player, input } = engine;
    const hit = { damage: 20, knockback: 0, directionX: 1, directionZ: 0 };
    combat.hurt(rows[0], hit, 0xffffff, 'vines');
    combat.hurt(rows[1], hit, 0xffffff, 'thanh_lien');
    const venom = rows.map((enemy) => enemy.afflictions.poison.perSecond);
    rows.forEach((enemy) => enemy.position.set(15, 0, 15));
    const take = () => {
      player.invulnerable = 0;
      const before = player.currentHp;
      player.receiveHit({ damage: 10, knockback: 0, directionX: 1, directionZ: 0 });
      return Math.round((before - player.currentHp) * 10) / 10;
    };
    player.invulnerable = 0;
    input.press('fireSnake');
    window.drive(0.2);
    const channel = take();
    let ticks = 0;
    while (player.cooldownOf('fireSnake') === 0 && ticks++ < 60) window.drive(1 / 60);
    const breathing = [take()];
    window.drive(0.4);
    breathing.push(take());
    window.drive(0.4);
    const after = take();
    return { venom, channel, breathing, after };
  });
  assert.ok(Math.abs(run.venom[0] / run.venom[1] - 2 * SPECIAL_AT_UNLOCK) < 0.01, `độc ${run.venom}`);
  assert.deepEqual([run.channel, run.breathing, run.after], [10, [6, 6], 10]);
});

test('Định Thân tạm ẩn: ô lưu cũ mang nó ở E hoặc R đổi sang Hoả Xà, không trùng, không mất dữ liệu, kho không hiện, mở lại chỉ cần một mốc', async (page) => {
  const all = ['stage:rung_thon', 'stage:stage_1', 'stage:trial'];
  const base = { preset: 'phamNhan', stage: 'stage_1', skills: ['ngu_kiem', 'thien_loi'], story: [], playedAt: 5, records: {}, milestones: all, stones: 321, cultivation: 4 };
  const load = async (loadout) => {
    await page.evaluate(([key, data]) => {
      const { version } = window.storedJson(key) ?? { version: 3 };
      window.writeLegacy(key, JSON.stringify({ version, data }));
    }, [`${PREFIX}slot-1`, { ...base, loadout }]);
    await page.reload();
    await openGame(page);
    return look(page, () => [...engine.upgrades.loadout]);
  };
  await start(page); // Để có ô lưu đúng phiên bản hiện tại.
  assert.deepEqual(await load(['sword', 'freeze']), ['sword', 'fireSnake']);
  assert.deepEqual(await load(['freeze', 'iceSpikes']), ['fireSnake', 'iceSpikes']);
  assert.deepEqual(await load(['freeze', 'sword']), ['fireSnake', 'sword']);
  assert.deepEqual(await load(['freeze', 'fireSnake']), ['sword', 'fireSnake']);
  assert.deepEqual(await load(['fireSnake', 'freeze']), ['fireSnake', 'sword']);
  const slot = await look(page, () => engine.saves.loadSlot(0));
  assert.deepEqual([slot.milestones, slot.stones, slot.cultivation, slot.skills], [all, 321, 4, ['ngu_kiem', 'thien_loi']]);
  await openLoadout(page);
  await page.locator('.loadout-tiles').first().locator('button').first().click();
  assert.equal(await page.locator('.skill-grid [data-action="soulSeal"]').count(), 1);
  assert.equal(await page.locator('.skill-grid [data-action="freeze"]').count(), 0);
  await closeDialogs(page);
  // Engine cũng không nhận khi bị ép chọn, và gắn một mốc đã đạt thì nhận.
  const force = () => page.evaluate(() => { engine.bus.emit('cmd:loadout', { loadout: ['sword', 'freeze'] }); return [...engine.upgrades.loadout]; });
  assert.ok(!(await force()).includes('freeze'));
  await page.evaluate(() => { SKILL_UNLOCKS.freeze = 'stage:stage_1'; });
  assert.deepEqual(await force(), ['sword', 'freeze']);
});

test('ngũ hành: đủ năm hệ thì trận tự bày đủ năm cánh, Q rộng thêm một nửa và để lại hiệu ứng, thiếu một hệ thì không', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, enemies, upgrades, combat } = engine;
    engine.skills.update = () => {};
    engine.bus.emit('cmd:horde', { isEnabled: false });
    enemies.active.forEach((enemy) => enemy.position.set(15, 0, 15));
    const enemy = enemies.acquire();
    enemy.spawn('thach_ma', player.position.x + player.preset.weapon.slam.radius * 1.5, player.position.z, { hp: 1, damage: 1, speed: 1 });
    enemy.dropTime = 0;
    enemy.fullHp = enemy.hp = 100000;
    enemy.freeze(60);
    player.invulnerable = 1e6;
    const punch = () => {
      window.drive(1 / 60); // Lưới tìm mục tiêu chỉ dựng lại mỗi khung hình.
      const before = enemy.currentHp;
      engine.actions.slam();
      return before - enemy.currentHp;
    };
    for (const id of ['ngu_kiem', 'thanh_lien', 'tich_diet_chi', 'hoa_cau']) upgrades.skillLevels[id] = 1;
    window.drive(3);
    const without = { formation: 100000 - enemy.currentHp, punch: punch() };
    upgrades.skillLevels.dia_liet = 1;
    window.drive(4);
    const formation = combat.ledger.report(1).find(({ source }) => source === 'nguHanh')?.amount ?? 0;
    enemy.afflictions.clear();
    const hit = punch();
    const effects = ['poison', 'sunder', 'chill', 'burn'].filter((kind) => enemy.afflictions.stacksOf(kind) > 0 || enemy.afflictions.strengthOf(kind) > 0);
    return { without, formation, punch: hit, effects };
  });
  assert.deepEqual([run.without.formation, run.without.punch], [0, 0]);
  assert.ok(run.formation > 0, JSON.stringify(run));
  assert.ok(run.punch > 0, JSON.stringify(run));
  assert.deepEqual(run.effects, ['poison', 'sunder', 'chill', 'burn'], JSON.stringify(run));
  // Hồi chiêu theo hệ thấp nhất: cấp 1 là 6 giây, mỗi cấp giảm 1, tối thượng vẫn 2 giây.
  const intervals = await page.evaluate(async () => {
    const { fiveInterval, fiveRank } = await import('/src/data/fiveElements.ts');
    const levels = engine.upgrades.skillLevels;
    const set = (level) => ['ngu_kiem', 'thanh_lien', 'tich_diet_chi', 'hoa_cau', 'dia_liet'].forEach((id) => { levels[id] = level; });
    const list = [1, 2, 3, 4, 5, 6].map((level) => { set(level); return fiveInterval(fiveRank(levels)); });
    levels.hoa_cau = 1;
    return { list, weakest: fiveInterval(fiveRank(levels)) };
  });
  assert.deepEqual(intervals, { list: [6, 5, 4, 3, 2, 2], weakest: 6 });
  // Icon trong trận nằm cạnh cấp; nhận thẻ để HUD có bộ kỹ năng mới.
  await page.evaluate(() => engine.bus.emit('cmd:level-up', {}));
  await page.waitForSelector('.five-slot', { state: 'attached' });
});

test('Bất Khuất Quyền: máu càng thấp đòn càng mạnh, có trần, ô chiêu ghi phần cộng thêm', async (page) => {
  await start(page);
  const read = () => page.locator('.battle-action[data-action="slam"]').evaluate((slot) => slot.querySelector('.slot-level')?.textContent ?? '');
  const punch = (ratio) => page.evaluate((part) => {
    const { player, enemies } = engine;
    engine.skills.update = () => {};
    engine.bus.emit('cmd:horde', { isEnabled: false });
    enemies.active.forEach((enemy) => enemy.position.set(15, 0, 15));
    const enemy = enemies.acquire();
    enemy.spawn('am_hon', player.position.x + 1.5, player.position.z, { hp: 1, damage: 1, speed: 1 });
    enemy.dropTime = 0;
    enemy.fullHp = enemy.hp = 1000;
    enemy.freeze(30);
    player.invulnerable = 1e6;
    window.drive(1 / 60); // Lưới tìm mục tiêu chỉ dựng lại mỗi khung hình.
    player.setHp(player.maxHp * part);
    engine.actions.slam();
    const lost = 1000 - enemy.currentHp;
    enemy.position.set(15, 0, 15);
    return lost;
  }, ratio);
  const full = await punch(1);
  await page.waitForTimeout(50);
  assert.equal(await read(), '');
  const half = await punch(0.6);
  await page.waitForFunction(() => document.querySelector('.battle-action[data-action="slam"] .slot-level')?.textContent === '+40%');
  const low = await punch(0.2);
  const lowest = await punch(0.05);
  assert.equal(await read(), '+80%');
  assert.deepEqual([half, low, lowest].map((lost) => Math.round((lost / full) * 100)), [140, 180, 180]);
});

test('ô lưu cũ: Kiếm Tu về Phàm Nhân, kỷ lục cũ không làm hỏng ô, rồng chưa mở thì chỉ ô E về mặc định', async (page) => {
  const load = async (data) => {
    await page.evaluate(([key, slot]) => window.writeLegacy(key, JSON.stringify({ version: 2, data: slot })), [`${PREFIX}slot-1`, data]);
    await page.reload();
    await openGame(page);
    return look(page, () => ({ preset: engine.player.preset.id, loadout: [...engine.upgrades.loadout], records: engine.saves.loadSlot(0).records }));
  };
  const record = { wins: 3, fastestWin: 90, longestRun: 200, mostKills: 40 };
  const base = {
    preset: 'swordCultivator', stage: 'trial', skills: null, story: [], playedAt: 5,
    records: { trial: { swordCultivator: record, phamNhan: record } },
  };
  const all = ['stage:trial', 'stage:stage_1'];
  assert.deepEqual(await load({ ...base, milestones: ['stage:stage_1'], loadout: ['dragon', 'rain'] }), {
    preset: 'phamNhan', loadout: ['sword', 'rain'], records: { trial: { phamNhan: record } },
  });
  assert.deepEqual((await load({ ...base, preset: 'spellCultivator', milestones: all, loadout: ['dragon', 'rain'] })).loadout, ['dragon', 'rain']);
  assert.deepEqual((await load({ ...base, milestones: [], loadout: ['sword', 'dragon'] })).loadout, ['sword', 'fireSnake']);
  await start(page);
  assert.equal((await saved(page, 'slot-1')).data.preset, 'phamNhan');
});

test('kho kỹ năng: người mới còn khoá, hạ tinh anh và thắng màn thì mở, bảng tổng kết báo, tải lại vẫn nhớ', async (page) => {
  const kit = () => look(page, () => ({ bag: [...engine.upgrades.bag], milestones: [...engine.run.milestones] }));
  assert.deepEqual(await kit(), { bag: ['ngu_kiem', 'kiem_tran', 'thanh_lien', 'phong_luan'], milestones: [] });
  await openLoadout(page);
  const locked = page.locator('.skill-card[data-locked]');
  assert.equal(await locked.count(), 6);
  assert.equal(await page.locator('.loadout-tile[data-locked]').count(), 2, 'hai ô kỹ năng chưa mở');
  // Bấm thứ còn khoá không có tác dụng, và engine cũng không nhận.
  await page.locator('.skill-grid [data-skill="luyen_hon"]').click();
  assert.equal(await page.locator('.skill-lock').innerText(), 'Hạ U Hồn Vương để mở');
  await page.locator('[data-tab="special"]').click();
  assert.equal(await locked.count(), 7);
  await page.locator('.skill-grid [data-action="rain"]').click();
  await page.evaluate(() => {
    engine.bus.emit('cmd:loadout', { loadout: ['freeze', 'rain'] });
    engine.bus.emit('cmd:skills', { skills: ['ngu_kiem', 'kiem_tran', 'thanh_lien', 'thien_loi', 'phong_luan', 'luyen_hon'] });
  });
  assert.deepEqual(await look(page, () => [...engine.upgrades.loadout]), ['sword', 'fireSnake']);
  assert.equal((await kit()).bag.length, 4);
  await page.keyboard.press('Escape');
  await page.reload();
  await openGame(page);

  // Hạ U Hồn Vương rồi thua: vẫn mở được Luyện Hồn. Mốc được ghi ngay, không chờ hết ván.
  await start(page);
  await page.evaluate(() => {
    // U Hồn Vương không ra ở ải này nên gọi thẳng theo mã.
    engine.champions.waiting.push('hon_vuong');
    window.drive(1 / 60);
    const king = engine.enemies.active.find((enemy) => enemy.championId === 'hon_vuong');
    engine.combat.hurt(king, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 'slash');
    window.drive(1 / 60);
  });
  assert.deepEqual((await saved(page, 'slot-1')).data.milestones, ['champion:hon_vuong']);
  await lose(page);
  assert.match(await page.locator('.summary').innerText(), /Kỹ năng vừa mở: Luyện Hồn/);
  await page.reload();
  await openGame(page);
  // Bốn ô đã đầy nên kỹ năng mới không tự chen vào.
  assert.deepEqual((await kit()).bag, ['ngu_kiem', 'kiem_tran', 'thanh_lien', 'phong_luan']);

  await start(page);
  await win(page);
  // Định Thân Thuật đang cất đi nên không còn mở cùng Giáng Long Chưởng.
  assert.match(await page.locator('.summary').innerText(), /Giáng Long Chưởng/);
  assert.doesNotMatch(await page.locator('.summary').innerText(), /Định Thân Thuật/);
  assert.deepEqual((await saved(page, 'slot-1')).data.milestones, ['champion:hon_vuong', 'stage:trial']);
});

test('mở map: người mới chỉ vào được Rừng và Luyện tập, thắng Rừng mới mở Hậu sơn, tải lại vẫn mở', async (page) => {
  const states = () => page.locator('.stage-node').evaluateAll((cards) => cards.map(({ dataset }) => `${dataset.stage}:${dataset.state}`));
  await chooseStage(page, 'chapter_1', 'stage_1');
  assert.deepEqual(await states(), ['rung_thon:new', 'duong_nui:locked', 'khao_hach:locked', 'ngoai_mon:locked', 'loi_hau_son:locked', 'stage_1:locked', 'khe_linh_mach:locked', 'co_dam:locked']);
  assert.match(await page.locator('.stage-enter').textContent(), /Thắng Lối vào hậu sơn để mở/);
  await page.click('.stage-enter', { force: true });
  await page.click('[data-region="practice"]');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.stage-panel').count(), 0, 'Esc lần đầu lui ra toàn cảnh');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog[open]', { state: 'detached' });
  assert.equal(await look(page, () => engine.run.stage), 'rung_thon', 'chỉ xem thì không đổi ải đang chọn');
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'stage_1' }));
  await page.waitForTimeout(400);
  assert.equal(await look(page, () => engine.run.phase), 'MENU', 'màn còn khoá thì engine cũng không cho vào');
  await startStage(page, 'rung_thon');
  assert.deepEqual(await look(page, () => [engine.arena.halfSize, engine.arena.boxes.length, engine.arena.group.children.map(({ name }) => name)]), [16.5, 9, ['arenaModel']]);
  await win(page);
  const summary = await page.locator('.summary').textContent();
  assert.match(summary, /Yêu Lang Vương đã bị tiêu diệt/);
  assert.match(summary, /Ải vừa mở: Đường núi trong đêm/);
  assert.deepEqual(await page.locator('.summary-actions button').allTextContents(), ['Về màn hình chính', 'Về thôn', 'Chơi lại', 'Ải tiếp theo']);
  await page.waitForTimeout(450);
  await page.click('.summary-actions .primary');
  // Ải ngắn có đoạn thoại trước trận, Esc bỏ qua rồi vào luôn.
  await page.waitForSelector('.dialogue');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'duong_nui');
  assert.equal(await look(page, () => engine.arena.group.children[0].name), 'arenaModel');
  assert.equal(await page.locator('.summary').count(), 0);
  await page.evaluate(() => engine.saves.addMilestones(0, ['stage:duong_nui', 'stage:khao_hach', 'stage:ngoai_mon', 'stage:loi_hau_son']));
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  await page.evaluate(() => engine.run.openSlot());
  await startStage(page, 'stage_1');
  await win(page);
  assert.match(await page.locator('.summary').textContent(), /Ải vừa mở: Khe Linh Mạch/);
  assert.equal(await page.locator('.summary-actions button').count(), 4);
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith('slot-1'));
    const save = window.storedJson(key);
    save.data.milestones = save.data.milestones.filter((id) => id !== 'stage:stage_1' && id !== 'stage:duong_nui' && id !== 'stage:khao_hach' && id !== 'stage:ngoai_mon' && id !== 'stage:loi_hau_son');
    delete save.data.records.stage_1;
    window.writeLegacy(key, JSON.stringify(save));
  });
  await page.reload();
  await openGame(page);
  await chooseStage(page, 'chapter_1');
  assert.deepEqual(await states(), ['rung_thon:won', 'duong_nui:new', 'khao_hach:locked', 'ngoai_mon:locked', 'loi_hau_son:locked', 'stage_1:locked', 'khe_linh_mach:locked', 'co_dam:locked']);
  assert.match(await page.locator('[data-stage="rung_thon"]').innerText(), /Đã thắng · \d+:\d\d/);
  await page.click('.stage-enter'); // Bấm vào chương là chọn sẵn map cần đánh tiếp.
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'duong_nui');
});

test('ải Ngoại môn: phim một lần, boss Triệu Khôi nói, ba giai đoạn, hạ thì bỏ chạy chứ không chết', async (page) => {
  await reachShort(page, ['rung_thon', 'duong_nui', 'khao_hach']);
  await page.mouse.click(5, 5); // Trình duyệt chỉ cho phát tiếng sau cú bấm đầu tiên.
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'ngoai_mon' }));
  await page.waitForSelector('.prologue');
  // Bốn cảnh, mỗi cảnh phát đúng file tiếng của nó.
  const voices = [];
  for (let scene = 0; scene < 4; scene++) {
    await page.waitForFunction((known) => {
      const seconds = engine.audio.voice?.playing?.source.buffer.duration;
      return seconds && !known.includes(seconds);
    }, voices);
    voices.push(await look(page, () => engine.audio.voice.playing.source.buffer.duration));
    await page.keyboard.press('Space');
  }
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'ngoai_mon');
  await page.evaluate(() => { engine.player.invulnerable = 1e6; engine.spawner.startBossPhase(); window.drive(6); });
  assert.equal(await look(page, () => engine.boss.current?.id), 'trieu_khoi');
  const slay = () => page.evaluate(() => {
    engine.combat.hurt(engine.boss.current, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 'slash');
    window.drive(2);
  });
  await slay();
  await page.locator('.battle-line', { hasText: /gánh củi/ }).waitFor();
  assert.equal(await look(page, () => engine.boss.current.definition.flees), true);
  assert.ok(await look(page, () => engine.boss.current.specials.some(({ kind }) => kind === 'sevenStar')), 'từ 66% có Kiếm Trận');
  await page.evaluate(() => window.drive(2));
  await slay();
  assert.equal(await look(page, () => engine.boss.current.phaseIndex), 2);
  await page.evaluate(() => window.drive(2));
  await slay();
  await page.waitForSelector('.summary');
  assert.match(await page.locator('.summary').textContent(), /Triệu Khôi đã bỏ chạy[\s\S]*Đừng lên hậu sơn/);
  const { data } = await saved(page, 'slot-1');
  assert.ok(data.milestones.includes('stage:ngoai_mon') && data.story.includes('film_ngoai_mon'));
});

test('boss Đằng Lệ: âm khí quanh người, xích câu kéo lại, roi quất và bổ để lại hồn hoả, cờ đánh vỡ được, nửa máu thì hút hồn không quá 15% rồi dội trời hồn', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/dang-le'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.enemies.active.some((enemy) => enemy.id === 'dang_le'));
  const first = await look(page, () => {
    const { player, combat, soulRite, bullets } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_le');
    // Ghi lại đòn nào đang diễn ra lúc người chơi trúng đòn.
    const hits = new Set();
    // Nghe ở `hitPlayer`, vì thời gian nghỉ của bầy có thể không cho đòn tới `receiveHit`.
    const receive = combat.hitPlayer.bind(combat);
    combat.hitPlayer = (hit) => { hits.add(boss.specialPhase === 'ACTIVE' ? boss.special.kind : 'other'); return receive(hit); };
    let flags = 0;
    let spat = false;
    let hooked = false;
    let burning = false;
    const drag = player.drag.bind(player);
    player.drag = (x, z) => { hooked ||= boss.special?.kind === 'soulHook'; drag(x, z); };
    const fire = bullets.fire.bind(bullets);
    bullets.fire = (...shot) => { spat ||= shot[3].art === 'soul' && shot[3].count === 1; return fire(...shot); };
    for (let i = 0; i < 600 && !(hits.has('boneWhip') && flags >= 5 && spat && hooked && burning); i++) {
      window.drive(0.1);
      burning ||= soulRite.scorches.length > 0;
      flags = Math.max(flags, soulRite.flags.filter((flag) => flag.isTargetable).length);
    }
    const flag = soulRite.flags.find((candidate) => candidate.isTargetable);
    if (flag) flag.receiveHit({ damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 });
    window.drive(0.1);
    combat.hitPlayer = receive;
    bullets.fire = fire;
    player.drag = drag;
    return { shroud: engine.shroud.group.visible, hooked, burning, whip: hits.has('boneWhip'), flags: flags >= 5, spat, broken: flag ? !flag.isTargetable && !flag.view.visible : false };
  });
  assert.deepEqual(first, { shroud: true, hooked: true, burning: true, whip: true, flags: true, spat: true, broken: true });

  const drain = await look(page, () => {
    const { soulRite } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_le');
    // Gọi thẳng `receiveHit`, vì ải Chương 2 cho quái né đòn.
    boss.receiveHit({ damage: boss.currentHp - boss.maxHp * 0.5, knockback: 0, directionX: 1, directionZ: 0 });
    const phase = boss.phaseIndex;
    for (let i = 0; i < 60 && soulRite.souls.length === 0; i++) window.drive(0.1);
    const called = soulRite.souls.length;
    window.drive(0.5);
    const idle = soulRite.souls.every(({ enemy }) => !enemy.canAttack);
    const before = boss.currentHp;
    for (let i = 0; i < 120 && soulRite.souls.length > 0; i++) window.drive(0.1);
    const healed = (boss.currentHp - before) / boss.maxHp;
    const left = soulRite.souls.length;
    for (let i = 0; i < 300 && !(boss.special?.kind === 'skyDevour' && boss.specialPhase === 'ACTIVE'); i++) window.drive(0.1);
    return { phase, called, idle, healed, left, sky: boss.special?.kind };
  });
  assert.equal(drain.sky, 'skyDevour');
  assert.equal(drain.phase, 1);
  assert.equal(drain.idle, true, 'hồn nô đang bị hút không đánh người');
  assert.ok(drain.called >= 6, `gọi ${drain.called} hồn nô`);
  assert.equal(drain.left, 0);
  assert.ok(drain.healed > 0.02 && drain.healed <= 0.151, `hồi ${drain.healed}`);
});

test('boss Thôn Hồn Thú: hút người và nuốt quái, vòng hồn chừa khe, tia phệ hồn đỡ được, nửa máu thì miệng khổng lồ và lặn đất', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/thon-hon'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.enemies.active.some((enemy) => enemy.id === 'thon_hon_thu'));
  const first = await look(page, () => {
    const { player, bullets } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'thon_hon_thu');
    let dragged = false;
    let souls = 0;
    const drag = player.drag.bind(player);
    player.drag = (x, z) => { dragged = true; drag(x, z); };
    const fire = bullets.fire.bind(bullets);
    bullets.fire = (...shot) => { if (shot[3].art === 'soul') souls++; return fire(...shot); };
    let swallowed = 0;
    for (let i = 0; i < 300 && !(dragged && souls > 0 && swallowed > 0); i++) {
      window.drive(0.1);
      swallowed = Math.max(swallowed, boss.swallowed);
    }
    player.drag = drag;
    bullets.fire = fire;
    return { dragged, swallowed: swallowed > 0, ring: souls > 10 };
  });
  assert.deepEqual(first, { dragged: true, swallowed: true, ring: true });

  // Tia Phệ Hồn: giữ đỡ thì mất linh lực mà không mất máu, đứng không thì mất máu.
  const beam = await look(page, () => {
    const { player, combat } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'thon_hon_thu');
    const at = boss.definition.specials.findIndex((special) => special.kind === 'soulBeam');
    const fire = (isBlocking) => {
      boss.endSpecial();
      for (let i = 0; i < 20; i++) window.drive(0.1);
      boss.specialIndex = at;
      for (let i = 0; i < 200 && !(boss.special?.kind === 'soulBeam' && boss.specialPhase === 'ACTIVE'); i++) window.drive(0.1);
      let hits = 0;
      const hit = combat.hitPlayer.bind(combat);
      combat.hitPlayer = (incoming) => { hits++; return hit(incoming); };
      const hold = player.holdAgainst.bind(player);
      let held = 0;
      player.holdAgainst = (drain) => { const ok = hold(drain); if (ok) held++; return ok; };
      if (isBlocking) engine.input.setVirtualBlock(true);
      for (let i = 0; i < 60 && boss.specialPhase === 'ACTIVE'; i++) window.drive(0.1);
      engine.input.setVirtualBlock(false);
      combat.hitPlayer = hit;
      player.holdAgainst = hold;
      return { hits, held };
    };
    const open = fire(false);
    const guarded = fire(true);
    return { openHit: open.hits > 0, held: guarded.held > 8, saved: guarded.hits < open.hits };
  });
  assert.deepEqual(beam, { openHit: true, held: true, saved: true });

  const buried = await look(page, () => {
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'thon_hon_thu');
    boss.receiveHit({ damage: boss.currentHp - boss.maxHp * 0.5, knockback: 0, directionX: 1, directionZ: 0 });
    let maw = false;
    for (let i = 0; i < 300 && !boss.isBuried; i++) {
      window.drive(0.1);
      maw ||= boss.special?.kind === 'worldMaw' && boss.specialPhase === 'ACTIVE';
    }
    const hidden = boss.isBuried && !boss.isTargetable;
    for (let i = 0; i < 100 && boss.specialPhase !== 'NONE'; i++) window.drive(0.1);
    return { phase: boss.phaseIndex, maw, hidden, back: !boss.isBuried && boss.isTargetable };
  });
  assert.deepEqual(buried, { phase: 1, maw: true, hidden: true, back: true });
});

test('boss Đằng Lệ: còn 30% máu thì cắm Vạn Hồn Phiên một lần, xích quét trúng, phá ba trụ rồi đứng trong vòng thì không mất máu và boss choáng', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/dang-le-3'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.enemies.active.some((enemy) => enemy.id === 'dang_le'));
  const result = await look(page, () => {
    const { player, combat, soulRite } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_le');
    const banner = () => boss.special?.kind === 'soulBanner' && boss.specialPhase === 'ACTIVE';
    for (let i = 0; i < 300 && !banner(); i++) window.drive(0.1);
    const phase = boss.phaseIndex;
    let hits = 0;
    const hit = combat.hitPlayer.bind(combat);
    combat.hitPlayer = (incoming) => { hits++; return hit(incoming); };
    for (let i = 0; i < 100 && soulRite.pillarsLeft === 0 && banner(); i++) window.drive(0.1);
    const swept = hits > 0;
    const raised = soulRite.pillarsLeft;
    for (const pillar of soulRite.pillars) pillar.receiveHit({ damage: 1e6 });
    window.drive(0.1);
    // Đứng vào vòng an toàn rồi chờ cờ nổ; đếm riêng cú nổ.
    let blast = 0;
    combat.hitPlayer = (incoming) => { if (incoming.isUnblockable) blast++; return hit(incoming); };
    for (let i = 0; i < 60 && banner(); i++) {
      player.position.set(soulRite.lastBroken.x, 0, soulRite.lastBroken.z);
      window.drive(0.1);
    }
    combat.hitPlayer = hit;
    const stunned = boss.isStunned;
    const once = !boss.specialList.some((special) => special.kind === 'soulBanner');
    return { phase, swept, raised, blast, stunned, once };
  });
  assert.deepEqual(result, { phase: 2, swept: true, raised: 3, blast: 0, stunned: true, once: true });
});

/** Ô lưu đã thắng các ải trước ải này, đã xem phim mở đầu và đã có viên châu. */
const reachShort = (page, won) => page.evaluate((ids) => {
  engine.saves.addMilestones(0, ids.map((id) => `stage:${id}`));
  for (const flag of ['prologue', 'father_intro', 'forest_won', 'film_thien_chau', 'situ_awaken', 'father_won']) engine.saves.addStory(0, flag);
  engine.run.openSlot();
}, won);

test('tinh anh cuối mạnh thêm: máu, sát thương, tốc độ, hồi đòn, kháng chí mạng và né gốc', async (page) => {
  await reachShort(page, ['rung_thon']);
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'duong_nui' }));
  await page.locator('.dialogue').waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  const found = await look(page, () => {
    engine.player.invulnerable = 1e6;
    const spawn = (finale) => {
      const enemy = engine.enemies.acquire();
      enemy.spawnChampion('chu_vuong', 3, 3, { hp: 1, damage: 1, speed: 1 });
      if (finale) enemy.makeFinale();
      return enemy;
    };
    const plain = spawn(false);
    const chief = spawn(true);
    const cooldownAfter = (enemy) => { enemy.endSpecial(); return enemy.specialDelay / enemy.specialList[0].cooldown; };
    const ratios = {
      hp: chief.maxHp / plain.maxHp, damage: chief.damageScale / plain.damageScale,
      speed: chief.travelSpeed / plain.travelSpeed, cooldown: cooldownAfter(chief) / cooldownAfter(plain),
    };
    // Xúc xắc đứng ở 0.03: dưới né gốc 5%, và chí mạng 4% bị kháng hết.
    const random = Math.random;
    Math.random = () => 0.03;
    const { critChance } = engine.combat.context.stats;
    engine.combat.context.stats.critChance = 0.04;
    const hit = () => ({ damage: 1, knockback: 0, directionX: 1, directionZ: 0 });
    const dodged = { plain: !engine.combat.hurt(plain, hit(), 0xffffff, 'slash'), chief: !engine.combat.hurt(chief, hit(), 0xffffff, 'slash') };
    const lost = (enemy) => { const before = enemy.currentHp; engine.combat.hurt(enemy, hit(), 0xffffff, null); return before - enemy.currentHp; };
    const crit = lost(plain) / lost(chief);
    Math.random = random;
    engine.combat.context.stats.critChance = critChance;
    return { ratios, dodged, crit };
  });
  for (const [key, want] of Object.entries({ hp: 1.25, damage: 1.1, speed: 1.05, cooldown: 0.9 })) assert.ok(Math.abs(found.ratios[key] - want) < 1e-6, `${key} ${found.ratios[key]}`);
  assert.deepEqual(found.dodged, { plain: false, chief: true });
  assert.ok(found.crit > 1.4, `chí mạng chỉ trúng con thường: ${found.crit}`);
});

for (const [stage, won, finale, intro, words] of [
  ['duong_nui', ['rung_thon'], 'chu_vuong', /Người mới thì đi tuần đường núi/, { opening: /Tơ nhện giăng kín lối/, finale: /ăn linh khí rò/, won: /Linh khí rò từ đâu/ }],
  ['khao_hach', ['rung_thon', 'duong_nui'], 'chap_phap', /khảo hạch lại/, { finale: /một nén nhang/, won: /giấu thứ gì/ }],
  ['loi_hau_son', ['rung_thon', 'duong_nui', 'khao_hach', 'ngoai_mon'], 'thach_vuong', /bóc mất trấn phù/, { finale: /đang đứng dậy/, won: /kẻ gác cửa/ }],
  ['khe_linh_mach', ['rung_thon', 'duong_nui', 'khao_hach', 'ngoai_mon', 'loi_hau_son', 'stage_1'], 'hon_vuong', /Dưới núi có thứ gì đang thở/, { opening: /chảy theo khe đá/, finale: /chết theo Yêu Vương/, won: /chảy ngược/ }],
]) {
  test(`ải ngắn ${stage}: thoại trước, trong và sau trận, hết giờ tinh anh cuối ra, hạ nó là thắng, mỗi đoạn một lần`, async (page) => {
    await reachShort(page, won);
    await page.evaluate((id) => engine.bus.emit('cmd:start', { stage: id }), stage);
    assert.match(await page.locator('.dialogue').textContent(), intro);
    assert.equal(await look(page, () => engine.run.phase), 'MENU');
    await page.keyboard.press('Escape');
    await page.waitForFunction((id) => engine.run.phase === 'PLAYING' && engine.run.stage === id, stage);
    if (words.opening) await page.locator('.battle-line', { hasText: words.opening }).waitFor();
    await page.evaluate(() => { engine.player.invulnerable = 1e6; engine.spawner.startBossPhase(); window.drive(1); });
    const found = await look(page, () => ({
      finale: engine.enemies.active.filter((enemy) => enemy.isFinale).map((enemy) => enemy.championId),
      boss: engine.enemies.active.some((enemy) => enemy.isBoss),
    }));
    assert.deepEqual(found, { finale: [finale], boss: false });
    await page.locator('.battle-line', { hasText: words.finale }).waitFor({ timeout: 15000 });
    await page.evaluate(() => {
      const enemy = engine.enemies.active.find((candidate) => candidate.isFinale);
      engine.combat.hurt(enemy, { damage: 1e7, knockback: 0, directionX: 1, directionZ: 0 }, 'slash');
      window.drive(3);
    });
    await page.waitForSelector('.summary');
    assert.match(await page.locator('.dialogue').textContent(), words.won);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.dialogue', { state: 'detached' });
    assert.equal(await look(page, () => engine.run.phase), 'VICTORY');
    const { data } = await saved(page, 'slot-1');
    assert.ok(data.milestones.includes(`stage:${stage}`) && data.milestones.includes(`champion:${finale}`));
    assert.deepEqual([data.herbs.ha ?? 0, data.herbs.trung ?? 0].filter(Boolean), [], 'không rơi linh dược');
    // Lần sau vào thẳng, không nghe lại.
    await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
    await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
    await startStage(page, stage);
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.dialogue, .battle-line').count(), 0);
  });
}

test('ải ngắn: ô lưu cũ đã mở Hậu sơn hoặc Cổ Đàm thì vẫn mở, ô mới thắng Rừng thì chỉ mở Đường núi', async (page) => {
  const stagesOf = async (version, milestones) => {
    await page.evaluate(([key, data]) => window.writeLegacy(key, JSON.stringify(data)), [`${PREFIX}slot-1`, {
      version, data: { preset: 'phamNhan', stage: 'rung_thon', skills: null, story: [], playedAt: 5, records: {}, milestones },
    }]);
    await page.reload();
    await openGame(page);
    return page.evaluate(() => ['rung_thon', 'duong_nui', 'khao_hach', 'ngoai_mon', 'loi_hau_son', 'stage_1', 'khe_linh_mach', 'co_dam'].filter((id) => engine.run.isOpen(id)));
  };
  assert.deepEqual(await stagesOf(3, ['stage:rung_thon']), ['rung_thon', 'duong_nui', 'stage_1']);
  assert.deepEqual(await stagesOf(3, ['stage:rung_thon', 'stage:stage_1']), ['rung_thon', 'duong_nui', 'stage_1', 'khe_linh_mach', 'co_dam']);
  await startStage(page, 'rung_thon'); // Ghi lại ô lưu ở phiên bản mới.
  assert.equal((await saved(page, 'slot-1')).version, 14);
  assert.deepEqual(await stagesOf(4, ['stage:rung_thon']), ['rung_thon', 'duong_nui']);
  // Ô của bản ải ngắn đầu tiên: đã thắng Đường núi thì Lối vào hậu sơn vẫn mở.
  assert.deepEqual(await stagesOf(4, ['stage:rung_thon', 'stage:duong_nui']), ['rung_thon', 'duong_nui', 'khao_hach', 'loi_hau_son']);
});

test('Linh Thạch: cộng theo hạng quái, thua giữ đủ, thắng được thêm, hiện trên HUD và bảng tổng kết, bỏ ván hoặc dùng Debug thì không có', async (page) => {
  const kill = (count) => page.evaluate((number) => {
    for (let i = 0; i < number; i++) engine.run.context.events.emit('enemy:killed', { championId: null, definition: { rank: 'minion' }, position: engine.player.position });
  }, count);
  const owned = () => look(page, () => engine.saves.loadSlot(0)?.stones ?? 0);
  await start(page);
  await kill(40);
  await page.waitForFunction(() => document.querySelector('.stage-stones b').textContent === '48');
  assert.equal(await owned(), 0, 'chỉ ghi lúc hết ván');
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  assert.equal(await owned(), 0, 'bỏ ván thì mất');

  await start(page);
  await kill(40);
  await lose(page);
  assert.equal(await owned(), 48);
  assert.match(await page.locator('.summary').innerText(), /\+48[\s\S]*Đang có: 48 Linh Thạch/);

  await start(page);
  await kill(40);
  const earned = await page.evaluate(() => { engine.run.finish('VICTORY'); return engine.run.summary.stones; });
  assert.deepEqual(earned, { earned: 60, total: 108 });

  await start(page);
  await kill(40);
  await page.evaluate(() => engine.bus.emit('cmd:level-up', {}));
  assert.deepEqual(await page.evaluate(() => { engine.run.finish('VICTORY'); return engine.run.summary.stones; }), { earned: 0, total: 108 });
});

test('Luyện tập: không cho gì cả, dùng được mọi kỹ năng với bộ riêng, E và R mở từ cấp 1, bộ của ải thật còn nguyên', async (page) => {
  await page.evaluate(() => { STAGES.trial.isPractice = true; engine.run.emitSave(); });
  await chooseStage(page, 'practice');
  assert.match(await page.locator('.stage-note').innerText(), /chỉ để thử/);
  await page.click('.stage-skills');
  assert.equal(await page.locator('.skill-card[data-locked]').count(), 0);
  assert.equal(await page.locator('.loadout-count').innerText(), '10/10');
  await page.locator('[data-tab="special"]').click();
  // Chiêu đang cất đi vẫn thử được ở đây.
  assert.equal(await page.locator('.skill-grid [data-action="bagua"]').count(), 1);
  await page.locator('.skill-grid [data-action="freeze"]').click();
  // Mỗi lần Esc chỉ đóng bảng trên cùng.
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog[open]').count(), 1);
  await page.click('.stage-enter');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.deepEqual(await look(page, () => [engine.upgrades.loadout, engine.upgrades.bag.length]), [['freeze', 'fireSnake'], 10]);
  await page.waitForFunction(() => document.querySelectorAll('.battle-action').length > 0 && !document.querySelector('.battle-action[data-locked]'));
  assert.equal(await page.locator('.stage-stones').count(), 0);
  await page.evaluate(() => { engine.champions.summon(); window.drive(1 / 60); });
  await win(page);
  const { data } = await saved(page, 'slot-1');
  assert.deepEqual([data.stones, data.milestones, data.records], [0, [], {}]);
  assert.deepEqual(data.loadout, ['sword', 'fireSnake']);
  assert.match(await page.locator('.summary').innerText(), /chỉ để thử/);
  await startStage(page, 'rung_thon');
  assert.deepEqual(await look(page, () => [engine.upgrades.loadout, engine.upgrades.bag.length]), [['sword', 'fireSnake'], 5]);
  assert.equal(await page.locator('.battle-action[data-locked]').count(), 2);
});

test('đột phá: ba mức hiệu ứng, biển không chặn thao tác, đóng bảng giữa chừng không phát lại, hết giờ thì gỡ sạch', async (page) => {
  const setStep = (step) => page.evaluate((value) => {
    engine.saves.transact(0, { gain: { stones: 1e5 }, apply: (draft) => { draft.cultivation = value; draft.perksSeen = ['reroll', 'startCard', 'magnet']; } });
    engine.run.emitSave();
  }, step);
  const openPanel = async () => {
    await page.keyboard.press('c');
    await page.click('.tabs [data-tab="cultivation"]');
  };
  const steps = () => look(page, () => engine.saves.loadSlot(0).cultivation);
  const EFFECTS = '.breakthrough-plate, .stone-flight i, .realm-raise, .realm-fresh, .pearl i, [data-fresh]';
  await setStep(1);
  await enterVillage(page);
  await page.waitForSelector('.village-character');
  await openPanel();
  assert.equal(await page.locator(EFFECTS).count(), 0);
  await page.locator('.character-panel').focus();
  await page.keyboard.press('Enter');
  assert.match(await page.locator('.realm-raise b').innerText(), /Tầng 1 · Hậu kì \(\+1%\)/);
  await page.keyboard.press('Enter');
  assert.match(await page.locator('.breakthrough').innerText(), /đột phá thành công[\s\S]*Tầng 2 · Sơ kì[\s\S]*\+2% /i);
  // Phím làm biển tắt sớm vẫn nâng thêm một bậc.
  await page.keyboard.press('Enter');
  assert.deepEqual([await page.locator('.breakthrough-plate').count(), await steps()], [0, 4]);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.press('c');
  await openPanel();
  assert.deepEqual([await page.locator(EFFECTS).count(), await steps()], [0, 6]);
  await page.keyboard.press('c');
  await setStep(25);
  await openPanel();
  await page.click('.cultivation .stage-enter');
  assert.match(await page.locator('.breakthrough').innerText(), /ngưng khí viên mãn[\s\S]*Tầng 9 · Hậu kì/i);
  await page.waitForFunction((selector) => !document.querySelector(selector), EFFECTS);
});

test('tu luyện: viên châu và phím C ở thôn mở bảng, trả đúng giá, bấm dồn không âm tiền, cộng vào chỉ số, trong trận thì khoá', async (page) => {
  await page.evaluate(() => { engine.saves.transact(0, { gain: { stones: 1160 } }); engine.run.emitSave(); });
  await givePearl(page);
  await enterVillage(page);
  await page.evaluate(() => engine.player.position.set(-13.2, 0, -8));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.click('.cultivation .stage-enter');
  assert.match(await page.locator('.cultivation').innerText(), /Trung kì[\s\S]*\+1%/);
  // 1160 trừ 400 còn 760: đủ một lần 650 nữa, các lần sau bị từ chối.
  const state = await page.evaluate(() => {
    for (let i = 0; i < 20; i++) engine.bus.emit('cmd:cultivate', {});
    const { stones, cultivation } = engine.saves.loadSlot(0);
    return { stones, cultivation, damage: engine.player.maxHp };
  });
  assert.deepEqual(state, { stones: 110, cultivation: 2, damage: 82 });
  await page.waitForSelector('.cultivation .stage-enter[aria-disabled="true"]');
  await page.keyboard.press('c');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.keyboard.press('c');
  await page.waitForFunction(() => /Ngưng Khí\s+\+2%/.test(document.querySelector('.character-panel')?.innerText ?? ''));
  await page.keyboard.press('Escape');
  assert.equal(await look(page, () => engine.run.isPaused), false);
  // Bảng kín màn hình: xem tầng khác không mất tiền, Enter nâng bậc kế, đỉnh núi còn khoá.
  await page.evaluate(() => { engine.saves.transact(0, { gain: { stones: 2000 } }); engine.run.emitSave(); });
  await page.keyboard.press('c');
  await page.click('.tabs [data-tab="cultivation"]');
  const steps = () => look(page, () => engine.saves.loadSlot(0).cultivation);
  assert.equal(await page.locator('.realm-route [data-layer]').count(), 10);
  await page.click('[data-layer="5"]');
  assert.match(await page.locator('.cultivation').innerText(), /Cần xong Tầng 4/);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('[data-layer="4"]').getAttribute('aria-pressed'), 'true');
  await page.click('[data-layer="10"]');
  assert.match(await page.locator('.cultivation').innerText(), /Trúc Cơ[\s\S]*Tâm ma/);
  assert.equal(await steps(), 2);
  await page.click('[data-layer="2"]');
  await page.locator('.character-panel').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('.realm-raise[data-layer-up]', { state: 'attached' });
  assert.equal(await steps(), 3);
  await page.click('.tabs [data-tab="stats"]');
  await page.click('.sheet-stat[data-stat="magnet"]');
  assert.match(await page.locator('.stage-panel').innerText(), /Tầm hút[\s\S]*Chưa có gì cộng thêm/);
  await page.keyboard.press('Escape');
  // Bậc cuối: đủ 40%, có bao nhiêu tiền cũng không lên thêm.
  assert.deepEqual(await page.evaluate(() => {
    engine.saves.transact(0, { gain: { stones: 1e6 } });
    for (let i = 0; i < 40; i++) engine.bus.emit('cmd:cultivate', {});
    return [engine.saves.loadSlot(0).cultivation, Math.round(engine.statSheet.values.damage * 1000)];
  }), [26, 1400]);
  await startStage(page, 'rung_thon');
  assert.equal(await look(page, () => engine.player.maxHp), 112);
  await page.keyboard.press('c');
  await page.evaluate(() => engine.bus.emit('cmd:cultivate', {}));
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.evaluate(() => { engine.bus.emit('cmd:menu', {}); engine.bus.emit('cmd:slot', { slot: 1 }); });
  assert.equal(await look(page, () => engine.player.maxHp), 80, 'ô lưu khác thì cảnh giới khác');
});

test('thôn: mở bảng thì nhân vật đứng yên dù còn giữ phím đi, không lọt ra cổng, Ctrl+C không đóng bảng, đóng xong đi lại được', async (page) => {
  await enterVillage(page);
  const z = () => look(page, () => engine.player.position.z);
  await page.evaluate(() => engine.player.position.set(0, 0, -26));
  await page.keyboard.down('w');
  await page.waitForFunction(() => engine.player.position.z < -26.3);
  await page.keyboard.press('c');
  await page.waitForSelector('.character-panel');
  // Dừng êm nên còn trôi thêm một chút.
  const stopped = await z();
  await page.waitForTimeout(1500);
  assert.ok(Math.abs(await z() - stopped) < 0.5, `đi tiếp từ ${stopped} tới ${await z()}`);
  assert.deepEqual([await look(page, () => engine.run.phase), await page.locator('.dialogue').count()], ['VILLAGE', 0]);
  await page.keyboard.up('w');
  await page.keyboard.press('Control+c');
  assert.equal(await page.locator('dialog[open]').count(), 1);
  await page.keyboard.press('c');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await page.keyboard.down('s');
  await page.waitForFunction((from) => engine.player.position.z > from + 0.5, stopped);
  await page.keyboard.up('s');
});

test('về thôn: có nút sau mọi ván, lần đầu thì chiếu phim trước, truyền tống trận mở bảng Chọn Ải và vào được ải', async (page) => {
  await startStage(page, 'rung_thon');
  await lose(page);
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Về thôn' }).click();
  await page.waitForSelector('.prologue');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  await page.waitForSelector('.prologue', { state: 'detached' });
  await page.evaluate(() => engine.player.position.set(0, 0, 0));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.waitForSelector('.stage-body[data-world]');
  await page.keyboard.press('Enter');
  await page.click('.stage-enter');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'rung_thon');
  assert.equal(await page.locator('dialog[open]').count(), 0);
});

test('mở map: ô lưu cũ đã thắng Hậu sơn thì không bị khoá lại', async (page) => {
  await page.evaluate((key) => window.writeLegacy(key, JSON.stringify({
    version: 3, data: { preset: 'phamNhan', stage: 'rung_thon', skills: null, story: ['prologue'], playedAt: 5, records: {}, milestones: ['stage:rung_thon', 'stage:stage_1'] },
  })), `${PREFIX}slot-1`);
  await page.reload();
  await openGame(page);
  await chooseStage(page, 'chapter_1');
  // Chỉ ải mới chen vào giữa là còn khoá; Hậu sơn và Cổ Đàm từng mở thì vẫn mở.
  assert.deepEqual(await page.locator('.stage-node[data-state="locked"]').evaluateAll((nodes) => nodes.map(({ dataset }) => dataset.stage)), ['khao_hach', 'ngoai_mon', 'loi_hau_son']);
});

test('chọn ải: toàn cảnh đủ sáu vùng, chương chưa có ải thì khoá, ải có hình và mô tả của mọi quái, lời chú hiện khi trỏ vào, đi được bằng phím', async (page) => {
  await openStages(page);
  assert.equal(await page.locator('.world-region').count(), 6);
  assert.equal(await page.locator('.world-region[data-empty]').count(), 3);
  await page.waitForSelector('.stage-panel img');
  const foes = await page.locator('.foe-list li').evaluateAll((items) => items.map((item) => [item.dataset.kind, item.firstChild.getAttribute('aria-label').split('.')[0], item.querySelector('img').naturalWidth > 0]));
  assert.deepEqual(foes, [
    ['minion', 'Âm Hồn, Quái thường', true], ['minion', 'Yêu Lang, Quái thường', true], ['minion', 'Độc Chu, Quái thường', true],
    ['champion', 'Độc Chu Vương, Tinh anh', true], ['boss', 'Yêu Lang Vương, Boss', true],
  ]);
  assert.equal(await page.locator('.foe-tier').count(), 2);
  assert.match(await page.locator('.stage-skills').innerText(), /4\/4/);
  assert.equal(await page.locator('.stage-next').count(), 0); // Ải nên đánh tiếp đang được xem.
  // Trỏ vào con nào thì hình lớn đổi sang con đó.
  assert.match(await page.locator('.stage-hero').innerText(), /Yêu Lang Vương/);
  await page.focus('.foe-list li:nth-child(3) button');
  assert.match(await page.locator('.stage-hero').innerText(), /Độc Chu[\s\S]*phun độc/);
  const isHinted = (selector) => page.waitForFunction((css) => getComputedStyle(document.querySelector(css)).opacity === '1', `${selector} > .hint`);
  await page.focus('.reward-chips li:nth-child(1)');
  await page.keyboard.press('Tab');
  await isHinted('.reward-chips li:nth-child(2)');
  await page.click('[data-stage="stage_1"]');
  assert.equal(await page.locator('.foe-list li').count(), 7);
  assert.equal(await page.locator('[data-stage="rung_thon"] .stage-next').count(), 1);
  assert.equal(await look(page, () => window.trialBoss), 'thanh_moc_giao_long');
  await page.click('[data-region="chapter_3"]');
  assert.deepEqual([await page.locator('.stage-enter').count(), await page.locator('.stage-node').count()], [0, 0]);
  await page.click('[data-region="chapter_2"]');
  assert.equal(await page.locator('.stage-node').count(), 8);
  // Dùng được bằng bàn phím: Esc lui ra toàn cảnh, mũi tên chọn chương và ải, Enter để vào.
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.stage-panel').count(), 0);
  await page.keyboard.press('ArrowRight'); // Lần bấm đầu đứng ở chương vừa xem.
  assert.equal(await look(page, () => document.activeElement.dataset.region), 'chapter_2');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-stage="rung_thon"][aria-pressed="true"]');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('[data-stage="duong_nui"]').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-stage="trial"]');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'trial');
});

test('mở game: ảnh nhân vật hỏng thì báo, chơi tiếp được, menu không lóe lên trước', async (page) => {
  await page.route('**/characters/**/*.png', (route) => route.fulfill({ body: 'broken' }));
  await openGame(page);
  await page.waitForSelector('.loading-actions');
  await page.unroute('**/characters/**/*.png');
  await page.click('.loading-actions .primary');
  await page.waitForSelector('.loading-screen', { state: 'detached' });
  await page.waitForFunction(() => engine.player.rig.sheet.data);
  await pressStart(page);
});

/** Gọi boss và đợi tới cảnh xuất hiện, với một con quái đứng sát người chơi. */
const summonBoss = async (page) => {
  await start(page);
  await page.evaluate(() => {
    engine.spawner.startBossPhase();
    engine.boss.warningTime = 0.3;
    engine.enemies.acquire().spawn('am_hon', engine.player.position.x + 0.8, engine.player.position.z, { hp: 1e6, damage: 1, speed: 1 });
  });
  await page.waitForSelector('.boss-intro');
};

test('cảnh boss: khoảng hai giây, camera tới boss, trận đứng yên, không mất máu, rồi trả điều khiển', async (page) => {
  // Ghi từ trong trang theo từng frame, để máy bận cũng không làm lệch lúc đo.
  await page.evaluate(() => {
    const seen = window.seen = { states: new Set(), closest: Infinity, from: 0, to: 0 };
    const watch = () => {
      const { intro, player, difficulty, view, boss } = engine;
      if (intro.isPlaying) {
        seen.states.add([player.currentHp, difficulty.time, player.position.x].join());
        seen.closest = Math.min(seen.closest, view.focus.distanceTo(boss.current.position));
        seen.hasMiasma ||= engine.vfx.miasma.bursts.some(({ group }) => group.visible);
        if (!seen.from && document.querySelector('.boss-intro')) {
          seen.from = performance.now();
          seen.text = document.querySelector('.boss-intro').innerText;
          // Bấm ngay lúc đầu không được tính là bỏ qua.
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', key: 'd', bubbles: true }));
        }
      } else if (seen.from) {
        seen.to = performance.now();
        seen.x = player.position.x;
        return;
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await summonBoss(page);
  await page.waitForFunction(() => window.seen.to > 0);
  const seen = await page.evaluate(() => ({ ...window.seen, states: [...window.seen.states] }));
  assert.match(seen.text, /Kẻ phá phong ấn Cửu U[\s\S]*Cửu U Yêu Vương/);
  assert.equal(seen.states.length, 1, `máu, giờ hoặc chỗ đứng đã đổi: ${seen.states.join(' | ')}`);
  assert.ok(seen.closest < 0.5, 'camera chưa tới boss');
  assert.ok(seen.hasMiasma, 'không thấy trận triệu hồi');
  const seconds = (seen.to - seen.from) / 1000;
  assert.ok(seconds > 1.6 && seconds < 3.5, `cảnh dài ${seconds} giây`);
  // Hết cảnh thì phím lại điều khiển được nhân vật.
  await page.keyboard.down('d');
  await page.waitForFunction((x) => engine.player.position.x > x + 0.3, seen.x);
  assert.equal(await page.locator('.boss-intro').count(), 0);
});

test('cảnh boss: bấm phím để bỏ qua, tạm dừng được, chơi lại giữa chừng thì mất hẳn', async (page) => {
  await summonBoss(page);
  await page.waitForTimeout(600);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-card');
  const time = await look(page, () => engine.intro.time);
  await page.waitForTimeout(400);
  assert.equal(await look(page, () => engine.intro.time), time);
  await page.keyboard.press('Escape');
  await page.keyboard.press('j');
  await page.waitForSelector('.boss-intro', { state: 'detached' });
  assert.ok(await look(page, () => engine.boss.current.isAlive));
  await page.evaluate(() => { engine.run.start(); engine.spawner.startBossPhase(); engine.boss.warningTime = 0.1; });
  await page.waitForSelector('.boss-intro');
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForSelector('.boss-intro', { state: 'detached' });
  assert.equal(await look(page, () => engine.intro.isPlaying), false);
});

test('Độc Chu: đứng xa bắn một viên có báo trước, không cản boss, bản tinh anh bắn năm viên', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await look(page, () => {
    const { enemies, player, bullets, champions, spawner } = engine;
    cancelAnimationFrame(engine.frame);
    player.isImmortal = true;
    engine.skills.update = () => {}; // Kỹ năng tự đánh có thể ngắt đòn hoặc giết con nhện.
    spawner.breather = Infinity;
    const run = (seconds, each) => { for (let i = 0; i < seconds * 60; i++) { engine.simulate(1 / 60); each?.(); } };
    const clear = () => { for (const enemy of enemies.active) enemy.position.set(500, 0, 500); };
    clear();
    const spider = enemies.acquire();
    spider.spawn('doc_chu', 11, 0, { hp: 50, damage: 1, speed: 1 });
    const watch = (enemy, seconds) => {
      const seen = { closest: Infinity, bullets: 0, warned: 0, isThreatening: false, hits: 0 };
      const receive = player.receiveHit;
      player.receiveHit = function (hit) { const result = receive.call(this, hit); if (result === 'HIT') seen.hits++; return result; };
      run(seconds, () => {
        if (enemy.isInside) seen.closest = Math.min(seen.closest, Math.hypot(enemy.position.x - player.position.x, enemy.position.z - player.position.z));
        seen.bullets = Math.max(seen.bullets, bullets.bullets.active.length);
        seen.warned = Math.max(seen.warned, engine.enemyAttacks.slots.find((slot) => slot.enemy === enemy)?.warnings.length ?? 0);
        seen.isThreatening ||= bullets.isThreatening;
      });
      delete player.receiveHit;
      return seen;
    };
    const small = watch(spider, 12);
    spider.position.set(500, 0, 500);
    bullets.reset();
    champions.waiting.push('chu_vuong');
    run(0.1);
    const king = enemies.active.find((enemy) => enemy.championId === 'chu_vuong');
    king.position.set(11, 0, 0); // Chỗ ra là ngẫu nhiên, đi từ xa vào thì không kịp ra đòn thứ hai.
    const big = watch(king, 12);
    return { small, big };
  });
  assert.ok(result.small.closest > 5 && result.small.closest < 7, JSON.stringify(result));
  assert.deepEqual([result.small.bullets, result.small.warned, result.small.isThreatening], [1, 1, false], JSON.stringify(result));
  assert.ok(result.small.hits > 0, JSON.stringify(result));
  // Viên lẻ của đòn trước có thể còn đang bay.
  assert.ok(result.big.warned === 5 && result.big.bullets >= 5, JSON.stringify(result));
});

test('kho kỹ năng: ván dùng Debug không mở, ô lưu cũ giữ đủ kỹ năng và kỷ lục', async (page) => {
  await start(page);
  await page.evaluate(() => {
    engine.bus.emit('cmd:champion', {});
    window.drive(1 / 60);
    const king = engine.enemies.active.find((enemy) => enemy.championId);
    engine.combat.hurt(king, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 'slash');
    window.drive(1 / 60);
  });
  assert.deepEqual((await saved(page, 'slot-1')).data.milestones, []);
  await page.evaluate((key) => window.writeLegacy(key, JSON.stringify({ version: 1, data: {
    preset: 'phamNhan', stage: 'trial', loadout: ['freeze', 'rain'], playedAt: 5,
    records: { trial: { phamNhan: { wins: 1, fastestWin: 100, longestRun: 100, mostKills: 9 } } },
  } })), `${PREFIX}slot-1`);
  await page.reload();
  await openGame(page);
  const old = await look(page, () => ({ slot: engine.saves.loadSlot(0), loadout: [...engine.upgrades.loadout], bag: engine.upgrades.bag.length }));
  assert.deepEqual([old.loadout, old.bag, old.slot.milestones.length, old.slot.records.trial.phamNhan.wins], [['fireSnake', 'rain'], 5, 6, 1]);
  await openLoadout(page);
  // Chỉ Thiên Lôi Phù còn khoá, vì ô này chưa hạ Thanh Mộc Giao Long.
  assert.equal(await page.locator('.skill-card[data-locked]').count(), 1);
});

test('bộ kỹ năng thường: đầy thì phải bỏ bớt, bỏ được Ngự Kiếm Thuật, thẻ chỉ bốc trong bộ, tải lại vẫn nhớ', async (page) => {
  await openCollection(page);
  const bag = () => look(page, () => [...engine.upgrades.bag]);
  const card = (id) => page.locator(`.skill-grid [data-skill="${id}"]`);
  await openLoadout(page);
  // Bộ đã đầy thì số đếm rung.
  assert.equal(await page.locator('.loadout-count[data-refused]').count(), 0);
  await card('hoa_cau').click();
  assert.equal(await page.locator('.loadout-count[data-refused]').count(), 1);
  assert.deepEqual(await bag(), ['ngu_kiem', 'kiem_tran', 'thanh_lien', 'thien_loi', 'phong_luan', 'tich_diet_chi']);
  for (const id of ['ngu_kiem', 'kiem_tran', 'thanh_lien', 'thien_loi', 'phong_luan']) await card(id).click();
  // Kỹ năng cuối cùng không gỡ được.
  await card('tich_diet_chi').click();
  assert.deepEqual(await bag(), ['tich_diet_chi']);
  assert.equal(await page.locator('.loadout-remove').count(), 0);
  assert.equal(await page.locator('.skill-equip').innerText(), 'Cần ít nhất một kỹ năng');
  await card('hoa_cau').click();
  await card('luyen_hon').click();
  await card('thanh_lien').click();
  const chosen = ['tich_diet_chi', 'hoa_cau', 'luyen_hon', 'thanh_lien'];
  assert.deepEqual(await bag(), chosen);
  await page.keyboard.press('Escape');
  await start(page);
  const offered = await page.evaluate(() => {
    const ids = new Set();
    for (let i = 0; i < 300; i++) {
      engine.upgrades.pending = 1;
      for (const { kind, id } of engine.upgrades.roll()) if (kind === 'skill') ids.add(id);
    }
    engine.upgrades.pending = 0;
    return [...ids].sort();
  });
  assert.deepEqual(offered, [...chosen].sort());
  // Giữa ván thì không đổi bộ được.
  await page.evaluate(() => engine.bus.emit('cmd:skills', { skills: ['kiem_tran'] }));
  assert.deepEqual(await bag(), chosen);
  await page.reload();
  await openGame(page);
  assert.deepEqual(await bag(), chosen);
});

test('đủ bốn kỹ năng: thiếu thì không vào ải từ bảng Chọn Ải, lệnh, cổng thôn hay Luyện tập; đủ thì vào', async (page) => {
  const phase = () => look(page, () => engine.run.phase);
  // Đọc lại ô lưu trước rồi mới đổi bộ, vì `openSlot` lấy lại bộ đã lưu.
  await showStages(page);
  await page.evaluate(() => engine.bus.emit('cmd:skills', { skills: ['ngu_kiem', 'kiem_tran', 'thanh_lien'] }));
  await openStages(page);
  assert.equal(await page.locator('.stage-enter').innerText(), 'Chọn kỹ năng 3/4');
  await page.click('.stage-enter');
  assert.match(await page.locator('.loadout-need').innerText(), /3\/4/);
  assert.equal(await phase(), 'MENU');
  // Engine cũng chặn lệnh gửi thẳng.
  await page.evaluate(() => engine.bus.emit('cmd:start', { stage: 'rung_thon' }));
  await page.waitForTimeout(300);
  assert.equal(await phase(), 'MENU');
  await page.locator('.skill-grid [data-skill="phong_luan"]').click();
  assert.equal(await page.locator('.loadout-need').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.stage-enter').innerText(), 'Vào Ải');
  await page.keyboard.press('Escape');
  // Bộ của ải Luyện tập cũng phải đủ.
  await page.evaluate(() => {
    STAGES.trial.isPractice = true;
    engine.bus.emit('cmd:skills', { skills: ['ngu_kiem'], isPractice: true });
    engine.bus.emit('cmd:start', { stage: 'trial' });
  });
  await page.waitForTimeout(300);
  assert.equal(await phase(), 'MENU');
  // Ra cổng thôn: bảng chọn tự mở, đóng lại khi vẫn đứng ở cổng thì không mở lại.
  await page.evaluate(() => engine.bus.emit('cmd:skills', { skills: ['ngu_kiem', 'kiem_tran'] }));
  await enterVillage(page);
  await page.waitForSelector('.village-character'); // HUD của thôn đã dựng thì mới có người nghe `skills:short`.
  await page.evaluate(() => {
    engine.story.flags.add('father_intro');
    window.toGate = () => engine.player.position.set(0, 0, -31.5);
    window.toGate();
  });
  await page.waitForSelector('.loadout-need');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.loadout-need').count(), 0);
  assert.equal(await phase(), 'VILLAGE');
});

test('vào trận tay không: chưa có kỹ năng thường nào, bảng thẻ đầu chỉ ra kỹ năng trong bộ, thẻ sau bốc lẫn, chơi lại thì về tay không', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { upgrades, bus } = engine;
    const owned = () => Object.values(upgrades.skillLevels).filter((level) => level > 0).length;
    const kinds = (level) => {
      upgrades.currentLevel = level;
      const found = new Set();
      for (let i = 0; i < 300; i++) {
        upgrades.pending = 1;
        for (const { kind, id } of upgrades.roll()) found.add(kind === 'skill' && !upgrades.bag.includes(id) ? 'outside' : kind);
      }
      return [...found].sort();
    };
    const first = { owned: owned(), cards: kinds(2), late: kinds(8), offered: upgrades.roll().length };
    upgrades.choose(0);
    const second = { owned: owned(), cards: kinds(2) };
    upgrades.pending = 0;
    bus.emit('cmd:restart', {});
    return { first, second, again: owned() };
  });
  assert.deepEqual(run, {
    first: { owned: 0, cards: ['skill'], late: ['skill'], offered: 3 },
    second: { owned: 1, cards: ['passive', 'skill'] }, again: 0,
  });
});

test('bảng bộ kỹ năng: rê chuột chỉ xem thử, nút gỡ, Đặt lại, Tự điền và nút trong khung chi tiết', async (page) => {
  await openCollection(page);
  const bag = () => look(page, () => [...engine.upgrades.bag]);
  const title = () => page.locator('.skill-inspector h2').innerText();
  await openLoadout(page);
  assert.equal(await title(), 'Ngự Kiếm Thuật');
  await page.locator('.skill-grid [data-skill="hoa_cau"]').hover();
  assert.equal(await title(), 'Hoả Cầu Thuật');
  await page.locator('.dialog h1').last().hover(); // Bảng bộ kỹ năng nằm trên bảng Chọn Ải.
  assert.equal(await title(), 'Ngự Kiếm Thuật');
  assert.equal((await bag()).length, 6);

  assert.equal(await page.locator('.loadout-remove').count(), 6);
  await page.locator('.loadout-tile', { has: page.locator('[aria-label="Thiên Lôi Phù"]') }).hover();
  await page.locator('[aria-label="Gỡ bỏ Thiên Lôi Phù"]').click();
  assert.equal((await bag()).includes('thien_loi'), false);
  await page.getByRole('button', { name: 'Đặt lại' }).click();
  assert.deepEqual(await bag(), ['ngu_kiem']);
  await page.getByRole('button', { name: 'Tự điền' }).click();
  assert.equal((await bag()).length, 6);

  // Bấm hình trên thanh là chọn để xem, nút trong khung mới gỡ.
  await page.locator('.loadout-tile [aria-label="Hộ Thân Kiếm Trận"]').click();
  assert.equal((await bag()).length, 6);
  await page.locator('.skill-equip').click();
  assert.equal((await bag()).includes('kiem_tran'), false);
  await page.locator('.skill-equip').click();
  assert.equal((await bag()).includes('kiem_tran'), true);

  await page.locator('.loadout-tiles').first().locator('button').nth(1).click();
  assert.equal(await page.locator('.loadout-tile[data-focused] kbd').innerText(), 'R');
  assert.equal(await page.locator('.skill-equip').getAttribute('aria-disabled'), 'true');
});

test('Định Thân Thuật: giữ quái 3 giây và boss 1,5 giây, hết giờ mất đúng phần máu, boss đang tung tuyệt kỹ thì không giữ được', async (page) => {
  await startWith(page, ['freeze', 'rain']);
  const run = await page.evaluate(() => {
    const { player, enemies, spawner, input } = engine;
    engine.skills.update = () => {};
    engine.spawner.startBossPhase();
    player.invulnerable = 1e6;
    window.drive(6);
    const boss = engine.boss.current;
    spawner.burst(12);
    const minion = enemies.active.find((enemy) => enemy.definition.rank === 'minion');
    const place = () => {
      player.position.set(0, 0, 0);
      minion.position.set(3, 0, 0);
      boss.position.set(-4, 0, 0);
      minion.dropTime = 0;
    };
    // Đủ máu để biết chắc mất bao nhiêu.
    minion.fullHp = minion.hp = 100;
    const bossHp = boss.currentHp;
    player.refreshSpecials();
    place();
    input.press('freeze');
    const held = { minion: 0, boss: 0 };
    let drift = 0, from = null;
    for (let i = 0; i < 360; i++) {
      player.invulnerable = 1e6;
      if (!minion.isFrozen && held.minion === 0) place();
      window.drive(1 / 60);
      if (minion.isFrozen) {
        held.minion += 1 / 60;
        from ??= minion.position.clone();
        drift = Math.max(drift, minion.position.distanceTo(from));
      }
      if (boss.isFrozen) held.boss += 1 / 60;
    }
    const lost = { minion: 100 - minion.currentHp, boss: (bossHp - boss.currentHp) / bossHp };
    Object.defineProperty(boss, 'isFrenzied', { get: () => true, configurable: true });
    const isRefused = !boss.freeze(1);
    delete boss.isFrenzied;
    return { held, lost, drift, isRefused, left: engine.freezeSpell.count, credited: engine.combat.ledger.report(1).some(({ source }) => source === 'freeze') };
  });
  assert.ok(Math.abs(run.held.minion - 3) < 0.05, `quái đứng yên ${run.held.minion}`);
  assert.ok(Math.abs(run.held.boss - 1.5) < 0.05, `boss đứng yên ${run.held.boss}`);
  assert.ok(Math.abs(run.lost.minion - 30) < 0.01, `quái mất ${run.lost.minion}`);
  assert.ok(Math.abs(run.lost.boss - 0.2) < 0.005, `boss mất ${run.lost.boss}`);
  assert.ok(run.drift < 0.01, `quái xê dịch ${run.drift}`);
  assert.deepEqual([run.isRefused, run.left, run.credited], [true, 0, true]);
});

test('Định Thân Thuật: vòng khí từ góc sân tới được góc đối diện, mỗi con bị giữ một lần, theo sân đã thu nhỏ', async (page) => {
  await startWith(page, ['freeze', 'rain']);
  const run = await page.evaluate(() => {
    const { player, enemies, spawner, freezeSpell, arena } = engine;
    engine.skills.update = () => {};
    const half = arena.halfSize - 1;
    spawner.burst(3);
    const far = enemies.active[0];
    far.fullHp = far.hp = 100;
    far.dropTime = 0;
    player.position.set(-half, 0, -half);
    far.position.set(half, 0, half);
    freezeSpell.cast();
    let held = 0, times = 0;
    for (let i = 0; i < 330; i++) {
      player.invulnerable = 1e6;
      const before = far.isFrozen;
      window.drive(1 / 60);
      if (far.isFrozen && !before) times++;
      if (far.isFrozen) held += 1 / 60;
    }
    const wide = freezeSpell.range;
    arena.confine(8);
    player.position.set(0, 0, 0);
    freezeSpell.cast();
    const narrow = freezeSpell.range;
    arena.confine();
    return { held, times, hp: far.currentHp, wide: wide >= 2 * half * Math.SQRT2, narrow };
  });
  assert.ok(Math.abs(run.held - 3) < 0.05, `đứng yên ${run.held}`);
  assert.deepEqual([run.times, Math.round(run.hp), run.wide, Math.round(run.narrow * 100)], [1, 70, true, Math.round(8 * Math.SQRT2 * 100)]);
});

/** Đặt quái đứng yên ở `spots`, cho riêng một kỹ năng ra đòn một lần, trả về máu mỗi con đã mất. */
const strikeOnce = (page, id, level, spots) => page.evaluate(([id, level, spots]) => {
  const { player, enemies, spawner, skills, upgrades } = engine;
  for (const key of Object.keys(upgrades.skillLevels)) upgrades.skillLevels[key] = 0;
  skills.reset();
  if (enemies.active.length < spots.length) spawner.burst(spots.length);
  player.position.set(0, 0, 0);
  player.invulnerable = 1e6;
  enemies.active.forEach((enemy, i) => {
    const [x, z] = spots[i] ?? [15, 15];
    // Luôn là con nhỏ: Thạch Ma to nên đứng một chỗ mà trúng hai vùng nổ.
    enemy.spawn('am_hon', x, z, { hp: 1, damage: 1, speed: 1 });
    // Không hệ, để số đo là sát thương gốc của kỹ năng.
    enemy.definition = { ...enemy.definition, elements: [] };
    enemy.dropTime = 0;
    enemy.fullHp = enemy.hp = 1000;
    enemy.position.set(x, 0, z);
    enemy.freeze(30);
  });
  const targets = enemies.active.slice(0, spots.length);
  // Một khung hình cho lưới biết chỗ đứng mới của quái.
  window.drive(1 / 60);
  upgrades.skillLevels[id] = level;
  window.drive(1 / 60);
  // Đòn vừa ra thì khoá hồi chiêu, để không có lần thứ hai.
  const behavior = skills.behaviors[id];
  const hasFired = behavior.cooldownRatio > 0;
  behavior.timer = 1e6;
  const first = targets.map((enemy) => 1000 - enemy.currentHp);
  window.drive(1.6);
  return { hasFired, first, lost: targets.map((enemy) => 1000 - enemy.currentHp) };
}, [id, level, spots]);

test('Huyễn Âm Chỉ: xuyên cả hàng ngay lúc bắn, tối thượng quét rộng, mỗi con trúng một lần', async (page) => {
  await start(page);
  const line = await strikeOnce(page, 'tich_diet_chi', 1, [[2, 0], [5, 0], [8, 0], [5, 2], [-4, 0]]);
  assert.deepEqual(line, { hasFired: true, first: [18, 18, 18, 0, 0], lost: [18, 18, 18, 0, 0] });
  // Ba tia chồng nhau ở sát người vẫn chỉ tính một lần.
  const fan = await strikeOnce(page, 'tich_diet_chi', 5, [[0.8, 0], [6 * Math.cos(0.45), 6 * Math.sin(0.45)], [6 * Math.cos(0.45), -6 * Math.sin(0.45)]]);
  assert.deepEqual(fan.lost, [40, 40, 40]);
  const at = (angle, distance) => [Math.cos(angle) * distance, Math.sin(angle) * distance];
  const river = await strikeOnce(page, 'tich_diet_chi', 6, [at(0, 2), at(1, 6), at(-1, 6), at(2.4, 6)]);
  assert.deepEqual(river.lost, [63, 63, 63, 0]);
  assert.equal(river.first[1], 0, 'sông phải quét tới nơi mới trúng');
});

test('Địa Liệt: gai trồi lần lượt từ gần ra xa, tối thượng nứt sáu hướng và đá rơi ở cuối, chơi lại thì hết', async (page) => {
  await start(page);
  const single = await strikeOnce(page, 'dia_liet', 1, [[1.5, 0], [6, 0], [-4, 0]]);
  assert.deepEqual([single.hasFired, single.first[1], single.lost], [true, 0, [21, 21, 0]]);
  const at = (index, distance) => [Math.cos(index * Math.PI / 3) * distance, Math.sin(index * Math.PI / 3) * distance];
  const peak = await strikeOnce(page, 'dia_liet', 6, [at(0, 3), at(1, 4), at(2, 4), at(3, 4), at(4, 4), at(5, 4), at(3, 7.2)]);
  // Con ở cuối vết nứt trúng gai rồi trúng thêm đá tảng.
  assert.deepEqual(peak.lost, [50, 50, 50, 50, 50, 50, 100]);
  const left = await page.evaluate(() => {
    const behavior = engine.skills.behaviors.dia_liet;
    behavior.timer = 0;
    window.drive(0.2);
    const running = behavior.cracks.active.length;
    engine.bus.emit('cmd:restart', {});
    return { running, after: behavior.cracks.active.length, spikes: behavior.art.spikes.count };
  });
  assert.deepEqual(left, { running: 6, after: 0, spikes: 0 });
});

test('Hoả Cầu Thuật: rơi vào chỗ đông rồi đốt tiếp, tối thượng rải tám quả ra nhiều chỗ, chơi lại thì hết', async (page) => {
  await start(page);
  const single = await strikeOnce(page, 'hoa_cau', 1, [[4, 0], [4.4, 0.3], [-5, 0]]);
  assert.deepEqual([single.hasFired, single.first], [true, [0, 0, 0]]);
  // Nổ 20, rồi hai lần đốt 5 trong khoảng thời gian còn lại.
  assert.deepEqual(single.lost, [30, 30, 0]);
  const rain = await strikeOnce(page, 'hoa_cau', 6, [[3, 0], [-4, 0], [0, 4], [0, -5]]);
  assert.ok(rain.lost.every((lost) => lost >= 43), `mỗi chỗ phải có một quả: ${rain.lost}`);
  const left = await page.evaluate(() => {
    const behavior = engine.skills.behaviors.hoa_cau;
    behavior.reset();
    window.drive(0.1);
    const running = behavior.meteors.active.length;
    engine.bus.emit('cmd:restart', {});
    return { running, after: behavior.meteors.active.length, fires: behavior.art.ground.mesh.count };
  });
  assert.deepEqual(left, { running: 8, after: 0, fires: 0 });
});

test('Phá Diệt Cấm: khắc xong mới nổ, tối thượng nổ lan sang ấn ở gần, không có quái thì ấn nằm chờ', async (page) => {
  await start(page);
  // Ấn đầu tiên của ván luôn nằm cách người 1,6 về bên phải.
  const single = await strikeOnce(page, 'pha_diet_cam', 1, [[1.6, 0], [6, 6]]);
  assert.deepEqual(single, { hasFired: true, first: [0, 0], lost: [28, 0] });
  // Con thứ hai đứng ở mép ấn thứ tư, chưa đủ gần để tự kích: nó chỉ trúng nhờ ấn đầu nổ lan sang. Ấn của con thứ ba ở quá xa để lan tới.
  const rim = (index, extra) => {
    const distance = 1.6 + 2.6 * ((index * 0.618) % 1) + extra;
    return [Math.cos(index * 2.39996) * distance, Math.sin(index * 2.39996) * distance];
  };
  const chain = await strikeOnce(page, 'pha_diet_cam', 6, [[1.6, 0], rim(3, 1.9), rim(1, 1.9)]);
  assert.deepEqual(chain.lost, [65, 65, 0]);
  assert.equal(await page.evaluate(() => engine.skills.behaviors.pha_diet_cam.seals.active.length), 1);
});

test('Phá Diệt Cấm: đứng sát góc sân thì ấn vẫn nằm trong sân, rào của boss khép lại thì ấn ngoài rào bị bỏ', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    const { player, arena, skills } = engine;
    const behavior = skills.behaviors.pha_diet_cam;
    cancelAnimationFrame(engine.frame);
    const reach = () => Math.max(...behavior.seals.active.map(({ x, z }) => Math.max(Math.abs(x), Math.abs(z))));
    const fill = (half) => {
      behavior.reset();
      player.position.set(half - 0.4, 0, half - 0.4);
      while (behavior.seals.active.length < behavior.skill.limit) behavior.place(5);
      return reach();
    };
    const half = arena.halfSize;
    const wide = fill(half);
    arena.confine(11);
    for (const seal of [...behavior.seals.active]) if (behavior.advance(seal, 0)) behavior.seals.release(seal);
    const left = behavior.seals.active.length > 0 ? reach() : 0;
    const narrow = fill(11);
    arena.confine();
    return { half, wide, left, narrow };
  });
  assert.ok(run.wide <= run.half, `ấn ở ${run.wide}, mép sân ${run.half}`);
  assert.ok(run.left <= 11 && run.narrow <= 11, JSON.stringify(run));
});

test('lực đẩy: đòn nhẹ trúng sau không xoá lực đẩy của đòn mạnh, đòn mạnh thì thay được đòn nhẹ', async (page) => {
  await start(page);
  const run = await page.evaluate(() => {
    engine.spawner.burst(1);
    const [enemy] = engine.enemies.active;
    cancelAnimationFrame(engine.frame);
    const push = (...hits) => {
      enemy.spawn('am_hon', 0, 0, { hp: 1000, damage: 1, speed: 1 });
      for (const [directionX, knockback] of hits) enemy.receiveHit({ damage: 1, directionX, directionZ: 0, knockback });
      return enemy.knockback.x;
    };
    return { strong: push([1, 8]), burnAfter: push([1, 8], [1, 0]), weakAfter: push([1, 8], [-1, 2]), strongAfter: push([1, 2], [-1, 8]) };
  });
  assert.ok(run.strong > 0);
  assert.deepEqual([run.burnAfter, run.weakAfter, run.strongAfter], [run.strong, run.strong, -run.strong]);
});

test('Luyện Hồn: hồn tự rẽ theo quái, tối thượng trói con chạm phải rồi nổ, tinh anh không bị khựng', async (page) => {
  await start(page);
  const single = await strikeOnce(page, 'luyen_hon', 1, [[3, 0], [3, 3], [-8, 0]]);
  assert.deepEqual([single.hasFired, single.lost], [true, [13, 13, 0]]);
  const run = await page.evaluate(() => {
    const { player, enemies, skills, upgrades } = engine;
    const behavior = skills.behaviors.luyen_hon;
    /** Thả hồn vào một con đứng một mình, trả về lúc bị trói và máu đã mất. */
    const bind = (rank) => {
      skills.reset();
      const target = enemies.active[0];
      const { definition } = target;
      if (rank) target.definition = { ...definition, rank };
      // Chỉ đo cú trói và cú nổ, không lẫn nhịp độc.
      target.afflictions.clear();
      target.afflictions.apply = () => 0;
      enemies.active.forEach((enemy, i) => {
        enemy.position.set(i === 0 ? 3 : 15, 0, i === 0 ? 0 : 15);
        enemy.frozenTime = enemy.stunTime = 0;
        enemy.fullHp = enemy.hp = 1000;
      });
      player.invulnerable = 1e6;
      upgrades.skillLevels.luyen_hon = 6;
      for (let i = 0; i < 120 && behavior.binds.active.length === 0; i++) {
        window.drive(1 / 60);
        if (behavior.cooldownRatio > 0) behavior.timer = 1e6;
      }
      const result = { binds: behavior.binds.active.length, isStunned: target.stunTime > 0.5, before: 1000 - target.currentHp };
      window.drive(0.75);
      result.after = 1000 - target.currentHp;
      target.definition = definition;
      delete target.afflictions.apply;
      return result;
    };
    return { minion: bind(), champion: bind('champion') };
  });
  assert.deepEqual(run.minion, { binds: 1, isStunned: true, before: 0, after: 50 });
  assert.deepEqual(run.champion, { binds: 1, isStunned: false, before: 0, after: 50 });
});

test('Hoán Vũ: mưa 10 giây, nhân vật nhanh hơn, quái chậm lại và đau hơn, tạnh rồi mới hồi chiêu, chơi lại thì hết mưa', async (page) => {
  await startWith(page, ['rain', 'freeze']);
  const run = await page.evaluate(() => {
    const { player, rain, horde, statSheet, input, combat, enemies, spawner } = engine;
    engine.skills.update = () => {};
    const sun = engine.view.sun.intensity;
    const state = () => [statSheet.values.moveSpeed, horde.pace.minion, horde.pace.boss, horde.damageTaken];
    const before = state();
    player.invulnerable = 1e6;
    input.press('rain');
    while (!rain.isRaining) window.drive(1 / 60);
    const cooldown = player.cooldownOf('rain');
    let seconds = 0;
    window.drive(1);
    seconds += 1;
    const during = state();
    const isDark = engine.view.sun.intensity < sun;
    spawner.burst(5);
    const enemy = enemies.active[0];
    enemy.fullHp = enemy.hp = 100;
    const hit = { damage: 10, knockback: 0, directionX: 1, directionZ: 0 };
    combat.hurt(enemy, hit, 0xffffff, 'slash');
    const wet = 100 - enemy.currentHp;
    combat.hurt(enemy, { ...hit, isFixed: true }, 0xffffff, 'freeze');
    const fixed = 100 - wet - enemy.currentHp;
    while (rain.isRaining && seconds < 20) { player.invulnerable = 1e6; window.drive(1 / 60); seconds += 1 / 60; }
    const rest = player.cooldownOf('rain');
    window.drive(1);
    const after = state();
    const isBright = engine.view.sun.intensity === sun;
    player.refreshSpecials();
    input.press('rain');
    window.drive(1.5);
    const isRaining = rain.isRaining;
    engine.bus.emit('cmd:start', { stage: 'trial' });
    return { before, during, after, isDark, isBright, wet, fixed, seconds, cooldown, rest, isRaining, again: state(), level: rain.level, light: engine.view.sun.intensity === sun };
  });
  assert.deepEqual(run.before, [1, 1, 1, 1]);
  assert.deepEqual(run.during, [1.4, 0.65, 0.85, 1.25]);
  assert.deepEqual(run.after, [1, 1, 1, 1]);
  assert.deepEqual(run.again, [1, 1, 1, 1]);
  assert.deepEqual([run.isDark, run.isBright, run.isRaining, run.level, run.light], [true, true, true, 0, true]);
  assert.ok(Math.abs(run.wet - 12.5) < 1e-6 && Math.abs(run.fixed - 10) < 1e-6, `mất ${run.wet} và ${run.fixed}`);
  assert.ok(Math.abs(run.seconds - 10) < 0.1, `mưa ${run.seconds} giây`);
  assert.ok(Math.abs(run.cooldown - 25) < 0.1 && Math.abs(run.rest - 15) < 0.1, `hồi ${run.cooldown}, lúc tạnh còn ${run.rest}`);
});

test('lưu: bản lưu hỏng vẫn mở được game và được giữ bản sao', async (page) => {
  const broken = ['{hỏng', 'null', '[]', '{"version":99,"data":{}}', '{"version":1}'];
  for (const text of broken) {
    await page.evaluate(([prefix, value]) => {
      window.writeLegacy(`${prefix}slot-1`, value);
      localStorage.setItem(`${prefix}settings`, value);
      localStorage.setItem(`${prefix}active-slot`, value);
    }, [PREFIX, text]);
    await page.reload();
    await openGame(page);
    assert.equal(await look(page, () => engine.run.phase), 'MENU', text);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), `${PREFIX}slot-1.backup`), text);
  }
  // Chỉ vài trường hỏng thì giữ các trường còn lại.
  await page.evaluate((prefix) => {
    localStorage.setItem(`${prefix}settings`, '{"version":1,"data":{"lang":"xx","volume":"to","sfx":7,"shake":0.5}}');
    window.writeLegacy(`${prefix}slot-1`, '{"version":1,"data":{"preset":"khong_co","stage":"stage_1","milestones":["stage:rung_thon"],"records":{"trial":{"phamNhan":{"wins":2,"mostKills":-5}}}}}');
  }, PREFIX);
  await page.reload();
  await openGame(page);
  const { settings, stage, slot } = await look(page, () => ({ settings: engine.settings, stage: engine.run.currentStage, slot: engine.saves.loadSlot(0) }));
  assert.deepEqual(settings, { lang: 'vi', isMuted: false, volume: 1, music: 1, sfx: 1, voice: 1, shake: 0.5, isTipsEnabled: true, isInfoEnabled: false, hudScale: 1, graphics: 'high', villageTime: 'night', bossWarning: 'full', gearFilter: 'all', gearSort: settings.gearSort, hasBodyAura: true });
  assert.equal(stage, 'stage_1');
  assert.deepEqual(slot.records.trial.phamNhan, { wins: 2, fastestWin: null, longestRun: 0, mostKills: 0 });
  await start(page);
});

test('lưu: ô lưu được mã hoá, sửa một ký tự thì lấy lại bản tốt, ô JSON cũ tự chuyển', async (page) => {
  const key = `${PREFIX}slot-1`;
  const raw = (name) => page.evaluate((at) => localStorage.getItem(at), name);
  const stones = () => look(page, () => engine.saves.loadSlot(0)?.stones ?? null);
  await page.evaluate(() => engine.saves.transact(0, { apply: (draft) => { draft.stones = 4321; } }));
  const sealed = await raw(key);
  assert.ok(sealed.startsWith('TYS1.') && !sealed.includes('stones'), 'ô lưu chưa được mã hoá');
  assert.equal(await raw(`${key}.good`), sealed);
  // Sửa một ký tự ở đầu, trong chữ ký, ở giữa, ở cuối; hoặc ghi đè bằng JSON tự viết: đều lấy lại bản tốt.
  const flip = (text, at) => text.slice(0, at) + (text[at] === 'A' ? 'B' : 'A') + text.slice(at + 1);
  const forged = '{"version":1,"data":{"stones":999999}}';
  for (const bad of [...[0, 7, Math.floor(sealed.length / 2), sealed.length - 1].map((at) => flip(sealed, at)), forged, sealed.slice(0, -3)]) {
    await page.evaluate(([at, text]) => localStorage.setItem(at, text), [key, bad]);
    assert.equal(await stones(), 4321, bad.slice(0, 40));
    assert.equal(await raw(key), sealed);
    assert.equal(await raw(`${key}.backup`), bad);
  }
  // Bản JSON của game cũ: giữ nguyên dữ liệu và được mã hoá ngay.
  await page.evaluate(([at, text]) => window.writeLegacy(at, text), [key, '{"version":1,"data":{"preset":"phamNhan","stones":55}}']);
  await page.reload();
  await openGame(page);
  assert.equal(await stones(), 55);
  assert.ok((await raw(key)).startsWith('TYS1.'));
  assert.equal(await raw(`${key}.good`), await raw(key));
  // Xoá ô thì xoá cả bản sao, không tự sống lại.
  await page.evaluate(() => engine.saves.deleteSlot(0));
  assert.deepEqual([await stones(), await raw(`${key}.good`)], [null, null]);
});

test('lưu: trình duyệt chặn lưu thì vẫn chơi được', async (page) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('blocked'); } });
  });
  await page.reload();
  await openGame(page);
  await start(page);
  await lose(page);
  await page.waitForTimeout(450);
  await page.locator('.summary-actions button').first().click();
  await page.click('.slot-button');
  await page.waitForSelector('.dialog [role="alert"]');
});

/** Sân trống chỉ có vài con quái đứng xa, không kỹ năng nào tự đánh. */
const prepareAfflictions = async (page) => {
  await start(page);
  await look(page, () => {
    const { spawner, skills, player } = engine;
    spawner.burst(20);
    spawner.enabled = false;
    skills.update = () => {};
    // Tắt kháng của quái, để đo đúng số gốc trong afflictions.ts. Bài kháng bất lợi tự bật lại.
    window.resists = { ...AFFLICTION_RESIST };
    for (const rank of Object.keys(AFFLICTION_RESIST)) AFFLICTION_RESIST[rank] = 0;
    player.isImmortal = true;
    window.strike = (enemy, source, damage, extra) => engine.combat.hurt(enemy, { damage, knockback: 0, directionX: 1, directionZ: 0, ...extra }, 0xffffff, source);
    window.sturdy = (rank) => {
      const enemy = engine.enemies.active.find((one) => one.isAlive && !one.isTouched && one.definition.rank === rank);
      enemy.isTouched = true;
      // Không hệ, để số đo không lẫn khắc chế.
      enemy.definition = { ...enemy.definition, elements: [] };
      enemy.hp = enemy.fullHp = 1e5;
      return enemy;
    };
  });
};

test('hệ Hỏa: cháy thêm 25% sát thương trong 2 giây, cháy và vùng cháy không làm khựng, tính đúng công, vùng cháy không đốt hai lần', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const enemy = window.sturdy('minion');
    const { combat, enemyRenderer } = engine;
    const lost = () => 1e5 - enemy.currentHp;
    // Đang chịu thêm sát thương thì đòn đi qua một bản đã nhân, và vẫn không được làm khựng.
    engine.combat.context.horde.damageTaken = 1.25;
    window.strike(enemy, 'hoa_cau', 40, { noAffliction: true });
    engine.combat.context.horde.damageTaken = 1;
    const isPoolStunned = enemy.isStunned;
    window.drive(1);
    const pool = lost();
    window.strike(enemy, 'hoa_cau', 100);
    window.drive(0.3); // Qua cú khựng của chính đòn đánh.
    const marks = enemyRenderer.marks.mesh.count;
    let stunned = 0;
    for (let i = 0; i < 150; i++) {
      window.drive(1 / 60);
      if (enemy.isStunned) stunned++;
    }
    const burnt = lost() - pool;
    // Đốt lại liên tục vẫn phải tới nhịp, và đòn yếu không thay đòn mạnh.
    const from = lost();
    window.strike(enemy, 'phong_luan', 100);
    for (let i = 0; i < 9; i++) { window.drive(0.2); window.strike(enemy, 'phong_luan', 1); }
    window.drive(1);
    const repeated = lost() - from - 109;
    const credited = combat.ledger.amounts.hoa_cau;
    return { isPoolStunned, pool, marks, stunned, burnt, repeated, credited, marksLeft: enemyRenderer.marks.mesh.count };
  });
  assert.deepEqual([result.isPoolStunned, result.pool, result.marks, result.stunned, result.marksLeft], [false, 50, 1, 0, 0]);
  assert.ok(Math.abs(result.burnt - 125) < 0.01, `burnt ${result.burnt}`);
  assert.ok(Math.abs(result.repeated - 25) < 0.01, `repeated ${result.repeated}`);
  assert.ok(Math.abs(result.credited - 175) < 0.01, `credited ${result.credited}`);
});

test('hệ Thủy: chậm dần, trúng ba lần thì đóng băng rồi nghỉ, Định Thân Thuật giữ đè được, boss chỉ chậm 10%, chơi lại thì hết', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const chill = (enemy) => window.strike(enemy, 'tich_diet_chi', 1);
    const enemy = window.sturdy('minion');
    const paces = [1, 2].map(() => { chill(enemy); return enemy.afflictions.pace; });
    chill(enemy);
    const iced = enemy.isIced;
    window.drive(1.1);
    const thawed = !enemy.isFrozen;
    chill(enemy);
    const resting = enemy.afflictions.pace;
    window.drive(4);
    chill(enemy);
    const again = enemy.afflictions.pace;
    window.drive(5.1);
    const faded = enemy.afflictions.pace;

    // Đang đóng băng mà trúng Định Thân Thuật thì vẫn đứng yên đủ 3 giây rồi mất 30% máu.
    const held = window.sturdy('minion');
    for (let i = 0; i < 3; i++) chill(held);
    const before = held.currentHp;
    engine.freezeSpell.cast();
    window.drive(1.5);
    const isHeld = held.isFrozen && !held.isIced;
    window.drive(3);
    const share = (before - held.currentHp) / held.maxHp;

    engine.boss.summon(engine.difficulty.boss);
    window.drive(8);
    const boss = engine.boss.current;
    for (let i = 0; i < 5; i++) chill(boss);
    return { paces, iced, thawed, resting, again, faded, isHeld, share, bossPace: boss.afflictions.pace, bossFrozen: boss.isFrozen };
  });
  assert.deepEqual(result.paces.map((pace) => Math.round(pace * 100)), [85, 70]);
  assert.deepEqual([result.iced, result.thawed, result.resting, result.faded, result.isHeld, result.bossFrozen], [true, true, 1, 1, true, false]);
  assert.equal(Math.round(result.again * 100), 85);
  assert.ok(Math.abs(result.share - 0.3) < 0.01, `share ${result.share}`);
  assert.equal(Math.round(result.bossPace * 100), 90);
  await start(page);
  assert.ok(await look(page, () => engine.enemies.active.every((enemy) => !enemy.isAlive || enemy.afflictions.visible === null)));
});

test('khắc chế: +25% và -15%, hệ Vô và hệ đặc biệt giữ nguyên, nhịp độc không nhân lại, miễn nhiễm chỉ cho boss và tinh anh', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const dealt = (id, source, extra) => {
      const enemy = engine.enemies.acquire();
      const scale = engine.difficulty.scaleFor('minion');
      if (['lang_vuong'].includes(id)) enemy.spawnChampion(id, 5, 5, scale);
      else enemy.spawn(id, 5, 5, scale);
      enemy.hp = enemy.fullHp = 1e5;
      const isHit = window.strike(enemy, source, 100, extra);
      return isHit ? Math.round(1e5 - enemy.currentHp) : 'miễn nhiễm';
    };
    return {
      strong: [dealt('doc_chu', 'ngu_kiem'), dealt('thach_ma', 'thanh_lien'), dealt('am_hon', 'dia_liet'), dealt('lang_vuong', 'tich_diet_chi'), dealt('yeu_lang', 'hoa_cau')],
      weak: [dealt('lang_vuong', 'ngu_kiem'), dealt('yeu_lang', 'luyen_hon'), dealt('thach_ma', 'tich_diet_chi'), dealt('am_hon', 'phong_luan'), dealt('doc_chu', 'pha_diet_cam')],
      plain: [dealt('doc_chu', 'slash'), dealt('doc_chu', 'slam'), dealt('yeu_lang', 'thien_loi'), dealt('cuu_u_yeu_vuong', 'ngu_kiem'), dealt('doc_chu', 'ngu_kiem', { isFixed: true })],
      dragon: [dealt('thanh_moc_giao_long', 'bagua'), dealt('thanh_moc_giao_long', 'dragon'), dealt('thanh_moc_giao_long', 'slash')],
    };
  });
  assert.deepEqual(result, {
    strong: [125, 125, 125, 125, 125], weak: [85, 85, 85, 85, 85], plain: [100, 100, 100, 100, 100], dragon: [125, 'miễn nhiễm', 100],
  });
});

test('hệ Kim, Mộc, Thổ: phá giáp cộng 5 tầng và có trần chung với Hoán Vũ, độc cộng 5 tầng và tính đúng công, choáng có quãng nghỉ và bỏ qua boss', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const lost = (enemy, act) => { const from = enemy.currentHp; act(); return Math.round((from - enemy.currentHp) * 100) / 100; };
    const slash = (enemy) => lost(enemy, () => window.strike(enemy, 'slash', 100));
    const { horde } = engine.combat.context;

    const cracked = window.sturdy('minion');
    const sunder = [1, 2, 7].map((times) => { for (let i = 0; i < times; i++) window.strike(cracked, 'kiem_tran', 1); return slash(cracked); });
    horde.damageTaken = 1.25;
    sunder.push(slash(cracked));
    horde.damageTaken = 1;
    window.drive(4.1);
    sunder.push(slash(cracked));

    const sick = window.sturdy('minion');
    const poison = [1, 2].map(() => { window.strike(sick, 'thanh_lien', 100); return sick.afflictions.poisonStacks; });
    for (let i = 0; i < 6; i++) window.strike(sick, 'luyen_hon', 10);
    poison.push(sick.afflictions.poisonStacks);
    window.drive(0.3);
    let stunned = 0;
    const drained = lost(sick, () => { for (let i = 0; i < 240; i++) { window.drive(1 / 60); if (sick.isStunned) stunned++; } });
    const healed = sick.afflictions.visible;
    const credited = engine.combat.ledger.amounts.thanh_lien;

    const dazed = window.sturdy('minion');
    const stun = () => { window.strike(dazed, 'dia_liet', 1); window.drive(0.2); return dazed.isStunned; };
    const stuns = [stun()];
    window.drive(1);
    stuns.push(stun());
    window.drive(2);
    stuns.push(stun());

    engine.boss.summon(engine.difficulty.boss);
    window.drive(8);
    const boss = engine.boss.current;
    window.strike(boss, 'dia_liet', 1);
    return { sunder, poison, drained, stunned, healed, credited, stuns, boss: [boss.isStunned, boss.afflictions.visible] };
  });
  assert.deepEqual(result.sunder, [103, 109, 115, 130, 100]);
  assert.deepEqual([result.poison, result.stunned, result.healed, result.stuns, result.boss], [[1, 2, 5], 0, null, [true, false, true], [false, null]]);
  // Tám nhịp, năm tầng, mỗi tầng 5% của 100 mỗi giây.
  assert.ok(Math.abs(result.drained - 100) < 0.1, `drained ${result.drained}`);
  assert.ok(Math.abs(result.credited - 300) < 0.1, `credited ${result.credited}`);
});

test('hiệu ứng của boss: hiện đủ trên khung thông tin kèm số tầng, không có biểu tượng hay hình trên sân, hết giờ thì tắt', async (page) => {
  await summonDragon(page);
  const strike = () => look(page, () => {
    const { combat, enemyRenderer, skills } = engine;
    skills.update = () => {};
    engine.player.isImmortal = true;
    const boss = engine.boss.current;
    const hit = (source, times) => { for (let i = 0; i < times; i++) combat.hurt(boss, { damage: 10, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, source); };
    hit('hoa_cau', 1);
    hit('thanh_lien', 4);
    hit('kiem_tran', 7);
    engine.simulate(1 / 60);
    engine.reportTelemetry(1);
    return [enemyRenderer.marks.mesh.count, enemyRenderer.bodies.mesh.count];
  });
  const shown = () => page.$$eval('.boss-afflictions li', (all) => all.map((item) => [item.dataset.kind, Number(item.style.opacity) > 0, item.textContent]));
  assert.deepEqual(await strike(), [0, 0]);
  await page.waitForFunction(() => document.querySelector('.boss-afflictions [data-kind="burn"]').style.opacity !== '0');
  assert.deepEqual(await shown(), [['burn', true, ''], ['poison', true, '4'], ['chill', false, ''], ['sunder', true, '5']]);
  // Không chạm vào hàng hệ ở giữa.
  const gap = await page.evaluate(() => document.querySelector('.boss-afflictions').getBoundingClientRect().left - document.querySelector('.boss-bar .foe-elements').lastElementChild.getBoundingClientRect().right);
  assert.ok(gap > 4, `cách hàng hệ ${gap}`);
  await page.waitForFunction(() => [...document.querySelectorAll('.boss-afflictions li')].every(({ style }) => Number(style.opacity) === 0), null, { timeout: 15000 });
});

test('kết hợp hệ: đủ 3 tầng độc gặp Hỏa thì nổ lan, không dây chuyền, có giới hạn mỗi frame, lạnh gặp Thổ thì vỡ băng, boss cũng dính', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const lost = (enemy, act) => { const from = enemy.currentHp; act(); return Math.round((from - enemy.currentHp) * 100) / 100; };
    const { grid } = engine.combat.context;
    const place = (enemy, x) => { enemy.position.set(engine.player.position.x + x, 0, engine.player.position.z + 1.5); return enemy; };
    // Dựng lại lưới sau khi dời chỗ, vì quái trong vụ nổ được tìm qua lưới.
    const rebuild = () => { grid.clear(); engine.enemies.active.forEach(({ position }, i) => grid.insert(i, position.x, position.z)); };
    const words = [];
    engine.bus.on('enemy:word', ({ word }) => words.push(word));
    const poison = (enemy, times) => { for (let i = 0; i < times; i++) window.strike(enemy, 'thanh_lien', 100); };

    const sick = place(window.sturdy('minion'), 0);
    const near = place(window.sturdy('minion'), 1);
    const far = place(window.sturdy('minion'), 6);
    rebuild();
    poison(sick, 2);
    const early = lost(sick, () => window.strike(sick, 'hoa_cau', 10));
    poison(sick, 1);
    poison(near, 3);
    let nearLost = 0;
    let farLost = 0;
    const blast = lost(sick, () => { nearLost = lost(near, () => { farLost = lost(far, () => window.strike(sick, 'hoa_cau', 10)); }); });
    const after = [sick.afflictions.poisonStacks, near.afflictions.poisonStacks, sick.afflictions.strengthOf('burn') > 0];

    // Chết vì chính đòn lửa thì vẫn nổ.
    window.drive(0.02);
    place(sick, 0); place(near, 1); place(far, 6);
    rebuild();
    poison(sick, 3);
    sick.hp = 5;
    const fromCorpse = lost(near, () => window.strike(sick, 'hoa_cau', 10));

    // Mỗi frame nhiều nhất bốn vụ. Con quá lượt thì giữ nguyên độc.
    window.drive(0.02);
    let blasts = 0;
    for (let i = 0; i < 6; i++) { poison(far, 5); window.strike(far, 'phong_luan', 1); if (far.afflictions.poisonStacks === 0) blasts++; far.afflictions.clear(); }

    const cold = window.sturdy('minion');
    const chill = (enemy, times) => { for (let i = 0; i < times; i++) window.strike(enemy, 'tich_diet_chi', 1); };
    chill(cold, 1);
    const light = lost(cold, () => window.strike(cold, 'dia_liet', 100));
    chill(cold, 1);
    const shattered = lost(cold, () => window.strike(cold, 'dia_liet', 100));
    chill(cold, 1);
    const isResting = cold.afflictions.chillStacks === 0;
    const iced = place(window.sturdy('minion'), 2);
    chill(iced, 3);
    const wasIced = iced.isIced;
    const ice = lost(iced, () => window.strike(iced, 'dia_liet', 100));

    engine.boss.summon(engine.difficulty.boss);
    window.drive(8);
    const boss = engine.boss.current;
    boss.definition = { ...boss.definition, elements: [] };
    boss.hp = boss.fullHp = 1e6;
    chill(boss, 2);
    const onBoss = lost(boss, () => window.strike(boss, 'dia_liet', 100));
    return { early, blast, nearLost, farLost, after, fromCorpse, blasts, light, shattered, isResting, wasIced, isThawed: !iced.isFrozen, ice, onBoss, words: [...new Set(words)].sort() };
  });
  // Ba tầng, mỗi tầng 5% của 100 mỗi giây, sáu giây là 90.
  assert.deepEqual(result, {
    early: 10, blast: 100, nearLost: 90, farLost: 0, after: [0, 3, true], fromCorpse: 90, blasts: 4,
    light: 100, shattered: 160, isResting: true, wasIced: true, isThawed: true, ice: 160, onBoss: 160, words: ['frozen', 'shatter', 'toxicBlast'],
  });
  await page.waitForSelector('.element-word[data-word="shatter"]', { state: 'attached' });
});
test('kháng bất lợi của quái: lần nào trúng cũng dính, hạng càng cao thì hiệu ứng càng ngắn và cháy càng ít', async (page) => {
  await prepareAfflictions(page);
  const rates = await look(page, () => {
    Object.assign(AFFLICTION_RESIST, window.resists);
    const enemy = window.sturdy('minion');
    const { definition } = enemy;
    const rates = ['minion', 'elite', 'champion', 'boss'].map((rank) => {
      enemy.definition = { ...definition, rank };
      enemy.afflictions.clear();
      window.strike(enemy, 'hoa_cau', 1000);
      const from = enemy.currentHp;
      let burning = 0;
      for (let i = 0; i < 150; i++) {
        if (enemy.afflictions.strengthOf('burn') > 0) burning++;
        window.drive(1 / 60);
      }
      const burnt = Math.round(from - enemy.currentHp);
      const stuck = Array.from({ length: 5 }, () => { window.strike(enemy, 'thanh_lien', 1); return enemy.afflictions.poisonStacks; });
      return [Math.round(burning / 6) / 10, Math.abs(burnt - 250 * (1 - AFFLICTION_RESIST[rank])) <= 3, stuck.join('')];
    });
    enemy.definition = definition;
    return rates;
  });
  assert.deepEqual(rates, [[1.7, true, '12345'], [1.5, true, '12345'], [1.3, true, '12345'], [1, true, '12345']]);
});

test('boss rồng: đứng đỡ trên vệt sét chỉ trúng theo nhịp, và mẹo chơi không đè lên khung của boss', async (page) => {
  await summonDragon(page);
  const gap = await look(page, () => {
    const tips = document.querySelector('.game-tips');
    const probe = tips.appendChild(document.createElement('p'));
    probe.className = 'game-tip';
    probe.textContent = 'thử';
    const gap = probe.getBoundingClientRect().top - document.querySelector('.boss-bar').getBoundingClientRect().bottom;
    probe.remove();
    return gap;
  });
  assert.ok(gap >= 2 && gap < 30, `cách khung boss ${gap}`);
  const result = await look(page, () => {
    const boss = engine.boss.current;
    const { player, combat, input } = engine;
    combat.resolveContact = () => {};
    combat.hurt(boss, { damage: boss.maxHp, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    const slot = () => engine.enemyAttacks.slots.find(({ enemy }) => enemy === boss);
    player.invulnerable = 1e6;
    for (let i = 0; i < 1200 && !(boss.special.kind === 'skyFall' && slot()?.volleys === 2); i++) engine.simulate(1 / 60);
    const { scars } = boss.serpent;
    const { x, z, dx, dz, length } = scars.scars.find(({ left }) => left > 0);
    const { trailDamage } = boss.special;
    const times = [];
    const hitPlayer = combat.hitPlayer;
    let now = 0;
    combat.hitPlayer = function (hit) {
      const outcome = hitPlayer.call(this, hit);
      if (Math.abs(hit.damage - trailDamage * boss.damageScale) < 1e-6 && outcome !== 'IGNORED') times.push([now, outcome]);
      return outcome;
    };
    input.setVirtualBlock(true);
    player.isImmortal = true;
    for (; now < 120; now++) {
      player.invulnerable = 0;
      player.refillGuard();
      player.position.set(x + dx * length / 2, 0, z + dz * length / 2);
      engine.simulate(1 / 60);
    }
    input.setVirtualBlock(false);
    combat.hitPlayer = hitPlayer;
    return { times, isLit: scars.find(x + dx * length / 2, z + dz * length / 2, 0.5) !== null };
  });
  const gaps = result.times.slice(1).map(([at], i) => at - result.times[i][0]);
  assert.ok(result.isLit && result.times.length >= 2 && result.times.length <= 4 && gaps.every((frames) => frames >= 47), JSON.stringify(result));
});

test('độc của Độc Chu lên người chơi: mất máu dần không khựng, lướt thì hết, đỡ thì không dính, không làm chết; giảm thương boss và tăng hồi máu', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const { player, combat, statSheet: stats } = engine;
    player.isImmortal = false;
    engine.enemies.active.forEach((enemy) => { enemy.position.set(9, 0, 9); enemy.isIdle = true; });
    const events = [];
    engine.bus.on('player:poison', ({ isPoisoned }) => events.push(isPoisoned));
    const bite = (extra) => { player.invulnerable = 0; combat.grace = 0; return combat.hitPlayer({ damage: 20, knockback: 0, directionX: 1, directionZ: 0, poisons: true, ...extra }); };
    const { regenerate } = player;
    player.regenerate = () => {};
    const from = player.maxHp;
    player.hp = from;
    bite();
    const atOnce = from - player.currentHp;
    window.drive(0.6);
    let hits = 0;
    for (let i = 0; i < 240; i++) { window.drive(1 / 60); if (player.animator.state === 'HIT') hits++; }
    const slow = Math.round((from - player.currentHp - atOnce) * 100) / 100;

    player.hp = from;
    bite();
    window.drive(0.6);
    player.dashBuffer = 1;
    window.drive(0.05);
    const cured = !player.poison.isActive;
    window.drive(1);

    player.hp = 3;
    player.envenom(200);
    window.drive(5);
    const floor = player.currentHp;

    player.hp = from;
    // Giảm thương chỉ tính với đòn của boss, tinh anh. Tăng hồi máu có trần 40% sau khi trừ phần giảm của ải.
    stats.set('test', [{ stat: 'bossReduce', add: 1, from: 'rain' }, { stat: 'healing', add: 0.6, from: 'rain' }]);
    player.refreshModifiers();
    const values = [stats.values.bossReduce, Math.round(stats.values.healing * 100)];
    const taken = (isMajor) => {
      player.hp = from;
      player.invulnerable = 0;
      combat.isMajorStrike = isMajor;
      combat.hitPlayer({ damage: 20, knockback: 0, directionX: 1, directionZ: 0 });
      combat.isMajorStrike = false;
      return Math.round((from - player.currentHp) * 100) / 100;
    };
    const hurt = [taken(false), taken(true)];
    const healed = (cut) => {
      const rules = engine.difficulty.rules;
      const before = rules.healCut;
      rules.healCut = cut;
      player.hp = 1;
      const gained = Math.round((player.heal(0.4, true) / player.maxHp) * 100);
      rules.healCut = before;
      return gained;
    };
    const heals = [healed(0), healed(0.3), healed(0.9)];
    // Chờ hết khựng của hai đòn trên, để lát nữa trận hộ thân dựng đúng lúc.
    player.hp = from;
    window.drive(1);
    stats.set('test', []);
    player.refreshModifiers();
    player.curePoison();
    player.regenerate = regenerate;
    player.curePoison();
    engine.input.setVirtualBlock(true);
    window.drive(0.4);
    const guarded = [player.animator.state, bite(), player.poison.isActive];
    engine.input.setVirtualBlock(false);
    return { atOnce, slow, hits, cured, floor, values, hurt, heals, guarded, events, isDead: player.isDead };
  });
  assert.deepEqual(result, {
    atOnce: 20, slow: 8, hits: 0, cured: true, floor: 1, values: [0.15, 60], hurt: [20, 17], heals: [56, 52, 28], guarded: ['BLOCK', 'BLOCK_IMPACT', false],
    events: [true, false, true, false, true, false], isDead: false,
  });
  await page.evaluate(() => engine.player.envenom(20));
  await page.waitForSelector('.orb-hp[data-poisoned] .orb-poison', { state: 'attached' });
  await start(page);
  await page.waitForSelector('.orb-poison', { state: 'detached' });
  assert.equal(await look(page, () => engine.enemies.active.every((enemy) => enemy.afflictions.visible === null)), true);
});

test('hiển thị hệ: băng và độc trên thân, cháy và choáng thì không, số tầng lạnh, chữ báo đóng băng, huy hiệu trên thẻ và HUD', async (page) => {
  await prepareAfflictions(page);
  const result = await look(page, () => {
    const { bodies, marks } = engine.enemyRenderer;
    const kinds = () => Array.from({ length: bodies.mesh.count }, (_, i) => bodies.bodies.getX(i));
    const cells = () => Array.from({ length: marks.mesh.count }, (_, i) => Math.floor(marks.mesh.geometry.getAttribute('aMark').getX(i)));
    let words = 0;
    engine.bus.on('enemy:word', () => words++);
    // Đứng cạnh người chơi để chắc chắn nằm trong khung hình.
    const near = () => { const enemy = window.sturdy('minion'); enemy.position.set(engine.player.position.x + 1.5, 0, engine.player.position.z); return enemy; };
    const cold = near();
    const counts = [1, 2].map(() => { window.strike(cold, 'tich_diet_chi', 1); window.drive(0.02); return cells(); });
    const before = kinds();
    window.strike(cold, 'tich_diet_chi', 1);
    for (let i = 0; i < 4; i++) { const other = near(); for (let j = 0; j < 3; j++) window.strike(other, 'tich_diet_chi', 1); }
    window.drive(0.02);
    const iced = kinds();
    // Cháy và choáng chỉ có biểu tượng, độc thì có thêm hình trên thân.
    window.strike(near(), 'hoa_cau', 10);
    window.strike(near(), 'dia_liet', 10);
    window.strike(near(), 'thanh_lien', 10);
    window.drive(0.02);
    return { counts, before, iced, both: kinds().sort(), words };
  });
  assert.deepEqual(result, { counts: [[1], [2]], before: [], iced: [0, 0, 0, 0, 0], both: [0, 0, 0, 0, 0, 1], words: 1 });
  await page.waitForSelector('.element-word', { state: 'attached' });
  await page.evaluate(() => {
    engine.upgrades.draw = () => [{ kind: 'skill', id: 'hoa_cau', level: 1 }, { kind: 'skill', id: 'thien_loi', level: 1 }, { kind: 'skill', id: 'dia_liet', level: 1 }];
    engine.bus.emit('cmd:level-up', {});
  });
  await page.waitForSelector('.levelup-card');
  const cards = await page.$$eval('.levelup-card', (all) => all.map((card) => [card.querySelector('.element-badge')?.textContent ?? '', card.querySelector('.element-effect')?.textContent ?? '']));
  assert.deepEqual(cards, [['Hỏa', 'Thiêu đốt: mất thêm 25% sát thương trong 2 giây.'], ['Lôi', ''], ['Thổ', 'Choáng 0.45 giây. Tinh anh và boss không bị.']]);
  await page.waitForTimeout(800); // Bảng thẻ bỏ qua phím lúc vừa mở, để không bấm nhầm.
  await page.keyboard.press('Digit1');
  await page.waitForSelector('.battle-slot .element-mark[data-element="fire"]', { state: 'attached' });
});

test('Trainer: bản lưu thật không đổi một chữ, bấm được trong bảng Nhân vật, đặt bậc không phát hiệu ứng, tắt hoặc tải lại là về bản thật', async (page) => {
  await page.evaluate(() => { engine.saves.transact(0, { gain: { stones: 70 } }); engine.run.emitSave(); });
  await enterVillage(page);
  await page.waitForSelector('.village-character');
  const slots = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([key]) => !key.endsWith('settings')).sort()));
  const real = await slots();
  const draft = () => look(page, () => { const { stones, cultivation } = engine.saves.loadSlot(0); return [stones, cultivation]; });
  const tab = (name) => page.click(`.trainer [data-tab="${name}"]`);
  const item = async (id, name) => {
    await tab(id === 'stones' ? 'wealth' : 'realm');
    await page.locator(`.trainer [data-item="${id}"]`).getByRole('button', { name, exact: true }).click();
  };
  await page.keyboard.press('c');
  await page.click('.tabs [data-tab="cultivation"]');
  await page.keyboard.press('F8');
  assert.equal(await page.locator('.trainer fieldset:disabled').count(), await page.locator('.trainer fieldset').count());
  await page.click('.trainer-switch');
  await item('stones', '+100.000');
  await item('cultivation', 'Sát đột phá');
  assert.deepEqual(await draft(), [100070, 2]);
  assert.equal(await page.locator('.realm-raise, .breakthrough-plate, .stone-flight i').count(), 0);
  await page.click('.cultivation .stage-enter');
  assert.match(await page.locator('.breakthrough').innerText(), /Tầng 2 · Sơ kì/);
  await item('cultivation', 'Sát viên mãn');
  // Nhảy qua các mốc thì bảng báo hiện lên, phải bấm mới đóng.
  await page.getByRole('button', { name: 'Đã hiểu' }).click();
  assert.equal(await page.locator('.realm-raise, .breakthrough-plate').count(), 0);
  await page.click('.cultivation .stage-enter');
  assert.match(await page.locator('.breakthrough').innerText(), /viên mãn/i);
  await tab('realm');
  await page.locator('.trainer [data-item="cultivation"] select').selectOption('7');
  assert.equal((await draft())[1], 7);
  assert.equal(await slots(), real);
  // Tu tới viên mãn trên bản tạm là đạt một thử thách, nên tắt thì hỏi lại; đồng ý bỏ là về menu.
  await page.click('.trainer-switch');
  await page.getByRole('button', { name: 'Tắt và bỏ' }).click();
  await page.waitForFunction(() => engine.run.phase === 'MENU');
  assert.deepEqual([await draft(), await look(page, () => engine.run.phase), await slots()], [[70, 0], 'MENU', real]);
  // Đánh một ải trên bản tạm rồi tắt ở thôn: tiền, mốc, cốt truyện đều không lọt sang bản thật.
  await page.click('.trainer-switch');
  await startStage(page, 'rung_thon');
  assert.deepEqual([await page.locator('.trainer-label').count(), await page.locator('.trainer').count()], [1, 0]);
  await page.evaluate(() => { engine.bus.emit('cmd:trainer-set', { isOn: false }); engine.run.reach('champion:lang_vuong'); engine.run.finish('VICTORY'); });
  await page.waitForSelector('.summary');
  assert.equal(await slots(), real);
  await enterVillage(page);
  await page.waitForSelector('.trainer-switch');
  // Có tiến trình mới: hỏi lại, và "Dùng tiếp" thì chưa mất gì.
  await page.click('.trainer-switch');
  await page.getByRole('button', { name: 'Dùng tiếp' }).click();
  assert.deepEqual([await page.locator('.trainer-ask').count(), await look(page, () => [engine.run.phase, engine.trainer.isOn])], [0, ['VILLAGE', true]]);
  await page.click('.trainer-switch');
  await page.getByRole('button', { name: 'Tắt và bỏ' }).click();
  await page.waitForFunction(() => engine.run.phase === 'MENU');
  assert.deepEqual([await look(page, () => engine.run.milestones.length), await slots()], [0, real]);
  // Xoá ô ở bản tạm rồi tải lại trang.
  await page.click('.trainer-switch');
  await page.evaluate(() => { engine.bus.emit('cmd:slot-delete', { slot: 0 }); engine.bus.emit('cmd:slot', { slot: 1 }); });
  assert.equal(await slots(), real);
  await openGame(page);
  assert.deepEqual([await draft(), await page.locator('.trainer[data-on]').count(), await slots()], [[70, 0], 0, real]);
  // Báo đúng một lần là đã về bản thật.
  await page.getByRole('button', { name: 'Đã hiểu' }).click();
  await openGame(page);
  await page.waitForSelector('.trainer-toggle');
  assert.equal(await page.locator('.trainer-lost').count(), 0);
});

test('Trainer: skin và bộ Luyện tập không lọt sang bản thật, món đổi cốt truyện có tác dụng ngay trong thôn', async (page) => {
  await enterVillage(page);
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  const kit = () => look(page, () => [engine.player.preset.id, engine.run.practice.skills.length, engine.story.hasNewDefeat]);
  const before = await kit();
  await page.evaluate(() => {
    engine.bus.emit('cmd:trainer-set', { isOn: true });
    engine.bus.emit('cmd:preset', { preset: 'hacBao' });
    engine.bus.emit('cmd:skills', { skills: [], isPractice: true });
  });
  await enterVillage(page);
  await page.evaluate(() => { engine.story.hasNewDefeat = true; });
  assert.notDeepEqual(await kit(), before);
  const gate = () => look(page, () => [engine.story.isGateClosed, engine.arena.removeGate !== null]);
  assert.deepEqual(await gate(), [false, false]);
  const setStory = (story) => page.evaluate((next) => engine.bus.emit('cmd:trainer-apply', { deal: { apply: (draft) => { draft.story = next; } } }), story);
  await setStory(['prologue', 'father_intro', 'forest_won']);
  assert.deepEqual(await gate(), [true, true]);
  await setStory(['prologue']);
  assert.deepEqual(await gate(), [false, false]);
  // Từng cấp Trúc Cơ: bấm thẳng một bậc, chưa đột phá thì đột phá luôn.
  await page.keyboard.press('F8');
  await page.locator('.trainer [data-item="foundationStep"]').getByRole('button', { name: 'Trung kì 2', exact: true }).click();
  assert.deepEqual(await look(page, () => [engine.saves.loadSlot(0).foundation, engine.saves.loadSlot(0).foundationStep]), ['pham', 5]);
  await page.evaluate(() => engine.bus.emit('cmd:trainer-set', { isOn: false, isConfirmed: true }));
  assert.deepEqual([await look(page, () => engine.run.phase), await kit()], ['MENU', before]);
  await startStage(page, 'rung_thon');
  assert.equal(await look(page, () => engine.saves.loadSlot(0).preset), before[0]);
});

test('Phòng thử: vào thẳng, đổi kỹ năng và quái có tác dụng ngay, làm lại giữ nguyên, thoát ra sạch, không ghi ô lưu', async (page) => {
  const saved = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const before = await saved();
  await page.evaluate(() => { window.location.hash = '#thu/dong-bang'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  const state = () => look(page, () => {
    const alive = engine.enemies.active.filter((enemy) => enemy.isAlive);
    return { finger: engine.upgrades.skillLevels.tich_diet_chi, fire: engine.upgrades.skillLevels.hoa_cau, alive: alive.length, waves: engine.spawner.isEnabled, immortal: engine.player.isImmortal };
  });
  assert.deepEqual(await state(), { finger: 3, fire: 0, alive: 12, waves: false, immortal: true });
  const rules = await look(page, () => {
    engine.simulate(0.05);
    const enemy = engine.enemies.active[0];
    const { x, z } = enemy.position;
    for (let i = 0; i < 60; i++) engine.simulate(1 / 60);
    const moved = Math.hypot(enemy.position.x - x, enemy.position.z - z);
    engine.combat.hurt(enemy, { damage: 1e7, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    return { isStill: moved < 0.6, isAlive: enemy.isAlive && enemy.currentHp > 0, phase: engine.run.phase };
  });
  assert.deepEqual(rules, { isStill: true, isAlive: true, phase: 'PLAYING' });

  const pick = (label, option) => page.getByLabel(label, { exact: true }).selectOption({ label: option });
  await pick('Cấp của Hoả Cầu Thuật', 'Tối thượng');
  await page.locator('[data-skill="tich_diet_chi"] > button').click();
  await pick('Phím E', 'Hoán Vũ');
  await pick('Loại', 'Thạch Ma');
  await page.getByRole('button', { name: 'Xoá sạch' }).click();
  await page.getByRole('button', { name: '+5', exact: true }).click();
  await page.getByRole('button', { name: '2x', exact: true }).click();
  const changed = { finger: 0, fire: 6, alive: 5, waves: false, immortal: true };
  assert.deepEqual(await state(), changed);
  assert.deepEqual(await look(page, () => [engine.timeScale, engine.upgrades.loadout[0]]), [2, 'rain']);
  await page.keyboard.press('KeyT');
  assert.deepEqual(await state(), changed);
  // Boss mới thì dọn sân, và thắng nó cũng không được ghi lại.
  await page.evaluate(() => {
    engine.bus.emit('cmd:test-release', { id: 'yeu_lang_vuong', count: 1 });
    engine.run.finish('VICTORY');
  });
  await page.waitForSelector('.summary');
  assert.equal(await saved(), before);

  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  await page.waitForFunction(() => engine.run.phase === 'MENU');
  assert.equal(await page.locator('.test-panel').count(), 0);
  assert.deepEqual(await look(page, () => [engine.timeScale, engine.spawner.isEnabled, engine.player.isImmortal, engine.run.isTesting]), [1, true, false, false]);
  await start(page);
  assert.deepEqual(await look(page, () => [engine.upgrades.skillLevels.hoa_cau, engine.enemies.active.some((enemy) => enemy.isUndying || enemy.isIdle)]), [0, false]);
});

test('môi trường: chum vỡ và mọc lại, cỏ rạp rồi bật dậy, sân khác không còn vật cũ', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await look(page, () => {
    const { environment, arena, player, combat } = engine;
    engine.spawner.setEnabled(false);
    player.isImmortal = true;
    const [jar] = environment.props;
    const bend = () => arena.field.bendX.reduce((sum, value) => sum + Math.abs(value), 0);
    player.position.set(jar.x + 0.9, 0, jar.z);
    drive(0.2);
    const touched = { isBroken: jar.isBroken, isWobbling: jar.wobble > 0 };
    combat.strike({ reach: 2, damage: 1, knockback: 0, color: 0xffffff, source: 'slash' });
    const isBroken = jar.isBroken;
    const pressed = bend();
    player.position.set(12, 0, 12);
    drive(8);
    const settled = bend();
    drive(75);
    return { touched, isBroken, pressed, settled, isBack: !jar.isBroken };
  });
  assert.deepEqual(result.touched, { isBroken: false, isWobbling: true });
  assert.ok(result.isBroken && result.isBack, 'chum phải vỡ rồi mọc lại');
  assert.ok(result.pressed > 5 && result.settled < result.pressed / 2, `cỏ rạp ${result.pressed}, sau đó ${result.settled}`);
  await startStage(page, STAGE);
  await page.evaluate(() => window.drive(0.1));
  assert.deepEqual(await look(page, () => engine.environment.props.map((prop) => prop.id)), await look(page, () => engine.arena.current.props.map(([id]) => id)));
});

test('môi trường đánh trận: thùng dầu nổ lây, nước dẫn sét, linh tuyền hồi máu, cây đổ rồi mục', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await look(page, () => {
    const { environment, hazards, player, combat, arena, enemies } = engine;
    engine.spawner.updateWaves = () => {};
    engine.skills.update = () => {};
    engine.enemyAttacks.update = () => {};
    engine.champions.update = () => {};
    const find = (id, n = 0) => environment.props.filter((prop) => prop.id === id)[n];
    const gather = (x, z, count = 6) => {
      for (const enemy of enemies.active) enemy.vanish();
      drive(1);
      engine.spawner.burst(count);
      enemies.active.forEach((enemy, i) => enemy.position.set(x + Math.cos(i) * 0.8, 0, z + Math.sin(i) * 0.8));
      drive(1 / 60);
    };
    const dealt = () => combat.ledger.amounts.environment;
    player.invulnerable = 1e6;
    // Hai thùng cạnh nhau: đánh một thùng, thùng kia nổ theo.
    const barrel = find('oilBarrel');
    player.position.set(barrel.x + 6, 0, barrel.z + 6);
    gather(barrel.x, barrel.z);
    const hp = player.hp;
    environment.impulse(barrel.x, barrel.z, 0.2, 1);
    const isLit = barrel.fuse > 0 && !barrel.isBroken;
    drive(0.7);
    const blast = { isLit, dealt: dealt() > 0, isBroken: barrel.isBroken };
    drive(1);
    const chain = { both: find('oilBarrel', 1).isBroken, others: environment.props.filter((prop) => prop.id === 'oilBarrel' && !prop.isBroken).length, hp: player.hp === hp };
    // Sét chạm vũng nước giật cả con đứng ngoài tầm sét; chiêu khác thì không.
    const [x, z] = arena.current.pools[0];
    player.position.set(x + 6, 0, z);
    gather(x - 0.4, z, 4);
    let before = dealt();
    combat.blast({ x: x + 2, z, radius: 0.5, damage: 1, knockback: 0 }, 0xffffff, 'hoa_cau', 'auto');
    const byFire = dealt() - before;
    combat.blast({ x: x + 2, z, radius: 0.5, damage: 1, knockback: 0 }, 0xffffff, 'thien_loi', 'auto');
    const byLightning = dealt() - before;
    before = dealt();
    combat.blast({ x: x + 2, z, radius: 0.5, damage: 1, knockback: 0 }, 0xffffff, 'thien_loi', 'auto');
    const water = { byFire, byLightning: byLightning > 0, again: dealt() - before };
    for (const enemy of enemies.active) enemy.vanish();
    // Vại vỡ thành vũng rồi khô.
    const vat = find('waterVat');
    const pools = hazards.puddles.length;
    environment.impulse(vat.x, vat.z, 0.2, 1);
    const poured = hazards.puddles.length - pools;
    // Cây đổ thành vật cản.
    const tree = find('deadTree');
    const boxes = arena.boxes.length;
    for (let i = 0; i < 2; i++) environment.impulse(tree.x - 1, tree.z, 1.2, 1);
    const stands = !tree.topple;
    environment.impulse(tree.x - 1, tree.z, 1.2, 1);
    drive(2);
    const blocked = arena.boxes.length - boxes;
    drive(27);
    const cleared = { boxes: arena.boxes.length - boxes, puddles: hazards.puddles.length - pools };
    // Linh tuyền hồi tới khi cạn.
    const spring = find('spring');
    player.position.set(spring.x + 1.1, 0, spring.z);
    player.hp = 10;
    drive(10);
    const healed = Math.round(player.hp - 10);
    // Chơi lại giữa lúc cây đang nằm thì vật cản cũng mất.
    const second = find('deadTree', 1);
    for (let i = 0; i < 3; i++) environment.impulse(second.x - 1, second.z, 1.2, 1);
    drive(2);
    const down = arena.boxes.length - boxes;
    engine.bus.emit('cmd:restart', {});
    return { blast, chain, water, poured, stands, blocked, cleared, healed, max: player.maxHp, down, restarted: arena.boxes.length - boxes, charge: hazards.springs[0].charge };
  });
  const { healed, max, ...rest } = result;
  assert.ok(healed >= max * 0.2 && healed <= max * 0.3, `linh tuyền hồi ${healed}`);
  assert.deepEqual(rest, {
    blast: { isLit: true, dealt: true, isBroken: true }, chain: { both: true, others: 3, hp: true },
    water: { byFire: 0, byLightning: true, again: 0 }, poured: 1, stands: true, blocked: 1, cleared: { boxes: 0, puddles: 0 }, down: 1, restarted: 0, charge: 1,
  });
});

test('môi trường: vùng cháy không đốn cây, đổi sân thì hình vũng nước và linh tuyền bị xoá ngay', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await look(page, () => {
    const { environment, combat, hazards } = engine;
    drive(0.1);
    const tree = environment.props.find(({ id }) => id === 'deadTree');
    const blast = (knockback) => combat.blast({ x: tree.x, z: tree.z, radius: 1, damage: 1, knockback }, 0xffffff, 'hoa_cau', 'auto');
    for (let i = 0; i < 6; i++) blast(0);
    const burnt = tree.hitsLeft;
    blast(3);
    const hit = tree.hitsLeft;
    const drawn = () => [hazards.water, hazards.pool, hazards.glow].map(({ mesh }) => mesh.count);
    const before = drawn();
    hazards.populate({});
    return { burnt, hit, isDrawn: before.every((count) => count > 0), after: drawn() };
  });
  assert.deepEqual(result, { burnt: 3, hit: 2, isDrawn: true, after: [0, 0, 0] });
});

test('dấu vết: chiêu để lại vết dưới vùng cảnh báo, không chồng nhau, mờ hết, chơi lại thì sạch', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await look(page, () => {
    const { environment, combat } = engine;
    engine.spawner.setEnabled(false);
    const { mesh, marks } = environment.marks;
    const alive = () => marks.filter((mark) => mark.life > 0).length;
    const blast = (x, z, source) => combat.blast({ x, z, radius: 1.5, damage: 1, knockback: 1 }, 0xffffff, source, 'auto');
    blast(-8, 1.2, 'hoa_cau');
    blast(-7.9, 1.2, 'hoa_cau');
    blast(5, 5, 'thien_loi');
    blast(0, 5, 'thanh_lien');
    const counts = { marks: alive(), litter: environment.litter.leaves.some((leaf) => leaf.life > 0) };
    drive(12);
    const faded = { marks: alive(), isVisible: mesh.visible, isLitterVisible: environment.litter.mesh.visible };
    blast(5, 5, 'dragon');
    engine.bus.emit('cmd:restart', {});
    return { counts, faded, restarted: alive(), order: mesh.renderOrder };
  });
  assert.deepEqual(result, {
    counts: { marks: 2, litter: true }, faded: { marks: 0, isVisible: false, isLitterVisible: false }, restarted: 0, order: -1,
  });
});

test('vật nuôi: gà chó đi quanh nhà, chó nhìn theo, lại gần thì chạy và không xuyên rào, vào ải thì không còn', async (page) => {
  await enterVillage(page);
  const result = await look(page, () => {
    const { player, environment: { herd } } = engine;
    const run = (seconds) => { for (let i = 0; i < seconds * 60; i++) engine.simulateVillage(1 / 60); };
    const isClear = () => herd.critters.every(({ position }) => {
      const before = position.clone();
      engine.arena.resolveCircle(position, 0.1);
      return before.distanceTo(position) < 0.01;
    });
    run(20);
    const strayed = Math.max(...herd.critters.map(({ position, homeX, homeZ }) => Math.hypot(position.x - homeX, position.z - homeZ)));
    const calm = isClear();
    const dog = herd.critters.find(({ id }) => id === 'dog');
    const gap = () => Math.hypot(dog.position.x - player.position.x, dog.position.z - player.position.z);
    player.position.set(dog.position.x - 4.5, 0, dog.position.z);
    run(0.1);
    const seen = dog.mode;
    player.position.set(dog.position.x - 1, 0, dog.position.z);
    run(1.2);
    const fled = gap();
    let isAlwaysClear = true;
    for (let i = 0; i < 40; i++) {
      const target = herd.critters[i % herd.critters.length].position;
      player.position.set(target.x + 0.6, 0, target.z + 0.3);
      run(0.4);
      isAlwaysClear &&= isClear();
    }
    return { count: herd.critters.length, strayed, calm, seen, fled, isAlwaysClear };
  });
  assert.ok(result.count > 5 && result.strayed < 8, JSON.stringify(result));
  assert.ok(result.calm && result.isAlwaysClear, 'vật nuôi đứng trong vật cản: ' + JSON.stringify(result));
  assert.equal(result.seen, 'watch');
  assert.ok(result.fled > 1.5, 'chó phải chạy ra xa: ' + result.fled);
  await startStage(page, STAGE);
  await page.evaluate(() => window.drive(0.1));
  assert.equal(await look(page, () => engine.environment.herd.critters.length), 0);
});


/** Vào Luyện tập với boss rồng thật của ải và đưa nó ra sân, đã xong cảnh xuất hiện. Người chơi bất tử theo kiểu đầy lại máu. */
const summonDragon = async (page) => {
  await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').map(({ name }) => name).find((name) => name.includes('/data/stages.ts'));
    const { STAGES } = await import(url);
    STAGES.trial.boss = window.trialBoss;
  });
  await start(page);
  await page.waitForFunction(() => engine.serpent.dragon);
  await page.evaluate(() => {
    engine.bus.emit('cmd:immortal', { isImmortal: true });
    engine.spawner.startBossPhase();
    window.drive(6);
    engine.skills.reset(); // Không để phi kiếm bắn trúng rồng giữa phép thử.
    window.hits = 0;
    const { player } = engine;
    const receive = player.receiveHit;
    player.receiveHit = function (hit) {
      const result = receive.call(this, hit);
      if (result !== 'IGNORED') window.hits++;
      return result;
    };
    /** Cho rồng ra đòn này ngay, và giữ người chơi ở chỗ `place` chọn mỗi bước, cho tới khi đòn xong. */
    window.dodge = (kind, place) => {
      const boss = engine.boss.current;
      const { specials, phases } = boss.definition;
      boss.specials = [...specials, ...phases.flatMap((phase) => phase.specials ?? [])]; // Đòn của giai đoạn sau cũng thử được ngay.
      boss.selectSpecial(boss.specials.find((special) => special.kind === kind));
      boss.specialCooldown = 0;
      engine.combat.resolveContact = () => {}; // Không tính đòn chạm của cái đầu.
      player.position.set(0, 0, 0);
      player.invulnerable = 0;
      window.hits = 0;
      let isStarted = false;
      for (let step = 0; step < 1500; step++) {
        window.drive(1 / 60);
        if (boss.specialPhase !== 'NONE') isStarted = true;
        else if (isStarted) return window.hits;
        const at = place?.(boss.serpent, boss, player);
        if (at) player.position.set(at[0], 0, at[1]);
      }
      throw new Error(`${kind} did not finish`);
    };
  });
};

test('boss rồng: trúng đòn trên cả thân, mỗi đòn một lần, miễn nhiễm lôi hệ', async (page) => {
  await summonDragon(page);
  const result = await look(page, () => {
    const { combat, player } = engine;
    const boss = engine.boss.current;
    // Đứng ngay giữa thân, xa cái đầu.
    const middle = player.position.clone();
    boss.serpent.sample(7, middle);
    const far = Math.hypot(middle.x - boss.position.x, middle.z - boss.position.z);
    const before = boss.currentHp;
    combat.blast({ x: middle.x, z: middle.z, radius: 1.5, damage: 10, knockback: 0 }, 0xffffff, 'kiem_tran', 'slash');
    const afterBlast = boss.currentHp;
    const isLightningBlocked = !combat.hurt(boss, { damage: 50, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'thien_loi');
    const immune = boss.currentHp === afterBlast;
    const nearest = combat.findNearest(middle.x, middle.z, 1) === boss;
    return { far, lost: before - afterBlast, isLightningBlocked, immune, nearest };
  });
  assert.ok(result.far > 2, `body point is ${result.far} from the head`);
  assert.ok(Math.abs(result.lost - 12.5) < 0.01, `lost ${result.lost}`);
  assert.deepEqual([result.isLightningBlocked, result.immune, result.nearest], [true, true, true]);
  assert.equal(await page.locator('.boss-immunity[data-hit="true"]').textContent(), 'Miễn nhiễm lôi hệ');
});

test('boss rồng: đứng yên thì trúng, đi đúng chỗ thì né được cả ba đòn', async (page) => {
  await summonDragon(page);
  const result = await look(page, () => {
    const outside = ({ center }) => [center.x, center.z + 4.5];
    return {
      // Ra ngoài lúc siết, rồi vào giữa trước khi vành ngoài nổ. Cứ đứng ngoài thì trúng vành ngoài.
      coil: [dodge('coil'), dodge('coil', (serpent) => serpent.isWall && outside(serpent)), dodge('coil', (serpent, { specialPhase, specialTime, special }) => {
        if (specialPhase !== 'ACTIVE') return null;
        return specialTime < special.closeTime + 0.1 ? outside(serpent) : [serpent.center.x, serpent.center.z];
      })],
      // Rồng áp sát tận nơi: đứng giữa sân, sát mép hay ở góc đều trúng cả hai lượt quật. Vùng quật khoá rồi mà áp sát đầu rồng thì an toàn.
      tail: [dodge('tailSweep'), dodge('tailSweep', () => [9.5, 0]), dodge('tailSweep', () => [-9, 9]),
        dodge('tailSweep', ({ pivot }, { special, specialPhase, specialTime, aimX, aimZ }) =>
          (specialPhase === 'ACTIVE' || specialTime > special.windup - special.fuse + 0.1) && [pivot.x + aimX * 1.4, pivot.z + aimZ * 1.4])],
      // Rời chỗ rồng khoá, rồi mỗi khi vòng mới hiện thì đi sang chỗ cách nó xa.
      dive: [dodge('dive'), dodge('dive', (_, { specialTime, special: { huntTime, fuse, leapTime }, specialPhase }) => {
        const since = specialTime - huntTime - fuse;
        if (specialPhase !== 'ACTIVE' || since < -0.2) return null;
        return since < 0.2 ? [4, 0] : since < leapTime + 0.2 ? [0, 6] : [0, -4];
      })],
    };
  });
  assert.deepEqual(result.coil, [1, 1, 0]);
  assert.deepEqual(result.tail, [2, 2, 2, 0]);
  assert.ok(result.dive[0] >= 2, `standing still took ${result.dive[0]} hits`);
  assert.equal(result.dive[1], 0);
});

test('boss rồng: sóng gầm không né được, chỉ đỡ hoàn hảo mới thoát', async (page) => {
  await summonDragon(page);
  const result = await look(page, () => {
    const { player, input } = engine;
    /** `act` nhận số giây còn lại trước khi sóng tới. */
    const face = (act) => {
      input.setVirtualBlock(false);
      engine.boss.current.endSpecial();
      engine.boss.current.specialCooldown = 100; // Không ra đòn nào khác trong lúc chờ.
      window.drive(3); // Hết choáng, linh lực đầy lại.
      player.refillGuard();
      player.setHp(player.maxHp);
      let isRefused = false;
      dodge('guardCrush', (_, boss) => {
        const { specialPhase, specialTime, special } = boss;
        if (specialPhase === 'NONE') return null;
        if (specialPhase === 'WINDUP') isRefused = !boss.freeze(1);
        act?.(special.travel + (specialPhase === 'WINDUP' ? special.windup : 0) - specialTime);
        return null;
      });
      return { lost: Math.round(player.maxHp - player.currentHp), guard: Math.round(player.guardRatio * 10), isStunned: player.isStunned, isRefused };
    };
    const open = face();
    // Vẫn choáng gần hết 1,5 giây, và boss chưa ra đòn mới.
    window.drive(1.2);
    const isStillStunned = player.isStunned;
    window.drive(0.5);
    const isFree = !player.isStunned;
    const invulnerable = face(() => { player.invulnerable = 1; });
    const held = face(() => input.setVirtualBlock(true));
    const perfect = face((left) => left < 0.12 && input.setVirtualBlock(true));
    input.setVirtualBlock(false);
    // Hết linh lực thì rồng dùng đòn khác.
    const boss = engine.boss.current;
    window.drive(1);
    boss.endSpecial();
    boss.selectSpecial(boss.definition.specials.find(({ kind }) => kind === 'guardCrush'));
    boss.specialCooldown = 0;
    for (let step = 0; step < 120 && boss.specialPhase === 'NONE'; step++) {
      player.spirit = 5;
      window.drive(1 / 60);
    }
    return { open, isStillStunned, isFree, invulnerable, held, perfect, instead: boss.special.kind };
  });
  assert.ok(result.open.lost > 20, `lost ${result.open.lost}`);
  assert.deepEqual([result.open.guard, result.open.isStunned, result.open.isRefused], [0, true, true]);
  assert.deepEqual([result.isStillStunned, result.isFree], [true, true]);
  assert.deepEqual([result.invulnerable.lost > 20, result.invulnerable.isStunned], [true, true]);
  assert.deepEqual([result.held.lost, result.held.guard, result.held.isStunned], [0, 0, true]);
  assert.deepEqual([result.perfect.lost, result.perfect.isStunned], [0, false]);
  assert.ok(result.perfect.guard >= 9, `guard ${result.perfect.guard}`);
  assert.notEqual(result.instead, 'guardCrush');
});

test('boss rồng: Long Châu đánh vỡ được thì rồng choáng, bỏ mặc thì nổ, tia sét quét trúng người đứng yên', async (page) => {
  // Hai cách né này đo với chỉ số lướt trước 0.86.1. Từ bản đó lướt hồi chậm và tốn hơn, còn boss giữ nguyên theo ý người dùng,
  // nên người chơi thật không lướt kịp mọi lượt. Bài này chỉ canh cho đòn của rồng vẫn có lối thoát.
  await page.evaluate(() => { Object.assign(DASH, { cooldown: 1.4, cost: 25, stretchCost: 10 }); });
  await summonDragon(page);
  const result = await look(page, () => {
    const boss = engine.boss.current;
    const { orb } = boss.serpent;
    const hurt = (source) => engine.combat.hurt(orb, { damage: boss.maxHp * 0.03, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, source);
    const isIgnored = !hurt('slash'); // Còn ở miệng rồng thì không đánh được.
    const still = dodge('orbLink');
    const isBack = !orb.isTargetable && orb.link === 0;
    /** Hướng xa cả hai tia nhất: một trong hai trục đối xứng của chúng. */
    const openSide = () => {
      const { root, tip } = orb.beams[0];
      const off = Math.atan2(tip.z - root.z, tip.x - root.x) - orb.axis;
      return orb.axis + (Math.abs(Math.sin(off)) > Math.SQRT1_2 ? 0 : Math.PI / 2);
    };
    // Đứng cách Long Châu 2, giữa hai tia sét, rồi ra xa trước khi nổ.
    const aside = dodge('orbLink', (_, { specialPhase, specialTime, special }) => {
      if (specialPhase !== 'ACTIVE') return orb.away > 0 ? [orb.position.x + 3, orb.position.z] : null;
      const angle = openSide();
      // Vòng điện hoặc cú nổ cuối đang báo thì lùi ra.
      const isWarned = engine.enemyAttacks.slots.find(({ enemy }) => enemy === boss)?.warnings[2]?.mesh.visible;
      const far = isWarned || specialTime > special.duration - special.fuse ? 5 : 2;
      return [orb.position.x + Math.cos(angle) * far, orb.position.z + Math.sin(angle) * far];
    });
    window.drive(3);
    // Tia sét phủ cả sân, nên đứng nép trong góc xa cũng bị quét qua nhiều lần.
    const corner = dodge('orbLink', () => [9.5, 9.5]);
    window.drive(3);
    // Né tia sét nhưng cứ đứng sát Long Châu thì trúng các vòng điện.
    const beside = dodge('orbLink', (_, { specialPhase }) => {
      if (specialPhase !== 'ACTIVE') return orb.away > 0 ? [orb.position.x + 3, orb.position.z] : null;
      const angle = openSide();
      return [orb.position.x + Math.cos(angle) * 2, orb.position.z + Math.sin(angle) * 2];
    });
    window.drive(3);
    // Chơi bằng phím thật: đứng ở hướng hai tia gặp nhau, cách Long Châu 5, mỗi lần chúng sắp gặp thì lướt dọc hướng đó.
    let spot = null;
    let last = 0;
    boss.currentHp = boss.maxHp * 0.49;
    const met = dodge('orbLink', () => {
      const { input, player, arena: { halfSize } } = engine;
      const { x, z } = player.position;
      input.setVirtualMove(0, 0);
      player.setHp(player.maxHp);
      if (!orb.isTargetable) {
        const gap = Math.hypot(x - orb.position.x, z - orb.position.z) || 1;
        if (orb.away > 0 && gap < 2.6) input.setVirtualMove((x - orb.position.x) / gap || 1, (z - orb.position.z) / gap);
        return null;
      }
      const isInside = (atX, atZ) => Math.max(Math.abs(atX), Math.abs(atZ)) < halfSize - 0.6;
      spot ??= [0, 1, 2, 3].map((k) => orb.axis + (k * Math.PI) / 2)
        .map((angle) => ({ angle, x: orb.position.x + Math.cos(angle) * 5, z: orb.position.z + Math.sin(angle) * 5 }))
        .filter((at) => isInside(at.x, at.z))
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      const { root, tip } = orb.beams[0];
      const heading = Math.atan2(tip.z - root.z, tip.x - root.x);
      const turned = Math.sin(heading - last);
      last = heading;
      let left = (Math.atan2(z - orb.position.z, x - orb.position.x) - heading) * Math.sign(turned) % Math.PI;
      if (left < 0) left += Math.PI;
      if (orb.link === 1 && left < 0.24 && player.dashCooldown <= 0) {
        let way = Math.hypot(x - orb.position.x, z - orb.position.z) > 6 ? -1 : 1;
        if (!isInside(x + Math.cos(spot.angle) * way * 3.6, z + Math.sin(spot.angle) * way * 3.6)) way = -way;
        input.setVirtualMove(Math.cos(spot.angle) * way, Math.sin(spot.angle) * way);
        input.press('dash');
        return null;
      }
      const far = Math.hypot(spot.x - x, spot.z - z);
      if (far > 0.3) input.setVirtualMove((spot.x - x) / far, (spot.z - z) / far);
      return null;
    });
    engine.input.setVirtualMove(0, 0);
    window.drive(3);
    let hits = 0;
    dodge('orbLink', () => {
      // Lôi hệ không làm rồng đau nhưng vỡ được Long Châu.
      if (orb.isTargetable && hurt('thien_loi')) hits++;
      return null;
    });
    const isStunned = boss.isStunned;
    window.drive(2.5);
    const isStillStunned = boss.isStunned;
    const isGone = orb.growth === 0;
    window.drive(2.5);
    return { isIgnored, still, isBack, aside, corner, beside, met, hits, isStunned, isStillStunned, isGone, isGrown: orb.growth === 1 };
  });
  assert.ok(result.still >= 2, `standing still took ${result.still} hits`);
  assert.ok(result.met <= 1, `dashing where the beams meet took ${result.met} hits`);
  assert.ok(result.corner >= 4, `hiding in the corner took ${result.corner} hits`);
  assert.deepEqual([result.isIgnored, result.isBack, result.aside, result.beside, result.hits], [true, true, 0, 3, 4]);
  assert.deepEqual([result.isStunned, result.isStillStunned, result.isGone, result.isGrown], [true, true, true, true]);
});

test('boss rồng: nửa máu thì nổi giận và tung tuyệt kỹ, đi bộ thì trúng gần hết, chọn chỗ và lướt đúng lúc thì né được', async (page) => {
  // Hai cách né này đo với chỉ số lướt trước 0.86.1. Từ bản đó lướt hồi chậm và tốn hơn, còn boss giữ nguyên theo ý người dùng,
  // nên người chơi thật không lướt kịp mọi lượt. Bài này chỉ canh cho đòn của rồng vẫn có lối thoát.
  await page.evaluate(() => { Object.assign(DASH, { cooldown: 1.4, cost: 25, stretchCost: 10 }); });
  await summonDragon(page);
  const rage = await look(page, () => {
    const boss = engine.boss.current;
    engine.combat.resolveContact = () => {};
    engine.combat.hurt(boss, { damage: boss.maxHp, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    const half = boss.currentHp / boss.maxHp;
    window.drive(2);
    return { half, kind: boss.special.kind, phase: boss.specialPhase, rage: engine.serpent.rage };
  });
  assert.deepEqual(rage, { half: 0.5, kind: 'skyFall', phase: 'WINDUP', rage: 1 });
  const result = await look(page, () => {
    const { player } = engine;
    const boss = engine.boss.current;
    boss.endSpecial();
    let isHidden = false;
    let isRefused = true;
    const still = dodge('skyFall', (serpent) => {
      isHidden ||= serpent.isHidden;
      if (!serpent.isHidden && boss.specialPhase === 'ACTIVE') isRefused &&= !boss.freeze(1);
      return null;
    });
    const isTired = boss.isStunned && !boss.serpent.isHidden;
    boss.specialCooldown = 100; // Không ra đòn nào khác trong lúc chờ.
    window.drive(1);
    const isFlat = boss.serpent.position.y < 1.2;
    window.drive(4);
    /** Người chơi dùng phím thật: thấy làn khoá, sau 0,2 giây phản xạ thì chạy ngang ra. Biết lướt thì trước đó còn đi tới chỗ có đường lướt không vướng vệt sét. */
    const prepare = (serpent, x, z, aimX, aimZ) => {
      const isClear = (atX, atZ, radius) => Math.max(Math.abs(atX), Math.abs(atZ)) < engine.arena.halfSize - 0.6 && !serpent.scars.find(atX, atZ, radius);
      const costAt = (atX, atZ) => Math.min(...[1, -1].map((way) => [3, 3.4, 3.8].filter((far) => !isClear(atX - aimZ * way * far, atZ + aimX * way * far, 0.75)).length * 2))
        + Math.hypot(atX, atZ) * 0.05;
      let best = costAt(x, z) + (isClear(x, z, 0.9) ? 0 : 5);
      let to = null;
      for (let k = 0; k < 16; k++) {
        const dx = Math.cos((k * Math.PI) / 8);
        const dz = Math.sin((k * Math.PI) / 8);
        for (let far = 0.4; far <= 3.2 && isClear(x + dx * far, z + dz * far, 0.8); far += 0.4) {
          const cost = costAt(x + dx * far, z + dz * far) + far * 0.1;
          if (cost < best - 0.05) [best, to] = [cost, [dx, dz]];
        }
      }
      if (to) engine.input.setVirtualMove(...to);
    };
    const evade = (isDashing) => {
      const { input } = engine;
      let lowest = Infinity;
      let turn = -1;
      let seen = 0;
      let side = 1;
      const hits = dodge('skyFall', (serpent, { specialPhase, special, aimX, aimZ }, player) => {
        const slot = engine.enemyAttacks.slots.find(({ enemy }) => enemy === boss);
        input.setVirtualMove(0, 0);
        if (specialPhase !== 'ACTIVE' || !slot) return null;
        player.setHp(player.maxHp);
        lowest = Math.min(lowest, player.spirit);
        const { x, z } = player.position;
        if (slot.volleys >> 1 !== turn) {
          turn = slot.volleys >> 1;
          seen = 0;
        }
        const lane = slot.warnings[turn].mesh.position;
        const across = (z - lane.z) * aimX - (x - lane.x) * aimZ;
        const crash = slot.warnings[special.passes]?.mesh.position;
        const gap = crash && Math.hypot(x - crash.x, z - crash.z);
        if (slot.lockedAt < 0) {
          if (isDashing) prepare(serpent, x, z, aimX, aimZ);
          return null;
        }
        if ((seen += 1 / 60) < 0.2) return null;
        if (Math.abs(across) > special.width / 2 + 0.4) {
          if (!crash || gap > special.crashRadius + 0.5) return null;
          const outX = (x - crash.x) / gap;
          const outZ = (z - crash.z) / gap;
          // Vệt sét chắn đường ra thì đợi sát lúc nổ rồi lướt qua.
          const isLate = boss.specialTime - slot.since > special.crashFuse - 0.12;
          if (isDashing && isLate) input.press('dash');
          if (!isDashing || isLate || !serpent.scars.find(x + outX * 0.3, z + outZ * 0.3, 0.8)) input.setVirtualMove(outX, outZ);
          return null;
        }
        if (seen < 0.2 + 1 / 60) {
          // Chọn bên không vướng vệt sét và còn trong sân.
          const cost = (way) => {
            let sum = 0;
            for (let far = 0.5; far <= 4; far += 0.5) {
              const atX = x - aimZ * way * far;
              const atZ = z + aimX * way * far;
              if (serpent.scars.find(atX, atZ, 0.8)) sum += far > 2.5 ? 3 : 1;
              if (Math.max(Math.abs(atX), Math.abs(atZ)) > engine.arena.halfSize - 0.4) sum += 2;
            }
            return sum;
          };
          side = cost(1) <= cost(-1) ? 1 : -1;
          if (isDashing) input.press('dash');
        }
        input.setVirtualMove(-aimZ * side, aimX * side);
        return null;
      });
      input.setVirtualMove(0, 0);
      return { hits, lowest };
    };
    boss.currentHp = boss.maxHp * 0.49; // Kỹ năng tự đánh không được làm rồng gầm lần nữa giữa chừng.
    const walk = evade(false);
    boss.specialCooldown = 100;
    window.drive(5);
    player.refillGuard();
    const dash = evade(true);
    return { still: still >= 5, isHidden, isRefused, isTired, isFlat, isWalkingEnough: walk.hits < 4, dashed: dash.hits, hasSpirit: dash.lowest > 20 };
  });
  const { dashed, ...rest } = result;
  assert.ok(dashed <= 2, `dashing took ${dashed} hits`);
  assert.deepEqual(rest, { still: true, isHidden: true, isRefused: true, isTired: true, isFlat: true, isWalkingEnough: false, hasSpirit: true });
});

test('boss rồng: thân siết là tường, định thân được, hạ xong thì thắng và dọn sạch', async (page) => {
  await summonDragon(page);
  const wall = await look(page, () => {
    const { player } = engine;
    let closest = Infinity;
    dodge('coil', (serpent) => {
      if (!serpent.isWall) return null;
      // Cứ đi thẳng ra ngoài: thân chặn lại nên khoảng cách tới thân không bao giờ nhỏ hơn hai bán kính.
      const contact = serpent.contactAt(player.position.x, player.position.z);
      closest = Math.min(closest, Math.hypot(contact.x - player.position.x, contact.z - player.position.z) - contact.radius - player.preset.radius);
      return [player.position.x + 0.07, player.position.z];
    });
    return closest;
  });
  assert.ok(wall > -0.1, `walked ${-wall} into the body`);
  const frozen = await look(page, () => {
    const boss = engine.boss.current;
    window.drive(0.1);
    const isHeld = boss.freeze(2);
    const { x, z } = boss.position;
    window.drive(1);
    return { isHeld, moved: Math.hypot(boss.position.x - x, boss.position.z - z) };
  });
  assert.deepEqual(frozen, { isHeld: true, moved: 0 });
  await page.evaluate(() => {
    window.drive(2);
    const kill = () => engine.combat.hurt(engine.boss.current, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    kill(); // Dừng ở nửa máu để nổi giận.
    window.drive(1.4);
    kill(); // Rồi ở một phần tư máu.
    window.drive(1.4);
    kill();
  });
  await page.waitForSelector('.summary');
  assert.equal(await look(page, () => engine.run.outcome), 'VICTORY');
  await page.evaluate(() => engine.bus.emit('cmd:restart', {}));
  await page.waitForFunction(() => engine.run.phase === 'PLAYING');
  assert.deepEqual(await look(page, () => [engine.serpent.group.visible, engine.enemies.active.some((enemy) => enemy.serpent)]), [false, false]);
});

test('Thiên Nghịch Châu: ngã lần đầu được quay ngược, có giá phải trả', async (page) => {
  await page.evaluate(() => {
    engine.saves.addMilestones(engine.saves.activeSlot, ['stage:rung_thon']);
    engine.run.openSlot();
    engine.run.isPearlEnabled = true;
  });
  await startStage(page, 'rung_thon');
  const die = () => page.evaluate(() => engine.player.receiveHit({ damage: 1e6, directionX: 1, directionZ: 0, knockback: 0 }));
  await page.evaluate(() => {
    engine.spawner.setEnabled(false);
    engine.enemies.releaseAll();
    engine.player.position.set(5, 0, 0);
    window.drive(4);
    engine.player.position.set(-5, 0, 0);
    window.drive(0.05);
    engine.run.earned = 100;
  });
  await die();
  assert.deepEqual(await look(page, () => [engine.run.isOfferingPearl, engine.run.isFrozen, engine.run.outcome]), [true, true, null]);
  // Đang bấm dồn chiêu Q lúc chết: không được chọn hộ người chơi.
  await page.waitForSelector('.pearl-actions .primary[aria-disabled="false"]');
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  assert.equal(await look(page, () => engine.run.isOfferingPearl), true);
  await page.keyboard.press('ArrowRight'); // Mũi tên chọn nút đầu, là nút dùng châu.
  await page.keyboard.press('Enter');
  const back = await look(page, () => ({
    x: Math.round(engine.player.position.x), hp: engine.player.currentHp, max: engine.player.maxHp,
    stones: engine.run.stones, drops: engine.run.dropScale, asking: engine.run.isOfferingPearl,
  }));
  assert.deepEqual(back, { x: 5, hp: Math.ceil(back.max * 0.4), max: back.max, stones: 66, drops: 0.75, asking: false });
  assert.equal(await die(), 'IGNORED'); // Đang được che chở.
  await page.evaluate(() => window.drive(3));
  await die(); // Châu đã dùng: lần này thua luôn.
  assert.deepEqual(await look(page, () => [engine.run.outcome, engine.run.summary.usedPearl, engine.run.summary.stones.earned, engine.run.summary.newRecords]), ['GAME_OVER', true, 66, []]);

  // Ván mới lúc bầy quái đang tắt sẽ bị coi là có trợ giúp, nên bật lại trước.
  await page.evaluate(() => { engine.spawner.setEnabled(true); engine.bus.emit('cmd:restart', {}); });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && !engine.run.outcome);
  await page.evaluate(() => { engine.run.earned = 100; });
  await die();
  await page.locator('.pearl-actions button:not(.primary):not([aria-disabled="true"])').click();
  assert.deepEqual(await look(page, () => [engine.run.outcome, engine.run.summary.usedPearl, engine.run.summary.stones.earned]), ['GAME_OVER', false, 132]);
});

test('Sự kiện giữa trận: tế đàn và hai nhiệm vụ', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.player.isImmortal = true; engine.spawner.setEnabled(false); engine.encounters.isEnabled = false; });
  const run = await page.evaluate(async () => {
    const { ENEMIES } = await import('/src/data/enemies.ts');
    const { encounters, player, run, stats, events, combat } = engine;
    const frame = { isRunning: true, billboard: engine.view.camera.quaternion };
    const tick = (seconds) => { for (let i = 0; i < seconds * 60; i++) encounters.update(1 / 60, frame); };
    // Tế đàn: rời quá 1 giây thì đếm lại, đủ 3 giây thì đổi máu lấy sát thương.
    const maxHp = player.maxHp;
    const damage = stats.damage;
    encounters.force('altar');
    const spot = encounters.target.clone();
    player.position.copy(spot);
    tick(2);
    player.position.set(spot.x + 5, 0, spot.z);
    tick(1.5);
    player.position.copy(spot);
    tick(2);
    const early = player.maxHp === maxHp;
    tick(1.2);
    const offer = { early, maxHp: player.maxHp / maxHp, damage: Math.round((stats.damage - damage) * 100) };
    // Nhiệm vụ hạ quái.
    let stones = run.earned;
    encounters.force('slayer');
    for (let i = 0; i < 20; i++) events.emit('enemy:killed', { position: player.position, definition: ENEMIES.yeu_lang, championId: null, isBoss: false });
    encounters.update(1 / 60, frame);
    const slain = run.earned - stones;
    // Giữ mình: trúng đòn thì hỏng, giữ đủ thì được thưởng.
    stones = run.earned;
    encounters.force('unscathed');
    encounters.countHit();
    const failed = !encounters.isActive && run.earned === stones;
    encounters.force('unscathed');
    tick(21);
    const kept = run.earned - stones;
    encounters.reset();
    return { offer, slain: slain > 0, failed, kept: kept > 0, restored: player.maxHp === maxHp && stats.damage === damage };
  });
  assert.deepEqual(run, {
    offer: { early: true, maxHp: 0.75, damage: 20 }, slain: true, failed: true, kept: true, restored: true,
  });
});

test('Sự kiện giữa trận: ra theo lịch, linh thú và rương thưởng đúng', async (page) => {
  await start(page);
  await page.evaluate(() => { engine.player.isImmortal = true; engine.spawner.setEnabled(false); engine.encounters.isEnabled = true; });
  const run = await page.evaluate(() => {
    const { encounters, difficulty, player, chests, combat, run, bus } = engine;
    const events = [];
    bus.on('encounter:change', (next) => { if (next) events.push(`${next.id}:${next.state}`); });
    const frame = { isRunning: true, billboard: engine.view.camera.quaternion };
    encounters.update(1 / 60, frame);
    // Lịch: tối đa hai sự kiện và một nhiệm vụ, mỗi suất 35%. Xếp nhiều lần vì bốc ngẫu nhiên.
    const plans = Array.from({ length: 600 }, () => encounters.makePlan());
    const isPlanSound = plans.every((list) => list.length <= 3
      && new Set(list.map(({ id }) => id)).size === list.length
      && list.filter(({ id }) => id === 'slayer' || id === 'unscathed').length <= 1
      && list.every(({ at, id }, i) => at >= (id === 'sealedChest' ? 0.5 : 0.15) && (i === 0 || at > list[i - 1].at)));
    // Trung bình 3 x 35% = 1,05 lần mỗi trận, hơn một phần tư số trận không có gì.
    const average = plans.reduce((sum, list) => sum + list.length, 0) / plans.length;
    const empty = plans.filter((list) => list.length === 0).length / plans.length;
    const isRare = average > 0.85 && average < 1.2 && empty > 0.19 && empty < 0.36;
    encounters.plan = [];
    const early = encounters.target;
    // Linh thú: ra đúng mốc, chạy ra xa, hạ thì rơi rương.
    encounters.force('treasureBeast');
    const beast = encounters.beast;
    const distance = () => Math.hypot(beast.position.x - player.position.x, beast.position.z - player.position.z);
    const near = distance();
    for (let i = 0; i < 60; i++) encounters.update(1 / 60, frame);
    const fled = distance() > near;
    const isFound = combat.findNearest(player.position.x, player.position.z, 40) === beast;
    combat.hurt(beast, { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    encounters.update(1 / 60, frame);
    const dropped = chests.active.length;
    chests.reset();
    // Rương phong ấn: ngoài vòng thì không đếm, đứng đủ lâu thì được Linh Thạch.
    encounters.force('sealedChest');
    const spot = encounters.target.clone();
    player.position.set(spot.x + 5, 0, spot.z);
    for (let i = 0; i < 120; i++) encounters.update(1 / 60, frame);
    const outside = encounters.status.progress;
    player.position.copy(spot);
    const stones = run.earned;
    for (let i = 0; i < 16 * 60; i++) encounters.update(1 / 60, frame);
    const reward = run.earned - stones;
    // Hết giờ mà chưa hạ thì linh thú trốn mất.
    encounters.force('treasureBeast');
    for (let i = 0; i < 41 * 60; i++) encounters.update(1 / 60, frame);
    return { isPlanSound, isRare, early, fled, isFound, dropped, outside, reward, events };
  });
  assert.deepEqual(run, {
    isPlanSound: true, isRare: true, early: null, fled: true, isFound: true, dropped: 1, outside: 0, reward: run.reward,
    events: ['treasureBeast:active', 'treasureBeast:done', 'sealedChest:active', 'sealedChest:done', 'treasureBeast:active', 'treasureBeast:failed'],
  });
  assert.ok(run.reward > 0, `thưởng ${run.reward}`);
  await page.waitForSelector('.encounter[data-state="failed"]');
});

/** Ghi thẳng vào ô lưu rồi để game mở lại ô đó. */
const patchSave = (page, patch) => page.evaluate((changes) => {
  engine.saves.addStory(engine.saves.activeSlot, 'prologue');
  engine.saves.transact(engine.saves.activeSlot, { apply: (draft) => { Object.assign(draft, changes); } });
  engine.run.refreshSlot();
}, patch);
const challengeState = (page) => look(page, () => {
  const save = engine.saves.loadSlot(engine.saves.activeSlot);
  return {
    done: save.milestones.filter((id) => id.startsWith('challenge:')).map((id) => id.slice(10)).sort(),
    stones: save.stones, skins: [...save.skins].sort(), bagua: engine.run.unlocked.includes('bagua'),
  };
});

test('thử thách: ô lưu cũ được công nhận đúng một lần, trận dùng châu không tính, mở skin và Bát Hoang', async (page) => {
  // Một sao ở bậc Hiểm là trận dùng châu, chưa được tính.
  await patchSave(page, { tierStars: { hard: {}, perilous: { co_dam: 1, stage_1: 1 } } });
  assert.deepEqual(await challengeState(page), { done: [], stones: 0, skins: [], bagua: false });
  await patchSave(page, { tierStars: { hard: {}, perilous: { co_dam: 2, stage_1: 3 } }, foundation: 'nhan', tamMa: 'dia' });
  const first = await challengeState(page);
  assert.deepEqual(first, {
    done: ['co_dam_perilous', 'cuu_u_perilous', 'foundation', 'tam_ma', 'win_perilous'], stones: 5000, skins: ['bachBao', 'hacBao'], bagua: true,
  });
  await page.reload();
  await openGame(page);
  assert.deepEqual(await challengeState(page), first);
  await enterVillage(page);
  await page.waitForSelector('.loading-screen', { state: 'detached' });
  // Thưởng trao lúc mở ô được báo một lần ở thôn.
  assert.equal(await page.locator('.challenge-claimed li').count(), 5);
  await page.getByRole('button', { name: 'Đã hiểu' }).click();
  await page.waitForSelector('.challenge-claimed', { state: 'detached' });
  assert.deepEqual((await saved(page, 'slot-1')).data.unseenChallenges, []);
  await page.click('.village-character');
  await page.getByRole('tab', { name: 'Thử thách' }).click();
  assert.equal(await page.locator('.challenge-card').count(), 42);
  assert.equal(await page.locator('.challenge-card[data-done]').count(), 5);
  await page.click('[data-challenge="chapter_stars"]');
  assert.match(await page.locator('.challenge-panel').innerText(), /0\/8 ải đủ 3 sao/);
  await page.getByRole('tab', { name: 'Skin' }).click();
  await page.click('[data-skin="bachBao"]');
  assert.equal(await page.locator('.stage-panel .stage-enter').getAttribute('aria-disabled'), 'false');
});

test('thử thách: Rừng gần thôn thắng có dùng châu chỉ được hai sao, thắng sạch mới ba sao', async (page) => {
  const win = async (usePearl) => {
    await startStage(page, 'rung_thon');
    const stars = await page.evaluate((pearl) => {
      if (pearl) engine.run.pearlState = 'used';
      engine.run.finish('VICTORY');
      const { earned } = engine.run.summary.stars;
      engine.run.advanceEnding(10);
      return earned;
    }, usePearl);
    await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
    return stars;
  };
  assert.equal(await win(true), 2);
  assert.equal(await win(false), 3);
});

test('thử thách: thắng Hậu sơn không lướt, ít trúng đòn, hai kỹ năng thì được báo ở tổng kết; có lướt hoặc dùng Debug thì không', async (page) => {
  await patchSave(page, { milestones: ['stage:loi_hau_son'] });
  await page.evaluate(() => { engine.run.openSlot(); });
  const win = async (before) => {
    await startStage(page, 'stage_1');
    await page.evaluate(before);
    return page.evaluate(() => {
      engine.run.finish('VICTORY');
      const { challenges } = engine.run.summary;
      engine.run.advanceEnding(10);
      return challenges;
    });
  };
  assert.deepEqual(await win(() => { engine.run.markAssisted(); }), []);
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  assert.deepEqual(await win(() => {
    engine.run.noteDash();
    for (let i = 0; i < 11; i++) engine.run.noteHit();
    // Mang bốn nhưng chỉ học hai.
    Object.assign(engine.upgrades.skillLevels, { ngu_kiem: 1, kiem_tran: 1 });
  }), ['two_skills']);
  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  assert.deepEqual(await win(() => { Object.assign(engine.upgrades.skillLevels, { ngu_kiem: 1, kiem_tran: 1 }); }), ['no_dash', 'few_hits']);
  await page.waitForSelector('.challenge-earned li');
  assert.equal(await page.locator('.challenge-earned li').count(), 2);
  assert.match(await page.locator('.challenge-earned').innerText(), /Bất Động Như Sơn/);
});

test('tay cầm: cần trái đi, cần phải ngắm, nút đánh và lướt, Menu dừng rồi chạy tiếp, rút ra thì nhả hết và dừng', async (page) => {
  await start(page);
  await page.evaluate(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    window.pad = { index: 0, connected: true, mapping: 'standard', id: 'Fake pad', buttons, axes: [0, 0, 0, 0] };
    window.press = (index, isDown) => { window.pad.buttons[index] = { pressed: isDown, value: isDown ? 1 : 0 }; };
    navigator.getGamepads = () => [window.pad];
    engine.player.isImmortal = true;
  });
  const where = () => page.evaluate(() => ({ x: engine.player.position.x, z: engine.player.position.z }));
  const before = await where();
  await page.evaluate(() => { pad.axes[0] = 1; });
  await page.waitForFunction((x) => engine.player.position.x - x > 1, before.x);
  await page.evaluate(() => { pad.axes[0] = 0.1; }); // Trong vùng chết.
  await page.waitForTimeout(400);
  const after = await where();
  assert.ok(after.x - before.x > 1, 'cần trái phải đưa nhân vật sang phải');
  await page.waitForTimeout(300);
  assert.ok(Math.abs((await where()).x - after.x) < 0.05, 'cần trôi nhẹ không được làm nhân vật đi');
  // Ngắm sang trái rồi đánh: quay mặt theo cần phải dù vừa đi sang phải.
  await page.evaluate(() => { pad.axes[2] = -1; press(2, true); });
  await page.waitForFunction(() => engine.player.rig.facing === -1);
  await page.evaluate(() => { press(2, false); pad.axes[2] = 0; });
  await page.waitForTimeout(600);
  const still = await where();
  await page.evaluate(() => { press(0, true); });
  await page.waitForFunction((x) => Math.abs(engine.player.position.x - x) > 0.5, still.x);
  await page.evaluate(() => { press(0, false); press(9, true); });
  await page.waitForSelector('.pause-card');
  await page.evaluate(() => press(9, false));
  await page.waitForTimeout(400);
  await page.evaluate(() => press(9, true));
  await page.waitForSelector('.pause-card', { state: 'detached' });
  await page.evaluate(() => press(9, false));
  // Đang giữ cần và nút đánh thì rút dây.
  await page.evaluate(() => { pad.axes[0] = 1; press(2, true); });
  await page.waitForFunction(() => engine.input.attackHeld && engine.input.moveX > 0.9);
  await page.evaluate(() => {
    navigator.getGamepads = () => [];
    const event = new Event('gamepaddisconnected');
    event.gamepad = window.pad;
    window.dispatchEvent(event);
  });
  await page.waitForSelector('.pause-card');
  assert.deepEqual(await page.evaluate(() => [engine.input.attackHeld, engine.input.moveX]), [false, 0]);
  // Con trỏ trên sân ẩn khi cầm tay cầm, hiện lại khi đụng bàn phím.
  const cursor = () => page.locator('.game-canvas').evaluate((canvas) => getComputedStyle(canvas).cursor);
  assert.equal(await cursor(), 'none');
  // Đụng bàn phím thì hướng ngắm trở về theo chuột và phím.
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-card', { state: 'detached' });
  assert.equal(await page.evaluate(() => engine.input.isUsingPad), false);
  assert.notEqual(await cursor(), 'none');
});

/** Gắn tay cầm giả vào trang. `tap` bấm một nút rồi nhả, chờ đủ lâu để bảng vừa mở chịu nhận nút. */
const fakePad = async (page) => {
  await page.evaluate(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    window.pad = { index: 0, connected: true, mapping: 'standard', id: 'Fake pad', buttons, axes: [0, 0, 0, 0] };
    window.press = (index, isDown) => { window.pad.buttons[index] = { pressed: isDown, value: isDown ? 1 : 0 }; };
    navigator.getGamepads = () => [window.pad];
  });
  const hold = (index, isDown) => page.evaluate(([i, down]) => press(i, down), [index, isDown]);
  const tap = async (index) => {
    await page.waitForTimeout(420);
    await hold(index, true);
    await page.waitForTimeout(220); // Đủ lâu cho vài khung hình, vì máy chạy nhiều bài cùng lúc.
    await hold(index, false);
    await page.waitForTimeout(150);
  };
  /** Bấm chữ thập cho tới khi mục đang chọn khớp `selector`. */
  const goTo = async (selector) => {
    const isThere = () => page.evaluate((s) => document.querySelector('[data-pad-focus]')?.matches(s) === true, selector);
    for (const direction of [13, 15, 12, 14, 13, 15, 12, 14]) {
      for (let i = 0; i < 6; i++) {
        if (await isThere()) return;
        await tap(direction);
      }
    }
    throw new Error('tay cầm không đi tới được ' + selector);
  };
  return { hold, tap, goTo };
};
const PAD = { a: 0, b: 1, x: 2, lb: 4, rb: 5, menu: 9, down: 13, right: 15 };

test('tay cầm trong menu: mở cài đặt, kéo thanh trượt, B đóng, vào Chọn Ải và lui lại', async (page) => {
  await showStages(page);
  const { tap, goTo } = await fakePad(page);
  await tap(PAD.down);
  await goTo('.settings-button');
  await tap(PAD.a);
  await page.waitForSelector('dialog[open] input[type="range"]');
  await goTo('input[type="range"]');
  const value = () => page.evaluate(() => Number(document.activeElement.value));
  const before = await value();
  await tap(before > 0.5 ? 14 : PAD.right);
  assert.notEqual(await value(), before, 'chữ thập ngang phải chỉnh thanh trượt');
  await tap(PAD.b);
  await page.waitForSelector('dialog[open]', { state: 'detached' });
  await goTo('.stage-button');
  await tap(PAD.a);
  await page.waitForSelector('.stage-body[data-world]');
  await tap(PAD.down);
  await goTo('.world-region');
  await tap(PAD.a);
  await page.waitForSelector('.stage-body:not([data-world])');
  await tap(PAD.b);
  await page.waitForSelector('.stage-body[data-world]');
  await tap(PAD.b);
  await page.waitForSelector('dialog[open]', { state: 'detached' });
});

test('tay cầm với bảng thẻ: nút đang giữ không chọn thẻ cũng không thành đòn, bấm lại mới chọn; tạm dừng đi được', async (page) => {
  await start(page);
  const { hold, tap, goTo } = await fakePad(page);
  await page.evaluate(() => { engine.player.isImmortal = true; });
  await hold(PAD.x, true);
  await page.waitForFunction(() => engine.input.attackHeld);
  await page.evaluate(() => engine.bus.emit('cmd:level-up', {}));
  await page.waitForSelector('.draft-panel');
  await page.waitForTimeout(700);
  assert.equal(await page.locator('.draft-panel').count(), 1, 'nút giữ từ trước không được chọn thẻ');
  await hold(PAD.x, false);
  // X không làm gì ở bảng thẻ, và A khi chưa chọn thẻ nào cũng vậy.
  await tap(PAD.x);
  await tap(PAD.a);
  assert.equal(await page.locator('.draft-panel').count(), 1);
  await tap(PAD.right);
  await goTo('.draft-card');
  await page.waitForTimeout(500);
  await hold(PAD.a, true);
  await page.waitForSelector('.draft-panel', { state: 'detached' });
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => engine.input.dashHeld), false, 'A chọn thẻ không được thành lướt');
  await hold(PAD.a, false);
  await tap(PAD.menu);
  await page.waitForSelector('.pause-card');
  await goTo('.pause-card button:nth-of-type(3)');
  await tap(PAD.a);
  await page.waitForSelector('dialog[open]');
  await tap(PAD.b);
  await page.waitForSelector('dialog[open]', { state: 'detached' });
  await tap(PAD.b);
  await page.waitForSelector('.pause-card', { state: 'detached' });
});

test('tay cầm với rương, Cơ Duyên, Thiên Nghịch Châu và bảng tổng kết', async (page) => {
  await start(page);
  const { tap, goTo } = await fakePad(page);
  await page.evaluate(() => { engine.player.isImmortal = true; engine.events.emit('chest:collected'); });
  await page.waitForSelector('.chest');
  await page.waitForTimeout(600);
  await tap(PAD.a); // Bỏ qua vòng quay.
  await page.waitForSelector('.chest[data-done="true"]');
  await page.waitForTimeout(600);
  await tap(PAD.a);
  await page.waitForSelector('.chest', { state: 'detached' });
  await page.evaluate(() => { engine.boons.isEnabled = true; engine.run.offerBoons(); });
  await page.waitForSelector('.draft-panel');
  await tap(PAD.right);
  await goTo('.draft-card');
  await tap(PAD.a);
  await page.waitForSelector('.draft-panel', { state: 'detached' });
  await page.evaluate(() => { engine.run.isPearlEnabled = true; engine.run.grantPearl(); engine.run.offerPearl(); });
  await page.waitForSelector('.pearl-card');
  await page.waitForTimeout(1500);
  await tap(PAD.right);
  await goTo('.pearl-actions button');
  await tap(PAD.a);
  await page.waitForSelector('.pearl-card', { state: 'detached' });
  await page.evaluate(() => { engine.player.isImmortal = false; });
  await lose(page);
  await tap(PAD.down);
  await goTo('.summary-actions button:last-of-type');
  await tap(PAD.a);
  await page.waitForSelector('.start-screen');
});

test('tay cầm ở thôn: View mở bảng nhân vật, RB đổi tab, B đóng', async (page) => {
  await enterVillage(page);
  const { tap } = await fakePad(page);
  await tap(8);
  await page.waitForSelector('dialog[open] [role="tablist"]');
  const tab = () => page.locator('dialog[open] [role="tab"][aria-selected="true"]').getAttribute('data-tab');
  const before = await tab();
  await tap(PAD.rb);
  assert.notEqual(await tab(), before);
  await tap(PAD.b);
  await page.waitForSelector('dialog[open]', { state: 'detached' });
});

test('file lưu: xuất ra đã mã hoá, nhập vào ô khác giữ nguyên, ghi đè phải hỏi, file bị sửa thì bị từ chối', async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.stones = 1234; draft.cultivation = 5; } });
    engine.run.emitSave();
  });
  await page.getByRole('button', { name: /Ô lưu/ }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Xuất file' }).first().click()]);
  const file = readFileSync(await download.path());
  assert.ok(download.suggestedFilename().endsWith('.tysave'));
  assert.equal(file.subarray(0, 8).toString(), 'TYSAVE01');
  assert.ok(!file.includes('stones') && !file.includes('cultivation'), 'file chưa được mã hoá');
  const importInto = async (slot, buffer) => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Nhập file' }).nth(slot).click()]);
    await chooser.setFiles({ name: 'save.tysave', mimeType: 'application/octet-stream', buffer });
  };
  const read = (slot) => page.evaluate((at) => { const save = engine.saves.loadSlot(at); return save && [save.stones, save.cultivation]; }, slot);
  await importInto(1, file);
  await page.getByText('Đã nhập file vào ô 2.').waitFor();
  assert.deepEqual(await read(1), [1234, 5]);
  // Ô đã có dữ liệu thì hỏi trước, huỷ thì không đổi.
  await page.evaluate(() => engine.saves.transact(1, { apply: (draft) => { draft.stones = 7; } }));
  await importInto(1, file);
  await page.getByRole('button', { name: 'Giữ lại' }).click();
  assert.deepEqual(await read(1), [7, 5]);
  await importInto(1, file);
  await page.getByRole('button', { name: 'Ghi đè ô 2' }).click();
  await page.waitForFunction(() => engine.saves.loadSlot(1).stones === 1234);
  const broken = Buffer.from(file);
  broken[broken.length - 1] ^= 1;
  await importInto(2, broken);
  await page.getByText('Không đọc được file.', { exact: false }).waitFor();
  assert.equal(await read(2), null);
});

test('tâm ma: chọn chiêu ở tab Độ kiếp, có Giáng Long Chưởng, gọi mưa không làm người chơi chậm', async (page) => {
  await enterVillage(page);
  await page.evaluate(() => engine.player.position.set(-21.5, 0, 0.4));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.locator('.rite-loadout').click();
  assert.equal(await page.locator('.loadout-tiles').count(), 1);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.loadout-bar', { state: 'detached' });
  assert.equal(await page.locator('.rite-loadout').count(), 1);
  await page.keyboard.press('Escape');
  await enterDuel(page);
  const state = await page.evaluate(() => {
    engine.player.invulnerable = 1e6;
    window.drive(14);
    const foe = engine.boss.current;
    return {
      palm: foe.definition.specials.some((special) => special.kind === 'mimic' && special.spell === 'dragon'),
      rain: engine.foeRain.isRaining, haste: foe.haste,  own: engine.rain.isRaining,
    };
  });
  assert.deepEqual([state.palm, state.rain, state.haste, state.own], [true, true, 1.3, false]);
});

test('chương 2: sang Phường thị, lĩnh thưởng ở bảng treo thưởng rồi về thôn', async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:rung_thon', 'stage:co_dam', 'challenge:foundation']; draft.foundation = 'pham'; draft.story = ['prologue', 'film_thien_chau', 'situ_awaken']; draft.stones = 0; draft.bounties = { hunt: 2000, champions: 2, victory: 0 }; } });
    engine.run.openSlot();
    engine.bus.emit('cmd:village', { hub: 'market' });
  });
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE' && engine.run.hub === 'market');
  assert.equal(await page.evaluate(() => engine.arena.current.halfSize), 16.5);
  await page.evaluate(() => engine.player.blinkTo(0, -8.5));
  await page.waitForSelector('.village-talk');
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Lĩnh thưởng' }).click();
  await page.waitForFunction(() => engine.saves.loadSlot(0).bounties.hunt === 0);
  assert.equal(await page.evaluate(() => engine.saves.loadSlot(0).stones), 6000);
  // Số dư chạy tăng tới đúng số, đếm một lần lĩnh, linh thạch bay xong thì gỡ hết.
  await page.locator('.goods-wallet b', { hasText: '6.000' }).waitFor();
  assert.equal(await page.evaluate(() => engine.saves.loadSlot(0).bountyClaims.hunt), 1);
  await page.waitForFunction(() => !document.querySelector('.bounty-stone'));
  // Lệnh kế cần nhiều hơn và thưởng cao hơn.
  await page.locator('.bounty-card', { hasText: '0/3.000' }).waitFor();
  assert.match(await page.locator('.bounty-card[aria-pressed="true"]').innerText(), /Lệnh thứ 2[\s\S]*8\.400/);
  // Việc chưa đủ số thì gọi thẳng cũng không được tiền.
  await page.evaluate(() => engine.bus.emit('cmd:bounty-claim', { id: 'champions' }));
  assert.equal(await page.evaluate(() => engine.saves.loadSlot(0).stones), 6000);
  await page.keyboard.press('Escape');
  await page.evaluate(() => engine.player.blinkTo(0, 2));
  // Nút cũ của bảng treo thưởng còn trên màn hình một nhịp, nên phải đợi đúng nhãn của truyền tống trận.
  await page.locator('.village-talk', { hasText: 'Chọn Ải' }).waitFor();
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Về thôn' }).click();
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE' && engine.run.hub === 'village');
});

test('chương 2 cốt truyện: vào ải 1 nghe cầu nối, xem phim mở chương, nghe thoại rồi mới vào trận; ải cuối thắng rồi về thôn thì chiếu phim kết một lần', async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:co_dam']; draft.foundation = 'pham'; } });
    engine.run.openSlot();
    engine.bus.emit('cmd:start', { stage: 'ha_son' });
  });
  const phase = () => page.evaluate(() => engine.run.phase);
  await page.waitForSelector('.dialogue');
  assert.match(await page.locator('.dialogue h2').innerText(), /Tư Đồ Nam/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.prologue');
  assert.equal(await phase(), 'MENU');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.dialogue');
  await page.waitForSelector('.prologue', { state: 'detached' });
  assert.match(await page.locator('.dialogue p').textContent(), /hết luật/);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'ha_son');
  assert.match(await page.locator('.battle-line').innerText(), /Tư Đồ Nam\s*Chúng nhìn túi của ngươi/);
  const { story } = (await saved(page, 'slot-1')).data;
  for (const flag of ['chapter_bridge', 'film_chuong2_mo', 'ha_son_intro']) assert.ok(story.includes(flag), flag);

  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:co_dam', 'stage:huyet_cuu']; } });
    engine.saves.addStory(0, 'film_thien_chau');
    engine.run.openSlot();
    engine.bus.emit('cmd:village', {});
  });
  await page.waitForSelector('.prologue');
  assert.match(await page.locator('.prologue-lines').innerText(), /Thân xác tan thành tro/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.prologue', { state: 'detached' });
  await page.waitForSelector('.prologue-dawn', { state: 'detached' });
  assert.equal(await phase(), 'VILLAGE');
  assert.equal(await page.evaluate(() => engine.story.isFilmPlaying), false);
  assert.ok((await saved(page, 'slot-1')).data.story.includes('film_chuong2_ket'));
});

test('chương 2 cốt truyện: ải 8 có lời dẫn lúc boss ra, hai câu ở mỗi mốc và câu của Tư Đồ Nam khi sắp hết giờ', async (page) => {
  await page.evaluate(() => {
    engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:co_dam', 'stage:thon_chay']; draft.foundation = 'pham'; } });
    engine.saves.addStory(0, 'film_huyet_cuu');
    engine.run.openSlot();
    engine.bus.emit('cmd:start', { stage: 'huyet_cuu' });
  });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'huyet_cuu');
  await page.evaluate(() => { engine.player.isImmortal = true; engine.boss.summon('dang_hoa_nguyen'); });
  await page.waitForFunction(() => engine.boss.boss && engine.boss.isLanded, null, { timeout: 40000 });
  const line = async (pattern) => {
    await page.waitForFunction((source) => new RegExp(source).test(document.querySelector('.battle-line')?.textContent ?? ''), pattern, { timeout: 30000 });
  };
  await page.evaluate(() => { engine.boss.survived = 39.9; });
  await line('Thiết Trụ');
  await page.evaluate(() => { engine.boss.survived = 79.9; });
  await line('Đôi mắt đó');
  await page.evaluate(() => { engine.boss.survived = 107.9; });
  await line('Tư Đồ Nam.*Thân này không giữ được');
});

test('chương 2: còn Ngưng Khí thì không vào được ải, không sang được Phường thị, không mặc được đồ Trúc Cơ', async (page) => {
  const result = await page.evaluate(async () => {
    const { createGear } = await import('/src/engine/systems/Gear.ts');
    // Ô lưu cũ: đã hạ rồng, đang mặc sẵn một món Trúc Cơ mà chưa đột phá.
    engine.saves.transact(0, { apply: (draft) => {
      draft.milestones = ['stage:co_dam', 'stage:ha_son'];
      draft.gear = { items: [{ ...createGear('ocean_sword', 'common', () => 0.5), uid: 1 }], equipped: { sword: 1 }, overflow: [], nextUid: 2, pity: 0 };
    } });
    engine.run.openSlot();
    const worn = () => engine.saves.loadSlot(0).gear.equipped.sword ?? null;
    const read = () => [engine.run.isOpen('ha_son'), engine.run.isOpen('no_cu'), engine.run.canVisitMarket];
    const stripped = worn();
    engine.run.currentPhase = 'VILLAGE';
    engine.bus.emit('cmd:gear-equip', { uid: 1 });
    const refused = worn();
    const before = read();
    engine.saves.transact(0, { apply: (draft) => { draft.foundation = 'pham'; } });
    engine.bus.emit('cmd:gear-equip', { uid: 1 });
    return { stripped, refused, before, worn: worn(), after: read() };
  });
  assert.deepEqual(result, { stripped: null, refused: null, before: [false, false, false], worn: 1, after: [true, true, true] });
});

test('chương 2: mở sau khi hạ rồng, quái kháng, sợ hệ và né đòn, rơi trang bị Trúc Cơ, tu Trúc Cơ cộng chỉ số, ải cũ bị áp chế', async (page) => {
  const result = await page.evaluate(async () => {
    const { engine } = window;
    engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:co_dam']; draft.foundation = 'pham'; draft.stones = 1e6; } });
    for (const flag of ['chapter_bridge', 'film_chuong2_mo', 'ha_son_intro']) engine.saves.addStory(0, flag);
    engine.run.openSlot();
    engine.bus.emit('cmd:start', { stage: 'ha_son' });
    return true;
  });
  assert.equal(result, true);
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.stage === 'ha_son');
  const fight = await page.evaluate(() => {
    cancelAnimationFrame(engine.frame);
    const random = Math.random;
    const hit = (element) => {
      const enemy = engine.enemies.acquire();
      enemy.spawn('de_tu', 0, -10, { hp: 1e6, damage: 0, speed: 1 });
      const before = enemy.currentHp;
      engine.combat.hurt(enemy, { damage: 100, knockback: 0, directionX: 1, directionZ: 0, noAffliction: true, element }, 0xffffff, 'slash');
      const lost = Math.round(before - enemy.currentHp);
      enemy.vanish();
      return lost;
    };
    Math.random = () => 0.99;
    const plain = hit(undefined);
    const resisted = hit('metal') / plain;
    const feared = hit('fire') / plain;
    Math.random = () => 0;
    engine.statSheet.set('test', [{ stat: 'critChance', add: -1, from: 'foundation' }]);
    const dodged = hit(undefined);
    engine.statSheet.set('test', [{ stat: 'critChance', add: -1, from: 'foundation' }, { stat: 'accuracy', add: 0.2, from: 'foundation' }]);
    const aimed = hit(undefined) > 0;
    Math.random = random;
    engine.statSheet.set('test', []);
    engine.lastTime = performance.now();
    engine.frame = requestAnimationFrame(engine.tick);
    return { resisted: Math.round(resisted * 100) / 100, feared: Math.round(feared * 100) / 100 > 1, dodged, aimed };
  });
  assert.deepEqual(fight, { resisted: 0.8, feared: true, dodged: 0, aimed: true });
  const after = await page.evaluate(async () => {
    const { GEAR_DROP } = await import('/src/data/gear.ts');
    GEAR_DROP.finaleCounts.splice(0, 2, 0, 1); // Tinh anh cuối rơi 1 đến 2 món: ép ra 2.
    const enemy = engine.enemies.acquire();
    enemy.spawn('de_tu', 0, -10, { hp: 1, damage: 0, speed: 1 });
    enemy.isFinale = true;
    engine.run.dropGear(enemy);
    enemy.vanish();
    const realms = engine.run.loot.map((item) => item.realm);
    engine.run.openVillage?.();
    return { realms, suppression: engine.run.suppression };
  });
  assert.deepEqual(after, { realms: [2, 2], suppression: 1 });
  await page.evaluate(() => { engine.bus.emit('cmd:menu', {}); engine.bus.emit('cmd:village', {}); });
  await page.waitForFunction(() => engine.run.phase === 'VILLAGE');
  const trained = await page.evaluate(() => {
    const before = engine.statSheet.values.accuracy;
    engine.bus.emit('cmd:foundation-train', {});
    const save = engine.saves.loadSlot(0);
    return { step: save.foundationStep, paid: save.stones <= 1e6 - 12000, gain: Math.round((engine.statSheet.values.accuracy - before) * 100) };
  });
  assert.deepEqual(trained, { step: 1, paid: true, gain: 2 });
  assert.equal(await page.evaluate(() => { engine.run.currentStage = 'rung_thon'; return engine.run.suppression; }), 0.4);
});

test('ải 7 và 8 Chương 2: thôn cháy, hồn nô đầu đàn, Đằng Hoá Nguyên không hạ được, trụ đủ giờ là thắng', async (page) => {
  const enter = async (stage) => {
    await page.evaluate((stage) => {
      engine.saves.transact(0, { apply: (draft) => { draft.milestones = ['stage:co_dam', 'stage:quyet_minh', 'stage:thon_chay']; draft.foundation = 'pham'; } });
      engine.run.openSlot();
      engine.bus.emit('cmd:start', { stage });
    }, stage);
    await page.waitForFunction((stage) => engine.run.phase === 'PLAYING' && engine.run.stage === stage, stage, { timeout: 30000 });
  };
  await enter('thon_chay');
  const burning = await page.evaluate(() => ({
    arena: engine.difficulty.stage.arena, finale: engine.difficulty.finale,
    flames: Boolean(engine.scene.getObjectByName('flames')),
  }));
  assert.deepEqual(burning, { arena: 'thon_chay', finale: 'hon_no_chua', flames: true });

  await page.evaluate(() => engine.bus.emit('cmd:menu', {}));
  await enter('huyet_cuu');
  const fight = await page.evaluate(() => {
    const { boss, player, spawner, combat } = engine;
    cancelAnimationFrame(engine.frame);
    engine.encounters.isEnabled = engine.boons.isEnabled = false;
    player.isImmortal = true;
    engine.skills.update = () => {};
    spawner.breather = Infinity;
    const run = (seconds) => { for (let i = 0; i < seconds * 60; i++) engine.simulate(1 / 60); };
    boss.summon('dang_hoa_nguyen');
    for (let i = 0; i < 1200 && boss.timeLeft === null; i++) engine.simulate(1 / 60);
    for (let i = 0; i < 1200 && boss.current.isDropping; i++) engine.simulate(1 / 60);
    const enemy = boss.current;
    run(1);
    combat.hurt(enemy, { damage: 1e9, knockback: 0, directionX: 1, directionZ: 0, isFixed: true, noAffliction: true }, 0xffffff, 'slash');
    const survivor = { alive: enemy.isAlive, share: Math.round((enemy.currentHp / enemy.maxHp) * 10) / 10, left: Math.ceil(boss.timeLeft) };
    run(45);
    const early = enemy.phaseIndex;
    run(40);
    const late = enemy.phaseIndex;
    run(40);
    engine.lastTime = performance.now();
    engine.frame = requestAnimationFrame(engine.tick);
    return { ...survivor, early, late, result: engine.run.result };
  });
  assert.deepEqual(fight, { alive: true, share: 0.6, left: 119, early: 1, late: 2, result: 'VICTORY' });
});

test('bạch phát: mở sau ải 7, đổi tóc đen lại được, lưu theo ô', async (page) => {
  const result = await look(page, () => {
    const save = () => engine.saves.loadSlot(engine.saves.activeSlot);
    engine.bus.emit('cmd:start', { stage: 'stage_1' });
    engine.saves.addMilestones(engine.saves.activeSlot, ['stage:thon_chay']);
    const opened = { black: save()?.blackHair, has: save()?.milestones.includes('stage:thon_chay') };
    engine.saves.setBlackHair(engine.saves.activeSlot, true);
    const off = save()?.blackHair;
    engine.player.rig.setWhiteHair(true);
    return { ...opened, off };
  });
  assert.deepEqual(result, { black: false, has: true, off: true });
  await page.evaluate(() => { window.location.hash = '#thu/bach-phat'; });
  await page.waitForFunction(() => engine.run.currentStage === 'huyet_cuu' && engine.player.rig.sheetData !== null);
  await look(page, () => window.drive(1));
});

test('truy nã: thanh đầy, báo trước, toán truy sát ra, hạ thủ lĩnh được thưởng', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/truy-na'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.currentStage === 'truy_sat');
  const warned = await look(page, () => { engine.player.isImmortal = true; window.drive(0.5); return engine.wanted.state; });
  assert.equal(warned, 'warned');
  await page.waitForSelector('.wanted-bar[data-state="warned"]');
  const hunt = await look(page, () => {
    window.drive(5.5);
    return { state: engine.wanted.state, leaders: engine.wanted.leaders.map((enemy) => enemy.championId), guards: engine.enemies.active.filter((enemy) => enemy.id === 'gia_tuong' && !enemy.championId).length };
  });
  assert.equal(hunt.state, 'hunting');
  assert.deepEqual(hunt.leaders, ['truy_binh', 'truy_binh']);
  assert.ok(hunt.guards >= 6, String(hunt.guards));
  const spared = await look(page, () => {
    const guards = () => engine.enemies.active.filter((enemy) => enemy.isHunter && enemy.isAlive).length;
    const before = guards();
    engine.extreme.fill();
    engine.castExtreme();
    const isStunned = engine.enemies.active.some((enemy) => enemy.isHunter && enemy.isStunned);
    window.drive(2);
    return { before, after: guards(), isStunned, state: engine.extreme.state };
  });
  assert.equal(spared.state, 'active');
  assert.equal(spared.isStunned, false);
  const result = await look(page, () => {
    // Phòng thử không cất thưởng; tạm coi là ván thật để kiểm tra phần cộng.
    Object.defineProperty(engine.run, 'isCounted', { get: () => true, configurable: true });
    const before = { earned: engine.run.earned, crystals: engine.run.crystalLoot[2] };
    for (let i = 0; i < 40 && engine.wanted.leaders.length; i++) {
      engine.combat.hurt(engine.wanted.leaders[0], { damage: 1e6, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
      window.drive(0.05);
    }
    const gained = { state: engine.wanted.state, earned: engine.run.earned - before.earned, crystals: engine.run.crystalLoot[2] - before.crystals };
    delete engine.run.isCounted;
    return gained;
  });
  assert.equal(result.state, 'caught');
  assert.ok(result.earned >= 900, String(result.earned));
  assert.ok(result.crystals >= 2, String(result.crystals));
  await page.waitForSelector('.wanted-bar[data-state="caught"]');
});

test('truy nã: tinh anh cuối thì giữ, boss tới thì toán săn rút lui, hạ ít quái thì thoát', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/truy-na'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.run.currentStage === 'truy_sat');
  const result = await look(page, () => {
    engine.player.isImmortal = true;
    window.drive(6);
    const hunters = () => engine.enemies.active.filter((enemy) => enemy.isHunter && enemy.isAlive).length;
    const before = { state: engine.wanted.state, hunters: hunters() };
    // Phòng thử không ra đợt quái, nên báo lượt boss thẳng. Ải này kết bằng tinh anh cuối nên toán săn ở lại.
    engine.wanted.context.events.emit('boss:due', null);
    window.drive(1);
    const kept = engine.wanted.state;
    // Giả làm ải có boss.
    Object.defineProperty(engine.difficulty, 'finale', { get: () => undefined, configurable: true });
    engine.wanted.context.events.emit('boss:due', null);
    window.drive(1);
    const after = { state: engine.wanted.state, hunters: hunters(), leaders: engine.wanted.leaders.length };
    // Nạp thanh bằng tay: 100 quái đã ra, hạ `kills` con, xét ở phần `progress` của ải.
    const total = engine.difficulty.durationMinutes * 60;
    const charge = (kills, progress) => {
      engine.wanted.reset();
      engine.spawner.spawnedCount = 100;
      engine.difficulty.elapsed = total * progress;
      engine.wanted.update(0, { isRunning: true });
      engine.wanted.kills = kills;
      engine.wanted.update(0, { isRunning: true });
      return engine.wanted.state;
    };
    delete engine.difficulty.finale;
    return { kept, before, after, eager: charge(90, 0.6), slow: charge(40, 0.75), escaped: charge(40, 0.82) };
  });
  assert.equal(result.before.state, 'hunting');
  assert.ok(result.before.hunters >= 2, String(result.before.hunters));
  assert.equal(result.kept, 'hunting');
  assert.deepEqual(result.after, { state: 'fled', hunters: 0, leaders: 0 });
  assert.deepEqual([result.eager, result.slow, result.escaped], ['warned', 'charging', null]);
});

test('Cực Cảnh: nạp sát ý, bật bằng V, nhanh hơn, làm boss khựng rồi tắt', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/cuc-canh'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.enemies.active.some((enemy) => enemy.id === 'dang_hoa_nguyen'));
  await look(page, () => { engine.player.isImmortal = true; window.drive(4); });
  const before = await look(page, () => ({ state: engine.extreme.state, speed: engine.statSheet.values.moveSpeed }));
  await page.keyboard.press('v');
  const result = await look(page, () => {
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_hoa_nguyen');
    window.drive(0.1);
    const active = { state: engine.extreme.state, speed: engine.statSheet.values.moveSpeed, haste: engine.player.haste };
    boss.endSpecial();
    engine.combat.hurt(boss, { damage: 500, knockback: 0, directionX: 1, directionZ: 0 }, 0xffffff, 'slash');
    window.drive(0.05);
    const stunned = boss.isStunned;
    for (let i = 0; i < 110 && engine.extreme.state === 'active'; i++) window.drive(0.1);
    const after = { state: engine.extreme.state, speed: engine.statSheet.values.moveSpeed, charge: engine.extreme.charge };
    engine.events.emit('player:perfectBlock', null);
    window.drive(0.1);
    // Boss đã ra nên có 2 + 2 lượt; dùng nốt ba lượt thì hết, không nạp được nữa.
    const left = engine.extreme.uses;
    const charged = engine.extreme.charge;
    for (let use = 0; use < 3; use++) {
      engine.extreme.fill();
      engine.extreme.activate();
      for (let i = 0; i < 150 && engine.extreme.state === 'active'; i++) window.drive(0.1);
    }
    engine.events.emit('player:perfectBlock', null);
    const spent = { state: engine.extreme.state, uses: engine.extreme.uses, charge: engine.extreme.charge };
    return { active, stunned, after, charged, left, spent };
  });
  assert.equal(before.state, 'ready');
  assert.ok(result.active.state === 'active' && result.active.speed > before.speed && result.active.haste > 1, JSON.stringify(result.active));
  assert.ok(result.stunned, 'đòn đầu phải làm boss khựng');
  assert.deepEqual([result.after.state, result.after.speed], ['charging', before.speed]);
  assert.ok(result.after.charge < 0.1, String(result.after.charge));
  assert.ok(result.charged >= 0.5);
  assert.equal(result.left, 3);
  assert.deepEqual(result.spent, { state: 'spent', uses: 0, charge: 0 });
});

test('Cực Cảnh: sét Tử đi từng con, tối đa 3 tia, chừa Thạch Ma, chữ Tử một lần', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/sat-tu'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.enemies.active.some((enemy) => enemy.id === 'yeu_lang'));
  await look(page, () => {
    engine.player.isImmortal = true;
    engine.skills.update = () => {};
    window.words = 0;
    engine.bus.on('extreme:death', () => { window.words++; });
    window.drive(1);
  });
  await page.keyboard.press('v');
  const first = await look(page, () => {
    const count = (rank) => engine.enemies.active.filter((enemy) => enemy.isAlive && enemy.definition.rank === rank).length;
    const before = { minion: count('minion'), elite: count('elite') };
    window.drive(2.3);
    const roaming = count('minion');
    window.drive(1);
    return { before, roaming, minion: count('minion') };
  });
  await page.locator('.death-word').waitFor({ state: 'attached' });
  const last = await look(page, () => {
    window.drive(14);
    const count = (rank) => engine.enemies.active.filter((enemy) => enemy.isAlive && enemy.definition.rank === rank).length;
    return { minion: count('minion'), elite: count('elite'), words: window.words };
  });
  // Tia còn quấn người và lượn khắp sân thì chưa con nào chết; sau đó đi từng con nên mới hạ được vài con.
  assert.equal(first.roaming, first.before.minion, JSON.stringify(first));
  const early = first.before.minion - first.minion;
  assert.ok(early >= 1 && early <= 4, JSON.stringify(first));
  assert.equal(first.before.minion - last.minion, 30, JSON.stringify(last));
  assert.equal(last.elite, first.before.elite);
  assert.equal(last.words, 1);
});

test('boss Đằng Hoá Nguyên: chưởng để lại hố chậm, phiên quét hai nửa, xích làm chậm, vòng hồn, Che Trời và Vạn Hồn Thiên La', async (page) => {
  await page.evaluate(() => { window.location.hash = '#thu/dang-hoa'; });
  await page.waitForFunction(() => engine.run.phase === 'PLAYING' && engine.enemies.active.some((enemy) => enemy.id === 'dang_hoa_nguyen'));
  const result = await look(page, () => {
    const { player, combat, venomPools } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_hoa_nguyen');
    player.isImmortal = true;
    engine.skills.update = () => {};
    const taken = [];
    const hit = combat.hitPlayer.bind(combat);
    combat.hitPlayer = (incoming) => { taken.push(incoming); return hit(incoming); };
    // Ép boss tung đúng một đòn, người chơi đứng yên cách 4 đơn vị.
    const cast = (kind) => {
      boss.endSpecial();
      for (let i = 0; i < 20; i++) window.drive(0.1);
      taken.length = 0;
      venomPools.reset();
      const at = boss.specialList.findIndex((special) => special.kind === kind);
      let started = false;
      for (let i = 0; i < 600; i++) {
        if (!started) {
          boss.position.set(0, 0, 0);
          player.position.set(4, 0, 0);
          boss.specialIndex = at;
          boss.specialCooldown = 0;
        }
        window.drive(0.05);
        if (boss.special?.kind === kind && boss.specialPhase !== 'NONE') started = true;
        else if (started) break;
      }
      return { started, hits: taken.length, slowed: taken.some((incoming) => incoming.slow > 0) };
    };
    const palm = cast('ghostPalm');
    const pits = venomPools.mesh.count > 0;
    const sweep = cast('bannerSweep');
    const smoke = venomPools.mesh.count;
    const chain = cast('stoneSpikes');
    const ring = cast('soulRing');
    combat.hitPlayer = hit;
    return { palm: palm.started && palm.hits > 0, pits, sweep: sweep.started && sweep.hits > 0, smoke: smoke > 0, chain: chain.started && chain.slowed, ring: ring.started };
  });
  assert.deepEqual(result, { palm: true, pits: true, sweep: true, smoke: true, chain: true, ring: true });

  for (const [hash, kind] of [['dang-hoa-2', 'skyDevour'], ['dang-hoa-3', 'soulBanner']]) {
    await page.evaluate((hash) => { window.location.hash = '#thu/' + hash; }, hash);
    await page.waitForTimeout(500);
    const cast = await page.evaluate((kind) => {
      const phase = kind === 'skyDevour' ? 1 : 2;
      engine.player.isImmortal = true;
      engine.skills.update = () => {};
      for (let i = 0; i < 500; i++) {
        window.drive(0.1);
        const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_hoa_nguyen' && enemy.isAlive);
        if (boss?.phaseIndex === phase && boss.special?.kind === kind && boss.specialPhase === 'ACTIVE') return true;
      }
      return false;
    }, kind);
    assert.equal(cast, true, kind);
  }

  // Vạn Hồn Thiên La: trụ mọc đủ gần để đi phá kịp, và cú nổ đỡ hoàn hảo được.
  const net = await page.evaluate(() => {
    const { combat, soulRite } = engine;
    const boss = engine.enemies.active.find((enemy) => enemy.id === 'dang_hoa_nguyen');
    for (let i = 0; i < 200 && soulRite.pillarsLeft === 0; i++) window.drive(0.1);
    const far = Math.max(...soulRite.pillars.map((pillar) => Math.hypot(pillar.position.x, pillar.position.z)));
    let blast = null;
    const hit = combat.hitPlayer.bind(combat);
    let result = null;
    combat.hitPlayer = (incoming) => { const done = hit(incoming); if (incoming.crush) { blast = incoming; result = done; } return done; };
    // Dựng trận đỡ ngay trước cú nổ (6 khung hình cuối): đỡ hoàn hảo.
    const { ritual, fuse } = boss.special;
    for (let i = 0; i < 3000 && boss.special?.kind === 'soulBanner'; i++) {
      engine.input.setVirtualBlock(boss.specialTime >= ritual + fuse - 0.1);
      window.drive(1 / 60);
    }
    engine.input.setVirtualBlock(false);
    combat.hitPlayer = hit;
    return { reachable: far < 7.5, guardable: blast?.pierces === true, result };
  });
  assert.deepEqual(net, { reachable: true, guardable: true, result: 'PERFECT_BLOCK' });
});

test('quái con Chương 2: con nào cũng đánh trúng người đứng yên bằng đòn riêng, xiềng làm chậm, lưới giữ chân, đao quay về', async (page) => {
  await startStage(page, 'rung_thon');
  const result = await look(page, () => {
    const { enemies, player, bullets, spawner } = engine;
    cancelAnimationFrame(engine.frame);
    player.isImmortal = true;
    engine.skills.update = () => {}; // Kỹ năng tự đánh có thể ngắt đòn hoặc giết con quái.
    spawner.breather = Infinity;
    const ids = ['hon_no', 'tan_tu_cuop', 'gia_tuong', 'phu_su', 'no_thu', 'thiet_khoi', 'huyet_lang', 'chuong_thiem', 'vu_xa', 'oan_hoa', 'cot_ma'];
    const seen = {};
    const receive = player.receiveHit;
    for (const id of ids) {
      for (const enemy of enemies.active) enemy.position.set(500, 0, 500);
      engine.enemyAttacks.reset();
      bullets.reset();
      engine.venomPools.reset();
      engine.trenches.reset();
      player.position.set(0, 0, 0);
      player.knockback.set(0, 0);
      const enemy = enemies.acquire();
      enemy.spawn(id, 4.2, 0, { hp: 500, damage: 1, speed: 1 });
      enemy.specialCooldown = 0; // Ra đòn ngay, trước khi kịp áp sát.
      const state = seen[id] = { hits: 0, slow: 0, root: 0, returned: false, kinds: new Set() };
      player.receiveHit = function (hit) { const done = receive.call(this, hit); if (done === 'HIT') state.hits++; return done; };
      for (let i = 0; i < 16 * 60; i++) {
        engine.simulate(1 / 60);
        if (enemy.specialPhase !== 'NONE') state.kinds.add(enemy.special.art);
        state.slow = Math.max(state.slow, player.slowTime);
        state.root = Math.max(state.root, player.rootTime);
        state.returned ||= bullets.bullets.active.some((bullet) => bullet.isReturning);
      }
      delete player.receiveHit;
      state.kinds = [...state.kinds];
    }
    engine.frame = requestAnimationFrame(engine.tick);
    return seen;
  });
  for (const [id, state] of Object.entries(result)) assert.ok(state.hits > 0 && state.kinds.length > 0, `${id} không đánh trúng: ${JSON.stringify(state)}`);
  assert.ok(result.hon_no.slow > 0, 'xiềng không làm chậm');
  assert.ok(result.gia_tuong.root > 0, 'lưới không giữ chân');
  assert.deepEqual(result.gia_tuong.kinds.sort(), ['net', 'spear']);
  assert.ok(result.tan_tu_cuop.returned && result.thiet_khoi.returned, 'đao và chuỳ không quay về');
});

const startedAt = performance.now();
const { browser, address, close } = await openBrowser(['--mute-audio', '--ignore-gpu-blocklist']);
let failures = 0;
const queue = tests.filter((item) => item.name.toLowerCase().includes(filter));
const work = async () => {
  for (let item = queue.shift(); item; item = queue.shift()) {
    const { name, run } = item;
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    const from = performance.now();
    try {
      await openGame(page);
      await run(page);
      assert.deepEqual(errors, [], 'có lỗi trong console');
      console.log(`  đạt   ${name} (${((performance.now() - from) / 1000).toFixed(1)}s)`);
    } catch (error) {
      failures++;
      console.error(`  HỎNG  ${name}\n${error.stack}${errors.length ? `\nConsole: ${errors.join('\n')}` : ''}`);
    }
    await context.close();
  }
};
try {
  await Promise.all(Array.from({ length: WORKERS }, work));
} finally {
  await close();
}
console.log(`${failures === 0 ? 'Đạt hết' : `Hỏng ${failures} bài`}, ${((performance.now() - startedAt) / 1000).toFixed(0)} giây.`);
process.exitCode = failures === 0 ? 0 : 1;
