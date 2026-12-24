/**
 * @file Các nhạc cụ tổng hợp bằng Web Audio: đàn tranh, sáo trúc, kèn đồng, dàn dây, hợp xướng, trống trận, chũm choẹ.
 * `SoundBank` giữ mẫu âm tính sẵn, `MusicSynth` xếp từng nốt. tracks.ts viết nhạc bằng các nhạc cụ này, render.ts chạy chúng.
 */

/** Nốt D3. Cao độ trong `tracks.ts` tính bằng số nửa cung so với nốt này. */
const BASE_FREQUENCY = 146.83;
const REVERB_SECONDS = 2.2;
/** Độ dài của một tiếng dây gảy. */
const STRING_SECONDS = 2.6;

const toHz = (semitones: number): number => BASE_FREQUENCY * 2 ** (semitones / 12);

/** Số ngẫu nhiên có hạt giống, để mỗi lần tạo nhạc đều ra đúng một bản. */
export function createRandom(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

/** Các mẫu âm tính sẵn, dùng chung cho mọi đoạn của một bản nhạc. */
export class SoundBank {
  /** Tiếng ồn đã lọc bớt âm cao, dùng cho độ vang, hơi sáo và bộ gõ. */
  readonly noise: AudioBuffer;
  private readonly random = createRandom(7);
  private readonly strings = new Map<string, AudioBuffer>();

  constructor(private readonly sampleRate: number) {
    this.noise = this.createNoise();
  }

  private createNoise(): AudioBuffer {
    const { sampleRate } = this;
    const buffer = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil(sampleRate * REVERB_SECONDS), sampleRate });
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < samples.length; i++) {
        smooth += 0.35 * (this.random() * 2 - 1 - smooth);
        samples[i] = smooth * Math.exp((-i / sampleRate) * 3);
      }
    }
    return buffer;
  }

  /** Dây gảy theo thuật toán Karplus-Strong. Mỗi cao độ chỉ tính một lần. */
  stringOf(note: number, brightness: number): AudioBuffer {
    const key = `${note}|${brightness}`;
    const cached = this.strings.get(key);
    if (cached) return cached;
    const { sampleRate } = this;
    const period = Math.round(sampleRate / toHz(note));
    const buffer = new AudioBuffer({ length: Math.ceil(sampleRate * STRING_SECONDS), sampleRate });
    const samples = buffer.getChannelData(0);
    const pick = Math.round(period * 0.13);
    const excitation = new Float32Array(period);
    let smooth = 0;
    for (let i = 0; i < period; i++) excitation[i] = smooth += brightness * (this.random() * 2 - 1 - smooth);
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      samples[i] = i < period
        ? excitation[i] - excitation[(i + pick) % period]
        : 0.4985 * (samples[i - period] + samples[i - period + 1]);
      peak = Math.max(peak, Math.abs(samples[i]));
    }
    for (let i = 0; i < samples.length; i++) samples[i] /= peak;
    this.strings.set(key, buffer);
    return buffer;
  }
}

/** Dàn nhạc cụ tổng hợp. Mỗi hàm xếp một nốt vào thời điểm `time` (giây) của `context`. */
export class MusicSynth {
  /** @param dry nhận tiếng gốc, @param wet nhận phần đưa vào độ vang */
  constructor(
    private readonly context: BaseAudioContext,
    private readonly bank: SoundBank,
    private readonly dry: AudioNode,
    private readonly wet: AudioNode,
  ) {}

  /** Dây gảy kiểu đàn tranh. `bend` là số nửa cung nhấn lên lúc gảy. */
  pluck(time: number, note: number, level: number, pan = -0.25, bend = 0): void {
    const source = this.context.createBufferSource();
    source.buffer = this.bank.stringOf(note, 0.55);
    if (bend > 0) {
      source.playbackRate.setValueAtTime(2 ** (-bend / 12), time);
      source.playbackRate.linearRampToValueAtTime(1, time + 0.13);
    }
    this.send(source.connect(this.gain(level)), pan, 0.6);
    source.start(time);
  }

  /** Dây trầm. */
  bass(time: number, note: number, level: number): void {
    const source = this.context.createBufferSource();
    source.buffer = this.bank.stringOf(note, 0.25);
    this.send(source.connect(this.gain(level)), 0, 0.15);
    source.start(time);
  }

