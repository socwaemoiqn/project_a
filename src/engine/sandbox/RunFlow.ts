/**
 * @file Luồng của một ván: menu, thôn, chơi, tạm dừng, chọn thẻ lên cấp, mở rương, chọn thẻ Cơ Duyên, thắng, thua, kỷ lục, Linh Thạch, mốc mở kỹ năng, thử thách (đếm lần lướt và trúng đòn, trao thưởng qua `Challenges`), linh dược rơi từ boss, Thiên Nghịch Châu, chơi lại, và chặn vào ải khi bộ chưa đủ kỹ năng (`checkEntry`). Trận chơi chung (`startCoop`) không ghi gì vào ô lưu. Ván nào tự có sự kiện giữa trận (`hasEncounters`) cũng quyết ở đây. Bỏ ván giữa chừng để về thôn thì vẫn nhận Linh Thạch như khi thua.
 * Cũng giữ việc ghép linh dược, mua Trúc Cơ Đan ở thôn, bộ kỹ năng mang theo (ải Luyện tập và Phòng thử có bộ riêng) và việc tu luyện ở thôn. Ván Tâm ma (`startDuel`) không có thẻ, XP, Cơ Duyên, kỹ năng thường và không ghi kỷ lục. Trận đi từ cảnh độ kiếp mà thắng thì lưu phẩm cao nhất.
 * Lần ngã đầu của ván, nếu đã mở Thiên Nghịch Châu, game dừng chờ người chơi chọn; dùng châu thì Linh Thạch và tỉ lệ rơi đồ giảm, không tính kỷ lục nhưng vẫn mở ải và kỹ năng.
 * Dị tượng của trận (anomalies.ts) cũng bốc ở đây lúc vào trận (`rollAnomaly`, bấm Chơi lại thì giữ nguyên): có ở mọi ải và mọi bậc, kể cả ải chưa thắng, không có ở Luyện tập, Phòng thử và Tâm ma; nó nhân Linh Thạch.
 * Bậc độ khó của ải (tiers.ts) nhân Linh Thạch; bậc Khó và Hiểm chỉ lưu sao riêng, không tính kỷ lục và không có thưởng thắng lần đầu.
 * Trainer đổi thẻ Cơ Duyên và Thẻ Nghịch Thiên giữa trận qua `setBoon`, `setPact`.
 * Mốc tu luyện cho thêm lượt đổi thẻ, một thẻ lúc vào trận và tầm hút. Lúc thắng còn chấm sao và thưởng Linh Thạch lần đầu thắng ải.
 * `SandboxEngine` gọi theo lệnh từ UI và hỏi `isFrozen` để dừng mô phỏng. Báo ra UI qua `EventBus`, lưu kỷ lục qua `SaveStore`.
 */
import type { CoopBag } from './CoopCards';
import { COOP_HP } from '../../data/difficulty';
import { ANOMALIES, ANOMALY_IDS, ANOMALY_PLAN, type AnomalyId } from '../../data/anomalies';
import { EXTREME } from '../../data/extreme';
import { hasFiveElements } from '../../data/fiveElements';
import { GUARD, DEFAULT_PRESET, type PresetId } from '../../data/characterConfig';
import { isSkinOpen, SKINS } from '../../data/skins';
import { CO_DUYEN, type BoonId } from '../../data/boons';
import type { ChallengeId } from '../../data/challenges';
import type { PactId } from '../../data/upgrades';
import { CHEST_TIERS, rollChestTier } from '../../data/chests';
import { STONES, suppressionOf } from '../../data/economy';
import { NO_SETS, GEAR_BAG_SIZE, GEAR_BAG_WARN, GEAR_DROP, type GearBag, type GearGrade, type SetTiers } from '../../data/gear';
import type { Enemy } from '../entities/Enemy';
import { noCrystals, type CrystalBag } from '../../data/enhance';
import { ALCHEMY, noCarried, PILL_IDS, type MaterialId, type PillId, YAO_CORE } from '../../data/alchemy';
import type { TallyId } from '../../data/challenges';
import { alchemyLootDeal, brewDeal, carryDeal, slotDeal, noAlchemyLoot, recipeDeal, rollAlchemy, sellHerbDeal, sellMaterialDeal, useElixirDeal } from '../systems/Alchemy';
import type { ElixirSystem } from '../systems/ElixirSystem';
import { WANTED } from '../../data/wanted';
import { hasWhiteHair } from '../../data/whiteHair';
import { crystalBuyDeal, crystalFuseDeal, crystalSplitDeal, crystalLootDeal, enhanceDeal, extractDeal, rollCrystals, transferDeal } from '../systems/Enhance';
import { autoFuseUids, claimDeal, flushDeal, gearFuseDeal, gearModifiers, lootDeal, rollDropCount, rollGear, setTiers, swapDeal, type GearDrop } from '../systems/Gear';
import { HERBS, type HerbGrade } from '../../data/herbs';
import { DEFAULT_LOADOUT, PRACTICE_SLOT_LEVELS, SKILL_IDS, SPECIAL_SLOT_LEVELS, type SkillId, type SpecialLoadout } from '../../data/skills';
import { BOSS_FLOW, DEFAULT_STAGE, STAGES, STAR_HP, type StageId } from '../../data/stages';
import { isTierOpen, nextTier, TIERS, type StageTier } from '../../data/tiers';
import type { BodyNodeId } from '../../data/bodyTree';
import type { CultivationPerkId } from '../../data/cultivation';
import { PEARL } from '../../data/pearl';
import { MAX_SKILL_SLOTS, type CollectibleId, type MilestoneId } from '../../data/unlocks';
import { MAXED_HEAL, SKIP_HEAL, type UpgradeChoice } from '../../data/upgrades';
import { BOUNTY_REGION, type BountyId } from '../../data/bounties';
import { HUBS, VILLAGE, type HubId, MARKET_MILESTONE } from '../../data/story';
import { bountyClaimDeal, bountyTallyDeal } from '../systems/Bounties';
import { FOUNDATION_TRAINING, FOUNDATION, type FoundationGrade } from '../../data/foundation';
import { tamMaGrade } from '../../data/tamMa';
import { MANUAL_SPELL_IDS, MANUALS, noFragments, type ManualElement, type ManualSpellId } from '../../data/manuals';
import type { SpellId } from '../../data/spells';
import { evolveDeal, manualLootDeal } from '../systems/Manuals';
import type { CharacterController } from '../character/CharacterController';
import type { AudioSFX } from '../core/AudioSFX';
import type { EventBus, FlowPhase, PearlState, RunSummary, SkillKit } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';
import type { Deal } from '../core/deal';
import type { RunEvents } from '../core/RunEvents';
import type { SaveStore } from '../core/SaveStore';
import type { BoonSystem } from '../systems/BoonSystem';
import { claimChallenges, tallyDeal, type ChallengeRun } from '../systems/Challenges';
import type { CombatSystem } from '../systems/CombatSystem';
import { foundationDeal, foundationModifiers, trainingDeal } from '../systems/Foundation';
import { bodyModifiers, bodyPerks, claimBodyStageDeal } from '../systems/BodyTree';
import { CULTIVATION_STEPS, cultivationDeal, cultivationModifiers, describeCultivation, perkValue } from '../systems/Cultivation';
import { fuseDeal, pillDeal, rollHerb } from '../systems/Inventory';
import type { DifficultySystem } from '../systems/DifficultySystem';
import { ALL_COLLECTIBLES, countNeededSkills, countSkillSlots, fitLoadout, fitSkills, listOpenStages, listUnlocked } from '../systems/SkillCollection';
import type { StatSheet } from '../systems/StatSheet';
import type { UpgradeSystem } from '../systems/UpgradeSystem';

export interface RunFlowContext {
  bus: EventBus;
  events: RunEvents;
  audio: AudioSFX;
  input: InputManager;
  saves: SaveStore;
  player: CharacterController;
  combat: CombatSystem;
  upgrades: UpgradeSystem;
  /** Cấp và thẻ của bạn chơi trong trận chung. */
  partnerUpgrades: UpgradeSystem;
  boons: BoonSystem;
  difficulty: DifficultySystem;
  /** Cảnh giới là nguồn `cultivation` của bảng này. */
  stats: StatSheet;
  /** Đưa mọi hệ thống gameplay về đầu ván. */
  resetSystems(): void;
  /** Mốc bộ trang bị đang mặc, cho hiệu ứng và hào quang. */
  applyGearSets(tiers: SetTiers): void;
  /** Hiệu ứng tại chỗ một món trang bị vừa rơi. */
  showDrop(grade: GearGrade, x: number, z: number): void;
  /** Loé sáng chỗ Huyền Tinh rơi, `level` là cấp cao nhất. */
  showCrystal(level: number, x: number, z: number): void;
  /** Đan mang vào ván. */
  elixirs: ElixirSystem;
  /** Đổi hình của sân theo dị tượng: trời đỏ hoặc màn sương. */
  showAnomaly(id: AnomalyId | null): void;
  /** Bật hoặc tắt luật của trận một đối một. Gọi trước `resetSystems`. */
  setDuel(isDuel: boolean): void;
  /** Số lần người chơi đã trúng đòn trong trận một đối một. */
  duelHits(): number;
  /** Có tuỳ chọn Debug nào đang làm ván dễ đi không. Chúng còn hiệu lực từ ván trước. */
  hasDebugAdvantage(): boolean;
}

export interface RunChoice {
  preset: PresetId;
  stage: StageId;
  loadout: SpecialLoadout;
  /** Null là chưa tự chọn. */
  skills: readonly SkillId[] | null;
  milestones: readonly MilestoneId[];
  openedStages: readonly StageId[];
  grantedSkills: readonly CollectibleId[];
}

/** Skin, màn, bộ kỹ năng và các mốc của ô đang dùng. Skin đang khoá hoặc màn còn khoá thì về mặc định. */
export function loadChoice(saves: SaveStore): RunChoice {
  const save = saves.loadSlot(saves.activeSlot);
  const milestones = save?.milestones ?? [];
  const openedStages = save?.openedStages ?? [];
  const grantedSkills = save?.grantedSkills ?? [];
  return {
    preset: save && isSkinOpen(save.preset, save.skins) ? save.preset : DEFAULT_PRESET,
    stage: save && listOpenStages(milestones, openedStages, save.foundation !== null).includes(save.stage) ? save.stage : DEFAULT_STAGE,
    loadout: save?.loadout ?? DEFAULT_LOADOUT,
    skills: save?.skills ?? null,
    milestones,
    openedStages,
    grantedSkills,
  };
}

/**
 * Luồng của một ván: menu, chơi, tạm dừng, chọn thẻ khi lên cấp, có kết quả, tổng kết, chơi lại. Không biết gì về cảnh vẽ
 * và cách từng hệ thống hoạt động; `SandboxEngine` đọc các cờ ở đây để biết frame này có chạy gameplay không.
 */
/** Bộ của ải Luyện tập lúc mới mở game. */
const DEFAULT_PRACTICE: SkillKit = { loadout: DEFAULT_LOADOUT, skills: SKILL_IDS, slots: MAX_SKILL_SLOTS };

