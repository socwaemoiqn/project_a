/**
 * @file Hiệu ứng âm thanh tổng hợp bằng Web Audio, không dùng file, và cửa vào của nhạc nền cùng giọng nói.
 * `PlayerActions`, `runFeedback`, `RunFlow` và `SandboxEngine` gọi; phần phát nhạc giao cho `MusicPlayer`, giọng nói giao cho `VoicePlayer`.
 */
import type { ChestCue } from '../../data/chests';
import type { MusicId } from '../../data/music';
import { MusicPlayer } from './MusicPlayer';
import { VoicePlayer, type VoiceKind } from './VoicePlayer';

export type SfxName = 'swing' | 'hurt' | 'clang' | 'step' | 'slam' | 'impact' | 'shoot' | 'warning' | 'slay' | 'wave' | 'perfect' | 'guardBreak' | 'dash' | 'pounce' | 'quake' | 'flyingSword' | 'lotus'
  | 'gem' | 'chime' | 'brew' | 'brewSuccess' | 'brewFail' | 'levelUp' | 'heal' | 'talisman' | 'thunder' | 'fireWheel' | 'finger' | 'fissure' | 'fireball' | 'seal' | 'soul' | 'fist' | 'fistFury' | 'swordQi' | 'dragon' | 'blink' | 'baguaBlast'
  | 'bossWarning' | 'bossRoar' | 'bossDash' | 'bloodShot' | 'spit' | 'victory' | 'defeat'
  | 'champion' | 'pact' | 'freeze' | 'freezeBurst' | 'rain' | 'serpentRoar' | 'farThunder' | 'jarBreak' | 'basketBreak'
  | 'cultivate' | 'reward' | 'breakthrough' | 'fireSnake' | 'iceSpikes' | 'vines' | 'mountainSeal' | 'soulSeal' | 'soulSealBlast'
  | 'cluck' | 'bark' | 'meow' | 'fuse' | 'explosion' | 'splash' | 'electric' | 'treeCreak' | 'treeFall';

/** Độ to khi mọi thanh âm lượng ở mức cao nhất. */
const MASTER_GAIN = 0.5;
/** Độ dốc khi đổi âm lượng, tính bằng giây, để không có tiếng lụp bụp. */
const VOLUME_RAMP = 0.01;
/** Tiếng mưa: độ to, và vòng lặp đủ dài để không nghe ra chỗ nối. */
const RAIN_GAIN = 0.16;
const RAIN_LOOP_SECONDS = 3;
/** Tiếng gió lúc giật mạnh nhất. */
const WIND_GAIN = 0.2;
/** Độ to của tiếng mưa đổi ít hơn mức này thì thôi, để không đặt lại mỗi frame. */
const RAIN_STEP = 0.04;
/** Hai tiếng tách của vòng quay cách nhau ít nhất chừng này giây, để lúc quay nhanh không thành tiếng rè. */
const TICK_GAP = 0.045;

export interface AudioLevels {
  isMuted: boolean;
  /** Âm lượng tổng, của nhạc, của hiệu ứng và của giọng nói, 0..1. */
  volume: number;
  music: number;
  sfx: number;
  voice: number;
}

interface ToneOptions {
  type: OscillatorType;
  from: number;
  to: number;
  duration: number;
  gain: number;
  delay?: number;
}

interface NoiseOptions {
  filter: BiquadFilterType;
  from: number;
  to: number;
  duration: number;
  gain: number;
}

/**
 * Hiệu ứng âm thanh tổng hợp (không dùng file âm thanh), và cửa vào của nhạc nền. `AudioContext` được tạo ở thao tác đầu
 * tiên của người dùng, theo yêu cầu của trình duyệt, và được `dispose()` đóng lại.
 */
export class AudioSFX {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  /** Nhánh của mọi hiệu ứng, nối vào `master`. */
  private effects: GainNode | null = null;
  private music: MusicPlayer | null = null;
  private voice: VoicePlayer | null = null;
  /** Đang có thoại cốt truyện, và đang trong phim: cả hai đều giữ nhạc nền nhỏ. */
  private isStorySpeaking = false;
  private isNarrating = false;
  /** Bản nhạc đang cần, giữ lại cho tới khi trình duyệt cho phép phát. */
  private track: MusicId | null = null;
  private isDucked = false;
  private noise: AudioBuffer | null = null;
  private stopChannelSound: (() => void) | null = null;
  /** Tiếng mưa đang lặp, null là đang tạnh. */
  private rain: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private rainBuffer: AudioBuffer | null = null;
  private rainLevel = 0;
  private wind: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private windLevel = 0;
  /** Hàm dừng của từng tiếng tách trong lượt quay hiện tại. */
  private readonly wheelStops: (() => void)[] = [];
  private readonly abort = new AbortController();
  private levels: AudioLevels = { isMuted: false, volume: 1, music: 1, sfx: 1, voice: 1 };

