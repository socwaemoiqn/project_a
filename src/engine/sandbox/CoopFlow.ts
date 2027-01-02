/**
 * @file Chơi chung 2 người: phòng, đường nối (`CoopLink`), nhân vật của bạn chơi và trận đồng bộ theo nhịp (`CoopMatch`).
 * Nhận `cmd:coop-*` từ `CoopDialog`, báo tình trạng qua `coop:change`. Ván do `RunFlow.startCoop` mở, mỗi nhịp do
 * `SandboxEngine` tính. Bản thử hiện có quái thường đuổi và đánh chạm, mỗi người có đòn chém, đỡ và lướt.
 */
import { version } from '../../../package.json';
import { COOP, isCoopStage } from '../../data/coop';
import type { PresetId } from '../../data/characterConfig';
import type { StageId } from '../../data/stages';
import type { ManualSpellId } from '../../data/manuals';
import type { SpellId } from '../../data/spells';
import * as THREE from 'three';
import type { CharacterController } from '../character/CharacterController';
import type { CoopState, EventBus } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';
import { sampleInput, type CardPick, type SwitchIntent } from '../core/TickIntent';
import { CoopLink, type CoopError } from '../net/CoopLink';
import type { PeerMessage } from '../net/protocol';
import { SKIP_PICK, type CoopBag, type CoopCards } from './CoopCards';
import { CoopMatch } from './CoopMatch';
import type { CoopPartner } from './CoopPartner';

export interface CoopFlowContext {
  bus: EventBus;
  input: InputManager;
  /** Nguồn nút bấm của `player`: trong trận chung đổi sang gói tin theo nhịp. */
  intent: SwitchIntent;
  player: CharacterController;
  scene: THREE.Scene;
  /** Bạn chơi, tạo ở trận chung đầu tiên. */
  partner(preset: PresetId): CoopPartner;
  /** Kỹ năng mang vào trận của người chơi ở máy này. */
  bag(): CoopBag;
  /** Trận đã phân thắng bại. */
  isFinished(): boolean;
  cards: CoopCards;
  accessToken(): Promise<string | null>;
  /** Tải sân rồi gọi lại `begin`. */
  travel(stage: StageId): void;
  /** Bạn chơi vừa vào sân: sửa vật liệu mới tạo cho đúng màu. */
  dress(): void;
  /** Tính một nhịp của trận với hai người. */
  step(dt: number, party: readonly CharacterController[]): void;
  hash(party: readonly CharacterController[], randomState: number): number;
}

const IDLE: CoopState = { status: 'idle', role: null, code: '', stage: null, error: null, isWaiting: false, chooseSeconds: 0, partnerHp: null, down: 'none' };

export class CoopFlow {
  private link: CoopLink | null = null;
  private match: CoopMatch | null = null;
  private partner: CoopPartner | null = null;
  private partnerPreset: PresetId | null = null;
  private partnerBag: CoopBag | null = null;
  /** Lựa chọn thẻ đang chờ gửi theo nhịp kế. */
  private picked: CardPick | null = null;
  private current: CoopState = IDLE;
  /** Ải đang chờ sân để vào trận chung. */
  private pending: StageId | null = null;
  private members: readonly CharacterController[] | null = null;
  private readonly aim = new THREE.Vector2();
  private readonly subscriptions: (() => void)[];
  private readonly abort = new AbortController();

  constructor(private readonly context: CoopFlowContext) {
    const { bus } = context;
    this.subscriptions = [
      bus.on('cmd:coop-host', ({ stage }) => {
        if (isCoopStage(stage)) this.open('host', CoopLink.createCode(), stage);
      }),
      bus.on('cmd:coop-join', ({ code }) => this.open('guest', code.trim().toUpperCase(), null)),
      bus.on('cmd:coop-start', () => this.startAsHost()),
      bus.on('cmd:coop-leave', () => this.leave()),
    ];
    // Đóng tab thì báo ngay cho bên kia, khỏi chờ WebRTC tự nhận ra.
    window.addEventListener('pagehide', () => this.leave(), { signal: this.abort.signal });
    bus.emit('coop:change', IDLE);
  }

  /** Hai người trong trận, chủ phòng đứng trước ở cả hai máy. `null` là đang chơi một mình. */
  get party(): readonly CharacterController[] | null {
    return this.members;
  }

  /** Sân vừa tải xong là cho trận chung này. */
  isPending(stage: StageId): boolean {
    return this.pending === stage;
  }