export class RunFlow {
  private currentPhase: FlowPhase = 'MENU';
  private cooperating = false;
  private currentStage: StageId;
  private isInStory = false;
  /** Bậc độ khó của ván đang chơi, hoặc của ván sắp vào. */
  private currentTier: StageTier = 'normal';
  private currentAnomaly: AnomalyId | null = null;
  /** Trainer ép cho các ván sau: một dị tượng, `none` là không có, null là bốc như thường. */
  private forcedAnomaly: AnomalyId | 'none' | null = null;
  private anomalyTurn = 0;
  /** Kết quả bốc lúc vào trận, giữ cho lần Chơi lại. Trainer đổi giữa trận không đụng tới. */
  private rolledAnomaly: AnomalyId | null = null;
  /** Bài chơi thử tắt đi, để trận nào cũng giống nhau. */
  isAnomalyEnabled = true;
  /** Đang ở trận Tâm ma: không quái, kỹ năng thường, thẻ hay XP, và không ghi gì vào ô lưu. */
  private dueling = false;
  /** Trận Tâm ma này đi từ cảnh độ kiếp, nên thắng thì lưu phẩm. Vào từ Phòng thử thì không. */
  private tribulating = false;
  /** Ván đã có kết quả. Trong `BOSS_FLOW.ending` giây đầu, `phase` vẫn là PLAYING và game chạy chậm lại. */
  private result: 'VICTORY' | 'GAME_OVER' | null = null;
  private endingTime = 0;
  /** Chốt lúc có kết quả, nên những gì xảy ra trong lúc chạy chậm không được tính. */
  private summary: RunSummary | null = null;
  /** Ván này đã dùng công cụ Debug làm dễ đi, nên không được tính kỷ lục. */
  private isAssisted = false;
  private paused = false;
  private pearlState: PearlState = 'none';
  /** Boss gục đúng lúc bảng Thiên Nghịch Châu đang mở: chọn xong mới tính thắng. */
  private pendingVictory = false;
  /** Bài chơi thử tắt đi, để ngã xuống là thua ngay. */
  isPearlEnabled = true;
  private levelingUp = false;
  private levelUpTurn = 0;
  /** Mở bảng thẻ ở frame tới dù chưa đủ thẻ: người chơi vừa xin, hoặc boss sắp ra. */
  private cardsRequested = false;
  /** Số rương đã chạm vào mà chưa mở. */
  private waitingChests = 0;
  private openingChest = false;
  private chestTurn = 0;
  private choosingBoon = false;
  private boonTurn = 0;
  /** Bộ đúng như người chơi chọn. Bộ thật sự mang vào ván là `UpgradeSystem.loadout` và `bag`. */
  private chosenLoadout: SpecialLoadout;
  private chosenSkills: readonly SkillId[] | null;
  private currentHub: HubId = 'village';
  /** Tinh anh đã hạ trong ván, cho bảng treo thưởng. */
  private champions = 0;
  /** Bộ của ải Luyện tập: chọn được cả thứ chưa mở, không lưu. */
  private practice = DEFAULT_PRACTICE;
  /** Hai chiêu của Phòng thử. Khác null là đang ở đó: không ghi gì vào ô lưu, không lên cấp và không tính tu luyện. */
  private testLoadout: SpecialLoadout | null = null;
  /** Linh Thạch đã cộng trong ván này. */
  private earned = 0;
  /** Trang bị rơi trong ván, ghi vào túi lúc chốt ván. */
  private loot: GearDrop[] = [];
  /** Huyền Tinh nhặt được trong ván, số viên theo cấp (bậc theo `gearRealm` của ải). */
  private crystalLoot = noCrystals()[0];
  /** Mảnh công pháp nhặt trong ván, cất lúc chốt ván. */
  private manualLoot = noFragments();
  /** Bậc tiến hóa của các chiêu trong ván này, đọc từ ô lưu lúc vào ván. Phòng thử đặt `isEvolutionForced` để xem bản tiến hóa. */
  private evolved: Partial<Record<SpellId | ManualSpellId, number>> = {};
  private forced = false;
  get isEvolutionForced(): boolean {
    return this.forced;
  }

  set isEvolutionForced(value: boolean) {
    this.forced = value;
    this.publishEvolved();
  }

  /** Báo cho UI chiêu nào đang tiến hóa: theo ô lưu đang mở, hoặc cả năm khi Phòng thử ép. */
  private publishEvolved(): void {
    const { saves, bus } = this.context;
    const saved = saves.loadSlot(saves.activeSlot)?.evolved;
    bus.emit('evolved:change', { spells: MANUAL_SPELL_IDS.filter((id) => this.forced || (saved?.[id] ?? 0) > 0) });
  }
  /** Linh dược và đan phương rơi trong ván, và đan phương đã học lúc vào ván. */
  private alchemyLoot = noAlchemyLoot();
  private knownRecipes: readonly PillId[] = [];
  private pity = 0;
  private milestones: readonly MilestoneId[];
  private openedStages: readonly StageId[];
  private grantedSkills: readonly CollectibleId[];
  /** Mở được trong ván này, để bảng tổng kết báo. */
  private newlyUnlocked: CollectibleId[] = [];
  private newlyOpened: StageId[] = [];
  private newSkillSlots: number | null = null;
  private newChallenges: ChallengeId[] = [];
  /** Số lần lướt và số đòn trúng người của ván này, cho thử thách. */
  private dashes = 0;
  /** Giây trong trận lúc boss ra, null khi chưa ra. */
  private bossAt: number | null = null;
  private hits = 0;

  /** Mọi thứ trong kho người chơi đã mở. */
  get unlocked(): readonly string[] {
    return listUnlocked(this.milestones, this.grantedSkills);
  }

  constructor(private readonly context: RunFlowContext, { stage, loadout, skills, milestones, openedStages, grantedSkills }: RunChoice) {
    this.currentStage = stage;
    this.chosenLoadout = loadout;
    this.chosenSkills = skills;
    this.milestones = milestones;
    this.openedStages = openedStages;
    this.grantedSkills = grantedSkills;
    // Ô lưu cũ có thể đã đủ điều kiện của vài thử thách từ trước khi có chúng.
    this.claim(null, true);
    this.newChallenges = [];
    this.newlyUnlocked = [];
    this.applyLoadout();
    this.applyCultivation();
    context.events.on('xp:collected', (xp) => this.addXp(xp));
    // Trận boss dài, nên thẻ lẻ phải được dùng trước khi vào trận.
    context.events.on('boss:warned', () => { this.cardsRequested = context.upgrades.hasPending; });
    context.events.on('boss:appeared', () => { this.bossAt = context.difficulty.time; });
    context.events.on('chest:collected', () => { this.waitingChests++; });
    context.events.on('wanted:caught', (leader) => this.rewardWanted(leader));
    // Boss không hạ được thì trụ xong vẫn được thưởng như đã hạ.
    context.events.on('boss:survived', (boss) => {
      if (!this.isRunning) return;
      this.dropGear(boss);
      this.dropCrystals(boss);
      this.earned += STONES.perKill.boss;
      this.finish('VICTORY');
    });
    context.events.on('enemy:killed', (enemy) => {
      const { championId, definition } = enemy;
      if (!this.isRunning) return;
      this.dropGear(enemy);
      this.dropCrystals(enemy);
      if (championId && !enemy.isFinale && definition.rank !== 'boss') this.dropManual(MANUALS.champion);
      // Boss tính lúc thắng, để ải trụ đủ giờ (không hạ được boss) cũng có phần.
      if (definition.rank !== 'boss') this.dropAlchemy(championId || enemy.isFinale ? 'champion' : 'minion');
      this.earned += STONES.perKill[definition.rank];
      if (championId) {
        this.champions++;
        this.reach(`champion:${championId}`);
      }
    });
  }

  /** Mảnh công pháp của hệ mà ải này rơi. Dùng Thiên Nghịch Châu thì giảm như linh dược. */
  private dropManual(count: number): void {
    const element = MANUALS.stages[this.currentStage];
    if (!element || !this.isRewarded) return;
    this.manualLoot[element] += this.hasUsedPearl ? Math.round(count * PEARL.price.drops) : count;
  }

  /** Bậc tiến hóa của chiêu trong ván này, 0 là bản gốc. */
  spellTier(id: SpellId | ManualSpellId): number {
    // Trận chung chưa dùng tiến hóa: hai ô lưu khác nhau sẽ tính ra hai trận khác nhau.
    if (this.cooperating) return 0;
    return this.isEvolutionForced ? 1 : this.evolved[id] ?? 0;
  }

  /** Tiến hóa chiêu bằng Mảnh công pháp. Chỉ ở nơi nghỉ; chưa đủ điều kiện thì không có gì xảy ra. */
  evolveSpell(spell: ManualSpellId): void {
    const { saves } = this.context;
    this.trade(evolveDeal(spell, saves.loadSlot(saves.activeSlot)?.evolved[spell] ?? 0), 'reward');
  }

  /** Thưởng hạ thủ lĩnh truy sát, cất cùng đồ rơi lúc chốt ván. Ván không tính (Phòng thử) vẫn hiện bảng thưởng nhưng không cất. */
  private rewardWanted({ position }: Enemy): void {
    if (!this.isRunning) return;
    const { stones, crystal, materials, recipeChance } = WANTED.reward;
    const material = ALCHEMY.stageMaterial[this.currentStage];
    let shown: number = stones;
    let hasRecipe = false;
    if (this.isRewarded) {
      const before = this.stones;
      this.earned += stones;
      shown = this.stones - before;
      this.crystalLoot[crystal.level - 1] += crystal.count;
      this.context.showCrystal(crystal.level, position.x, position.z);
      if (material) this.alchemyLoot.materials[material] += materials;
      const missing = PILL_IDS.filter((id) => !this.knownRecipes.includes(id) && !this.alchemyLoot.recipes.includes(id));
      if (missing.length > 0 && Math.random() < recipeChance) {
        this.alchemyLoot.recipes.push(missing[Math.floor(Math.random() * missing.length)]);
        hasRecipe = true;
      }
    }
    this.context.bus.emit('wanted:reward', { stones: shown, crystals: crystal.count, level: crystal.level, materials: material ? materials : 0, hasRecipe });
  }

  /** Boss và tinh anh cuối chắc chắn rơi, số món bốc theo `bossCounts` và `finaleCounts`; tinh anh khác có tỉ lệ rơi một món. Dùng Thiên Nghịch Châu thì giảm như linh dược. */
  private dropGear({ definition, championId, isFinale, position }: Enemy): void {
    const isBoss = definition.rank === 'boss' || isFinale;
    if (!this.isRewarded || (!isBoss && !championId)) return;
    const realm = STAGES[this.currentStage].gearRealm ?? 1;
    const share = this.suppression;
    if (!isBoss && Math.random() >= GEAR_DROP.championChance * share) return;
    const { saves, bus, showDrop } = this.context;
    const count = !isBoss ? 1 : rollDropCount(definition.rank === 'boss' ? GEAR_DROP.bossCounts : GEAR_DROP.finaleCounts, Math.random());
    for (let i = 0; i < count; i++) {
      // Boss bị áp chế cũng chỉ còn chừng đó khả năng rơi.
      if (isBoss && share < 1 && Math.random() >= share) continue;
      if (this.hasUsedPearl && Math.random() >= PEARL.price.drops) continue;
      const owned = new Set([...(saves.loadSlot(saves.activeSlot)?.gear.items ?? []), ...this.loot].map((item) => item.id));
      const { drop, pity } = rollGear(this.currentTier, owned, this.pity, isBoss, Math.random, realm);
      this.pity = pity;
      this.loot.push(drop);
      showDrop(drop.grade, position.x, position.z);
      bus.emit('gear:drop', { item: drop });
    }
  }

