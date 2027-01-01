/**
 * @file Luật của phần cốt truyện: cha và Tư Đồ Nam nói đoạn nào, đoạn nào đã nghe, khi nào bước qua cổng thôn, ván vừa rồi thắng hay thua, chiếu phim giới thiệu trước khi vào ải lần đầu, đoạn cầu nối sang Chương 2 (`CHAPTER_BRIDGE`), phim lúc về nơi nghỉ (nhặt được Thiên Nghịch Châu sau Rừng gần thôn, kết Chương 2), và lời riêng của từng ải (`STAGE_STORY`): thoại trước trận, câu trong trận (`story:line`), thoại sau khi thắng.
 * `SandboxEngine` gọi `update` khi đang ở thôn, và gọi `startStage` mỗi khi vào ải; bộ chưa đủ kỹ năng (`RunFlow.checkEntry`) thì không đi. Báo ra UI qua `village:change`, `dialogue:change`, `film:change`, lưu qua `SaveStore`. Lời thoại ở src/data/story.ts. Trận Tâm ma không tính là thắng hay thua ải.
 */
import { BOUNTY_IDS, bountyGoal } from '../../data/bounties';
import { ENDING_FILM, FILM_FLAGS, PEARL_FILM, STAGE_FILMS, type FilmId } from '../../data/films';
import { hasWhiteHair } from '../../data/whiteHair';
import { STAGES, type StageId } from '../../data/stages';
import { CHAPTER_BRIDGE, DIALOGUES, STAGE_STORY, VILLAGE, type BattleLineId, type Destination, type DialogueId, type HubId, type NpcId, type StoryFlag } from '../../data/story';
import type { MilestoneId } from '../../data/unlocks';
import type { CharacterController } from '../character/CharacterController';
import type { EngineEvents, EventBus } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';
import type { RunEvents } from '../core/RunEvents';
import type { SaveStore } from '../core/SaveStore';
import type { RunFlow } from './RunFlow';
import type { VillageScene } from './VillageScene';

export interface StoryFlowContext {
  bus: EventBus;
  events: RunEvents;
  input: InputManager;
  saves: SaveStore;
  player: CharacterController;
  run: RunFlow;
  scene: VillageScene;
  /** Đi tới một ải, qua màn hình loading nếu cần. */
  travel: (destination: Destination) => void;
  /** Tải trước sân của ải trong lúc phim đang chiếu. */
  preload: (destination: Destination) => void;
}

export class StoryFlow {
  private flags: ReadonlySet<StoryFlag> = new Set();
  /** Kết quả của lần đi rừng gần nhất mà cha chưa hỏi tới. */
  private hasNewDefeat = false;
  private talking: DialogueId | null = null;
  /** Các mốc của ô đang dùng, đọc lúc vào thôn vì ở đó chỉ Trainer mới thêm được mốc. */
  private milestones: readonly MilestoneId[] = [];
  /** Ải đang chờ phim giới thiệu chiếu xong, hoặc nơi nghỉ đang chờ phim của nó (`hubFilm`). */
  private awaited: StageId | 'hub' | null = null;
  private hubFilm: FilmId = PEARL_FILM;
  /** Đang đứng ở nơi nghỉ nào. */
  private hub: HubId = 'village';
  /** Ải đang chờ nghe xong đoạn thoại trước trận hoặc đoạn cầu nối. */
  private briefed: StageId | null = null;
  /** Đang mở bảng nhân vật hoặc bảng Chọn Ải. */
  private isPanelOpen = false;
  /** Đã bước tới cổng, nói chuyện xong thì đi luôn. */
  private isLeaving = false;
  /** Vừa bị chặn vì bộ thiếu kỹ năng, chờ người chơi rời cổng. */
  private isGateBlocked = false;
  private shown: EngineEvents['village:change'] = null;