  /** Sáo trúc: có hơi, luyến vào nốt và rung dần. */
  flute(time: number, note: number, duration: number, level: number): void {
    const { context } = this;
    const frequency = toHz(note);
    const end = time + duration + 0.1;
    const envelope = this.gain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.09);
    envelope.gain.setValueAtTime(level * 0.85, time + duration - 0.12);
    envelope.gain.linearRampToValueAtTime(0, time + duration + 0.06);
    const vibrato = this.oscillator('sine', 5.2, time, end);
    const depth = this.gain(0);
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(frequency * 0.009, time + Math.min(0.5, duration));
    vibrato.connect(depth);
    for (const [harmonic, share] of [[1, 1], [2, 0.32], [3, 0.14], [4, 0.04]] as const) {
      const voice = this.oscillator('sine', frequency * harmonic * 0.97, time, end);
      voice.frequency.setValueAtTime(frequency * harmonic * 0.97, time);
      voice.frequency.linearRampToValueAtTime(frequency * harmonic, time + 0.07);
      depth.connect(voice.frequency);
      voice.connect(this.gain(share)).connect(envelope);
    }
    const breath = context.createBufferSource();
    breath.buffer = this.bank.noise;
    breath.loop = true;
    breath.loopEnd = 0.3;
    breath.connect(this.filter('bandpass', frequency * 2, 2)).connect(this.gain(0.25)).connect(envelope);
    breath.start(time);
    breath.stop(end);
    this.send(envelope, 0.3, 0.9);
  }

  /** Kèn đồng: ba giọng răng cưa lệch nhau, sáng lên lúc vào nốt. */
  brass(time: number, note: number, duration: number, level: number, pan = 0): void {
    const frequency = toHz(note);
    const end = time + duration + 0.12;
    const filter = this.filter('lowpass', frequency * 2, 0.8);
    filter.frequency.setValueAtTime(frequency * 1.5, time);
    filter.frequency.linearRampToValueAtTime(frequency * 7, time + 0.07);
    filter.frequency.exponentialRampToValueAtTime(frequency * 3.6, time + Math.max(0.12, duration));
    const envelope = this.gain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.045);
    envelope.gain.setTargetAtTime(level * 0.72, time + 0.06, 0.15);
    envelope.gain.setTargetAtTime(0, time + duration - 0.03, 0.035);
    for (const detune of [-7, 0, 8]) {
      const voice = this.oscillator('sawtooth', frequency, time, end);
      voice.detune.value = detune;
      voice.connect(filter);
    }
    this.send(filter.connect(envelope), pan, 0.55);
  }

  /** Dàn dây trầm kéo ngắt, làm nền dồn dập. */
  chug(time: number, note: number, duration: number, level: number): void {
    const frequency = toHz(note);
    const end = time + duration + 0.05;
    const filter = this.filter('lowpass', 900, 1.2);
    filter.frequency.setValueAtTime(1500, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + duration);
    const envelope = this.gain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + 0.012);
    envelope.gain.exponentialRampToValueAtTime(level * 0.05, time + duration);
    envelope.gain.linearRampToValueAtTime(0, end);
    for (const [side, detune] of [[-1, -9], [1, 9]] as const) {
      const voice = this.oscillator('sawtooth', frequency, time, end);
      voice.detune.value = detune * side;
      voice.connect(filter);
    }
    this.send(filter.connect(envelope), 0, 0.2);
  }

  /** Dàn hợp xướng ngân dài, qua hai dải cộng hưởng của âm "a". */
  choir(time: number, note: number, duration: number, level: number): void {
    const frequency = toHz(note);
    const end = time + duration + 0.5;
    const envelope = this.gain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + Math.min(0.35, duration * 0.4));
    envelope.gain.setTargetAtTime(0, time + duration - 0.1, 0.12);
    const formants = [this.filter('bandpass', 760, 4), this.filter('bandpass', 1180, 5)];
    for (const formant of formants) formant.connect(envelope);
    for (const detune of [-14, -4, 6, 13]) {
      const voice = this.oscillator('sawtooth', frequency, time, end);
      voice.detune.value = detune;
      for (const formant of formants) voice.connect(formant);
    }
    this.send(envelope, 0, 1);
  }

  /** Trống nhẹ. */
  drum(time: number, level: number, frequency = 88): void {
    const voice = this.oscillator('sine', frequency * 1.8, time, time + 0.45);
    voice.frequency.setValueAtTime(frequency * 1.8, time);
    voice.frequency.exponentialRampToValueAtTime(frequency * 0.62, time + 0.16);
    this.send(voice.connect(this.decay(time, level, 0.42)), 0, 0.3);
  }

  /** Trống trận: thân trống trầm vang lâu, cộng tiếng dùi đập vào mặt da. */
  warDrum(time: number, level: number, frequency = 62): void {
    const voice = this.oscillator('sine', frequency * 2.4, time, time + 0.9);
    voice.frequency.setValueAtTime(frequency * 2.4, time);
    voice.frequency.exponentialRampToValueAtTime(frequency, time + 0.09);
    this.send(voice.connect(this.decay(time, level, 0.85)), 0, 0.45);
    this.hit(time, level * 3.2, 420, 0.8, 0.09, 0);
  }

  /** Tiếng gõ khô và ngắn. */
  tick(time: number, level: number): void {
    this.hit(time, level * 6, 2600, 3, 0.05, 0.4);
  }

  /** Chũm choẹ vang dài. */
  cymbal(time: number, level: number): void {
    const source = this.context.createBufferSource();
    source.buffer = this.bank.noise;
    source.playbackRate.value = 1.7;
    this.send(source.connect(this.filter('highpass', 3800, 0.7)).connect(this.decay(time, level * 9, 1.5)), 0.2, 0.4);
    source.start(time);
    source.stop(time + 1.2);
  }

  private hit(time: number, level: number, frequency: number, q: number, duration: number, pan: number): void {
    const source = this.context.createBufferSource();
    source.buffer = this.bank.noise;
    this.send(source.connect(this.filter('bandpass', frequency, q)).connect(this.decay(time, level, duration)), pan, 0.3);
    source.start(time);
    source.stop(time + duration + 0.01);
  }

  private send(node: AudioNode, pan: number, reverb: number): void {
    const panner = this.context.createStereoPanner();
    panner.pan.value = pan;
    node.connect(panner);
    panner.connect(this.dry);
    panner.connect(this.gain(reverb)).connect(this.wet);
  }

  private gain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    return node;
  }

  private decay(time: number, level: number, duration: number): GainNode {
    const node = this.gain(0);
    node.gain.setValueAtTime(level, time);
    node.gain.exponentialRampToValueAtTime(0.001, time + duration);
    return node;
  }

  private filter(type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  private oscillator(type: OscillatorType, frequency: number, start: number, end: number): OscillatorNode {
    const node = this.context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.start(start);
    node.stop(end);
    return node;
  }
}