  /** Linh dược rơi ở ải có tên trong `ALCHEMY.stageMaterial` (Chương 2); ải vùng `earlyRecipe` chỉ rơi hiếm đan phương. */
  private dropAlchemy(kind: 'minion' | 'champion' | 'boss'): void {
    const material = ALCHEMY.stageMaterial[this.currentStage];
    const isEarly = STAGES[this.currentStage].region === ALCHEMY.earlyRecipe.region;
    if ((!material && !isEarly) || !this.isRewarded) return;
    rollAlchemy(this.alchemyLoot, kind, material, this.knownRecipes, this.suppression * (this.hasUsedPearl ? PEARL.price.drops : 1), Math.random);
  }

  /** Huyền Tinh rơi ở mọi ải, từ mọi hạng quái, cùng bậc với đồ của ải. Số liệu ở `CRYSTAL_DROP`. */
  private dropCrystals({ definition, championId, isFinale, position }: Enemy): void {
    const stage = STAGES[this.currentStage];
    if (!this.isRewarded) return;
    const kind = definition.rank === 'boss' || isFinale ? 'boss' : championId ? 'champion' : 'minion';
    const share = this.suppression * (this.hasUsedPearl ? PEARL.price.drops : 1);
    const best = rollCrystals(this.crystalLoot, kind, stage.difficulty, this.currentTier, share, Math.random);
    if (best > 0) this.context.showCrystal(best, position.x, position.z);
  }

  /** Phần Linh Thạch và tỉ lệ rơi trang bị còn lại khi đánh lại ải bị áp chế (`SUPPRESSION`); 1 là không bị. */
  get suppression(): number {
    const { saves } = this.context;
    const save = saves.loadSlot(saves.activeSlot);
    return suppressionOf(this.currentStage, this.currentTier, save?.foundation ?? null, this.milestones);
  }

  /** Mặc, tháo, khoá hoặc bán một món. Chỉ ở thôn. */
  changeGear(deal: (bag: GearBag) => Deal, sound: 'gem' | 'chime' = 'gem'): boolean {
    if (this.currentPhase !== 'VILLAGE') return false;
    const { saves, audio } = this.context;
    const bag = saves.loadSlot(saves.activeSlot)?.gear;
    if (!bag || !saves.transact(saves.activeSlot, deal(bag)).isDone) return false;
    audio.play(sound);
    // Vừa bán hay ghép thì có chỗ: món đang chờ tự vào túi.
    for (const item of saves.loadSlot(saves.activeSlot)?.gear.overflow ?? []) saves.transact(saves.activeSlot, claimDeal(item.uid));
    this.applyCultivation();
    this.claimInVillage();
    this.emitSave();
    return true;
  }

  /** Đập cường hoá ở thôn; kết quả báo bằng `enhance:result`. */
  enhanceGear(uid: number, bet: CrystalBag): void {
    let isSuccess = false;
    let refund = 0;
    const isDone = this.changeGear((bag) => {
      const attempt = enhanceDeal(bag, uid, bet, Math.random());
      ({ isSuccess, refund } = attempt);
      return attempt.deal;
    });
    if (!isDone) return;
    this.context.audio.play(isSuccess ? 'levelUp' : 'guardBreak');
    this.context.bus.emit('enhance:result', { uid, isSuccess, refund });
  }

  transferEnhance(from: number, to: number): void {
    if (!this.changeGear((bag) => transferDeal(bag, from, to))) return;
    this.context.audio.play('levelUp');
    this.tallyInVillage({ transfers: 1 });
  }

  extractCrystals(uid: number): void {
    // Tiếng vỡ đá rồi tiếng chuông.
    if (!this.changeGear((bag) => extractDeal(bag, uid))) return;
    this.context.audio.play('guardBreak');
    this.context.audio.play('levelUp');
    this.tallyInVillage({ extracts: 1 });
  }

  fuseCrystals(realm: number, level: number, times: number): void {
    this.changeGear(() => crystalFuseDeal(realm, level, times), 'chime');
  }

  splitCrystals(realm: number, level: number, times: number): void {
    this.changeGear(() => crystalSplitDeal(realm, level, times), 'chime');
  }

  /** Vừa đổi đồ, huyệt hay tu vi ở thôn: trao thử thách vừa đủ điều kiện và báo ở thôn. */
  private claimInVillage(): void {
    if (this.claim(null, true).length > 0) this.applyCultivation();
  }

  /** Cộng bộ đếm chế tạo ở thôn rồi xét thử thách. */
  private tallyInVillage(add: Partial<Record<TallyId, number>>): void {
    const { saves } = this.context;
    saves.transact(saves.activeSlot, tallyDeal(add));
    this.claimInVillage();
    this.emitSave();
  }

  /** Ghép ba món ở thôn; món mới hiện bằng `gear:fused`. */
  fuseGear(uids: readonly number[]): void {
    const { saves, bus } = this.context;
    let made = 0;
    this.changeGear((bag) => {
      made = bag.nextUid;
      return gearFuseDeal(bag, uids, Math.random);
    });
    const item = saves.loadSlot(saves.activeSlot)?.gear.items.find((each) => each.uid === made);
    if (!item) return;
    bus.emit('gear:fused', { item });
    saves.transact(saves.activeSlot, tallyDeal({ fuses: 1 }));
    this.claimInVillage();
    this.emitSave();
  }

  /** Túi đầy ở bảng tổng kết: bán món `sell`, lấy món `take`. */
  swapGear(take: number, sell: number): void {
    if (this.isRunning) return;
    const { saves, audio } = this.context;
    const bag = saves.loadSlot(saves.activeSlot)?.gear;
    if (!bag || !saves.transact(saves.activeSlot, swapDeal(bag, take, sell)).isDone) return;
    audio.play('gem');
    this.emitSave();
  }

  /**
   * Xử lý món đang chờ vì túi đầy: cất vào chỗ trống, không còn chỗ thì tự ghép Phàm, Linh (trả giá ghép như thường).
   * @returns món ghép ra và Linh Thạch đã tốn
   */
  private tidyBag(): { fused: GearDrop[]; cost: number } {
    const { saves } = this.context;
    const report = { fused: [] as GearDrop[], cost: 0 };
    for (;;) {
      const save = saves.loadSlot(saves.activeSlot);
      if (this.isTesting || !save || save.gear.overflow.length === 0) return report;
      const bag = save.gear;
      if (bag.items.length < GEAR_BAG_SIZE) {
        if (!saves.transact(saves.activeSlot, claimDeal(bag.overflow[0].uid)).isDone) return report;
        continue;
      }
      const uids = autoFuseUids(bag, save.stones);
      if (!uids) return report;
      const deal = gearFuseDeal(bag, uids, Math.random);
      if (!saves.transact(saves.activeSlot, deal).isDone) return report;
      report.cost += deal.cost?.stones ?? 0;
      const made = saves.loadSlot(saves.activeSlot)?.gear.items.find((item) => item.uid === bag.nextUid);
      if (made) report.fused.push(made);
      saves.transact(saves.activeSlot, tallyDeal({ fuses: 1 }));
    }
  }

  /** Rời bảng tổng kết hoặc vào thôn: dọn món chờ, bán Phàm, Linh còn dư, và báo. `warn` thì nhắc cả khi túi chỉ gần đầy. */
  private settleBag(warn: boolean): void {
    const { saves, bus } = this.context;
    if (this.isTesting) return;
    const { fused, cost } = this.tidyBag();
    if (fused.length > 0) this.claimInVillage();
    const bag = saves.loadSlot(saves.activeSlot)?.gear;
    if (!bag) return;
    const deal = flushDeal(bag);
    const left = saves.transact(saves.activeSlot, deal).isDone ? saves.loadSlot(saves.activeSlot)!.gear : bag;
    const sold = bag.overflow.length - left.overflow.length;
    const isNearFull = warn && left.items.length >= GEAR_BAG_WARN;
    if (fused.length === 0 && sold === 0 && !isNearFull) return;
    bus.emit('gear:bag', { fused, cost, sold, stones: deal.gain?.stones ?? 0, waiting: left.overflow.length, nearFull: isNearFull ? left.items.length : 0 });
    this.emitSave();
  }

  get phase(): FlowPhase {
    return this.currentPhase;
  }
  /** Màn đang chơi, hoặc màn vừa chơi khi ở menu. */
  get stage(): StageId {
    return this.currentStage;
  }
  /** Đang chơi cốt truyện: ở thôn, hoặc trong ván đi từ thôn. */
  get isStory(): boolean {
    return this.isInStory;
  }
  get isDuel(): boolean {
    return this.dueling;
  }
  /** Màn này đã mở với ô lưu đang dùng chưa. */
  isOpen(stage: StageId): boolean {
    return this.listStages().includes(stage);
  }

  /** Đường sang Phường thị: đã hạ rồng ở Cổ Đàm và đã Trúc Cơ. */
  get canVisitMarket(): boolean {
    return this.hasFoundation && this.milestones.includes(MARKET_MILESTONE);
  }

  private get hasFoundation(): boolean {
    const { saves } = this.context;
    return (saves.loadSlot(saves.activeSlot)?.foundation ?? null) !== null;
  }

  private listStages(): StageId[] {
    return listOpenStages(this.milestones, this.openedStages, this.hasFoundation);
  }
  /**
   * Bộ mang vào ải này đã đủ kỹ năng chưa. Chưa đủ thì báo `skills:short` để UI mở bảng chọn. Mọi đường vào ải đều phải
   * hỏi ở đây. Phòng thử không xét, và trận Tâm ma không đi qua đây.
   */
  checkEntry(stage: StageId): boolean {
    if (this.isTesting) return true;
    const isPractice = STAGES[stage].isPractice === true;
    const unlocked = isPractice ? ALL_COLLECTIBLES : listUnlocked(this.milestones, this.grantedSkills);
    const skills = isPractice ? this.practice.skills : fitSkills(this.chosenSkills, unlocked, countSkillSlots(this.milestones));
    if (skills.length >= countNeededSkills(unlocked)) return true;
    this.context.bus.emit('skills:short', { stage });
    return false;
  }
  /** Ván này có rơi đồ và Linh Thạch. Trận chung không tính kỷ lục nhưng mỗi người vẫn nhận phần của mình. */
  private get isRewarded(): boolean {
    return this.cooperating ? !this.isAssisted : this.isCounted;
  }

  /** Thắng ván này thì ghi được mốc, sao và lần thắng đầu. Trận chung chỉ ghi khi người chơi đã tự mở được ải. */
  private get isProgress(): boolean {
    return this.cooperating ? !this.isAssisted && this.listStages().includes(this.currentStage) : this.isCounted;
  }

