/**
 * Máy chơi thử cho skill balance-game: chạy nhanh trọn màn chơi trong trang game và so với mục tiêu.
 * Gọi bằng Playwright MCP `browser_run_code_unsafe` với `filename`. Cần dev server ở cổng 5173.
 * Script đọc trực tiếp trường private của SandboxEngine, nên đổi tên trường trong engine thì phải sửa ở đây.
 */
async (page) => {
  const URL = 'http://localhost:5173/';
  /** Màn trong `STAGES`. */
  const STAGE_ID = 'stage_1';
  /** Thử một màn chưa có trong game, ví dụ { arena: 'hau_son', enemies: ['am_hon', 'yeu_lang'], durationMinutes: 5, maxLevel: 15, power: 1, budget: 1, boss: 'cuu_u_yeu_vuong', bossHp: 1, champions: [] }. Null là dùng `STAGE_ID`. */
  const STAGE = null;
  /** Hai chiêu mang theo cho phím E và R, mã ở `SLOTTED_SPECIAL_IDS`. */
  const LOADOUT = ['sword', 'fireSnake'];
  /** Bộ kỹ năng thường mang vào màn, mã ở `SKILL_IDS`, tối đa số ô của ô lưu (mới chơi là `BASE_SKILL_SLOTS`, phần thừa bị bỏ). Máy mở sẵn mọi kỹ năng trước khi chọn. */
  const SKILLS = ['ngu_kiem', 'kiem_tran', 'thanh_lien', 'thien_loi', 'phong_luan', 'tich_diet_chi'];
  /** Số bậc tu luyện đã lên, 0 là người mới, 26 là Ngưng Khí tầng 9 Hậu kì. */
  const CULTIVATION = 0;
  /** Thẻ Cơ Duyên: 'all' là lấy một thẻ ngẫu nhiên mỗi lần được mời, 'none' là tắt hẳn để so, 'common' là ba thẻ Phàm, 'pair' là gom các cặp mạnh. */
  const BOONS = 'all';
  /** Bỏ cuộc sau chừng này giây đánh boss. */
  const BOSS_LIMIT = 240;
  const RUNS = 4;
  /** kite: chạy vòng, tạt qua nhặt Linh Khí ở gần, chém, tung chiêu riêng và hai chiêu trong `LOADOUT`. idle: đứng yên, chỉ có kỹ năng thường. */
  /** pacts: 'none' là không bao giờ lấy Thẻ Nghịch Thiên, 'all' là thấy thì lấy. */
  const PLANS = [
    { preset: 'phamNhan', mode: 'kite', pacts: 'none' },
    { preset: 'phamNhan', mode: 'kite', pacts: 'all' },
    { preset: 'phamNhan', mode: 'idle', pacts: 'none' },
  ];
  /**
   * Mục tiêu [thấp nhất, cao nhất], tính trên trung bình các ván. Mốc thời gian là phần trăm độ dài màn, `level*` là
   * phần đường đã đi từ cấp 1 đến cấp tối đa, số lần chết quy về mỗi 10 phút. Nhờ vậy dùng chung cho mọi màn.
   */
  const TARGETS = {
    kite: { levelAt10: [0.05, 0.15], levelAt50: [0.38, 0.58], levelAt100: [0.72, 0.92], deathsBy30: [0, 2], deathsBy100: [3, 14], maxedAt: [0.45, 1], bossSeconds: [35, 80] },
    // Lấy hết Thẻ Nghịch Thiên: hạ boss nhanh hơn và chết nhiều hơn hàng `kite` cùng lần đo, nhưng không tới mức vô vọng.
    pacts: { deathsBy100: [6, 28], bossSeconds: [35, 80] },
    idle: { deathsBy30: [2, 12], deathsBy100: [15, 80] },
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

  const play = (plan) => page.evaluate(async ({ preset, mode, pacts, BOONS, LOADOUT, SKILLS, CULTIVATION, stageId, stage, bossLimit }) => {
    const e = window.__engine;
    e.bus.emit('cmd:settings', { isMuted: true });
    // Bất tử: hết máu thì đầy lại, nên đếm số lần đó là số lần chết.
    e.bus.emit('cmd:immortal', { isImmortal: true });
    e.bus.emit('cmd:preset', { preset });
    e.saves.addMilestones(e.saves.activeSlot, ['stage:trial', 'stage:rung_thon', 'stage:stage_1', 'stage:co_dam', 'champion:lang_vuong', 'champion:chu_vuong', 'champion:thach_vuong', 'champion:hon_vuong']);
    e.saves.transact(e.saves.activeSlot, { apply: (save) => { save.cultivation = CULTIVATION; } });
    e.saves.addStory(e.saves.activeSlot, 'film_co_dam'); // Không chiếu phim giới thiệu ải.
    e.boons.isEnabled = BOONS !== 'none';
    // Bảng Thiên Nghịch Châu sẽ làm máy chơi thử đứng chờ mãi.
    e.run.isPearlEnabled = false;
    e.run.openSlot();
    e.bus.emit('cmd:preset', { preset });
    e.bus.emit('cmd:loadout', { loadout: LOADOUT });
    e.bus.emit('cmd:skills', { skills: SKILLS });
    e.bus.emit('cmd:start', { stage: stageId });
    // Sân của màn này có thể còn đang nạp.
    for (let wait = 0; e.run.phase !== 'PLAYING'; wait++) {
      if (wait > 200) throw new Error(`Stage did not start: ${stageId}`);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (stage) e.difficulty.load(stage);
    const minutes = e.difficulty.durationMinutes;
    cancelAnimationFrame(e.frame);
    const { player, combat, upgrades } = e;
    const isMaxed = () => {
      const owned = Object.values(upgrades.skillLevels).filter((level) => level > 0);
      return owned.length === 5 && owned.every((level) => level >= 5);
    };
    const dt = 1 / 60;
    let deaths = 0, damage = 0, damageMark = 0, killMark = combat.kills, maxedAt = null, peak = 0;
    const rows = [];
    const marks = [];
    let gem = null, blockLead = 0;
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
    let bossStep = null, bossDeaths = 0, chests = 0, championStep = 0, lastChampion = 0;
    /** Mỗi tinh anh sống bao lâu kể từ lúc vào sân. */
    const championSeconds = [];
    for (let step = 1; step <= steps + bossLimit * 60 && !e.run.outcome; step++) {
      // Thẻ được gom theo `CARD_BATCH`: tới lượt mới chọn, và chọn hết các thẻ đang chờ.
      while (upgrades.isDue || (upgrades.hasPending && (e.run.isLevelingUp || e.run.cardsRequested))) {
        if (!e.run.isLevelingUp) e.run.offerUpgrades();
        if (!e.run.isLevelingUp) continue;
        // Người chơi thật chọn khá ngẫu nhiên nhưng nghiêng về kỹ năng.
        // Thẻ Nghịch Thiên luôn đứng cuối, nên bỏ nó ra là bớt ô cuối.
        const pact = upgrades.offered.findIndex((choice) => choice.kind === 'pact');
        const usual = pact >= 0 ? upgrades.offered.length - 1 : upgrades.offered.length;
        const skill = upgrades.offered.findIndex((choice) => choice.kind === 'skill');
        const index = pact >= 0 && pacts === 'all' ? pact : skill >= 0 && Math.random() < 0.65 ? skill : Math.floor(Math.random() * usual);
        e.bus.emit('cmd:upgrade', { index });
      }
      // Mở rương vừa nhặt. Lên cấp đã chọn xong ở trên, nên ở đây chỉ còn rương.
      e.run.offerPending();
      // Chọn thẻ Cơ Duyên; thẻ lên cấp mở kèm được chọn ở vòng sau.
      if (e.run.isChoosingBoon) {
        // Ép bộ thẻ cho hai phép đo riêng, bằng cách đặt thẳng thẻ sắp được chọn.
        const forced = { common: ['co_thu', 'duong_khi', 'thua_thang'], pair: ['lien_hoan_bao', 'linh_bao', 'co_thu'] }[BOONS];
        if (forced) e.boons.offered = [forced[e.boons.taken.length]];
        e.bus.emit('cmd:boon', { index: forced ? 0 : Math.floor(Math.random() * e.boons.choices.length) });
      }
      if (e.run.isOpeningChest) {
        chests++;
        e.bus.emit('cmd:chest-close', {});
      }
      const champion = e.enemies.active.find((enemy) => enemy.championId && enemy.isAlive) ?? null;
      if (champion && !champion.isInside) championStep = step;
      if (champion) lastChampion = step;
      else if (lastChampion) {
        championSeconds.push(Math.round((lastChampion - championStep) / 6) / 10);
        lastChampion = 0;
      }
      if (mode === 'kite') {
        const angle = step * dt * 0.55;
        // Người chơi thật tạt qua nhặt đá trong tầm mắt. Quét mỗi 10 bước cho nhanh.
        if (step % 10 === 0) {
          gem = null;
          let best = 5;
          for (const orb of e.pickups.orbs.active) {
            const distance = Math.hypot(orb.position.x - player.position.x, orb.position.z - player.position.z);
            if (distance < best) { best = distance; gem = orb.position.clone(); }
          }
        }
        // Xen kẽ 2 giây chạy vòng để không đứng quanh một chỗ.
        const isGathering = gem && step % 360 < 240;
        let dx = (isGathering ? gem.x : Math.cos(angle) * 6) - player.position.x;
        let dz = (isGathering ? gem.z : Math.sin(angle) * 5) - player.position.z;
        // Rương thì ưu tiên hơn Linh Khí, còn tinh anh thì đánh như đánh boss.
        const [chest] = e.chests.active;
        if (chest) {
          dx = chest.position.x - player.position.x;
          dz = chest.position.z - player.position.z;
        }
        const boss = e.boss.current ?? (champion?.isInside ? champion : null);
        if (boss && !chest) {
          // Áp sát để chém, và chạy ngang quanh boss khi đã đủ gần. Boss lấy đà thì lướt sang bên.
          dx = boss.position.x - player.position.x;
          dz = boss.position.z - player.position.z;
          const isNear = Math.hypot(dx, dz) < 2.6;
          if (isNear && step % 60 < 40) [dx, dz] = [-dz, dx];
          const isCrush = boss.specialPhase !== 'NONE' && boss.special.kind === 'guardCrush';
          if (!isCrush && boss.specialPhase === 'WINDUP' && boss.specialTime > boss.special.windup - 0.25 && player.dashCooldown <= 0) e.input.press('dash');
          // Đòn chỉ đỡ được: ba lần thì hai lần đỡ đúng nhịp, lần còn lại dựng trận quá sớm.
          if (isCrush && boss.specialPhase === 'WINDUP' && boss.specialTime < 0.1) blockLead = Math.random() < 0.67 ? 0.12 : 0.5;
          const untilCrush = isCrush ? boss.special.travel + (boss.specialPhase === 'WINDUP' ? boss.special.windup : 0) - boss.specialTime : Infinity;
          e.input.setVirtualBlock(untilCrush < blockLead);
          // Huyết Trận và Tiềm Uyên: ra khỏi vòng sắp nổ mà mình đang đứng trong, như người chơi thật.
          const slot = e.enemyAttacks.slots.find(({ enemy }) => enemy === boss);
          if (['barrage', 'dive'].includes(boss.special?.kind) && slot) {
            const ring = slot.warnings.find(({ mesh }) => mesh.visible
              && Math.hypot(mesh.position.x - player.position.x, mesh.position.z - player.position.z) < boss.special.radius + 0.4);
            if (ring) {
              dx = player.position.x - ring.mesh.position.x || 1;
              dz = player.position.z - ring.mesh.position.z;
            }
          }
          // Cửu Thiên Giáng Long: làn đỏ vừa khoá thì lướt ngang ra, sau một nhịp phản xạ.
          if (boss.special?.kind === 'skyFall' && boss.specialPhase === 'ACTIVE' && slot) {
            const turn = slot.volleys >> 1;
            const lane = slot.warnings[turn];
            const crash = slot.warnings[boss.special.passes];
            const across = lane ? (player.position.z - lane.mesh.position.z) * boss.aimX - (player.position.x - lane.mesh.position.x) * boss.aimZ : Infinity;
            const { fuse, quicken } = boss.special;
            const lockedFor = slot.lockedAt < 0 ? 0 : boss.specialTime - (slot.since + fuse * quicken ** turn - slot.lockedAt);
            const isSeen = slot.volleys % 2 === 1 || lockedFor > 0.2;
            const side = across < 0 ? -1 : 1;
            dx = dz = 0;
            if (isSeen && Math.abs(across) < boss.special.width / 2 + 0.5) {
              [dx, dz] = [-boss.aimZ * side, boss.aimX * side];
              if (player.dashCooldown <= 0) e.input.press('dash');
            } else if (crash && isSeen) {
              // Cú đâm cuối: chạy ra khỏi vòng nổ.
              const awayX = player.position.x - crash.mesh.position.x;
              const awayZ = player.position.z - crash.mesh.position.z;
              if (Math.hypot(awayX, awayZ) < boss.special.crashRadius + 0.5) [dx, dz] = [awayX, awayZ];
            } else {
              // Đang giẫm lên vệt sét thì bước sang bên gần hơn.
              const scar = boss.serpent.scars.find(player.position.x, player.position.z, 0.75);
              const off = scar && (player.position.z - scar.z) * scar.dx - (player.position.x - scar.x) * scar.dz < 0 ? -1 : 1;
              if (scar) [dx, dz] = [-scar.dz * off, scar.dx * off];
            }
          }
          // Long Châu Dẫn Lôi: áp sát Long Châu mà chém, tia sét quét tới thì lướt qua, thấy vòng đỏ thì chạy ra.
          const orb = boss.serpent?.orb;
          if (orb?.isTargetable) {
            const { special, specialTime } = boss;
            dx = orb.position.x - player.position.x;
            dz = orb.position.z - player.position.z;
            const near = Math.hypot(dx, dz);
            const gap = Math.min(...orb.beams.map(({ root, tip }) => Math.abs(dx * (tip.z - root.z) - dz * (tip.x - root.x)) / Math.max(0.01, Math.hypot(tip.x - root.x, tip.z - root.z))));
            // Chém từ hướng hai tia gặp nhau, để một lần lướt qua được cả hai.
            const turn = Math.round((Math.atan2(-dz, -dx) - orb.axis) / (Math.PI / 2)) * (Math.PI / 2) + orb.axis;
            const spotX = orb.position.x + Math.cos(turn) * 1.7 - player.position.x;
            const spotZ = orb.position.z + Math.sin(turn) * 1.7 - player.position.z;
            const isBlast = specialTime > special.duration - special.fuse + 0.3;
            const untilPulse = (slot.volleys + 1) * special.pulseGap - specialTime;
            const isPulse = slot.warnings[2]?.mesh.visible && untilPulse < special.pulseFuse - 0.3 && near < special.pulseRadius + 0.5;
            if (isBlast || isPulse) [dx, dz] = [-dx, -dz];
            else [dx, dz] = Math.hypot(spotX, spotZ) < 0.3 ? [0, 0] : [spotX, spotZ];
            if (orb.link === 1 && gap < 0.95 && player.dashCooldown <= 0) e.input.press('dash');
          }
        }
        // Thiên lôi: thấy vòng đỏ dưới chân thì chạy ra, sau một nhịp phản xạ như người chơi thật.
        const bolt = e.tribulation.context.strikes.strikes.find(({ shape, x, z, time }) => shape && time > 0.25
          && Math.hypot(x - player.position.x, z - player.position.z) < shape.radius + 0.4);
        if (bolt) {
          dx = player.position.x - bolt.x || 1;
          dz = player.position.z - bolt.z;
        }
        const length = Math.hypot(dx, dz) || 1;
        e.input.setVirtualMove(dx / length, dz / length);
        if (step % 20 === 0) e.input.press('attack');
        for (const id of ['slam', ...LOADOUT]) if (player.cooldownOf(id) <= 0) e.input.press(id);
      }
      e.simulate(dt);
      peak = Math.max(peak, e.enemies.active.length);
      if (maxedAt === null && isMaxed()) maxedAt = step / steps;
      if (e.boss.current && bossStep === null) { bossStep = step; bossDeaths = deaths; }
      if (step <= steps && step % Math.round(steps / 10) === 0) marks.push({ level: (upgrades.level - 1) / (e.difficulty.maxLevel - 1), deaths });
      if (step % 3600 === 0) {
        rows.push({
          minute: step / 3600, level: upgrades.level, wave: e.spawner.currentWave, deaths, peak,
          kills: combat.kills - killMark, dps: Math.round((damage - damageMark) / 60), orbs: e.pickups.orbs.active.length,
          // Ván bất tử không được trả tiền, nên đọc thẳng số đã cộng dồn.
          stones: e.run.earned,
        });
        killMark = combat.kills;
        damageMark = damage;
        peak = 0;
      }
    }
    delete player.receiveHit;
    delete combat.hurt;
    e.input.setVirtualMove(0, 0);
    const bossSeconds = e.run.outcome === 'VICTORY' ? (e.difficulty.time - minutes * 60) : bossLimit;
    bossDeaths = deaths - bossDeaths;
    const ultimates = Object.values(upgrades.skillLevels).filter((level) => level > 5).length;
    return { pacts: upgrades.pacts.length, chests, championSeconds, rows, marks, maxedAt, minutes, ultimates, bossSeconds, bossDeaths, stones: e.run.earned, skills: { ...upgrades.skillLevels } };
  }, { ...plan, BOONS, LOADOUT, SKILLS, CULTIVATION, stageId: STAGE_ID, stage: STAGE, bossLimit: BOSS_LIMIT });

  const report = [];
  for (const plan of PLANS) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await play(plan));
    const mean = (pick) => Math.round((runs.reduce((sum, run) => sum + pick(run), 0) / runs.length) * 100) / 100;
    const measured = {
      levelAt10: mean((r) => r.marks[0].level), levelAt50: mean((r) => r.marks[4].level), levelAt100: mean((r) => r.marks[9].level),
      deathsBy30: mean((r) => (r.marks[2].deaths * 10) / r.minutes), deathsBy100: mean((r) => (r.marks[9].deaths * 10) / r.minutes),
      maxedAt: mean((r) => r.maxedAt ?? 1),
      ultimates: mean((r) => r.ultimates),
      bossSeconds: mean((r) => r.bossSeconds), bossDeaths: mean((r) => r.bossDeaths),
      chests: mean((r) => r.chests), pacts: mean((r) => r.pacts), stones: mean((r) => r.stones),
    };
    const misses = Object.entries(TARGETS[plan.pacts === 'all' ? 'pacts' : plan.mode])
      .filter(([key, [low, high]]) => measured[key] < low || measured[key] > high)
      .map(([key, [low, high]]) => `${key} = ${measured[key]}, cần ${low}..${high}`);
    report.push({
      plan: `${plan.preset} ${plan.mode}, nghịch thiên ${plan.pacts}`, isBalanced: misses.length === 0, misses, measured, championSeconds: runs.map((r) => r.championSeconds), skills: runs.map((r) => Object.entries(r.skills).filter(([, level]) => level > 0).map(([id, level]) => `${id} ${level}`).join(', ')),
      minutes: runs[0].rows.map((r) => `${r.minute}: cấp ${r.level}, đợt ${r.wave}, diệt ${r.kills}, dps ${r.dps}, đông nhất ${r.peak}, chết ${r.deaths}, viên XP ${r.orbs}, Linh Thạch ${r.stones}`),
    });
  }
  // Tải lại để trả trang về vòng lặp bình thường.
  await page.reload();
  return report;
}
