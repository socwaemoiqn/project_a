/**
 * @file Đường nối giữa hai máy chơi chung: tạo phòng hoặc vào phòng bằng mã, bắt tay qua `signaling.ts`, rồi nối thẳng bằng WebRTC.
 * Hai kênh dữ liệu: `control` giữ thứ tự và không mất gói, `state` bỏ gói cũ cho nhẹ. Lỗi báo qua `onClose`. `CoopFlow` tạo và đóng.
 */
import { COOP } from '../../data/coop';
import { fetchIceServers, type RelayState } from './iceServers';
import type { PeerMessage, Signal } from './protocol';
import { openSignalChannel, type SignalChannel } from './signaling';

/** `relay` là hết lượt chơi xa của tháng và không nối được đường trực tiếp. */
export type CoopError = 'code' | 'full' | 'version' | 'connect' | 'relay' | 'offline' | 'lost';

export interface CoopLinkHooks {
  onOpen(): void;
  onMessage(message: PeerMessage): void;
  /** Đường nối hỏng hoặc bên kia rời. Chỉ gọi một lần, sau đó link đã tự đóng. */
  onClose(error: CoopError): void;
}

export class CoopLink {
  private readonly id = crypto.randomUUID();
  private channel: SignalChannel | null = null;
  private pc: RTCPeerConnection | null = null;
  private control: RTCDataChannel | null = null;
  private state: RTCDataChannel | null = null;
  private peer: string | null = null;
  private ice: { iceServers: RTCIceServer[]; relay: RelayState } = { iceServers: COOP.fallbackIce, relay: 'off' };
  /** Ứng viên ICE tới trước khi có mô tả của bên kia. */
  private pendingIce: RTCIceCandidateInit[] = [];
  private knockTimer = 0;
  private deadline = 0;
  private isOpen = false;
  private isClosed = false;

  private constructor(
    private readonly isHost: boolean,
    private readonly version: string,
    private readonly hooks: CoopLinkHooks,
  ) {}

  static createCode(): string {
    const values = crypto.getRandomValues(new Uint32Array(COOP.codeLength));
    return Array.from(values, (value) => COOP.codeAlphabet[value % COOP.codeAlphabet.length]).join('');
  }

  static open(isHost: boolean, code: string, version: string, token: () => Promise<string | null>, hooks: CoopLinkHooks): CoopLink {
    const link = new CoopLink(isHost, version, hooks);
    void link.start(code, token);
    return link;
  }

  get relay(): RelayState {
    return this.ice.relay;
  }

  /** Gói trạng thái mất cũng không sao, mọi gói khác phải tới nơi. */
  send(message: PeerMessage): void {
    const channel = message.type === 'state' ? this.state : this.control;
    if (channel?.readyState === 'open') channel.send(JSON.stringify(message));
  }

  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    window.clearInterval(this.knockTimer);
    window.clearTimeout(this.deadline);
    this.channel?.close();
    this.control?.close();
    this.state?.close();
    this.pc?.close();
  }

  private fail(error: CoopError): void {
    if (this.isClosed) return;
    this.close();
    this.hooks.onClose(error);
  }

  private async start(code: string, token: () => Promise<string | null>): Promise<void> {
    try {
      this.ice = await fetchIceServers(await token());
      const channel = await openSignalChannel(code, (signal) => void this.receive(signal));
      if (this.isClosed) return channel.close();
      this.channel = channel;
    } catch (error) {
      console.error(error);
      return this.fail('offline');
    }
    if (this.isHost) return;
    const knock = (): void => this.channel?.send({ kind: 'knock', from: this.id, version: this.version });
    knock();
    this.knockTimer = window.setInterval(knock, COOP.knockEvery * 1000);
    this.deadline = window.setTimeout(() => this.fail('code'), COOP.knockTimeout * 1000);
  }

  private async receive(signal: Signal): Promise<void> {
    if (this.isClosed) return;
    try {
      if (signal.kind === 'knock') {
        if (this.isHost) await this.answerKnock(signal.from, signal.version);
        return;
      }
      if (signal.to !== this.id) return;
      if (signal.kind === 'full' || signal.kind === 'version') return this.fail(signal.kind);
      if (signal.kind === 'offer') {
        if (this.isHost || this.pc) return;
        window.clearInterval(this.knockTimer);
        this.watchConnect();
        const pc = this.createPeer(signal.from);
        pc.ondatachannel = ({ channel }) => this.adopt(channel);
        await pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
        await pc.setLocalDescription();
        this.channel?.send({ kind: 'answer', from: this.id, to: signal.from, sdp: pc.localDescription!.sdp });
        await this.flushIce();
      } else if (signal.from !== this.peer) {
        return;
      } else if (signal.kind === 'answer') {
        await this.pc?.setRemoteDescription({ type: 'answer', sdp: signal.sdp });
        await this.flushIce();
      } else if (this.pc?.remoteDescription) {
        await this.pc.addIceCandidate(signal.candidate);
      } else {
        this.pendingIce.push(signal.candidate);
      }
    } catch (error) {
      console.error(error);
      this.fail('connect');
    }
  }

  private async answerKnock(from: string, version: string): Promise<void> {
    if (this.peer === from) return; // Khách gõ thêm trong lúc lời mời đang trên đường.
    if (this.peer !== null) return this.channel?.send({ kind: 'full', from: this.id, to: from });
    if (version !== this.version) return this.channel?.send({ kind: 'version', from: this.id, to: from });
    this.watchConnect();
    const pc = this.createPeer(from);
    this.adopt(pc.createDataChannel('control'));
    this.adopt(pc.createDataChannel('state', { ordered: false, maxRetransmits: 0 }));
    await pc.setLocalDescription();
    this.channel?.send({ kind: 'offer', from: this.id, to: from, sdp: pc.localDescription!.sdp });
  }

  private createPeer(peer: string): RTCPeerConnection {
    this.peer = peer;
    const pc = new RTCPeerConnection({ iceServers: this.ice.iceServers });
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.channel?.send({ kind: 'ice', from: this.id, to: peer, candidate: candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') this.fail(this.isOpen ? 'lost' : this.connectError);
    };
    this.pc = pc;
    return pc;
  }

  private get connectError(): CoopError {
    return this.ice.relay === 'exhausted' ? 'relay' : 'connect';
  }

  private watchConnect(): void {
    window.clearTimeout(this.deadline);
    this.deadline = window.setTimeout(() => this.fail(this.connectError), COOP.connectTimeout * 1000);
  }

  private adopt(channel: RTCDataChannel): void {
    if (channel.label === 'control') this.control = channel;
    else this.state = channel;
    channel.onmessage = (event: MessageEvent<string>) => {
      if (this.isClosed) return;
      const message = JSON.parse(event.data) as PeerMessage;
      if (message.type === 'bye') this.fail('lost');
      else this.hooks.onMessage(message);
    };
    channel.onopen = () => {
      if (this.isOpen || this.control?.readyState !== 'open' || this.state?.readyState !== 'open') return;
      this.isOpen = true;
      window.clearTimeout(this.deadline);
      this.hooks.onOpen();
    };
    channel.onclose = () => this.fail('lost');
  }

  private async flushIce(): Promise<void> {
    for (const candidate of this.pendingIce.splice(0)) await this.pc?.addIceCandidate(candidate);
  }
}