  /** Linh Thạch kiếm được trong ván, chưa nhân phần thưởng khi thắng. Ván không tính thành tích thì luôn là 0. */
  get stones(): number {
    if (!this.isRewarded) return 0;
    const anomaly = this.currentAnomaly ? ANOMALIES[this.currentAnomaly].stones : 1;
    const stage = STAGES[this.currentStage].stones ?? 1;
    return Math.floor(this.earned * STONES.gain * stage * this.suppression * TIERS[this.currentTier].stones * anomaly * (this.hasUsedPearl ? PEARL.price.stones : 1));
  }
  /** Người chơi vừa lướt một lần. */
  noteDash(): void {
    this.dashes++;
  }
  /** Người chơi vừa trúng một đòn (đỡ được và độc ngấm không tính). */
  noteHit(): void {
    this.hits++;
  }

  /** Đang chờ người chơi quyết định có dùng Thiên Nghịch Châu không. */
  get isOfferingPearl(): boolean {
    return this.pearlState === 'offered';
  }
  private get hasUsedPearl(): boolean {
    return this.pearlState === 'used';
  }
  /** Hệ số nhân vào tỉ lệ rơi đồ của ván này. */
  get dropScale(): number {
    return this.hasUsedPearl ? PEARL.price.drops : 1;
  }
  /** Ô đang dùng đã thắng một ải thật nào đó thì châu đã thức tỉnh. */
  private get hasPearl(): boolean {
    return this.milestones.some((id) => id.startsWith('stage:') && id !== 'stage:trial');
  }
  /** Ván này có được tính kỷ lục, Linh Thạch và mốc mở khoá không. */
  private get isCounted(): boolean {
    return !this.isAssisted && !this.isPractice && !this.isTesting && !this.dueling;
  }
  /** Ván không ghi gì vào ô lưu: Phòng thử, hoặc trận chơi chung. */
  get isTesting(): boolean {
    return this.testLoadout !== null || this.cooperating;
  }
  /** Trận chơi chung 2 người. */
  get isCoop(): boolean {
    return this.cooperating;
  }
  get hasWanted(): boolean {
    return WANTED.stages.includes(this.currentStage) && !this.isPractice && !this.dueling;
  }

  /** Ván này tự ra sự kiện giữa trận: không phải Luyện tập, Phòng thử hay Tâm ma. */
  get hasEncounters(): boolean {
    return !this.isPractice && !this.isTesting && !this.dueling;
  }
  /** Ván này có thanh sát ý: đã hạ ải mở Cực Cảnh, hoặc đang ở Phòng thử. Luyện tập và Tâm ma không có. */
  get hasExtreme(): boolean {
    return !this.isPractice && !this.dueling && !this.cooperating && (this.isTesting || this.milestones.includes(EXTREME.unlock));
  }
  /** Linh Thạch thưởng thêm trong ván, như rương phong ấn. Cùng số phận với tiền nhặt từ quái. */
  addStones(amount: number): void {
    if (this.isRunning) this.earned += amount;
  }
  /** Đang ở trong ải Luyện tập. Ở menu và ở thôn thì không, dù ải đó đang được chọn. */
  private get isPractice(): boolean {
    return this.currentPhase !== 'MENU' && this.currentPhase !== 'VILLAGE' && STAGES[this.currentStage].isPractice === true;
  }
  /** Đang ở nơi được đổi bộ kỹ năng. */
  private get canPrepare(): boolean {
    return this.currentPhase === 'MENU' || this.currentPhase === 'VILLAGE';
  }
  get outcome(): 'VICTORY' | 'GAME_OVER' | null {
    return this.result;
  }
  /** Đang trong ván và chưa có kết quả. */
  get isRunning(): boolean {
    return this.currentPhase === 'PLAYING' && !this.result;
  }
  /** Người chơi đang tạm dừng. Khác với `isLevelingUp`, là lúc chờ chọn thẻ. */
  get isPaused(): boolean {
    return this.paused;
  }
  /** Đang chờ người chơi chọn thẻ. */
  get isLevelingUp(): boolean {
    return this.levelingUp;
  }
  /** Đang chờ người chơi chọn thẻ Cơ Duyên. */
  get isChoosingBoon(): boolean {
    return this.choosingBoon;
  }
  /** Đang chờ người chơi đóng bảng mở rương. */
  get isOpeningChest(): boolean {
    return this.openingChest;
  }
  /** Mọi hệ thống đứng yên: đang tạm dừng, đang chọn thẻ, đang mở rương, đang chọn thẻ Cơ Duyên, hoặc bảng tổng kết đang mở. */
  get isFrozen(): boolean {
    return this.paused || this.levelingUp || this.openingChest || this.choosingBoon || this.isOfferingPearl || this.currentPhase === 'VICTORY' || this.currentPhase === 'GAME_OVER';
  }

  /** Chọn bậc cho ván sắp vào. Bậc còn khoá thì lúc vào trận sẽ về Thường. */
  setTier(tier: StageTier): void {
    this.currentTier = tier;
    this.context.difficulty.setTier(tier);
  }

  /** Bậc còn khoá, ải Luyện tập và Phòng thử chỉ chơi được bậc Thường. */
  private fitTier(stage: StageId): StageTier {
    const { saves } = this.context;
    const save = saves.loadSlot(saves.activeSlot);
    if (this.isTesting || STAGES[stage].isPractice) return 'normal';
    return isTierOpen(this.currentTier, stage, this.hasWon(stage), save?.tierStars) ? this.currentTier : 'normal';
  }

  /** Ô đang dùng đã từng thắng ải này chưa. */
  private hasWon(stage: StageId): boolean {
    const { saves } = this.context;
    const records = saves.loadSlot(saves.activeSlot)?.records[stage] ?? {};
    return this.milestones.includes(`stage:${stage}`) || Object.values(records).some(({ wins }) => wins > 0);
  }

  /** Dị tượng của ván sắp vào. Chỉ gọi `Math.random` khi ván đủ điều kiện. */
  private rollAnomaly(stage: StageId): AnomalyId | null {
    if (this.isTesting || STAGES[stage].isPractice) return null;
    if (this.forcedAnomaly) return this.forcedAnomaly === 'none' ? null : this.forcedAnomaly;
    if (!this.isAnomalyEnabled) return null;
    if (Math.random() >= ANOMALY_PLAN.chance) return null;
    return ANOMALY_IDS[Math.floor(Math.random() * ANOMALY_IDS.length)];
  }

  private applyAnomaly(id: AnomalyId | null): void {
    this.currentAnomaly = id;
    this.context.difficulty.setAnomaly(id);
    this.context.showAnomaly(id);
    this.anomalyTurn++;
    this.emitAnomaly();
  }

  /** Phát lại cho UI vừa mount. */
  emitAnomaly(): void {
    this.context.bus.emit('anomaly:change', { id: this.currentAnomaly, turn: this.anomalyTurn });
  }

  /** Trainer ép dị tượng cho các ván sau, tới khi tắt Trainer. */
  forceAnomaly(id: AnomalyId | 'none' | null): void {
    this.forcedAnomaly = id;
  }

  /** Trainer và Phòng thử đổi dị tượng ngay giữa trận. Ván đó không tính kỷ lục. */
  setAnomaly(id: AnomalyId | null): void {
    if (this.phase !== 'PLAYING' || this.dueling || id === this.currentAnomaly) return;
    this.markAssisted();
    this.applyAnomaly(id);
  }

  /**
   * Bắt đầu ván mới ở màn này. Đang chơi dở thì bỏ ván cũ.
   * @param isReplay Chơi lại: giữ dị tượng của trận trước (kể cả không có), trừ khi bậc đổi hoặc Trainer đang ép.
   */
  start(stage: StageId = this.currentStage, isReplay = false): void {
    const { saves, player, difficulty } = this.context;
    const preset = player.preset.id;
    this.cooperating = false;
    this.setDueling(false);
    this.currentStage = stage;
    // Phải là PLAYING trước, vì ở menu và ở thôn thì bộ của ải Luyện tập không được dùng.
    this.currentPhase = 'PLAYING';
    this.refreshLoadout();
    if (!this.isTesting) saves.rememberChoice(saves.activeSlot, { preset, stage, loadout: this.chosenLoadout, skills: this.chosenSkills });
    this.applyCultivation(); // Tab khác có thể vừa tu luyện trong cùng ô lưu.
    this.emitSave();
    const lastTier = this.currentTier;
    this.setTier(this.fitTier(stage));
    const isKept = isReplay && this.currentTier === lastTier && !this.forcedAnomaly && !this.isTesting;
    if (!isKept) this.rolledAnomaly = this.rollAnomaly(stage);
    this.applyAnomaly(this.rolledAnomaly);
    difficulty.load(STAGES[stage]);
    this.reset(preset);
    this.grantStartCards();
    this.setPhase('PLAYING');
  }

  /** Kỹ năng người chơi ở máy này mang vào trận chung. */
  coopBag(): CoopBag {
    const unlocked = listUnlocked(this.milestones, this.grantedSkills);
    const slots = countSkillSlots(this.milestones);
    return { bag: fitSkills(this.chosenSkills, unlocked, slots), slots, loadout: this.context.upgrades.loadout };
  }

  /**
   * Mở trận chơi chung ở ải này, bậc Thường, không dị tượng. Bước 1 chưa có quái nên không ghi gì vào ô lưu,
   * kể cả ải người chơi chưa mở (khách đi theo chủ phòng).
   */
  startCoop(stage: StageId): void {
    this.cooperating = true;
    this.isInStory = false;
    this.setDueling(false);
    this.currentStage = stage;
    this.currentPhase = 'PLAYING';
    this.refreshLoadout();
    this.setTier('normal');
    this.applyAnomaly(null);
    this.context.difficulty.load(STAGES[stage], COOP_HP);
    this.reset(this.context.player.preset.id);
    // Hai máy phải tính cùng một chỉ số: cảnh giới, trang bị, thân thể và nội tại skin của ô lưu đều bỏ.
    this.applyCultivation();
    this.context.stats.clear();
    this.context.player.refreshModifiers();
    this.setPhase('PLAYING');
  }

  /** Vào trận Tâm ma với skin và hai chiêu đang mang, hai ô mở sẵn. Màn đang chọn và ô lưu giữ nguyên. */
  startDuel(): void {
    this.cooperating = false;
    this.setTier('normal');
    this.applyAnomaly(null);
    this.setDueling(true);
    this.currentPhase = 'PLAYING';
    this.refreshLoadout();
    this.applyCultivation();
    this.reset(this.context.player.preset.id);
    this.setPhase('PLAYING');
  }

  /** Gọi trước khi đi tới trận Tâm ma. Thử lại ngay sau trận vẫn tính, rời trận thì hết. */
  setTribulation(isReal: boolean): void {
    this.tribulating = isReal;
  }

  /** Chơi lại đúng thứ vừa chơi. */
  restart(): void {
    if (this.dueling) this.startDuel();
    else if (this.checkEntry(this.currentStage)) this.start(this.currentStage, true);
  }