  constructor() {
    const options = { signal: this.abort.signal, capture: true };
    window.addEventListener('pointerdown', this.unlock, options);
    // Với cảm ứng, trình duyệt chỉ coi lúc nhấc tay là thao tác của người dùng.
    window.addEventListener('pointerup', this.unlock, options);
    window.addEventListener('keydown', this.unlock, options);
    // Tab bị ẩn thì mọi âm thanh dừng lại tại chỗ.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.context?.suspend();
      else void this.context?.resume();
    }, { signal: this.abort.signal });
  }

  setLevels({ isMuted, volume, music, sfx, voice }: AudioLevels): void {
    this.levels = { isMuted, volume, music, sfx, voice };
    this.music?.setVolume(music);
    this.voice?.setVolume(voice);
    if (!this.context || !this.master || !this.effects) return;
    const { currentTime } = this.context;
    this.master.gain.setTargetAtTime(this.masterGain, currentTime, VOLUME_RAMP);
    this.effects.gain.setTargetAtTime(sfx, currentTime, VOLUME_RAMP);
  }

  /** Chuyển sang bản nhạc khác. Null là im lặng. */
  playMusic(track: MusicId | null): void {
    this.track = track;
    this.music?.play(track);
  }

  /** Cho nhạc nhỏ lại khi game đứng yên. */
  setMusicDucked(isDucked: boolean): void {
    this.isDucked = isDucked;
    this.music?.setDucked(isDucked);
  }

  /**
   * Phát một file giọng nói. Mỗi lúc chỉ một giọng, luật ở `VoicePlayer`.
   * @returns false nếu bị bỏ qua, hoặc trình duyệt chưa cho phát tiếng
   */
  playVoice(file: string, kind: VoiceKind): boolean {
    return this.voice?.play(file, kind) ?? false;
  }

  preloadVoice(file: string): void {
    this.voice?.preload(file);
  }

  stopVoice(): void {
    this.voice?.stop();
  }

  /** Giữ nhạc nhỏ suốt phim, để nó không phập phồng ở quãng nghỉ giữa hai câu. */
  setNarrating(isNarrating: boolean): void {
    this.isNarrating = isNarrating;
    this.duckUnderVoice();
  }

  private duckUnderVoice(): void {
    this.music?.setUnderVoice(this.isNarrating || this.isStorySpeaking);
  }

  private get masterGain(): number {
    return this.levels.isMuted ? 0 : MASTER_GAIN * this.levels.volume;
  }

  /** Không nghe được gì thì khỏi tạo nốt. */
  private get isSilent(): boolean {
    return this.levels.isMuted || this.levels.volume === 0 || this.levels.sfx === 0;
  }

  play(name: SfxName): void {
    switch (name) {
      case 'swing':
        this.playNoise({ filter: 'bandpass', from: 700, to: 2600, duration: 0.14, gain: 0.45 });
        break;
      case 'step':
        this.playNoise({ filter: 'lowpass', from: 420, to: 160, duration: 0.07, gain: 0.22 });
        break;
      case 'hurt':
        this.playTone({ type: 'square', from: 260, to: 85, duration: 0.18, gain: 0.22 });
        this.playNoise({ filter: 'lowpass', from: 1200, to: 200, duration: 0.12, gain: 0.5 });
        break;
      case 'clang':
        for (const [frequency, gain] of [[1180, 0.2], [1770, 0.14], [2790, 0.1]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency * 0.97, duration: 0.4, gain });
        }
        this.playNoise({ filter: 'highpass', from: 3000, to: 5000, duration: 0.05, gain: 0.4 });
        break;
      case 'impact':
        this.playTone({ type: 'triangle', from: 190, to: 60, duration: 0.12, gain: 0.5 });
        break;
      case 'shoot':
        this.playTone({ type: 'square', from: 620, to: 140, duration: 0.2, gain: 0.14 });
        this.playNoise({ filter: 'bandpass', from: 1800, to: 500, duration: 0.16, gain: 0.35 });
        break;
      case 'warning':
        this.playTone({ type: 'triangle', from: 330, to: 330, duration: 0.12, gain: 0.16 });
        this.playTone({ type: 'triangle', from: 440, to: 440, duration: 0.14, gain: 0.16, delay: 0.14 });
        break;
      case 'slay':
        this.playTone({ type: 'sine', from: 520, to: 90, duration: 0.24, gain: 0.22 });
        this.playNoise({ filter: 'bandpass', from: 1600, to: 300, duration: 0.2, gain: 0.3 });
        break;
      case 'jarBreak':
        this.playNoise({ filter: 'highpass', from: 2600, to: 1400, duration: 0.16, gain: 0.3 });
        for (const [frequency, delay] of [[1450, 0], [1080, 0.03], [1720, 0.07]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency * 0.8, duration: 0.09, gain: 0.12, delay });
        }
        break;
      case 'basketBreak':
        this.playNoise({ filter: 'bandpass', from: 1900, to: 700, duration: 0.18, gain: 0.32 });
        this.playTone({ type: 'triangle', from: 260, to: 120, duration: 0.1, gain: 0.18 });
        break;
      case 'cluck':
        for (const [frequency, delay] of [[620, 0], [760, 0.09], [690, 0.17], [1020, 0.27]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency * 0.62, duration: 0.07, gain: 0.13, delay });
        }
        break;
      case 'bark':
        for (const delay of [0, 0.2]) this.playTone({ type: 'sawtooth', from: 430, to: 170, duration: 0.11, gain: 0.12, delay });
        this.playNoise({ filter: 'bandpass', from: 1100, to: 500, duration: 0.09, gain: 0.16 });
        break;
      case 'meow':
        this.playTone({ type: 'triangle', from: 520, to: 880, duration: 0.14, gain: 0.1 });
        this.playTone({ type: 'triangle', from: 880, to: 430, duration: 0.28, gain: 0.1, delay: 0.13 });
        break;
      case 'fuse':
        this.playNoise({ filter: 'highpass', from: 3200, to: 6200, duration: 0.5, gain: 0.12 });
        break;
      case 'explosion':
        this.playTone({ type: 'sine', from: 120, to: 30, duration: 0.6, gain: 0.7 });
        this.playNoise({ filter: 'lowpass', from: 3000, to: 130, duration: 0.6, gain: 0.55 });
        break;
      case 'splash':
        this.playNoise({ filter: 'bandpass', from: 700, to: 2400, duration: 0.28, gain: 0.22 });
        this.playTone({ type: 'sine', from: 320, to: 720, duration: 0.12, gain: 0.08, delay: 0.08 });
        break;
      case 'electric':
        this.playTone({ type: 'sawtooth', from: 1800, to: 240, duration: 0.24, gain: 0.09 });
        this.playNoise({ filter: 'highpass', from: 5200, to: 2200, duration: 0.3, gain: 0.2 });
        break;
      case 'treeCreak':
        this.playTone({ type: 'sawtooth', from: 150, to: 92, duration: 0.45, gain: 0.1 });
        this.playNoise({ filter: 'bandpass', from: 900, to: 360, duration: 0.4, gain: 0.14 });
        break;
      case 'treeFall':
        this.playTone({ type: 'sine', from: 105, to: 38, duration: 0.4, gain: 0.55 });
        this.playNoise({ filter: 'lowpass', from: 1700, to: 200, duration: 0.45, gain: 0.4 });
        break;
      case 'wave':
        this.playTone({ type: 'triangle', from: 98, to: 92, duration: 0.9, gain: 0.3 });
        this.playTone({ type: 'triangle', from: 147, to: 138, duration: 0.8, gain: 0.18, delay: 0.12 });
        break;
      case 'perfect':
        for (const [frequency, delay] of [[1320, 0], [1980, 0.05], [2640, 0.1]] as const) {
          this.playTone({ type: 'sine', from: frequency, to: frequency * 1.01, duration: 0.5, gain: 0.2, delay });
        }
        break;
      case 'guardBreak':
        this.playTone({ type: 'sawtooth', from: 420, to: 70, duration: 0.35, gain: 0.2 });
        this.playNoise({ filter: 'highpass', from: 5000, to: 1200, duration: 0.3, gain: 0.45 });
        break;
      case 'dash':
        this.playNoise({ filter: 'bandpass', from: 2400, to: 500, duration: 0.2, gain: 0.5 });
        break;
      case 'pounce':
        this.playTone({ type: 'sawtooth', from: 180, to: 90, duration: 0.2, gain: 0.12 });
        this.playNoise({ filter: 'bandpass', from: 500, to: 1600, duration: 0.16, gain: 0.3 });
        break;
      case 'quake':
        this.playTone({ type: 'sine', from: 110, to: 32, duration: 0.4, gain: 0.7 });
        this.playNoise({ filter: 'lowpass', from: 900, to: 90, duration: 0.35, gain: 0.5 });
        break;
      case 'flyingSword':
        this.playNoise({ filter: 'bandpass', from: 1800, to: 3600, duration: 0.09, gain: 0.14 });
        break;
      case 'lotus':
        this.playTone({ type: 'sine', from: 330, to: 495, duration: 0.35, gain: 0.14 });
        break;
      case 'thunder':
        this.playNoise({ filter: 'bandpass', from: 2400, to: 180, duration: 0.24, gain: 0.2 });
        break;
      case 'fireWheel':
        this.playNoise({ filter: 'bandpass', from: 500, to: 1300, duration: 0.2, gain: 0.14 });
        break;
      case 'finger':
        this.playTone({ type: 'sine', from: 1250, to: 190, duration: 0.2, gain: 0.12 });
        this.playNoise({ filter: 'bandpass', from: 2600, to: 700, duration: 0.16, gain: 0.14 });
        break;
      case 'fissure':
        this.playTone({ type: 'sine', from: 95, to: 42, duration: 0.3, gain: 0.22 });
        this.playNoise({ filter: 'lowpass', from: 700, to: 160, duration: 0.4, gain: 0.24 });
        break;
      case 'fireball':
        this.playTone({ type: 'sine', from: 130, to: 48, duration: 0.22, gain: 0.2 });
        this.playNoise({ filter: 'lowpass', from: 1500, to: 220, duration: 0.3, gain: 0.2 });
        break;
      case 'seal':
        this.playTone({ type: 'triangle', from: 620, to: 150, duration: 0.2, gain: 0.13 });
        this.playNoise({ filter: 'bandpass', from: 1900, to: 420, duration: 0.18, gain: 0.18 });
        break;
      case 'soul':
        this.playTone({ type: 'sine', from: 520, to: 780, duration: 0.3, gain: 0.07 });
        this.playTone({ type: 'sine', from: 545, to: 800, duration: 0.34, gain: 0.06, delay: 0.04 });
        break;
      case 'fist':
        // Cú đấm nặng xuống đất: tiếng thụp trầm, rồi đất đá rào rào rơi lại.
        this.playTone({ type: 'sine', from: 170, to: 38, duration: 0.38, gain: 0.95 });
        this.playNoise({ filter: 'lowpass', from: 1500, to: 90, duration: 0.32, gain: 0.75 });
        this.playNoise({ filter: 'bandpass', from: 900, to: 300, duration: 0.55, gain: 0.2 });
        break;
      case 'fistFury':
        // Phát chồng lên `fist` khi máu thấp: nặng hơn và có tiếng nứt.
        this.playTone({ type: 'sine', from: 95, to: 24, duration: 0.8, gain: 0.9 });
        this.playTone({ type: 'sawtooth', from: 210, to: 46, duration: 0.42, gain: 0.2 });
        this.playNoise({ filter: 'highpass', from: 2600, to: 900, duration: 0.18, gain: 0.4 });
        break;
      case 'swordQi':
        // Lưỡi kiếm ngân lên rồi xé gió bay đi.
        this.playTone({ type: 'triangle', from: 1960, to: 2350, duration: 0.45, gain: 0.13 });
        this.playTone({ type: 'sine', from: 2950, to: 3100, duration: 0.35, gain: 0.06, delay: 0.02 });
        this.playNoise({ filter: 'bandpass', from: 4200, to: 700, duration: 0.36, gain: 0.55 });
        break;
      case 'dragon':
        // Tiếng gầm: hai giọng trầm lệch nhau vút lên rồi hạ xuống, trên nền gió.
        this.playTone({ type: 'sawtooth', from: 75, to: 240, duration: 0.45, gain: 0.26 });
        this.playTone({ type: 'sawtooth', from: 250, to: 82, duration: 0.6, gain: 0.22, delay: 0.32 });
        this.playTone({ type: 'square', from: 118, to: 52, duration: 0.75, gain: 0.1, delay: 0.1 });
        this.playNoise({ filter: 'bandpass', from: 350, to: 1900, duration: 0.5, gain: 0.45 });
        break;
      case 'blink':
        this.playNoise({ filter: 'bandpass', from: 900, to: 3600, duration: 0.1, gain: 0.3 });
        this.playTone({ type: 'triangle', from: 620, to: 1240, duration: 0.14, gain: 0.14 });
        break;
      case 'baguaBlast':
        // Tiếng nổ trầm, theo sau là tiếng chuông ngân của trận pháp.
        this.playTone({ type: 'sine', from: 120, to: 26, duration: 0.95, gain: 1 });
        this.playNoise({ filter: 'lowpass', from: 3200, to: 90, duration: 0.8, gain: 0.8 });
        this.playTone({ type: 'triangle', from: 523, to: 518, duration: 1.1, gain: 0.16, delay: 0.05 });
        this.playTone({ type: 'triangle', from: 784, to: 778, duration: 0.9, gain: 0.1, delay: 0.05 });
        break;
      case 'bossWarning':
        // Ba hồi tù và trầm dồn dập, đủ dài để người chơi kịp dọn chỗ đứng.
        for (const delay of [0, 0.75, 1.5]) {
          this.playTone({ type: 'sawtooth', from: 73, to: 69, duration: 0.65, gain: 0.24, delay });
          this.playTone({ type: 'triangle', from: 110, to: 104, duration: 0.65, gain: 0.26, delay });
        }
        break;
      case 'bossRoar':
        this.playTone({ type: 'sawtooth', from: 130, to: 38, duration: 0.95, gain: 0.32 });
        this.playTone({ type: 'square', from: 92, to: 30, duration: 0.8, gain: 0.14, delay: 0.06 });
        this.playNoise({ filter: 'lowpass', from: 1700, to: 110, duration: 0.5, gain: 0.7 });
        break;
      case 'bossDash':
        this.playTone({ type: 'sawtooth', from: 210, to: 60, duration: 0.42, gain: 0.24 });
        this.playNoise({ filter: 'bandpass', from: 500, to: 2600, duration: 0.4, gain: 0.55 });
        break;
      case 'bloodShot':
        this.playTone({ type: 'square', from: 340, to: 70, duration: 0.3, gain: 0.16 });
        this.playNoise({ filter: 'bandpass', from: 1500, to: 300, duration: 0.28, gain: 0.4 });
        break;
      case 'spit':
        this.playTone({ type: 'sine', from: 420, to: 150, duration: 0.12, gain: 0.16 });
        this.playNoise({ filter: 'bandpass', from: 2200, to: 700, duration: 0.12, gain: 0.2 });
        break;
      case 'victory':
        for (const [frequency, delay] of [[392, 0], [523, 0.16], [659, 0.32], [784, 0.48], [1047, 0.7]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency, duration: 0.8, gain: 0.24, delay });
        }
        break;
      case 'defeat':
        for (const [frequency, delay] of [[294, 0], [233, 0.28], [196, 0.56], [147, 0.9]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency * 0.96, duration: 0.9, gain: 0.24, delay });
        }
        break;
      case 'champion':
        this.playTone({ type: 'sawtooth', from: 98, to: 62, duration: 0.7, gain: 0.24 });
        this.playTone({ type: 'triangle', from: 196, to: 147, duration: 0.6, gain: 0.2, delay: 0.1 });
        break;
      case 'pact':
        this.playTone({ type: 'sawtooth', from: 73, to: 37, duration: 1, gain: 0.26 });
        this.playTone({ type: 'triangle', from: 311, to: 155, duration: 0.8, gain: 0.2 });
        this.playNoise({ filter: 'lowpass', from: 1800, to: 90, duration: 0.7, gain: 0.4 });
        break;
      case 'freeze':
        // Tiếng chuông trong lan ra, trên nền một luồng gió.
        this.playNoise({ filter: 'bandpass', from: 500, to: 3200, duration: 0.5, gain: 0.4 });
        for (const [frequency, delay] of [[587, 0], [880, 0.06], [1175, 0.14]] as const) {
          this.playTone({ type: 'sine', from: frequency, to: frequency * 0.985, duration: 1, gain: 0.17, delay });
        }
        break;
      case 'freezeBurst':
        this.playNoise({ filter: 'highpass', from: 2400, to: 6500, duration: 0.22, gain: 0.4 });
        this.playTone({ type: 'triangle', from: 1480, to: 370, duration: 0.3, gain: 0.2 });
        this.playTone({ type: 'sine', from: 160, to: 50, duration: 0.3, gain: 0.5 });
        break;
      case 'fireSnake':
        // Luồng lửa phụt ra, kèm tiếng rắn rít.
        this.playNoise({ filter: 'lowpass', from: 2600, to: 260, duration: 0.42, gain: 0.5 });
        this.playNoise({ filter: 'highpass', from: 4200, to: 7000, duration: 0.24, gain: 0.12 });
        this.playTone({ type: 'sine', from: 170, to: 58, duration: 0.3, gain: 0.3 });
        break;
      case 'iceSpikes':
        // Băng nứt giòn rồi ngân như pha lê.
        this.playNoise({ filter: 'highpass', from: 2200, to: 5600, duration: 0.18, gain: 0.34 });
        this.playTone({ type: 'sine', from: 140, to: 46, duration: 0.28, gain: 0.5 });
        for (const [frequency, delay] of [[1397, 0], [2093, 0.04], [2794, 0.09]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency * 0.96, duration: 0.42, gain: 0.09, delay });
        }
        break;
      case 'vines':
        // Đất bục, dây leo sột soạt rồi siết kẽo kẹt. Phát mỗi nhịp nên ngắn và nhỏ.
        this.playNoise({ filter: 'bandpass', from: 900, to: 2400, duration: 0.2, gain: 0.26 });
        this.playTone({ type: 'triangle', from: 210, to: 120, duration: 0.16, gain: 0.16 });
        this.playTone({ type: 'sine', from: 96, to: 52, duration: 0.18, gain: 0.34 });
        break;
      case 'mountainSeal':
        // Khối đá nện xuống rất trầm, vụn đá văng, rồi ngân như chuông đồng.
        this.playTone({ type: 'sine', from: 120, to: 26, duration: 0.6, gain: 0.85 });
        this.playNoise({ filter: 'lowpass', from: 1500, to: 90, duration: 0.45, gain: 0.7 });
        this.playNoise({ filter: 'highpass', from: 1800, to: 900, duration: 0.3, gain: 0.14 });
        this.playTone({ type: 'triangle', from: 294, to: 288, duration: 0.8, gain: 0.12, delay: 0.03 });
        break;
      case 'soulSeal':
        // Một ấn sáng: tiếng trống trầm và hơi thở của hồn. Chín lần dồn dập nên rất ngắn.
        this.playTone({ type: 'sine', from: 128, to: 58, duration: 0.14, gain: 0.32 });
        this.playTone({ type: 'triangle', from: 311, to: 466, duration: 0.16, gain: 0.07 });
        this.playNoise({ filter: 'bandpass', from: 1400, to: 500, duration: 0.1, gain: 0.1 });
        break;
      case 'soulSealBlast':
        // Trận khép rồi nổ: tiếng đấm rất trầm, hồn rú kéo dài, chuông rạn.
        this.playTone({ type: 'sine', from: 110, to: 24, duration: 0.75, gain: 0.85 });
        this.playTone({ type: 'sawtooth', from: 233, to: 78, duration: 0.7, gain: 0.13 });
        this.playTone({ type: 'triangle', from: 622, to: 294, duration: 0.9, gain: 0.1, delay: 0.04 });
        this.playNoise({ filter: 'lowpass', from: 1700, to: 80, duration: 0.5, gain: 0.6 });
        break;
      case 'rain':
        // Sấm rền xa. Tiếng mưa rơi do `setRain` giữ.
        this.playNoise({ filter: 'lowpass', from: 700, to: 60, duration: 0.5, gain: 0.8 });
        this.playTone({ type: 'sine', from: 82, to: 30, duration: 1.1, gain: 0.55 });
        this.playTone({ type: 'triangle', from: 330, to: 660, duration: 0.6, gain: 0.12, delay: 0.05 });
        break;
      case 'serpentRoar':
        // Tiếng gầm dài của rồng: giọng trầm vút lên rồi kéo xuống, một giọng lệch cao độ cho gằn, trên nền gió rít.
        this.playTone({ type: 'sawtooth', from: 62, to: 190, duration: 0.4, gain: 0.22 });
        this.playTone({ type: 'sawtooth', from: 200, to: 44, duration: 1.35, gain: 0.3, delay: 0.25 });
        this.playTone({ type: 'square', from: 147, to: 37, duration: 1.4, gain: 0.12, delay: 0.28 });
        this.playTone({ type: 'sine', from: 70, to: 28, duration: 1.7, gain: 0.5, delay: 0.1 });
        this.playNoise({ filter: 'bandpass', from: 420, to: 1500, duration: 0.5, gain: 0.5 });
        break;
      case 'farThunder':
        // Sấm vọng từ xa: chỉ còn tiếng rền trầm, nhỏ hơn hẳn sấm của Thiên Phạt.
        this.playNoise({ filter: 'lowpass', from: 260, to: 50, duration: 0.5, gain: 0.35 });
        this.playTone({ type: 'sine', from: 58, to: 27, duration: 1.5, gain: 0.28 });
        this.playTone({ type: 'sine', from: 44, to: 25, duration: 1.2, gain: 0.2, delay: 0.55 });
        break;
      case 'gem':
        this.playTone({ type: 'sine', from: 1050, to: 1400, duration: 0.09, gain: 0.09 });
        break;
      case 'chime':
        // Chuông pha lê của ghép, tách Huyền Tinh: ba nốt trong, nốt sau cao hơn và ngân lâu hơn.
        this.playTone({ type: 'sine', from: 1319, to: 1319, duration: 0.18, gain: 0.08 });
        this.playTone({ type: 'sine', from: 1976, to: 1976, duration: 0.28, gain: 0.07, delay: 0.07 });
        this.playTone({ type: 'triangle', from: 2637, to: 2637, duration: 0.4, gain: 0.05, delay: 0.14 });
        break;
      case 'brew':
        // Lò đan sôi: bọt nổ mỗi lúc một cao trong lúc linh khí dồn vào.
        for (let i = 0; i < 12; i++) this.playTone({ type: 'sine', from: 180 + i * 28, to: 320 + i * 40, duration: 0.09, gain: 0.07, delay: i * 0.12 });
        this.playTone({ type: 'triangle', from: 90, to: 220, duration: 1.5, gain: 0.1 });
        break;
      case 'brewSuccess':
        this.playTone({ type: 'sine', from: 1047, to: 1047, duration: 0.5, gain: 0.12 });
        this.playTone({ type: 'sine', from: 1319, to: 1319, duration: 0.5, gain: 0.1, delay: 0.09 });
        this.playTone({ type: 'sine', from: 1568, to: 1568, duration: 0.8, gain: 0.1, delay: 0.18 });
        this.playTone({ type: 'triangle', from: 2093, to: 2093, duration: 0.9, gain: 0.05, delay: 0.27 });
        break;
      case 'brewFail':
        this.playTone({ type: 'sine', from: 130, to: 40, duration: 0.6, gain: 0.35 });
        this.playNoise({ filter: 'lowpass', from: 900, to: 90, duration: 0.5, gain: 0.35 });
        break;
      case 'heal':
        this.playTone({ type: 'sine', from: 440, to: 660, duration: 0.25, gain: 0.2 });
        this.playTone({ type: 'sine', from: 660, to: 880, duration: 0.35, gain: 0.16, delay: 0.1 });
        break;
      case 'talisman':
        this.playNoise({ filter: 'bandpass', from: 600, to: 4200, duration: 0.45, gain: 0.3 });
        this.playTone({ type: 'triangle', from: 392, to: 1175, duration: 0.5, gain: 0.18 });
        break;
      case 'levelUp':
        for (const [frequency, delay] of [[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27]] as const) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency, duration: 0.45, gain: 0.2, delay });
        }
        break;
      case 'cultivate':
        // Lên một kì: chuông ngọc nhỏ và ngắn, vì người chơi hay bấm dồn.
        this.playTone({ type: 'sine', from: 1568, to: 1560, duration: 0.36, gain: 0.09 });
        this.playTone({ type: 'sine', from: 2637, to: 2625, duration: 0.24, gain: 0.04, delay: 0.03 });
        break;
      case 'reward':
        // Lĩnh thưởng: bốn tiếng chuông trong đi lên, rồi một loạt lanh canh như linh thạch rơi vào túi.
        for (const [frequency, delay] of [[1047, 0], [1319, 0.07], [1568, 0.14], [2093, 0.22]] as const) {
          this.playTone({ type: 'sine', from: frequency, to: frequency * 0.995, duration: 0.5, gain: 0.11, delay });
        }
        for (const delay of [0.34, 0.42, 0.49, 0.58]) {
          this.playTone({ type: 'triangle', from: 3136, to: 2960, duration: 0.09, gain: 0.05, delay });
        }
        break;
      case 'breakthrough':
        // Sang tầng mới hoặc viên mãn: chiêng trầm ngân dài, các bồi âm lệch nhau cho ra tiếng đồng, rồi lưỡi kiếm ngân lên.
        for (const [frequency, duration, gain] of [[98, 1.25, 0.42], [147, 1.1, 0.2], [233, 0.9, 0.12], [371, 0.6, 0.07]] as const) {
          this.playTone({ type: 'sine', from: frequency * 1.03, to: frequency, duration, gain });
        }
        this.playNoise({ filter: 'bandpass', from: 900, to: 260, duration: 0.3, gain: 0.16 });
        this.playTone({ type: 'triangle', from: 1960, to: 2350, duration: 0.8, gain: 0.08, delay: 0.16 });
        this.playTone({ type: 'sine', from: 2950, to: 3100, duration: 0.7, gain: 0.04, delay: 0.2 });
        break;
      case 'slam':
        this.playTone({ type: 'sine', from: 150, to: 34, duration: 0.5, gain: 0.9 });
        this.playNoise({ filter: 'lowpass', from: 2400, to: 120, duration: 0.45, gain: 0.6 });
        this.playTone({ type: 'sawtooth', from: 880, to: 220, duration: 0.3, gain: 0.08, delay: 0.02 });
        break;
    }
  }

  /** Tiếng của bảng mở rương, mỗi nhịp một kiểu. Nhịp mới cắt những tiếng tách còn lại của vòng quay. */
  playChest(cue: ChestCue): void {
    this.stopWheel();
    switch (cue.kind) {
      case 'tier': {
        const from = 294 * 1.26 ** cue.tier;
        this.playTone({ type: 'triangle', from, to: from * 1.5, duration: 0.4, gain: 0.24 });
        break;
      }
      case 'lid':
        // Bản lề kêu, nắp bật, rồi chùm sáng toả lên.
        this.playTone({ type: 'sawtooth', from: 90, to: 210, duration: 0.16, gain: 0.12 });
        this.playTone({ type: 'sine', from: 170, to: 55, duration: 0.25, gain: 0.5, delay: 0.1 });
        this.playNoise({ filter: 'bandpass', from: 700, to: 6000, duration: 0.5, gain: 0.22 });
        for (const [index, frequency] of [1047, 1319, 1568, 2093].entries()) {
          this.playTone({ type: 'sine', from: frequency, to: frequency, duration: 0.4, gain: 0.08, delay: 0.14 + index * 0.05 });
        }
        break;
      case 'spin':
        this.playWheel(cue.duration, cue.steps);
        break;
      case 'land':
        this.playTone({ type: 'sine', from: 1568, to: 1568, duration: 0.9, gain: 0.2 });
        this.playTone({ type: 'sine', from: 2349, to: 2349, duration: 0.6, gain: 0.1, delay: 0.04 });
        if (!cue.isUltimate) break;
        // Tối thượng: thêm hồi trống trầm và hợp âm đi lên.
        this.playTone({ type: 'sine', from: 130, to: 40, duration: 0.7, gain: 0.6 });
        for (const [index, frequency] of [523, 659, 784, 1047, 1319].entries()) {
          this.playTone({ type: 'triangle', from: frequency, to: frequency, duration: 0.9, gain: 0.18, delay: 0.06 + index * 0.08 });
        }
        break;
    }
  }

  /** Mỗi món chạy qua kim là một tiếng tách, thưa dần theo đúng đà quay `1 - (1 - t)^3` của `ChestModal`. */
  private playWheel(duration: number, steps: number): void {
    let last = -Infinity;
    for (let i = 0; i < steps; i++) {
      // Món kế tới kim khi vòng đi được nửa ô.
      const delay = duration * (1 - (1 - (i + 0.5) / steps) ** (1 / 3));
      if (delay - last < TICK_GAP) continue;
      last = delay;
      const from = 1500 + 500 * (i / steps);
      const stop = this.playTone({ type: 'square', from, to: from * 0.6, duration: 0.035, gain: 0.1, delay });
      if (stop) this.wheelStops.push(stop);
    }
  }

  /** Cắt các tiếng tách chưa kêu, khi bỏ qua vòng quay hoặc đóng bảng. */
  stopWheel(): void {
    for (const stop of this.wheelStops) stop();
    this.wheelStops.length = 0;
  }

  /** Tiếng ngân tăng dần khi niệm chiêu. Tự kết thúc, hoặc dừng sớm bằng `stopChannel`. */
  startChannel(duration: number): void {
    this.stopChannel();
    this.stopChannelSound = this.playTone({ type: 'sawtooth', from: 110, to: 520, duration, gain: 0.12 });
  }

  stopChannel(): void {
    this.stopChannelSound?.();
    this.stopChannelSound = null;
  }

  /**
   * Tiếng mưa rơi. Gọi được mỗi frame, chỉ làm việc khi độ to đổi đáng kể.
   * @param level 0..1, 0 là tạnh hoặc game đang dừng
   */
  setRain(level: number): void {
    if (!this.context || !this.effects) return;
    if (level === this.rainLevel || (level > 0 && level < 1 && Math.abs(level - this.rainLevel) < RAIN_STEP)) return;
    this.rainLevel = level;
    if (level === 0) {
      this.rain?.source.stop();
      this.rain?.gain.disconnect();
      this.rain = null;
      return;
    }
    this.rain ??= this.startRain(this.context, this.effects);
    this.rain.gain.gain.setTargetAtTime(RAIN_GAIN * level, this.context.currentTime, 0.05);
  }

  /**
   * Tiếng gió của Mưa Sét, to nhỏ theo từng luồng giật. Gọi được mỗi frame.
   * @param level 0..1, 0 là lặng hoặc game đang dừng
   */
  setWind(level: number): void {
    if (!this.context || !this.effects) return;
    if (level === this.windLevel || (level > 0 && level < 1 && Math.abs(level - this.windLevel) < RAIN_STEP)) return;
    this.windLevel = level;
    if (level === 0) {
      this.wind?.source.stop();
      this.wind?.gain.disconnect();
      this.wind = null;
      return;
    }
    this.wind ??= this.startRain(this.context, this.effects, 'lowpass', 480);
    this.wind.gain.gain.setTargetAtTime(WIND_GAIN * level, this.context.currentTime, 0.12);
  }

  private startRain(context: AudioContext, output: GainNode, type: BiquadFilterType = 'bandpass', frequency = 2600): { source: AudioBufferSourceNode; gain: GainNode } {
    this.rainBuffer ??= createNoise(context, RAIN_LOOP_SECONDS);
    const source = context.createBufferSource();
    source.buffer = this.rainBuffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.35;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(output);
    source.start();
    return { source, gain };
  }

  dispose(): void {
    this.abort.abort();
    this.setRain(0);
    this.setWind(0);
    this.stopChannel();
    this.stopWheel();
    this.voice?.dispose();
    this.music?.dispose();
    this.voice = null;
    this.music = null;
    void this.context?.close();
    this.context = null;
    this.master = this.effects = null;
  }

  private readonly unlock = (): void => {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.masterGain;
      this.master.connect(this.context.destination);
      this.effects = this.context.createGain();
      this.effects.gain.value = this.levels.sfx;
      this.effects.connect(this.master);
      this.music = new MusicPlayer(this.context, this.master);
      this.music.setVolume(this.levels.music);
      this.music.setDucked(this.isDucked);
      this.music.play(this.track);
      this.voice = new VoicePlayer(this.context, this.master, (isSpeaking) => {
        this.isStorySpeaking = isSpeaking;
        this.duckUnderVoice();
      });
      this.voice.setVolume(this.levels.voice);
      this.duckUnderVoice();
      this.noise = createNoise(this.context, 0.5);
    }
    if (this.context.state === 'suspended') void this.context.resume();
  };

  private envelope(gain: number, start: number, duration: number): GainNode | null {
    if (!this.context || !this.effects) return null;
    const node = this.context.createGain();
    node.gain.setValueAtTime(0.0001, start);
    node.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.01, duration * 0.2));
    node.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    node.connect(this.effects);
    return node;
  }

  private playTone(o: ToneOptions): (() => void) | null {
    if (!this.context || this.isSilent) return null;
    const start = this.context.currentTime + (o.delay ?? 0);
    const envelope = this.envelope(o.gain, start, o.duration);
    if (!envelope) return null;
    const source = this.context.createOscillator();
    source.type = o.type;
    source.frequency.setValueAtTime(o.from, start);
    source.frequency.exponentialRampToValueAtTime(o.to, start + o.duration);
    source.connect(envelope);
    source.start(start);
    source.stop(start + o.duration);
    source.onended = () => envelope.disconnect();
    return () => source.stop();
  }

  private playNoise(o: NoiseOptions): void {
    if (!this.context || !this.noise || this.isSilent) return;
    const start = this.context.currentTime;
    const envelope = this.envelope(o.gain, start, o.duration);
    if (!envelope) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = o.filter;
    filter.frequency.setValueAtTime(o.from, start);
    filter.frequency.exponentialRampToValueAtTime(o.to, start + o.duration);
    source.connect(filter).connect(envelope);
    source.start(start, Math.random() * 0.2, o.duration);
    source.onended = () => envelope.disconnect();
  }
}

function createNoise(context: AudioContext, seconds: number): AudioBuffer {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}