  constructor(private readonly context: StoryFlowContext) {
    const { events, run } = context;
    events.on('run:ended', (outcome) => {
      if (!run.isStory || run.isDuel || run.stage !== VILLAGE.stage) return;
      this.hasNewDefeat = outcome === 'GAME_OVER';
      if (outcome === 'VICTORY') this.remember('forest_won');
    });
    events.on('champion:appeared', (id) => {
      if (id !== STAGES[run.stage].finale) return;
      this.say(STAGE_STORY[run.stage]?.finale);
    });
    events.on('boss:ending', () => this.say(STAGE_STORY[run.stage]?.ending));
    events.on('phase:changed', (phase) => {
      context.scene.group.visible = phase === 'VILLAGE';
      if (phase === 'MENU') this.hasNewDefeat = false;
      if (phase !== 'VILLAGE') {
        this.close();
        if (this.awaited === 'hub') this.awaited = null;
        this.briefed = null;
      }
      // Ván mới thì xoá câu của ván trước rồi mới nói câu mở đầu; rời trận thì thôi.
      if (phase === 'PLAYING' || phase === 'MENU' || phase === 'VILLAGE') context.bus.emit('story:line', null);
      if (run.isDuel || run.isTesting) return;
      if (phase === 'PLAYING') this.say(STAGE_STORY[run.stage]?.opening);
    });
    // Mở ngay khi trận ngã ngũ; `App` chỉ hiện khung khi bảng tổng kết lên.
    events.on('run:ended', (outcome) => {
      if (outcome === 'VICTORY' && !run.isDuel && !run.isTesting) this.debrief(run.stage);
    });
  }

  get isTalking(): boolean {
    return this.talking !== null;
  }

  get isFilmPlaying(): boolean {
    return this.awaited !== null;
  }

  /** Thắng Rừng gần thôn rồi thì cổng khoá hẳn. Lối đi tiếp là truyền tống trận ở giữa thôn. */
  get isGateClosed(): boolean {
    return this.flags.has('forest_won');
  }

  /** Cảnh độ kiếp đang giữ nhân vật. `TribulationRite` bật và tắt. */
  isHeld = false;

  /** Cảnh độ kiếp đã từng chiếu với ô lưu này, nên được bỏ qua. */
  get hasSeenTribulation(): boolean {
    return this.flags.has('tribulation');
  }

  rememberTribulation(): void {
    this.remember('tribulation');
  }

  /** Vào một nơi nghỉ. UI luôn chiếu phim mở đầu trước lần vào thôn đầu tiên, nên phim được tính là đã xem. */
  enter(hub: HubId = 'village'): void {
    this.hub = hub;
    this.context.scene.setHub(hub);
    this.readSave();
    this.close();
    this.isPanelOpen = false;
    this.isGateBlocked = false;
    // Phim mở đầu chỉ được ghi là đã xem ở đây, nên chưa ghi nghĩa là ô lưu này mới vào thôn lần đầu.
    const isFirstVisit = hub === 'village' && !this.flags.has('prologue');
    this.remember('prologue');
    this.context.run.enterVillage(isFirstVisit, hub);
    this.report();
    const film = this.dueFilm;
    if (!film) return;
    this.awaited = 'hub';
    this.hubFilm = film;
    this.context.input.setEnabled(false);
    this.context.bus.emit('film:change', { id: film });
  }

  /** Phim còn nợ ở nơi nghỉ này, null là không có. */
  private get dueFilm(): FilmId | null {
    if (this.hub === 'village' && this.flags.has('forest_won') && !this.hasPearl) return PEARL_FILM;
    return this.milestones.includes('stage:huyet_cuu') && !this.flags.has(FILM_FLAGS[ENDING_FILM]) ? ENDING_FILM : null;
  }

  /** Vương Lâm đã nhặt được Thiên Nghịch Châu. Trước đó viên châu không có trong sân và Tư Đồ Nam chưa nói gì. */
  private get hasPearl(): boolean {
    return this.flags.has(FILM_FLAGS[PEARL_FILM]);
  }

  /** Ô lưu vừa bị đổi từ bên ngoài trong lúc đang đứng ở thôn. */
  refresh(): void {
    this.readSave();
    this.report();
  }

  private readSave(): void {
    const { saves } = this.context;
    const save = saves.loadSlot(saves.activeSlot);
    this.flags = new Set(save?.story);
    this.milestones = save?.milestones ?? [];
    this.context.scene.hasReward = save !== null && BOUNTY_IDS.some((id) => save.bounties[id] >= bountyGoal(id, save.bountyClaims[id]));
  }