  private setDueling(isDuel: boolean): void {
    this.dueling = isDuel;
    if (!isDuel) this.tribulating = false;
    this.context.setDuel(isDuel);
  }

  /**
   * Bỏ ván hiện tại nếu có, và cho nhân vật đứng cạnh truyền tống trận (lần đầu của ô lưu thì trước cửa nhà). Ở đây không có hệ thống nào của ván chạy.
   * Rời một ván đang dở thì chốt nó như một ván thua, nên Linh Thạch đã nhặt được giữ lại. Chốt ở đây chứ không lúc bấm nút,
   * để sân thôn tải hỏng thì ván vẫn còn nguyên và không bao giờ cộng tiền hai lần.
   */
  enterVillage(isFirstVisit = false, hub: HubId = 'village'): void {
    this.currentHub = hub;
    if (this.isRunning) this.closeRun(false);
    this.cooperating = false;
    this.setTier('normal');
    this.applyAnomaly(null);
    this.setDueling(false);
    this.isInStory = true;
    this.reset(this.context.player.preset.id, true);
    const { x, z } = isFirstVisit ? VILLAGE.firstSpawn : HUBS[hub].spawn;
    this.context.player.position.set(x, 0, z);
    this.setPhase('VILLAGE');
    this.refreshLoadout();
  }

  openMenu(): void {
    this.cooperating = false;
    this.setTier('normal');
    this.applyAnomaly(null);
    this.setDueling(false);
    this.isInStory = false;
    this.reset(this.context.player.preset.id);
    this.setPhase('MENU');
    this.refreshLoadout();
  }

  setBlackHair(isBlack: boolean): void {
    const { saves, audio } = this.context;
    if (this.currentPhase !== 'VILLAGE') return;
    saves.setBlackHair(saves.activeSlot, isBlack);
    this.applyCultivation();
    this.emitSave();
    audio.play('gem');
  }

  /** Đổi skin. Chỉ số của nhân vật đổi theo, nên đang chơi thì ván phải bắt đầu lại. */
  changePreset(preset: PresetId): void {
    const { position } = this.context.player;
    const { x, z } = position;
    this.reset(preset);
    // Đổi skin trong bảng Nhân vật thì vẫn đứng nguyên chỗ cũ trong thôn.
    if (this.currentPhase === 'VILLAGE') position.set(x, 0, z);
    this.refreshLoadout();
    if (this.currentPhase !== 'MENU' && this.currentPhase !== 'VILLAGE') {
      this.grantStartCards();
      this.setPhase('PLAYING');
    }
  }

  /** Mốc tu luyện cho chọn thẻ ngay lúc vào trận. Ải Luyện tập, Phòng thử và trận Tâm ma không có. */
  private grantStartCards(): void {
    const { saves, upgrades } = this.context;
    if (this.isTesting || this.dueling || STAGES[this.currentStage].isPractice) return;
    const count = perkValue('startCard', saves.loadSlot(saves.activeSlot)?.cultivation ?? 0);
    for (let i = 0; i < count; i++) upgrades.addCard();
    if (count > 0) this.emitProgress();
  }

  /** Người chơi vừa mở bảng Bộ kỹ năng: nhớ những gì đang mở, để nút đó chỉ sáng lại khi có thứ mới. */
  markLoadoutSeen(): void {
    const { saves } = this.context;
    if (!this.canPrepare) return;
    saves.markLoadoutSeen(saves.activeSlot, listUnlocked(this.milestones, this.grantedSkills), countSkillSlots(this.milestones));
    this.emitSave();
  }

  markPerksSeen(ids: readonly CultivationPerkId[]): void {
    const { saves } = this.context;
    saves.markPerksSeen(saves.activeSlot, ids);
    this.emitSave();
  }

  /**
   * Chỉ đổi chiêu mang theo được ở menu và ở thôn. Được lưu khi vào ván, như nhân vật và màn.
   * @param isPractice đổi bộ của ải Luyện tập, chọn được cả chiêu chưa mở và không lưu
   */
  setLoadout(loadout: SpecialLoadout, isPractice = false): void {
    const unlocked = isPractice ? ALL_COLLECTIBLES : listUnlocked(this.milestones, this.grantedSkills);
    if (!this.canPrepare || fitLoadout(loadout, unlocked) !== loadout) return;
    if (isPractice) this.practice = { ...this.practice, loadout };
    else this.chosenLoadout = loadout;
    this.refreshLoadout();
  }

  /** Chọn bộ kỹ năng thường, cùng luật với `setLoadout`. */
  setSkills(skills: readonly SkillId[], isPractice = false): void {
    if (!this.canPrepare) return;
    if (isPractice) this.practice = { ...this.practice, skills: fitSkills(skills, ALL_COLLECTIBLES, SKILL_IDS.length) };
    else this.chosenSkills = fitSkills(skills, listUnlocked(this.milestones, this.grantedSkills), countSkillSlots(this.milestones));
    this.refreshLoadout();
  }

  /**
   * Vào Phòng thử, hoặc đổi hai chiêu của nó ngay giữa ván. Null là rời đi: ải đang chọn và skin về lại đúng như trong ô lưu.
   * @param preset skin mặc thử, kể cả skin đang khoá; null là skin trong ô lưu, bỏ trống là giữ nguyên
   */
  setTestLoadout(loadout: SpecialLoadout | null, preset?: PresetId | null): void {
    const { player, saves } = this.context;
    const isLeaving = this.isTesting && !loadout;
    if (isLeaving) this.currentStage = loadChoice(saves).stage;
    // Ván kế dựng lại nhân vật theo skin đang đặt ở đây, và ván thử không ghi skin vào ô lưu.
    if (isLeaving || preset !== undefined) player.setPreset(preset ?? loadChoice(saves).preset);
    if (loadout) this.isInStory = false;
    this.testLoadout = loadout;
    this.refreshLoadout();
    this.applyCultivation();
  }

  /** Ghép linh dược cùng cấp thành một gốc cấp trên, chỉ ở thôn. */
  fuseHerb(grade: HerbGrade): void {
    const deal = fuseDeal(grade);
    if (deal) this.trade(deal);
  }

  /** Nơi nghỉ vào gần nhất. */
  get hub(): HubId {
    return this.currentHub;
  }

  /** Lĩnh thưởng ở bảng treo thưởng. Chưa đủ số thì không có gì xảy ra. */
  claimBounty(id: BountyId, element?: ManualElement): void {
    const { saves } = this.context;
    this.trade(bountyClaimDeal(id, saves.loadSlot(saves.activeSlot)?.bountyClaims[id] ?? 0, element), 'reward');
  }

  /** Mua một viên Trúc Cơ Đan ở Thương Các. */
  buyPill(): void {
    this.trade(pillDeal());
  }

  buyCrystals(count: number): void {
    this.trade(crystalBuyDeal(count), 'reward');
  }

  /** Đan mang vào ván: những loại đã chọn mà còn viên. Tâm ma không có; Phòng thử chưa chọn gì thì cho sẵn ba loại. */
  private loadElixirs(): void {
    const { saves, elixirs } = this.context;
    const save = saves.loadSlot(saves.activeSlot);
    this.knownRecipes = save?.recipes ?? [];
    // Ô giữ nguyên số phím; loại đã hết đan thì ô đó trống trong trận này.
    const carried = (save?.carried ?? noCarried()).map((id) => (id && save!.elixirs[id] > 0 ? id : null));
    elixirs.load(this.dueling || this.cooperating ? [] : this.isTesting && carried.every((id) => !id) ? PILL_IDS.slice(0, ALCHEMY.carry) : carried);
  }

  /** Uống viên đan ở ô `slot`. Luyện tập và Phòng thử không trừ viên. */
  useElixir(slot: number): void {
    const { saves, elixirs, audio } = this.context;
    if (!this.isRunning || this.isFrozen) return;
    const id = elixirs.use(slot);
    if (!id) return;
    audio.play('heal');
    if (!this.isPractice && !this.isTesting) saves.transact(saves.activeSlot, useElixirDeal(id));
  }

  /** Luyện một viên ở thôn; kết quả báo bằng `alchemy:result`. */
  brew(id: PillId): void {
    const { saves, audio, bus } = this.context;
    if (this.currentPhase !== 'VILLAGE') return;
    const { deal, isSuccess } = brewDeal(id, Math.random());
    if (!saves.transact(saves.activeSlot, deal).isDone) return;
    if (isSuccess) saves.transact(saves.activeSlot, tallyDeal({ brews: 1 }));
    this.emitSave();
    audio.play('brew');
    bus.emit('alchemy:result', { id, isSuccess });
  }

  /** Trang Luyện đan báo hiệu ứng đã xong; tiếng thành hay bại phát lúc này để không lộ trước. */
  revealBrew(isSuccess: boolean): void {
    this.context.audio.play(isSuccess ? 'brewSuccess' : 'brewFail');
    // Xét thử thách sau hiệu ứng, để bảng nhận thưởng không lộ trước kết quả.
    this.claimInVillage();
    this.emitSave();
  }

  carryElixir(id: PillId): void {
    this.trade(carryDeal(id), 'reward');
  }

  slotElixir(slot: number, id: PillId | null): void {
    this.trade(slotDeal(slot, id), 'reward');
  }

  buyRecipe(id: PillId): void {
    this.trade(recipeDeal(id), 'reward');
  }

  sellMaterial(id: MaterialId, count: number): void {
    this.trade(sellMaterialDeal(id, count), 'reward');
  }

  sellHerb(grade: HerbGrade): void {
    this.trade(sellHerbDeal(grade), 'reward');
  }

  private trade(deal: Deal, sound: 'cultivate' | 'reward' = 'cultivate'): void {
    const { saves, audio } = this.context;
    if (this.currentPhase !== 'VILLAGE' || !saves.transact(saves.activeSlot, deal).isDone) return;
    this.claimInVillage();
    this.emitSave();
    audio.play(sound);
  }

  /** Trả Linh Thạch để lên một bậc tu luyện. Không đủ tiền hoặc đã tới bậc cuối thì không có gì xảy ra. */
  cultivate(): void {
    const { saves, audio } = this.context;
    if (this.currentPhase !== 'VILLAGE') return;
    const before = describeCultivation(saves.loadSlot(saves.activeSlot)?.cultivation ?? 0);
    const deal = cultivationDeal(before);
    if (!deal || !saves.transact(saves.activeSlot, deal).isDone) return;
    this.applyCultivation();
    this.claimInVillage();
    this.emitProgress();
    this.emitSave(true);
    const after = describeCultivation(before.step + 1);
    audio.play(after.layer > before.layer || !after.next ? 'breakthrough' : 'cultivate');
  }

  /** Chỉ đổi ô lưu được ở menu. */
  selectSlot(slot: number): void {
    if (this.currentPhase === 'MENU' && this.context.saves.selectSlot(slot)) this.openSlot();
  }

  /** Chép nội dung của file lưu vào một ô, chỉ ở màn hình bắt đầu. Ô của tài khoản không nhận file, để không lùi được tiến trình. */
  importSlot(slot: number, text: string): boolean {
    const { saves } = this.context;
    if (this.currentPhase !== 'MENU' || saves.account !== null || !saves.importSlot(slot, text)) return false;
    if (slot === saves.activeSlot) this.openSlot();
    else this.emitSave();
    return true;
  }