  /** Đặt hai người vào sân. Gọi sau khi `RunFlow` đã mở ván. */
  begin(): void {
    this.pending = null;
    const { player, intent, scene, dress } = this.context;
    const { match } = this;
    // Bạn chơi rời trong lúc đang tải sân thì không còn trận nào để chạy, bảng báo vẫn hiện.
    if (!match || !this.partnerPreset || !this.partnerBag) return;
    this.removePartner();
    const partner = this.context.partner(this.partnerPreset);
    partner.intent.source = match.intents[1 - match.side];
    // Chỉ số của bạn chơi trống ở đầu trận, như người chơi ở máy này.
    partner.player.setPreset(this.partnerPreset);
    partner.player.rig.root.visible = true;
    const members = match.side === 0 ? [player, partner.player] : [partner.player, player];
    members.forEach((member, i) => {
      member.position.set((i * 2 - 1) * COOP.spawnGap, 0, 0);
      member.rig.facing = i === 0 ? 1 : -1;
    });
    intent.source = match.intents[match.side];
    this.partner = partner;
    this.members = members;
    scene.add(partner.player.rig.root, ...partner.objects);
    const mine = this.context.bag();
    this.context.cards.begin(members, match.side, match.side === 0 ? [mine, this.partnerBag] : [this.partnerBag, mine]);
    partner.player.refreshModifiers();
    dress();
    this.set({ status: 'playing', error: null, down: 'none', partnerHp: 1 });
  }

  /** Lựa chọn thẻ của hai người ở nhịp đang tính. */
  get picks(): readonly (CardPick | null)[] {
    const { match, members } = this;
    if (!match) return [];
    // Còn một mình thì chỉ có một chỗ ngồi, là của máy này.
    if (members?.length === 1) return [match.intents[match.side].pick];
    return match.intents.map(({ pick }) => pick);
  }

  /** Bạn chơi trên sân, `null` là không có hoặc đã rời. */
  get ally(): CharacterController | null {
    return this.members?.length === 2 && this.partner ? this.partner.player : null;
  }

  /** Bậc tiến hóa chiêu của bạn chơi, theo ô lưu của họ. */
  partnerTier(id: SpellId | ManualSpellId): number {
    return this.partnerBag?.evolved[id] ?? 0;
  }

  /** Người chơi vừa bấm một thẻ: gửi theo nhịp kế. */
  pick(index: number): void {
    if (!this.match || !this.context.cards.isChoosing) return;
    this.picked = { turn: this.context.cards.currentTurn, index };
    // Đóng bảng ngay cho khỏi bấm hai lần; đổi thẻ thì bảng ở lại chờ bộ mới.
    const { panel } = this.context.cards;
    if (panel === 'boon' && index >= 0) this.context.bus.emit('boon:change', null);
    else if (panel === 'card' && (index >= 0 || index === SKIP_PICK)) this.context.bus.emit('levelup:change', null);
  }

  /** Chạy các nhịp tới hạn. Trận đã kết thúc hoặc mất bạn chơi thì đứng yên. */
  advance(realDt: number): void {
    const { match, members } = this;
    if (!match || !members || this.pending || members.every((member) => member.isDead)) return;
    match.advance(realDt);
    // Hai người cùng gục thì nhịp cuối đã chạy, không còn gì để chờ.
    const isWaiting = match.waiting > COOP.waitNotice;
    const chooseSeconds = this.context.cards.secondsLeft;
    const { player } = this.context;
    const ally = this.ally;
    // Làm tròn theo 5% để HUD không phải vẽ lại liên tục.
    const partnerHp = ally ? Math.ceil((ally.currentHp / ally.maxHp) * 20) / 20 : null;
    const down = player.isDead ? 'self' : ally?.isDead ? 'partner' : 'none';
    const { current } = this;
    if (this.match === match && (isWaiting !== current.isWaiting || chooseSeconds !== current.chooseSeconds || partnerHp !== current.partnerHp || down !== current.down)) {
      this.set({ isWaiting, chooseSeconds, partnerHp, down });
    }
  }

  /** Rời phòng. Bên kia được báo để khỏi đợi. */
  leave(): void {
    if (this.current.status === 'idle') return;
    this.link?.send({ type: 'bye' });
    this.drop();
    this.pending = null;
    this.current = IDLE;
    this.context.bus.emit('coop:change', IDLE);
  }

