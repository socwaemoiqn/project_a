/**
 * Máy chơi thử cho skill balance-game: chạy nhanh các ván 10 phút trong trang game và so với mục tiêu.
 * Gọi bằng Playwright MCP `browser_run_code_unsafe` với `filename`. Cần dev server ở cổng 5173.
 * Script đọc trực tiếp trường private của SandboxEngine, nên đổi tên trường trong engine thì phải sửa ở đây.
 */
async (page) => {
  const URL = 'http://localhost:5173/';
  const MINUTES = 10;
  const RUNS = 4;
  /** kite: chạy vòng, chém, tung chiêu. idle: đứng yên, chỉ có vũ khí tự động. */
  const PLANS = [
    { preset: 'swordCultivator', mode: 'kite' },
    { preset: 'spellCultivator', mode: 'kite' },
    { preset: 'swordCultivator', mode: 'idle' },
  ];
  /** Mục tiêu [thấp nhất, cao nhất], tính trên trung bình các ván. */
  const TARGETS = {
    kite: { levelAt1: [3, 5], levelAt5: [13, 19], levelAt10: [22, 32], deathsBy3: [0, 2], deathsBy10: [3, 14], maxedAt: [330, 600] },
    idle: { deathsBy3: [2, 12], deathsBy10: [15, 80] },
  };

  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto(URL);
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    // Phải dùng đúng địa chỉ module mà trang đã tải, nếu không sẽ nhận một bản class khác.
    const url = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('SandboxEngine.ts'));
    const { SandboxEngine } = await import(url);
    const original = SandboxEngine.prototype.reportTelemetry;
    SandboxEngine.prototype.reportTelemetry = function (dt) { window.__engine = this; return original.call(this, dt); };
  });
  await page.waitForFunction(() => window.__engine);

  const play = (plan) => page.evaluate(({ preset, mode, minutes }) => {
    const e = window.__engine;
    cancelAnimationFrame(e.frame);
    e.bus.emit('cmd:mute', { muted: true });
    e.bus.emit('cmd:horde', { isEnabled: false });
    e.bus.emit('cmd:preset', { preset });
    for (let i = 0; i < 60; i++) e.simulate(1 / 60);
    e.bus.emit('cmd:horde', { isEnabled: true });
    const { player, combat, upgrades } = e;
    const dt = 1 / 60;
    let deaths = 0, damage = 0, damageMark = 0, killMark = combat.kills, maxedAt = null, peak = 0;
    const rows = [];
    // Hết máu thì sandbox làm đầy lại, nên đếm số lần đó là số lần chết.
    const receive = player.receiveHit;
    player.receiveHit = function (hit) {
      const before = this.currentHp;
      const result = receive.call(this, hit);
      if (result !== 'IGNORED' && this.currentHp > before) deaths++;
      return result;
    };
    const hurt = combat.hurt;
    combat.hurt = function (target, hit, ...rest) {
      const isHit = hurt.call(this, target, hit, ...rest);
      if (isHit) damage += hit.damage;
      return isHit;
    };
    const steps = minutes * 3600;
    for (let step = 1; step <= steps; step++) {
      while (upgrades.hasPending) {
        if (!e.isLevelingUp) e.offerUpgrades();
        if (!e.isLevelingUp) continue;
        // Người chơi thật chọn khá ngẫu nhiên nhưng nghiêng về vũ khí.
        const weapon = upgrades.offered.findIndex((choice) => choice.kind === 'weapon');
        const index = weapon >= 0 && Math.random() < 0.65 ? weapon : Math.floor(Math.random() * upgrades.offered.length);
        e.bus.emit('cmd:upgrade', { index });
      }
      if (mode === 'kite') {
        const angle = step * dt * 0.55;
        const dx = Math.cos(angle) * 6 - player.position.x;
        const dz = Math.sin(angle) * 5 - player.position.z;
        const length = Math.hypot(dx, dz) || 1;
        e.input.setVirtualMove(dx / length, dz / length);
        if (step % 20 === 0) e.input.press('attack');
        if (player.skillCooldown <= 0) e.input.press('skill');
      }
      e.simulate(dt);
      peak = Math.max(peak, e.enemies.active.length);
      if (maxedAt === null && Object.values(upgrades.weaponLevels).every((level) => level === 5)) maxedAt = Math.round(step * dt);
      if (step % 3600 === 0) {
        rows.push({
          minute: step / 3600, level: upgrades.level, wave: e.spawner.currentWave, deaths, peak,
          kills: combat.kills - killMark, dps: Math.round((damage - damageMark) / 60), orbs: e.pickups.orbs.active.length,
        });
        killMark = combat.kills;
        damageMark = damage;
        peak = 0;
      }
    }
    delete player.receiveHit;
    delete combat.hurt;
    e.input.setVirtualMove(0, 0);
    return { rows, maxedAt };
  }, { ...plan, minutes: MINUTES });

  const report = [];
  for (const plan of PLANS) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await play(plan));
    const mean = (pick) => Math.round((runs.reduce((sum, run) => sum + pick(run), 0) / runs.length) * 10) / 10;
    const measured = {
      levelAt1: mean((r) => r.rows[0].level), levelAt5: mean((r) => r.rows[4].level), levelAt10: mean((r) => r.rows[9].level),
      deathsBy3: mean((r) => r.rows[2].deaths), deathsBy10: mean((r) => r.rows[9].deaths),
      maxedAt: mean((r) => r.maxedAt ?? MINUTES * 60),
    };
    const misses = Object.entries(TARGETS[plan.mode])
      .filter(([key, [low, high]]) => measured[key] < low || measured[key] > high)
      .map(([key, [low, high]]) => `${key} = ${measured[key]}, cần ${low}..${high}`);
    report.push({
      plan: `${plan.preset} ${plan.mode}`, isBalanced: misses.length === 0, misses, measured,
      minutes: runs[0].rows.map((r) => `${r.minute}: cấp ${r.level}, đợt ${r.wave}, diệt ${r.kills}, dps ${r.dps}, đông nhất ${r.peak}, chết ${r.deaths}, đá ${r.orbs}`),
    });
  }
  // Tải lại để trả trang về vòng lặp bình thường.
  await page.reload();
  return report;
}