  deleteSlot(slot: number): void {
    const { saves } = this.context;
    if (this.currentPhase !== 'MENU') return;
    saves.deleteSlot(slot);
    if (slot === saves.activeSlot) this.openSlot();
    else this.emitSave();
  }

  /** Từ đây ván này không được tính kỷ lục. */
  markAssisted(): void {
    this.isAssisted = true;
  }

  /** Trainer lấy hoặc bỏ tất cả thẻ. */
  setAllBoons(isOn: boolean): void {
    if (this.phase !== 'PLAYING' || this.isChoosingBoon || !this.context.boons.setAll(isOn)) return;
    this.markAssisted();
    this.emitProgress();
  }

  /** Trainer đổi thẻ Cơ Duyên giữa trận. Ván đó không tính kỷ lục. */
  setBoon(id: BoonId, isOn: boolean): void {
    if (this.phase !== 'PLAYING' || this.isChoosingBoon || !this.context.boons.set(id, isOn)) return;
    this.markAssisted();
    this.emitProgress();
  }

  /** Trainer đổi Thẻ Nghịch Thiên giữa trận. Ván đó không tính kỷ lục. */
  setPact(id: PactId, isOn: boolean): void {
    const { upgrades, player } = this.context;
    if (this.phase !== 'PLAYING' || !upgrades.setPact(id, isOn)) return;
    this.markAssisted();
    player.refreshModifiers();
    this.emitProgress();
  }

  setPaused(isPaused: boolean): void {
    const { audio, input, bus } = this.context;
    const canPause = this.currentPhase === 'VILLAGE' || (this.isRunning && !this.levelingUp && !this.openingChest && !this.choosingBoon && !this.isOfferingPearl);
    if (isPaused === this.paused || (isPaused && !canPause)) return;
    this.paused = isPaused;
    if (isPaused) audio.stopChannel();
    // Phím nhấn trong lúc dừng không được thành đòn khi chạy tiếp.
    else input.clearPresses();
    audio.setMusicDucked(isPaused);
    bus.emit('pause:change', { isPaused });
  }

  /**
   * Dừng game để chọn thẻ hoặc mở rương, nếu có thứ đang chờ. Mỗi lúc chỉ một bảng, thẻ lên cấp đi trước. Gọi ở đầu
   * frame, khi mọi hệ thống đã xong lượt trước.
   */
  offerPending(): void {
    // Trận chung tự mở bảng thẻ trong nhịp chung (`CoopCards`).
    if (!this.isRunning || this.cooperating || this.levelingUp || this.openingChest || this.choosingBoon || this.isOfferingPearl) return;
    const { upgrades, boons } = this.context;
    // Thẻ Cơ Duyên đi trước; thẻ lên cấp đang chờ mở ngay sau đó, trong cùng một lần dừng. Phòng thử chỉ mở khi được xin.
    if (boons.isForced || (!this.isTesting && !this.dueling && boons.checkDue())) this.offerBoons();
    else if (upgrades.isDue || (this.cardsRequested && upgrades.hasPending)) this.offerUpgrades();
    else if (this.waitingChests > 0) this.openChest();
  }

  /** Người chơi muốn dùng ngay các thẻ đang chờ. Không có thẻ nào thì không có tác dụng. */
  requestCards(): void {
    if (this.isRunning && !this.isFrozen) this.cardsRequested = this.context.upgrades.hasPending;
  }

  chooseBoon(index: number): void {
    const { boons, upgrades, player, audio, bus } = this.context;
    if (!this.choosingBoon || !boons.choose(index)) return;
    audio.play('pact');
    player.refreshModifiers();
    this.choosingBoon = false;
    bus.emit('boon:change', null);
    this.emitProgress();
    if (upgrades.hasPending) this.offerUpgrades();
    if (!this.levelingUp) this.resume();
  }

  rerollBoons(): void {
    const choices = this.choosingBoon ? this.context.boons.reroll() : null;
    if (!choices) return;
    this.context.audio.play('gem');
    this.emitBoonOffer(choices);
  }

  closeChest(): void {
    if (!this.openingChest) return;
    const { audio, input, bus } = this.context;
    this.openingChest = false;
    audio.stopWheel();
    audio.setMusicDucked(false);
    input.clearPresses();
    bus.emit('chest:change', null);
  }

  rerollUpgrades(): void {
    const choices = this.levelingUp ? this.context.upgrades.reroll() : null;
    if (!choices) return;
    this.context.audio.play('gem');
    this.emitOffer(choices);
  }

  skipUpgrade(): void {
    if (!this.levelingUp || !this.context.upgrades.skip()) return;
    this.context.player.heal(SKIP_HEAL);
    this.emitProgress();
    this.continueAfterChoice();
  }

  chooseUpgrade(index: number): void {
    const { upgrades, combat, difficulty, player } = this.context;
    const choice = this.levelingUp ? upgrades.choose(index) : null;
    if (!choice) return;
    if (choice.kind === 'pact') this.context.audio.play('pact');
    combat.ledger.track(upgrades.skillLevels, difficulty.time);
    player.refreshModifiers();
    this.emitProgress();
    this.continueAfterChoice();
  }

  /** Nút Debug: lấy ngay một Thẻ Nghịch Thiên. */
  takePact(): void {
    const { upgrades, player, audio } = this.context;
    if (!this.isRunning || !upgrades.takeNextPact()) return;
    this.markAssisted();
    audio.play('pact');
    player.refreshModifiers();
    this.emitProgress();
  }

  /**
   * Người chơi vừa ngã xuống. Còn châu thì dừng game và hỏi.
   * @returns true nếu đang chờ chọn, nên ván chưa thua
   */
  offerPearl(): boolean {
    if (!this.isRunning || this.pearlState !== 'ready' || !this.isPearlEnabled) return false;
    const { audio } = this.context;
    audio.stopChannel();
    audio.setMusicDucked(true);
    this.setPearl('offered');
    return true;
  }

  /**
   * Trả lời bảng Thiên Nghịch Châu. Không dùng thì không bị phạt, và bên gọi cho ván thua như thường.
   * @returns false nếu không có bảng nào đang chờ
   */
  choosePearl(isUsed: boolean): boolean {
    if (!this.isOfferingPearl) return false;
    const { audio, input } = this.context;
    audio.setMusicDucked(false);
    input.clearPresses();
    if (isUsed) audio.play('pact');
    this.setPearl(isUsed ? 'used' : 'none');
    return true;
  }

  /** Boss đã gục trong lúc bảng đang mở thì tính thắng ngay sau khi người chơi quay lại. */
  finishPending(): void {
    if (this.pendingVictory) this.finish('VICTORY');
  }

  /** Phòng thử cho mượn châu dù ô lưu chưa mở. */
  grantPearl(): void {
    this.setPearl('ready');
  }

  private setPearl(state: PearlState): void {
    this.pearlState = state;
    this.context.bus.emit('pearl:change', { state });
  }

  /** Phát lại cho UI vừa mount. */
  emitPearl(): void {
    this.context.bus.emit('pearl:change', { state: this.pearlState });
  }

  /** Ván vừa có kết quả. Kết quả đến trước được giữ, nên không thể vừa thắng vừa thua. */
  finish(outcome: 'VICTORY' | 'GAME_OVER'): void {
    if (!this.isRunning) return;
    if (this.isOfferingPearl) {
      this.pendingVictory ||= outcome === 'VICTORY';
      return;
    }
    const { input, audio, events } = this.context;
    this.result = outcome;
    this.endingTime = BOSS_FLOW.ending;
    this.summary = this.closeRun(outcome === 'VICTORY');
    input.setEnabled(false);
    audio.stopChannel();
    // Nhường chỗ cho tiếng báo thắng hoặc thua.
    audio.playMusic(null);
    events.emit('run:ended', outcome);
  }

  /**
   * Đếm lùi tới lúc hiện bảng tổng kết.
   * @param dt thời gian thực
   */
  advanceEnding(dt: number): void {
    if (!this.result) return;
    this.endingTime -= dt;
    if (this.endingTime > 0) return;
    this.currentPhase = this.result;
    this.context.audio.play(this.result === 'VICTORY' ? 'victory' : 'defeat');
    this.emitFlow();
  }

  emitProgress(): void {
    const { level, isMaxLevel, skillLevels, passiveLevels, pacts, statReport, pendingCount } = this.context.upgrades;
    const { taken, points } = this.context.boons;
    this.context.bus.emit('progress:change', {
      boons: [...taken], boonPoints: points,
      level, isMaxLevel, skills: { ...skillLevels }, passives: { ...passiveLevels }, pacts: [...pacts], stats: statReport, pendingCards: pendingCount,
    });
  }

  /** @param isRaise vừa lên một bậc tu luyện */
  emitSave(isRaise = false): void {
    const { saves, bus } = this.context;
    const slots = saves.loadSlots();
    const save = slots[saves.activeSlot];
    bus.emit('save:change', { slot: saves.activeSlot, slots, isPersistent: saves.isPersistent });
    this.publishEvolved();
    bus.emit('cultivation:change', { ...describeCultivation(save?.cultivation ?? 0), stones: save?.stones ?? 0, steps: CULTIVATION_STEPS, isRaise });
  }

  emitLoadout(): void {
    const { loadout, bag, slots, slotLevels } = this.context.upgrades;
    this.context.bus.emit('loadout:change', { loadout, skills: bag, slots, slotLevels, practice: { ...this.practice, slots: MAX_SKILL_SLOTS }, unlocked: listUnlocked(this.milestones, this.grantedSkills), stages: this.listStages() });
  }

  emitFlow(): void {
    const { currentPhase: phase, currentStage: stage, currentTier: tier, isInStory: isStory, dueling: isDuel } = this;
    this.context.bus.emit('flow:change', { phase, stage, tier, summary: phase === this.result ? this.summary : null, isStory, isDuel, isCoop: this.cooperating });
  }

  /** Đọc lại ô lưu vừa bị Trainer đổi, ở menu hoặc ở thôn. Bộ đang chọn giữ nguyên. */
  refreshSlot(): void {
    if (!this.canPrepare) return;
    const { saves, player } = this.context;
    this.claim(null, true);
    ({ milestones: this.milestones, openedStages: this.openedStages, grantedSkills: this.grantedSkills } = loadChoice(saves));
    // Trainer vừa khoá lại skin đang mặc thì về skin gốc.
    if (!isSkinOpen(player.preset.id, saves.loadSlot(saves.activeSlot)?.skins ?? [])) this.changePreset(DEFAULT_PRESET);
    this.applyCultivation();
    this.refreshLoadout();
    this.emitProgress();
    this.emitSave();
  }

  /** Cả bản lưu vừa đổi: đọc lại từ đầu ở menu, bỏ cả bộ của ải Luyện tập vì nó không nằm trong ô lưu. */
  reopenSlot(): void {
    if (this.currentPhase !== 'MENU') return;
    this.practice = DEFAULT_PRACTICE;
    this.forcedAnomaly = null;
    this.openSlot();
  }

