/**
 * @file Luật của phần cốt truyện: cha nói đoạn nào, đoạn nào đã nghe, khi nào bước qua cổng thôn, và ván vừa rồi thắng hay thua.
 * `SandboxEngine` gọi `update` khi đang ở thôn. Báo ra UI qua `village:change`, `dialogue:change`, lưu qua `SaveStore`. Lời thoại ở src/data/story.ts.
 */
import { DIALOGUES, VILLAGE, type Destination, type DialogueId, type StoryFlag } from '../../data/story';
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
}

export class StoryFlow {
  private flags: ReadonlySet<StoryFlag> = new Set();
  /** Kết quả của lần đi rừng gần nhất mà cha chưa hỏi tới. */
  private hasNewDefeat = false;
  private talking: DialogueId | null = null;
  /** Đã bước tới cổng, nói chuyện xong thì đi luôn. */
  private isLeaving = false;
  private shown: EngineEvents['village:change'] = null;

  constructor(private readonly context: StoryFlowContext) {
    const { events, run } = context;
    events.on('run:ended', (outcome) => {
      if (!run.isStory || run.stage !== VILLAGE.stage) return;
      this.hasNewDefeat = outcome === 'GAME_OVER';
      if (outcome === 'VICTORY') this.remember('forest_won');
    });
    events.on('phase:changed', (phase) => {
      context.scene.group.visible = phase === 'VILLAGE';
      if (phase === 'MENU') this.hasNewDefeat = false;
      if (phase !== 'VILLAGE') this.close();
    });
  }

  get isTalking(): boolean {
    return this.talking !== null;
  }

  /** Thắng Rừng gần thôn rồi thì cổng khoá hẳn. Lối đi tiếp sẽ là truyền tống trận ở giữa thôn. */
  get isGateClosed(): boolean {
    return this.flags.has('forest_won');
  }

  /** Vào thôn. Chỉ tới được đây sau phim mở đầu, nên phim được tính là đã xem. */
  enter(): void {
    const { saves, run } = this.context;
    this.flags = new Set(saves.loadSlot(saves.activeSlot)?.story);
    this.close();
    this.remember('prologue');
    run.enterVillage();
    this.report();
  }

  /** Nói chuyện với cha, nếu đang đứng đủ gần. */
  talk(): void {
    const { run, scene, player } = this.context;
    if (run.phase !== 'VILLAGE' || run.isPaused || this.talking || !scene.isNear(player.position)) return;
    this.open(this.news ?? (this.flags.has('forest_won') ? 'father_after' : 'father_waiting'));
  }

  /** Nghe xong, hoặc bỏ qua cả đoạn. */
  endDialogue(): void {
    const { talking } = this;
    if (!talking) return;
    const { flag } = DIALOGUES[talking];
    if (flag) this.remember(flag);
    if (talking === 'father_lost') this.hasNewDefeat = false;
    const isLeaving = this.isLeaving;
    this.close();
    this.context.input.setEnabled(true);
    this.report();
    if (isLeaving) this.context.travel(VILLAGE.stage);
  }

  /** @param dt thời gian của game */
  update(dt: number): void {
    const { scene, player } = this.context;
    scene.separate(player.position, player.preset.radius);
    scene.update(dt, player.position, player.rig.billboard.quaternion);
    if (this.talking) return;
    this.report();
    if (this.isGateClosed) return;
    const { gate } = VILLAGE;
    if (player.position.z > gate.z || Math.abs(player.position.x - gate.x) > gate.halfWidth) return;
    // Chưa chào cha thì ông gọi với theo, nghe xong mới đi.
    if (this.flags.has('father_intro')) this.context.travel(VILLAGE.stage);
    else {
      this.isLeaving = true;
      this.open('father_intro');
    }
  }

  /** Đoạn mới cha muốn nói, null là không có. */
  private get news(): DialogueId | null {
    if (!this.flags.has('father_intro')) return 'father_intro';
    if (this.hasNewDefeat) return 'father_lost';
    return this.flags.has('forest_won') && !this.flags.has('father_won') ? 'father_won' : null;
  }

  private open(id: DialogueId): void {
    this.talking = id;
    this.context.input.setEnabled(false);
    this.report();
    this.context.bus.emit('dialogue:change', { id });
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
    const goal = this.news ? 'talk' : this.isGateClosed ? 'closed' : 'gate';
    const canTalk = !this.talking && scene.isNear(player.position);
    scene.hasNews = this.news !== null;
    scene.isGateClosed = this.isGateClosed;
    if (this.shown?.goal === goal && this.shown.canTalk === canTalk) return;
    this.shown = { goal, canTalk };
    bus.emit('village:change', this.shown);
  }
}