  /**
   * Vào ải. Trước đó, theo thứ tự: đoạn cầu nối (chỉ ải đầu Chương 2), phim giới thiệu, thoại trước trận; thứ nào nghe hoặc xem rồi thì bỏ qua.
   * Xong mỗi thứ lại gọi lại hàm này.
   */
  startStage(stage: StageId): void {
    if (this.awaited || this.talking) return;
    if (!this.context.run.checkEntry(stage)) {
      this.isGateBlocked = true;
      return;
    }
    const { saves, bus, travel, preload } = this.context;
    if (stage === CHAPTER_BRIDGE.stage && !this.hasHeard(CHAPTER_BRIDGE.dialogue) && !saves.loadSlot(saves.activeSlot)?.milestones.includes(`stage:${stage}`)) {
      this.brief(stage, CHAPTER_BRIDGE.dialogue);
      return;
    }
    const film = STAGE_FILMS[stage];
    if (film && !saves.loadSlot(saves.activeSlot)?.story.includes(FILM_FLAGS[film])) {
      this.awaited = stage;
      preload(stage);
      bus.emit('film:change', { id: film });
      return;
    }
    const intro = STAGE_STORY[stage]?.intro;
    if (intro && !this.hasHeard(intro)) this.brief(stage, intro);
    else travel(stage);
  }

  /** Nghe một đoạn rồi mới đi tiếp tới ải, và tải sân trong lúc đó. */
  private brief(stage: StageId, id: DialogueId): void {
    this.briefed = stage;
    this.context.preload(stage);
    this.open(id);
  }

  /** Đoạn này ô lưu đã nghe chưa. Đọc thẳng ô lưu, vì ngoài thôn thì `flags` có thể đã cũ. */
  private hasHeard(id: DialogueId): boolean {
    this.readSave();
    const { flag } = DIALOGUES[id];
    return flag !== undefined && this.flags.has(flag);
  }

  /** Nói một câu trong trận, chỉ lần đầu của ô lưu. */
  private say(id: BattleLineId | undefined): void {
    if (!id || this.context.run.isTesting) return;
    this.readSave();
    if (this.flags.has(id)) return;
    this.remember(id);
    this.context.bus.emit('story:line', { id });
  }

  /** Đoạn sau khi thắng, mở cùng lúc với bảng tổng kết. */
  private debrief(stage: StageId): void {
    const won = STAGE_STORY[stage]?.won;
    if (won && !this.hasHeard(won)) this.open(won);
  }

  /** Phim đã hết hoặc bị bỏ qua: ghi là đã xem, rồi đi tiếp vào ải. Phim ở nơi nghỉ thì trả quyền điều khiển, riêng phim viên châu dẫn tiếp vào lời Tư Đồ Nam ra mắt. */
  endFilm(): void {
    const { awaited, hubFilm } = this;
    if (awaited === 'hub') {
      this.awaited = null;
      this.remember(FILM_FLAGS[hubFilm]);
      if (hubFilm === PEARL_FILM) {
        this.open('situ_awaken');
        return;
      }
      this.context.input.setEnabled(true);
      this.report();
      return;
    }
    const film = awaited && STAGE_FILMS[awaited];
    if (!awaited || !film) return;
    const { saves, run } = this.context;
    this.awaited = null;
    saves.addStory(saves.activeSlot, FILM_FLAGS[film]);
    run.emitSave();
    this.startStage(awaited);
  }

  /** Nói chuyện với người đang đứng gần. Tư Đồ Nam chỉ nói khi có chuyện mới, còn lại viên châu mở trang Tu luyện. */
  talk(): void {
    const { run, scene, player } = this.context;
    if (run.phase !== 'VILLAGE' || run.isPaused || this.talking || this.awaited) return;
    const near = scene.nearest(player.position);
    if (near === 'situ_nan' && this.omen) this.open(this.omen);
    if (near !== 'father') return;
    this.open(this.news ?? (this.flags.has('forest_won') ? 'father_after' : 'father_waiting'));
  }

  /** Có bảng mở thì nhân vật đứng yên và không bước qua cổng, kể cả khi phím đi còn giữ hoặc đang lướt dở. */
  setPanelOpen(isOpen: boolean): void {
    const { run, input } = this.context;
    if (run.phase !== 'VILLAGE' || this.isPanelOpen === isOpen) return;
    this.isPanelOpen = isOpen;
    // Vừa đóng bảng treo thưởng thì dấu vàng trên người giao việc phải đúng ngay.
    if (!isOpen) this.readSave();
    // Cảnh độ kiếp bắt đầu lúc bảng còn mở: bảng đóng sau đó không được trả quyền điều khiển lại.
    if (!this.talking && !(this.isHeld && !isOpen)) input.setEnabled(!isOpen);
  }