  /** Đưa lựa chọn của ô đang dùng ra màn hình bắt đầu. */
  private openSlot(): void {
    this.claim(null, true);
    const { preset, stage, loadout, skills, milestones, openedStages, grantedSkills } = loadChoice(this.context.saves);
    this.currentStage = stage;
    this.chosenSkills = skills;
    this.chosenLoadout = loadout;
    this.milestones = milestones;
    this.openedStages = openedStages;
    this.grantedSkills = grantedSkills;
    this.applyCultivation();
    this.reset(preset);
    this.refreshLoadout();
    this.emitSave();
    this.emitFlow();
  }

  /** Bỏ những gì còn khoá, rồi đưa bộ vào ván. Phím bấm và luật mở khoá phải luôn dùng chung một bộ. */
  private applyLoadout(): void {
    const { upgrades, input } = this.context;
    const slots = countSkillSlots(this.milestones);
    const { testLoadout } = this;
    const isPractice = this.isPractice || testLoadout !== null;
    const practice = testLoadout ? { loadout: testLoadout, skills: SKILL_IDS } : this.practice;
    const unlocked = listUnlocked(this.milestones, this.grantedSkills);
    this.chosenLoadout = fitLoadout(this.chosenLoadout, unlocked);
    upgrades.loadout = isPractice ? practice.loadout : this.chosenLoadout;
    upgrades.bag = this.dueling ? [] : isPractice ? practice.skills : fitSkills(this.chosenSkills, unlocked, slots);
    upgrades.slots = isPractice ? MAX_SKILL_SLOTS : slots;
    upgrades.slotLevels = isPractice || this.dueling ? PRACTICE_SLOT_LEVELS : SPECIAL_SLOT_LEVELS;
    input.setLoadout(upgrades.loadout);
  }

  /**
   * Đột phá Trúc Cơ ở đài bế quan. Trừ đồ và ghi phẩm trước, cảnh đột phá chỉ diễn sau đó nên tải lại giữa chừng không mất gì.
   * @returns phẩm vừa đạt cùng thử thách vừa trao, null nếu chưa đủ điều kiện
   */
  breakthrough(): { grade: FoundationGrade; challenges: readonly ChallengeId[] } | null {
    const { saves } = this.context;
    if (this.currentPhase !== 'VILLAGE') return null;
    const deal = foundationDeal(saves.loadSlot(saves.activeSlot));
    const result = deal && saves.transact(saves.activeSlot, deal);
    if (!result?.isDone || !result.save.foundation) return null;
    const challenges = this.claim();
    this.applyCultivation();
    this.refreshLoadout(); // Ải Chương 2 vừa mở.
    this.emitSave();
    return { grade: result.save.foundation, challenges };
  }

  /** Trả Linh Thạch để tu một bậc Trúc Cơ. Chỉ ở thôn, sau khi đã đột phá. */
  trainFoundation(): void {
    const { saves, audio } = this.context;
    if (this.currentPhase !== 'VILLAGE') return;
    const deal = trainingDeal(saves.loadSlot(saves.activeSlot));
    if (!deal || !saves.transact(saves.activeSlot, deal).isDone) return;
    this.applyCultivation();
    this.emitSave();
    audio.play('cultivate');
  }

  /** Đưa cảnh giới và phẩm Trúc Cơ của ô đang dùng vào bảng chỉ số. */
  private applyCultivation(): void {
    const { saves, stats, player, upgrades } = this.context;
    const save = this.isTesting ? null : saves.loadSlot(saves.activeSlot);
    const cultivation = describeCultivation(save?.cultivation ?? 0);
    stats.set('cultivation', cultivationModifiers(cultivation));
    const grade = save?.foundation ?? null;
    player.setMaxSpirit(GUARD.max + cultivation.spirit + (grade ? (save?.foundationStep ?? 0) * FOUNDATION_TRAINING.spirit : 0));
    stats.set('foundation', foundationModifiers(grade, save?.foundationStep ?? 0));
    stats.set('gear', save ? gearModifiers(save.gear) : []);
    this.applyBody(save ? save.bodyNodes : []);
    this.context.applyGearSets(save ? setTiers(save.gear) : NO_SETS);
    player.rig.setAura(grade);
    player.rig.setWhiteHair(save ? hasWhiteHair(save) : false);
    upgrades.bonusRerolls = (grade ? FOUNDATION[grade].bonus.rerolls : 0) + perkValue('reroll', save?.cultivation ?? 0);
    player.refreshModifiers();
    // Bảng Nhân vật và Chọn Ải đọc chỉ số, lực chiến từ sự kiện này: mặc hay tháo đồ mà không phát thì chúng giữ số cũ.
    this.emitProgress();
  }

  /** Đưa các huyệt đã khai mở vào chỉ số, luật của người chơi và hào quang. */
  private applyBody(nodes: readonly BodyNodeId[]): void {
    const { saves, stats, player } = this.context;
    stats.set('body', bodyModifiers(nodes));
    player.body = bodyPerks(nodes);
    player.rig.setBodyAura(!saves.loadSettings().hasBodyAura ? null : player.body.isWave ? 'than' : player.body.isDecoy ? 'vuong' : null);
  }

  /** Bật tắt hào quang trong Cài đặt thì áp ngay. */
  refreshBodyAura(): void {
    const { saves, player } = this.context;
    player.rig.setBodyAura(!saves.loadSettings().hasBodyAura ? null : player.body.isWave ? 'than' : player.body.isDecoy ? 'vuong' : null);
  }

  /** Khai mở một huyệt hoặc tẩy điểm. Chỉ làm được ở thôn. */
  changeBody(deal: Deal): void {
    const { saves, audio } = this.context;
    if (this.currentPhase !== 'VILLAGE' || !saves.transact(saves.activeSlot, deal).isDone) return;
    this.applyCultivation();
    this.claimInVillage();
    audio.play('cultivate');
    this.emitSave();
  }

  /** Nhân vật, bộ đã chọn hoặc kho vừa đổi. Không gọi giữa ván, để bộ mang theo không đổi lúc đang chơi. */
  private refreshLoadout(): void {
    this.applyLoadout();
    this.emitLoadout();
  }

  /** Ghi ngay mốc vừa đạt, nên bỏ ván giữa chừng vẫn giữ. Ván có dùng Debug và ải Luyện tập thì không tính. */
  private reach(milestone: MilestoneId): void {
    const { saves } = this.context;
    if (!this.isProgress || this.milestones.includes(milestone)) return;
    const owned = listUnlocked(this.milestones, this.grantedSkills);
    const opened = this.listStages();
    const slots = countSkillSlots(this.milestones);
    this.milestones = [...this.milestones, milestone];
    // Ô mới dùng được từ ván sau, vì bộ mang theo không đổi giữa ván.
    if (countSkillSlots(this.milestones) > slots) this.newSkillSlots = countSkillSlots(this.milestones);
    saves.addMilestones(saves.activeSlot, [milestone]);
    this.newlyUnlocked.push(...listUnlocked(this.milestones, this.grantedSkills).filter((id) => !owned.includes(id)));
    this.newlyOpened.push(...this.listStages().filter((id) => !opened.includes(id)));
  }

  markBodyRefundSeen(): void {
    const { saves } = this.context;
    saves.markBodyRefundSeen(saves.activeSlot);
    this.emitSave();
  }

  markChallengesSeen(): void {
    const { saves } = this.context;
    saves.markChallengesSeen(saves.activeSlot);
    this.emitSave();
  }

  /**
   * Trao các thử thách vừa đủ điều kiện ở ô đang dùng, rồi đọc lại mốc để chiêu thưởng mở ngay.
   * @param run ván vừa thắng và được tính; bỏ trống thì chỉ xét những gì suy được từ ô lưu
   * @param isUnseen trao lúc mở ô, không có bảng nào báo
   */
  private claim(run: ChallengeRun | null = null, isUnseen = false): readonly ChallengeId[] {
    const { saves } = this.context;
    const owned = listUnlocked(this.milestones, this.grantedSkills);
    const claimed = claimChallenges(saves, saves.activeSlot, run, isUnseen);
    if (claimed.length === 0) return claimed;
    this.milestones = saves.loadSlot(saves.activeSlot)?.milestones ?? this.milestones;
    this.newChallenges.push(...claimed);
    this.newlyUnlocked.push(...listUnlocked(this.milestones, this.grantedSkills).filter((id) => !owned.includes(id)));
    return claimed;
  }

  private setPhase(phase: FlowPhase): void {
    const { audio, input, events } = this.context;
    this.currentPhase = phase;
    audio.playMusic(phase === 'PLAYING' ? 'stage' : 'menu');
    input.setPeaceful(phase === 'VILLAGE');
    input.setEnabled(phase !== 'MENU');
    events.emit('phase:changed', phase);
    this.emitFlow();
  }

  /** Đưa mọi thứ về đầu ván. */
  private reset(preset: PresetId, warnBag = false): void {
    const { bus, player, combat, upgrades, resetSystems, hasDebugAdvantage } = this.context;
    this.result = this.summary = null;
    this.newlyUnlocked = [];
    this.newlyOpened = [];
    this.newSkillSlots = null;
    this.newChallenges = [];
    this.dashes = 0;
    this.bossAt = null;
    this.hits = 0;
    this.earned = 0;
    this.champions = 0;
    this.settleBag(warnBag);
    this.loot = [];
    this.crystalLoot = noCrystals()[0];
    this.alchemyLoot = noAlchemyLoot();
    this.manualLoot = noFragments();
    this.isEvolutionForced = false;
    this.evolved = this.context.saves.loadSlot(this.context.saves.activeSlot)?.evolved ?? {};
    this.pity = this.context.saves.loadSlot(this.context.saves.activeSlot)?.gear.pity ?? 0;
    this.pendingVictory = false;
    if (this.isOfferingPearl) this.context.audio.setMusicDucked(false);
    // Trận Tâm ma, Luyện tập và Phòng thử không có châu; Phòng thử muốn thử thì gọi `grantPearl`.
    const isBarred = this.dueling || this.isTesting || STAGES[this.currentStage].isPractice === true;
    this.setPearl(!isBarred && this.hasPearl ? 'ready' : 'none');
    upgrades.reset();
    resetSystems();
    this.loadElixirs();
    combat.ledger.track(upgrades.skillLevels, 0);
    this.isAssisted = hasDebugAdvantage();
    player.setPreset(preset);
    this.context.stats.set('skin', SKINS[preset].passives.map((line) => ({ ...line, from: 'skin' as const })));
    player.refreshModifiers();
    player.position.set(0, 0, 0);
    player.rig.root.visible = true;
    bus.emit('preset:change', { preset });
    this.emitProgress();
    this.cardsRequested = false;
    if (this.levelingUp) this.resume();
    this.waitingChests = 0;
    this.closeChest();
    if (this.choosingBoon) {
      this.choosingBoon = false;
      bus.emit('boon:change', null);
      this.resume();
    }
    this.setPaused(false);
  }

