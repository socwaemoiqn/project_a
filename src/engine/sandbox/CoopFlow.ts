/**
 * @file Chơi chung 2 người (bước 1: phòng và thấy nhau di chuyển, chưa có quái). Giữ đường nối (`CoopLink`), bạn chơi (`CoopPartner`),
 * gửi vị trí của người chơi theo nhịp và báo tình trạng qua `coop:change`. Nhận `cmd:coop-*` từ `CoopDialog`; ván do `RunFlow.startCoop` mở.
 */
import { version } from '../../../package.json';
import { COOP, isCoopStage } from '../../data/coop';
import type { PresetId } from '../../data/characterConfig';
import type { StageId } from '../../data/stages';
import type * as THREE from 'three';
import type { CharacterController, CharacterModifiers, CollisionWorld } from '../character/CharacterController';
import type { AssetRegistry } from '../core/AssetRegistry';
import type { CoopState, EventBus } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';
import { CoopLink } from '../net/CoopLink';
import type { PeerMessage } from '../net/protocol';
import { CoopPartner } from './CoopPartner';

export interface CoopFlowContext {
  bus: EventBus;
  input: InputManager;
  player: CharacterController;
  scene: THREE.Scene;
  assets: AssetRegistry;
  world: CollisionWorld;
  modifiers: CharacterModifiers;
  accessToken(): Promise<string | null>;
  /** Tải sân rồi gọi lại `begin`. */
  travel(stage: StageId): void;
  /** Bạn chơi vừa vào sân: sửa vật liệu mới tạo cho đúng màu. */
  dress(): void;
}

const IDLE: CoopState = { status: 'idle', role: null, code: '', stage: null, error: null };

export class CoopFlow {
  private link: CoopLink | null = null;
  private partner: CoopPartner | null = null;
  private partnerPreset: PresetId | null = null;
  private current: CoopState = IDLE;
  /** Ải đang chờ sân để vào trận chung. */
  private pending: StageId | null = null;
  private sinceSend = 0;
  private attacks = 0;
  private dashes = 0;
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

  /** Sân vừa tải xong là cho trận chung này. */
  isPending(stage: StageId): boolean {
    return this.pending === stage;
  }

  /** Đặt hai người vào sân. Gọi sau khi `RunFlow` đã mở ván. */
  begin(): void {
    this.pending = null;
    const { player, assets, world, modifiers, scene, dress } = this.context;
    const side = this.current.role === 'host' ? -1 : 1;
    player.position.set(side * COOP.spawnGap, 0, 0);
    this.attacks = this.dashes = 0;
    this.partner?.dispose();
    this.partner = null;
    // Bạn chơi rời trong lúc đang tải sân thì vào một mình, bảng báo vẫn hiện.
    if (this.current.status !== 'ended' && this.partnerPreset) {
      this.partner = new CoopPartner(assets, this.partnerPreset, world, modifiers, -side * COOP.spawnGap);
      scene.add(this.partner.character.rig.root);
      dress();
      this.set({ status: 'playing' });
    }
  }

  noteAttack(): void {
    this.attacks++;
  }

  noteDash(): void {
    this.dashes++;
  }

  update(dt: number, camera: THREE.Camera): void {
    this.partner?.update(dt, camera);
  }

  /** Gửi cả lúc đang tạm dừng, để bên kia thấy mình đứng yên thay vì đi tiếp. */
  send(dt: number, isFrozen: boolean): void {
    if (this.current.status !== 'playing' || this.pending) return;
    this.sinceSend += dt;
    if (this.sinceSend < COOP.sendInterval) return;
    this.sinceSend = 0;
    const { input, player } = this.context;
    const still = isFrozen ? 0 : 1;
    this.link?.send({
      type: 'state',
      player: {
        x: player.position.x,
        z: player.position.z,
        moveX: input.moveX * still,
        moveZ: input.moveZ * still,
        attackHeld: !isFrozen && input.attackHeld,
        blockHeld: !isFrozen && input.blockHeld,
        dashHeld: !isFrozen && input.dashHeld,
        attacks: this.attacks,
        dashes: this.dashes,
      },
    });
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
      onOpen: () => this.link?.send({ type: 'hello', preset: this.context.player.preset.id }),
      onMessage: (message) => this.receive(message),
      onClose: (error) => {
        const wasPlaying = this.current.status === 'playing';
        this.drop();
        this.set({ status: wasPlaying ? 'ended' : 'idle', error });
      },
    });
    // Chủ phòng hiện mã ngay, người kia gõ sớm hơn kênh mở thì tự gõ lại.
    this.set({ status: role === 'host' ? 'waiting' : 'connecting' });
  }

  private receive(message: PeerMessage): void {
    if (message.type === 'hello') {
      this.partnerPreset = message.preset;
      this.set({ status: 'ready' });
    } else if (message.type === 'start') {
      if (this.current.role !== 'guest' || !isCoopStage(message.stage)) return;
      this.enter(message.stage);
    } else if (message.type === 'state') {
      this.partner?.receive(message.player);
    }
  }

  private startAsHost(): void {
    const { role, status, stage } = this.current;
    if (role !== 'host' || status !== 'ready' || !stage) return;
    this.link?.send({ type: 'start', stage });
    this.enter(stage);
  }

  private enter(stage: StageId): void {
    this.pending = stage;
    this.set({ stage, status: 'playing' });
    this.context.travel(stage);
  }

  private drop(): void {
    this.link?.close();
    this.link = null;
    this.partner?.dispose();
    this.partner = null;
    this.partnerPreset = null;
  }

  private set(changes: Partial<CoopState>): void {
    this.current = { ...this.current, ...changes };
    this.context.bus.emit('coop:change', this.current);
  }
}
