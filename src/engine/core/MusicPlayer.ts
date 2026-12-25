/**
 * @file Tải và phát nhạc nền: lặp liền mạch, mờ dần khi chuyển bản, nhỏ lại khi tạm dừng hoặc khi có thoại.
 * `AudioSFX` sở hữu và điều khiển. Danh sách bản nhạc ở src/data/music.ts.
 */
import { MUSIC, MUSIC_MIX, MUSIC_OVERLAP, VOICE_MIX, type MusicId } from '../../data/music';

/** Độ dốc khi đổi âm lượng, tính bằng giây. */
const VOLUME_RAMP = 0.12;
/** `setTargetAtTime` đi được 95% quãng đường sau ba lần hằng số thời gian. */
const SETTLE = 3;

/**
 * Phát nhạc nền lặp vô hạn, chuyển bản bằng cách mờ dần. Không dùng timer: mọi thay đổi được xếp lịch trên `context`. Chỉ giữ
 * bản đang phát ở dạng đã giải nén, vì mỗi bản chiếm gần 20 MB.
 */
export class MusicPlayer {
  private readonly output: GainNode;
  private readonly files = new Map<MusicId, Promise<ArrayBuffer>>();
  private readonly abort = new AbortController();
  private wanted: MusicId | null = null;
  private playing: { source: AudioBufferSourceNode; fade: GainNode } | null = null;
  private volume = 1;
  private isDucked = false;
  private isUnderVoice = false;

  constructor(private readonly context: AudioContext, destination: AudioNode) {
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.output.connect(destination);
  }

  /** Null là im lặng. Bản đang phát thì giữ nguyên. */
  play(id: MusicId | null): void {
    if (id === this.wanted) return;
    this.wanted = id;
    this.fadeOut();
    if (id) void this.start(id);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.applyGain();
  }

  /** Nhỏ lại khi game đứng yên. */
  setDucked(isDucked: boolean): void {
    this.isDucked = isDucked;
    this.applyGain();
  }

  /** Nhường chỗ cho thoại cốt truyện: nhỏ xuống nhanh, to lại chậm. */
  setUnderVoice(isUnderVoice: boolean): void {
    if (this.isUnderVoice === isUnderVoice) return;
    this.isUnderVoice = isUnderVoice;
    this.applyGain((isUnderVoice ? VOICE_MIX.musicDown : VOICE_MIX.musicUp) / SETTLE);
  }

  dispose(): void {
    this.abort.abort();
    this.wanted = null;
    this.playing?.source.stop();
    this.playing = null;
    this.output.disconnect();
  }

  /** Vừa tạm dừng vừa có thoại thì lấy mức nhỏ hơn, không nhân chồng lên nhau. */
  private applyGain(ramp = VOLUME_RAMP): void {
    const level = Math.min(this.isDucked ? MUSIC_MIX.ducked : 1, this.isUnderVoice ? VOICE_MIX.music : 1);
    this.output.gain.setTargetAtTime(MUSIC_MIX.gain * this.volume * level, this.context.currentTime, ramp);
  }

  /** File chỉ tải một lần. Tải hỏng thì lần sau thử lại. */
  private load(id: MusicId): Promise<ArrayBuffer> {
    let file = this.files.get(id);
    if (!file) {
      file = this.download(id);
      this.files.set(id, file);
      file.catch(() => this.files.delete(id));
    }
    return file;
  }

  private async download(id: MusicId): Promise<ArrayBuffer> {
    const response = await fetch(MUSIC[id].file, { signal: this.abort.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.arrayBuffer();
  }

  private async start(id: MusicId): Promise<void> {
    try {
      const file = await this.load(id);
      if (this.wanted !== id) return;
      // Giải nén làm mất dữ liệu gốc, nên phải đưa vào một bản sao.
      const buffer = await this.context.decodeAudioData(file.slice(0));
      // Trong lúc chờ, người chơi có thể đã đổi bản, kể cả đổi đi rồi đổi lại.
      if (this.wanted === id && !this.playing) this.fadeIn(buffer, MUSIC[id].seconds);
      // Tải sẵn các bản còn lại, để vào trận hoặc gặp boss là có nhạc ngay.
      await Promise.all((Object.keys(MUSIC) as MusicId[]).map((next) => this.load(next)));
    } catch (error) {
      // Thiếu nhạc thì game vẫn chơi được.
      if (!this.abort.signal.aborted) console.warn('Could not play background music', error);
    }
  }

  private fadeIn(buffer: AudioBuffer, seconds: number): void {
    const { context } = this;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = MUSIC_OVERLAP / 2;
    source.loopEnd = MUSIC_OVERLAP / 2 + seconds;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0, context.currentTime);
    fade.gain.linearRampToValueAtTime(1, context.currentTime + MUSIC_MIX.fade);
    source.connect(fade).connect(this.output);
    source.onended = () => fade.disconnect();
    source.start();
    this.playing = { source, fade };
  }

  private fadeOut(): void {
    if (!this.playing) return;
    const { source, fade } = this.playing;
    const { currentTime } = this.context;
    // Huỷ lịch giữa lúc đang to dần thì gain rơi thẳng về 0 và nghe tiếng bụp, nên phải giữ lại mức hiện tại.
    const level = fade.gain.value;
    fade.gain.cancelScheduledValues(currentTime);
    fade.gain.setValueAtTime(level, currentTime);
    fade.gain.setTargetAtTime(0, currentTime, MUSIC_MIX.fade / 4);
    source.stop(currentTime + MUSIC_MIX.fade);
    this.playing = null;
  }
}