  /** Ghi kỷ lục, trả Linh Thạch và lập bảng tổng kết. */
  private closeRun(isVictory: boolean): RunSummary {
    const { isAssisted, currentStage: stage, currentTier: tier } = this;
    const isNormal = tier === 'normal';
    const { saves, player, combat, difficulty, upgrades } = this.context;
    const seconds = difficulty.time;
    const { kills, ledger } = combat;
    const usedPearl = this.hasUsedPearl;
    const hadPearl = this.hasPearl;
    // Hỏi trước khi `recordRun` và `reach` ghi lần thắng này.
    // Cả áp chế Chương 1 cũng theo mốc trước ván: lần đầu thắng rồng không bị giảm Linh Thạch.
    const carried = this.stones;
    const before = saves.loadSlot(saves.activeSlot);
    const isProgress = this.isProgress;
    const isFirstWin = isVictory && isProgress && !this.milestones.includes(`stage:${stage}`)
      && !Object.values(before?.records[stage] ?? {}).some(({ wins }) => wins > 0);
    const newRecords = !this.isCounted || usedPearl || !isNormal
      ? []
      : saves.recordRun(saves.activeSlot, { stage, preset: player.preset.id, isVictory, seconds, kills, boonPoints: this.context.boons.points });
    if (isVictory) this.reach(`stage:${stage}`);
    if (isVictory && isProgress) saves.transact(saves.activeSlot, claimBodyStageDeal(stage));
    const tamMaBest = isVictory && this.tribulating && !isAssisted
      ? saves.recordTamMa(saves.activeSlot, tamMaGrade(this.context.duelHits()))
      : null;
    const earned = Math.round(carried * (isVictory ? STONES.victory : 1));
    // Linh dược chỉ rơi từ Cửu U Yêu Vương (`HERBS.stage`). Bốc cấp ngay ở đây và ghi cùng lần với Linh Thạch, nên tải lại trang không bốc lại được.
    const herb = isVictory && stage === HERBS.stage && this.isRewarded && (!usedPearl || Math.random() < PEARL.price.drops) ? rollHerb(Math.random()) : null;
    if (earned > 0 || herb) saves.transact(saves.activeSlot, { gain: { stones: earned, herbs: herb ? { [herb]: 1 } : undefined } });
    const firstClear = isFirstWin && isNormal ? STAGES[stage].firstClear ?? 0 : 0;
    if (firstClear > 0) saves.transact(saves.activeSlot, { gain: { stones: firstClear } });
    const gear = this.isRewarded ? this.loot : [];
    if (gear.length > 0 || (this.isRewarded && this.pity !== before?.gear.pity)) saves.transact(saves.activeSlot, lootDeal(gear, this.pity));
    this.loot = [];
    const crystals = this.isRewarded ? this.crystalLoot : noCrystals()[0];
    if (crystals.some((count) => count > 0)) saves.transact(saves.activeSlot, crystalLootDeal(crystals, STAGES[stage].gearRealm ?? 1));
    this.crystalLoot = noCrystals()[0];
    if (isVictory && STAGES[stage].boss) this.dropAlchemy('boss');
    const { materials, recipes } = this.alchemyLoot;
    if (recipes.length > 0 || Object.values(materials).some((count) => count > 0)) saves.transact(saves.activeSlot, alchemyLootDeal(this.alchemyLoot));
    this.alchemyLoot = noAlchemyLoot();
    if (isVictory) this.dropManual(MANUALS.victory[tier]);
    const manuals = this.manualLoot;
    if (Object.values(manuals).some((count) => count > 0)) saves.transact(saves.activeSlot, manualLootDeal(manuals));
    this.manualLoot = noFragments();
    const { boss, gearRealm } = STAGES[stage];
    const yaoCores = isVictory && this.isRewarded && boss && gearRealm === YAO_CORE.gearRealm ? YAO_CORE.perBoss : 0;
    if (yaoCores > 0) saves.transact(saves.activeSlot, { apply: (draft) => { draft.yaoCores += yaoCores; } });
    const autoFuse = this.tidyBag();
    if (this.isRewarded && STAGES[stage].region === BOUNTY_REGION) {
      saves.transact(saves.activeSlot, bountyTallyDeal({ hunt: kills, champions: this.champions, victory: isVictory ? 1 : 0 }, tier));
    }
    let stars: RunSummary['stars'] = null;
    let openedTier: RunSummary['openedTier'] = null;
    if (isVictory && isProgress) {
      // Ải có `starHp` chỉ tính máu còn lại. Ải khác: một sao thắng; hai sao không dùng châu; ba sao thêm còn hơn nửa máu.
      const { starHp } = STAGES[stage];
      const hp = player.currentHp / player.maxHp;
      // Dùng châu thì không bao giờ được ba sao, để thử thách không tính trận đó. Ải `starHp` ở bậc Thường còn được hai, mọi trường hợp khác một.
      const byHp = starHp ? 1 + starHp.filter((need) => hp > need).length : hp > STAR_HP ? 3 : 2;
      const count = !usedPearl ? byHp : starHp && isNormal ? Math.min(2, byHp) : 1;
      // Bậc kế chỉ báo mở ở lần thắng đầu của bậc này.
      if (isNormal ? isFirstWin : !before?.tierStars[tier][stage]) openedTier = nextTier(tier);
      saves.recordStars(saves.activeSlot, stage, count, tier);
      const after = saves.loadSlot(saves.activeSlot);
      stars = { earned: count, best: (isNormal ? after?.stars[stage] : after?.tierStars[tier][stage]) ?? count };
    }
    // Sau khi sao, mốc và phẩm Tâm ma đã ghi. Ván dùng Debug hay châu không đưa vào xét trực tiếp.
    if (!this.isTesting) {
      const run = isVictory && this.isCounted && !usedPearl
        ? {
          // Thử thách ít kỹ năng đếm số học trong trận, vì mang vào thì luôn phải đủ `MIN_ENTRY_SKILLS`.
          stage, tier, dashes: this.dashes, hits: this.hits, skills: SKILL_IDS.filter((id) => upgrades.skillLevels[id] > 0).length, kills,
          bossSeconds: this.bossAt === null ? null : seconds - this.bossAt, pacts: upgrades.pacts.length,
          anomaly: this.currentAnomaly, hasFiveElements: hasFiveElements(upgrades.skillLevels), pills: this.context.elixirs.usedCount,
        }
        : null;
      const isClean = isVictory && !usedPearl && tier === 'perilous';
      if (this.isCounted) saves.transact(saves.activeSlot, tallyDeal({ kills, wins: isVictory ? 1 : 0 }, isClean ? stage : undefined));
      this.claim(run);
    }
    const save = saves.loadSlot(saves.activeSlot);
    const total = save?.stones ?? 0;
    this.emitSave();
    return {
      seconds, kills, level: upgrades.level, pacts: upgrades.pacts.length, damage: ledger.report(seconds), newRecords,
      gear, crystals, crystalRealm: STAGES[stage].gearRealm ?? 1, materials, recipes, yaoCores, manuals, autoFuse, unlocked: this.newlyUnlocked, challenges: this.newChallenges, openedStages: this.newlyOpened, newSkillSlots: this.newSkillSlots, stones: { earned, total }, firstClear, stars, tier, openedTier, cultivation: save?.cultivation ?? 0, herb, isAssisted, tamMaBest, usedPearl,
      // Trận vừa thắng là trận làm châu thức tỉnh.
      pearlAwakened: !hadPearl && this.hasPearl,
    };
  }

  private addXp(xp: number): void {
    // Trận chung không ghi gì nhưng vẫn lên cấp.
    if ((this.isTesting && !this.cooperating) || this.dueling) return; // Bảng thẻ hiện lên sẽ cắt ngang lúc thử.
    const { upgrades, events } = this.context;
    const { level } = upgrades;
    const anomaly = (this.currentAnomaly && ANOMALIES[this.currentAnomaly].xp) || 1;
    const amount = xp * this.context.difficulty.xpShare * TIERS[this.currentTier].xp * anomaly;
    upgrades.addXp(amount);
    // Chơi chung thì XP dùng chung: bạn chơi lên cấp cùng lúc.
    if (this.cooperating) this.context.partnerUpgrades.addXp(amount);
    if (upgrades.level === level) return;
    this.emitProgress();
    // Thẻ còn phải chờ thì bảng chưa mở, nên báo lên cấp bằng tiếng ở đây.
    if (!upgrades.isDue) this.context.audio.play('levelUp');
    events.emit('level:up', upgrades.level);
  }

  /** Mọi thứ đã tối đa thì chỉ hồi máu và chạy tiếp. */
  private offerUpgrades(): void {
    const { upgrades, audio, player } = this.context;
    this.cardsRequested = false;
    const choices = upgrades.roll();
    audio.play('levelUp');
    if (choices.length === 0) {
      player.heal(MAXED_HEAL);
      this.emitProgress();
      return;
    }
    this.levelingUp = true;
    audio.stopChannel();
    audio.setMusicDucked(true);
    this.emitOffer(choices);
  }

  private offerBoons(): void {
    const { boons, audio } = this.context;
    const choices = boons.roll();
    if (choices.length === 0) return;
    this.choosingBoon = true;
    audio.play('levelUp');
    audio.stopChannel();
    audio.setMusicDucked(true);
    this.emitBoonOffer(choices);
  }

  private emitBoonOffer(choices: readonly BoonId[]): void {
    const { turn: step, taken, rerollsLeft, canReroll } = this.context.boons;
    this.context.bus.emit('boon:change', {
      turn: ++this.boonTurn, step, total: CO_DUYEN.at.length, choices, taken: [...taken], rerolls: rerollsLeft, canReroll,
      stats: this.context.upgrades.statReport,
    });
  }

  /** Chốt và trao thưởng xong rồi mới báo cho UI chạy hiệu ứng. */
  private openChest(): void {
    const { upgrades, combat, difficulty, player, audio, bus } = this.context;
    this.waitingChests--;
    const tier = rollChestTier(Math.random());
    const stats = upgrades.statReport;
    const { rewards, candidates } = upgrades.grant(CHEST_TIERS[tier].upgrades);
    combat.ledger.track(upgrades.skillLevels, difficulty.time);
    player.refreshModifiers();
    if (rewards.length === 0) player.heal(MAXED_HEAL);
    this.emitProgress();
    this.openingChest = true;
    audio.stopChannel();
    audio.setMusicDucked(true);
    bus.emit('chest:change', { turn: ++this.chestTurn, tier, rewards, candidates, stats });
  }

  private emitOffer(choices: readonly UpgradeChoice[]): void {
    const { level, rerollsLeft, canReroll, skipsLeft, newSpecials, pendingCount } = this.context.upgrades;
    this.context.bus.emit('levelup:change', {
      level, turn: ++this.levelUpTurn, choices, rerolls: rerollsLeft, canReroll, skips: skipsLeft, unlocked: newSpecials, remaining: pendingCount - 1,
      stats: this.context.upgrades.statReport,
    });
  }

  private continueAfterChoice(): void {
    this.levelingUp = false;
    // Lên nhiều cấp một lúc thì bốc tiếp ngay, không để game chạy xen giữa.
    if (this.context.upgrades.hasPending) this.offerUpgrades();
    if (!this.levelingUp) this.resume();
  }

  private resume(): void {
    this.levelingUp = false;
    this.context.audio.setMusicDucked(false);
    this.context.input.clearPresses();
    this.context.bus.emit('levelup:change', null);
  }
}