  /** Nghe xong, hoặc bỏ qua cả đoạn. */
  endDialogue(): void {
    const { talking } = this;
    if (!talking) return;
    const { flag } = DIALOGUES[talking];
    if (flag) this.remember(flag);
    if (talking === 'father_lost') this.hasNewDefeat = false;
    const { isLeaving, briefed } = this;
    const { run, input } = this.context;
    this.briefed = null;
    this.close();
    // Ở menu và ở bảng tổng kết thì engine không nhận phím, nên không bật lại.
    if (run.phase === 'VILLAGE') {
      input.setEnabled(true);
      this.report();
    }
    if (briefed) this.startStage(briefed);
    else if (isLeaving) this.startStage(VILLAGE.stage);
  }

  /** @param dt thời gian của game */
  update(dt: number): void {
    const { scene, player } = this.context;
    scene.separate(player.position, player.preset.radius);
    scene.update(dt, player.position, player.rig.billboard.quaternion);
    if (this.talking || this.awaited) return;
    this.report();
    const { gate } = VILLAGE;
    const isAtGate = player.position.z <= gate.z && Math.abs(player.position.x - gate.x) <= gate.halfWidth;
    if (this.hub !== 'village') return;
    // Bị chặn vì thiếu kỹ năng thì phải rời cổng rồi quay lại mới hỏi tiếp, không thì bảng chọn mở lại từng frame.
    if (!isAtGate) this.isGateBlocked = false;
    if (this.isGateClosed || this.isPanelOpen || !isAtGate || this.isGateBlocked) return;
    // Chưa chào cha thì ông gọi với theo, nghe xong mới đi.
    if (this.flags.has('father_intro')) this.startStage(VILLAGE.stage);
    else {
      this.isLeaving = true;
      this.open('father_intro');
    }
  }

  /** Đoạn mới cha muốn nói, null là không có. */
  private get news(): DialogueId | null {
    if (this.hub !== 'village') return null;
    if (!this.flags.has('father_intro')) return 'father_intro';
    if (this.hasNewDefeat) return 'father_lost';
    if (this.flags.has('forest_won') && !this.flags.has('father_won')) return 'father_won';
    const { dialogue, after, stage } = CHAPTER_BRIDGE;
    const isDue = this.flags.has(after) && !this.flags.has(dialogue) && !this.milestones.includes(`stage:${stage}`);
    return isDue ? dialogue : null;
  }

  /** Đoạn mới Tư Đồ Nam muốn nói. Đã hạ rồng thì lời báo trước về nó không còn ý nghĩa. */
  private get omen(): DialogueId | null {
    const { flags, milestones } = this;
    if (!this.hasPearl) return null;
    if (!flags.has('situ_awaken')) return 'situ_awaken';
    if (milestones.includes('stage:co_dam')) return flags.has('situ_dragon') ? null : 'situ_dragon';
    return milestones.includes('stage:stage_1') && !flags.has('situ_omen') ? 'situ_omen' : null;
  }

  /** Ai đang có chuyện mới. Cha được ưu tiên. */
  private get teller(): NpcId | null {
    if (this.news) return 'father';
    return this.omen ? 'situ_nan' : null;
  }

  private open(id: DialogueId): void {
    this.talking = id;
    this.context.input.setEnabled(false);
    this.report();
    const save = this.context.saves.loadSlot(this.context.saves.activeSlot);
    this.context.bus.emit('dialogue:change', { id, isWhiteHair: save ? hasWhiteHair(save) : false });
  }

  private close(): void {
    this.isLeaving = false;
    if (!this.talking) return;
    this.talking = null;
    this.context.bus.emit('dialogue:change', null);
  }

  private remember(flag: StoryFlag): void {
    if (this.flags.has(flag)) return;
    const { saves, run } = this.context;
    this.flags = new Set([...this.flags, flag]);
    saves.addStory(saves.activeSlot, flag);
    run.emitSave();
  }

  /** Chỉ phát khi có gì đổi. */
  private report(): void {
    const { scene, player, bus } = this.context;
    const { teller } = this;
    const goal = teller === 'father' ? 'talk' : teller ? 'pearl' : this.hub === 'market' ? 'market' : this.isGateClosed ? 'portal' : 'gate';
    const near = this.talking ? null : scene.nearest(player.position);
    scene.news = teller;
    scene.isGateClosed = this.isGateClosed;
    scene.hasPearl = this.hasPearl;
    if (this.shown?.hub === this.hub && this.shown.goal === goal && this.shown.near === near) return;
    this.shown = { hub: this.hub, goal, near };
    bus.emit('village:change', this.shown);
  }
}