  dispose(): void {
    this.abort.abort();
    this.leave();
    this.subscriptions.forEach((unsubscribe) => unsubscribe());
  }

  private open(role: 'host' | 'guest', code: string, stage: StageId | null): void {
    this.leave();
    this.set({ status: 'opening', role, code, stage, error: null });
    this.link = CoopLink.open(role === 'host', code, version, () => this.context.accessToken(), {
      onOpen: () => this.link?.send({ type: 'hello', preset: this.context.player.preset.id, kit: this.context.bag() }),
      onMessage: (message) => this.receive(message),
      onClose: (error) => this.end(error),
    });
    // Chủ phòng hiện mã ngay, người kia gõ sớm hơn kênh mở thì tự gõ lại.
    this.set({ status: role === 'host' ? 'waiting' : 'connecting' });
  }

  private receive(message: PeerMessage): void {
    if (message.type === 'hello') {
      this.partnerPreset = message.preset;
      this.partnerBag = message.kit;
      this.set({ status: 'ready' });
    } else if (message.type === 'start') {
      if (this.current.role !== 'guest' || !isCoopStage(message.stage)) return;
      this.enter(message.stage, message.seed);
    } else if (message.type === 'desync') {
      this.end('desync');
    } else if (message.type === 'bye') {
      this.end('lost');
    } else {
      this.match?.receive(message);
    }
  }

  private startAsHost(): void {
    const { role, status, stage } = this.current;
    if (role !== 'host' || status !== 'ready' || !stage) return;
    const seed = crypto.getRandomValues(new Int32Array(1))[0];
    this.link?.send({ type: 'start', stage, seed });
    this.enter(stage, seed);
  }

  private enter(stage: StageId, seed: number): void {
    const { input, player } = this.context;
    // Tạo trận ngay, vì nút bấm của máy tải xong trước có thể tới khi máy này còn đang tải sân.
    this.match = new CoopMatch(this.current.role === 'host' ? 0 : 1, seed, {
      send: (message) => this.link?.send(message),
      sample: () => {
        const frame = sampleInput(input, player.position, this.aim);
        if (this.picked) frame.pick = this.picked;
        this.picked = null;
        return frame;
      },
      step: (dt) => { if (this.members) this.context.step(dt, this.members); },
      hash: (randomState) => (this.members ? this.context.hash(this.members, randomState) : 0),
      desync: () => {
        this.link?.send({ type: 'desync' });
        this.end('desync');
      },
    });
    this.pending = stage;
    this.set({ stage, status: 'playing' });
    this.context.travel(stage);
  }

  /** Đứt đường nối hoặc hai máy lệch nhau. Đang trong trận thì sân đứng yên và HUD mời về thôn. */
  private end(error: CoopError): void {
    const isPlaying = this.current.status === 'playing' && this.members !== null;
    // Đã phân thắng bại thì bên kia rời là chuyện thường, không báo gì.
    if (isPlaying && this.context.isFinished()) {
      this.link?.close();
      this.link = null;
      this.set({ status: 'idle', error: null, isWaiting: false });
      return;
    }
    if (isPlaying && error === 'lost') {
      this.abandon();
      return;
    }
    const wasPlaying = this.current.status === 'playing';
    this.link?.close();
    this.link = null;
    this.match = null;
    this.context.bus.emit('levelup:change', null);
    this.set({ status: wasPlaying ? 'ended' : 'idle', error, isWaiting: false, chooseSeconds: 0 });
  }

  /** Bạn chơi rời giữa trận: gỡ họ khỏi sân, người còn lại chơi tiếp. */
  private abandon(): void {
    this.link?.close();
    this.link = null;
    this.match?.abandon();
    this.context.cards.abandon();
    this.removePartner();
    this.members = [this.context.player];
    this.set({ error: 'lost', isWaiting: false, partnerHp: null, down: this.context.player.isDead ? 'self' : 'none' });
  }

  private drop(): void {
    this.link?.close();
    this.link = null;
    this.match = null;
    this.context.cards.end();
    this.removePartner();
    this.partnerPreset = null;
    this.partnerBag = null;
    this.picked = null;
    this.members = null;
    this.context.intent.restore();
  }

  private removePartner(): void {
    if (this.partner) for (const object of [this.partner.player.rig.root, ...this.partner.objects]) object.removeFromParent();
    this.partner = null;
  }

  private set(changes: Partial<CoopState>): void {
    this.current = { ...this.current, ...changes };
    this.context.bus.emit('coop:change', this.current);
  }
}
