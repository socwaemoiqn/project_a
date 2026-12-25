/**
 * @file Phát giọng nói từ file, mỗi lúc chỉ một giọng, và báo khi nào nhạc nền cần nhỏ lại.
 * `AudioSFX` sở hữu và điều khiển. Các con số ở `VOICE_MIX` trong src/data/music.ts.
 */
import { VOICE_MIX } from '../../data/music';
import { publicUrl } from './AssetRegistry';

/** `story` là lời dẫn và thoại cốt truyện, `shout` là tiếng hô khi tung chiêu. */
export type VoiceKind = 'story' | 'shout';

/**
 * Thoại cốt truyện luôn được phát và ngắt giọng đang nói. Tiếng hô thì bỏ qua, không xếp hàng, khi có giọng khác hoặc vừa có
 * giọng trong `VOICE_MIX.cooldown` giây. Thiếu file thì im lặng, game vẫn chạy.
 */
export class VoicePlayer {
  private readonly output: GainNode;
  private readonly buffers = new Map<string, Promise<AudioBuffer>>();
  private readonly abort = new AbortController();
  private playing: { source: AudioBufferSourceNode; fade: GainNode } | null = null;
  /** Tăng mỗi lần đổi giọng, để file tải xong muộn không chen vào giọng sau. */
  private turn = 0;
  /** Đang tải hoặc đang nói. */
  private isBusy = false;
  private quietSince = -Infinity;

  /** @param onStoryChange gọi khi thoại cốt truyện bắt đầu và kết thúc */
  constructor(private readonly context: AudioContext, destination: AudioNode, private readonly onStoryChange: (isSpeaking: boolean) => void) {
    this.output = context.createGain();
    this.output.connect(destination);
  }

  get isSpeaking(): boolean {
    return this.isBusy;
  }

  setVolume(volume: number): void {
    this.output.gain.setTargetAtTime(VOICE_MIX.gain * volume, this.context.currentTime, 0.01);
  }

  /** @returns false nếu tiếng hô bị bỏ qua */
  play(file: string, kind: VoiceKind): boolean {
    if (kind === 'shout' && (this.isBusy || this.context.currentTime - this.quietSince < VOICE_MIX.cooldown)) return false;
    this.cut();
    this.isBusy = true;
    this.onStoryChange(kind === 'story');
    void this.start(file, this.turn);
    return true;
  }

  /** Tải sẵn, để lúc cần là nói được ngay. */
  preload(file: string): void {
    this.load(file).catch(() => undefined);
  }

  /** Dừng giọng đang nói, tắt nhanh để không có tiếng bụp. */
  stop(): void {
    if (!this.isBusy) return;
    this.cut();
    this.settle();
  }

  dispose(): void {
    this.abort.abort();
    this.turn++;
    this.playing?.source.stop();
    this.playing = null;
    this.output.disconnect();
  }

  private async start(file: string, turn: number): Promise<void> {
    try {
      const buffer = await this.load(file);
      if (turn !== this.turn) return;
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      const fade = this.context.createGain();
      source.connect(fade).connect(this.output);
      source.onended = () => {
        fade.disconnect();
        if (turn !== this.turn) return;
        this.playing = null;
        this.settle();
      };
      source.start();
      this.playing = { source, fade };
    } catch (error) {
      if (this.abort.signal.aborted) return;
      console.warn(`Could not play the voice file ${file}`, error);
      if (turn === this.turn) this.settle();
    }
  }

  private cut(): void {
    this.turn++;
    if (!this.playing) return;
    const { source, fade } = this.playing;
    const { currentTime } = this.context;
    fade.gain.setTargetAtTime(0, currentTime, VOICE_MIX.cut / 4);
    source.stop(currentTime + VOICE_MIX.cut);
    this.playing = null;
  }

  private settle(): void {
    this.isBusy = false;
    this.quietSince = this.context.currentTime;
    this.onStoryChange(false);
  }

  /** Tải hỏng thì lần sau thử lại. */
  private load(file: string): Promise<AudioBuffer> {
    let buffer = this.buffers.get(file);
    if (!buffer) {
      buffer = this.download(file);
      this.buffers.set(file, buffer);
      buffer.catch(() => this.buffers.delete(file));
    }
    return buffer;
  }

  private async download(file: string): Promise<AudioBuffer> {
    const response = await fetch(publicUrl(file), { signal: this.abort.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return this.context.decodeAudioData(await response.arrayBuffer());
  }
}
