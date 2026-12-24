/**
 * @file Tính bản nhạc theo từng đoạn ngắn, trộn, chỉnh độ to rồi nén thành AAC.
 * Chạy trong trình duyệt, do scripts/render-music.mjs gọi. Nốt lấy từ tracks.ts, nhạc cụ từ synth.ts, độ dài từ src/data/music.ts.
 */
import { MUSIC, MUSIC_OVERLAP, type MusicId } from '../../src/data/music';
import { createRandom, MusicSynth, SoundBank } from './synth';
import { MUSIC_TRACKS, type Orchestra } from './tracks';

const SAMPLE_RATE = 44100;
/** Phần vang sau nốt cuối, được cộng ngược vào đầu bản để lặp liền mạch. */
const TAIL_SECONDS = 3;
/** Bản nhạc được tính từng đoạn ngắn, vì hàng nghìn nốt trong một lần tính làm trình duyệt hết bộ nhớ. */
const SLICE_SECONDS = 2;
/** Nốt dài nhất cộng thời gian tắt hẳn. */
const NOTE_SECONDS = 5;
const REVERB_GAIN = 0.32;
/** Mọi bản được chỉnh về cùng độ to trung bình này, nhưng không vượt đỉnh. */
const TARGET_LEVEL = 0.15;
const PEAK_LIMIT = 0.95;
const BIT_RATE = 128000;
const FRAME = 1024;

type PlayNote = (synth: MusicSynth, offset: number) => void;

/** Ghi lại các nốt thay vì chơi ngay, để chia chúng theo đoạn. */
function collectNotes(id: MusicId): PlayNote[][] {
  const { bpm, compose } = MUSIC_TRACKS[id];
  const beat = 60 / bpm;
  const random = createRandom(11);
  const slices: PlayNote[][] = [];
  const recorder = new Proxy({} as Orchestra, {
    get: (_, name) =>
      name === 'random'
        ? random
        : (time: number, ...rest: number[]) => {
            const index = Math.floor(time / SLICE_SECONDS);
            const play: PlayNote = (synth, offset) => {
              (synth[name as keyof MusicSynth] as (...args: number[]) => void).call(synth, time - offset, ...rest);
            };
            (slices[index] ??= []).push(play);
          },
  });
  compose(recorder, (bar, q = 0) => (bar * 4 + q) * beat, beat);
  return slices;
}

/** Bốn kênh: hai kênh tiếng gốc rồi hai kênh đưa vào độ vang. */
async function renderSlice(notes: readonly PlayNote[], offset: number, bank: SoundBank): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(4, (SLICE_SECONDS + NOTE_SECONDS) * SAMPLE_RATE, SAMPLE_RATE);
  const merger = context.createChannelMerger(4);
  merger.connect(context.destination);
  const [dry, wet] = [0, 2].map((first) => {
    const bus = new GainNode(context, { channelCount: 2, channelCountMode: 'explicit' });
    const splitter = context.createChannelSplitter(2);
    bus.connect(splitter);
    splitter.connect(merger, 0, first);
    splitter.connect(merger, 1, first + 1);
    return bus;
  });
  const synth = new MusicSynth(context, bank, dry, wet);
  for (const play of notes) play(synth, offset);
  return context.startRendering();
}

/** Trọn một vòng lặp, hai kênh. */
async function renderLoop(id: MusicId): Promise<Float32Array<ArrayBuffer>[]> {
  const { bpm, bars } = MUSIC_TRACKS[id];
  const seconds = (bars * 4 * 60) / bpm;
  if (Math.abs(seconds - MUSIC[id].seconds) > 1e-6) throw new Error(`MUSIC.${id}.seconds should be ${seconds}`);
  const length = Math.round(seconds * SAMPLE_RATE);
  const total = length + TAIL_SECONDS * SAMPLE_RATE;
  const bank = new SoundBank(SAMPLE_RATE);
  const buses = [0, 1].map(() => new AudioBuffer({ numberOfChannels: 2, length: total, sampleRate: SAMPLE_RATE }));
  for (const [index, notes] of collectNotes(id).entries()) {
    if (!notes) continue;
    const start = index * SLICE_SECONDS;
    const slice = await renderSlice(notes, start, bank);
    for (let channel = 0; channel < 4; channel++) {
      const from = slice.getChannelData(channel);
      const to = buses[channel >> 1].getChannelData(channel & 1);
      const first = start * SAMPLE_RATE;
      for (let i = 0; i < from.length && first + i < total; i++) to[first + i] += from[i];
    }
  }

  const context = new OfflineAudioContext(2, total, SAMPLE_RATE);
  const mix = context.createDynamicsCompressor();
  mix.connect(context.destination);
  const [dry, wet] = buses.map((buffer) => new AudioBufferSourceNode(context, { buffer }));
  dry.connect(mix);
  wet.connect(new ConvolverNode(context, { buffer: bank.noise })).connect(new GainNode(context, { gain: REVERB_GAIN })).connect(mix);
  dry.start();
  wet.start();
  const rendered = await context.startRendering();

  const loop = [0, 1].map((channel) => {
    const from = rendered.getChannelData(channel);
    const to = from.slice(0, length);
    for (let i = length; i < total; i++) to[i - length] += from[i];
    return to;
  });
  let peak = 0;
  let energy = 0;
  for (const samples of loop) {
    for (const sample of samples) {
      peak = Math.max(peak, Math.abs(sample));
      energy += sample * sample;
    }
  }
  const scale = Math.min(PEAK_LIMIT / peak, TARGET_LEVEL / Math.sqrt(energy / (length * 2)));
  return loop.map((samples) => samples.map((sample) => sample * scale));
}

/** Nén thành AAC với khung ADTS, là file phát được ngay mà không cần đóng gói thêm. */
async function encode(loop: readonly Float32Array<ArrayBuffer>[]): Promise<Blob> {
  const chunks: ArrayBuffer[] = [];
  let failure: DOMException | null = null;
  const encoder = new AudioEncoder({
    output: (chunk) => {
      const bytes = new ArrayBuffer(chunk.byteLength);
      chunk.copyTo(bytes);
      chunks.push(bytes);
    },
    error: (error) => (failure = error),
  });
  encoder.configure({ codec: 'mp4a.40.2', sampleRate: SAMPLE_RATE, numberOfChannels: 2, bitrate: BIT_RATE, aac: { format: 'adts' } } as AudioEncoderConfig);
  const { length } = loop[0];
  const total = length + Math.ceil(MUSIC_OVERLAP * SAMPLE_RATE);
  for (let start = 0; start < total; start += FRAME) {
    const data = new Float32Array(FRAME * 2);
    for (let i = 0; i < FRAME * 2; i++) data[i] = loop[i < FRAME ? 0 : 1][(start + (i % FRAME)) % length];
    encoder.encode(new AudioData({
      format: 'f32-planar', sampleRate: SAMPLE_RATE, numberOfFrames: FRAME, numberOfChannels: 2,
      timestamp: Math.round((start / SAMPLE_RATE) * 1e6), data,
    }));
  }
  await encoder.flush();
  if (failure) throw failure;
  return new Blob(chunks);
}

/** Được `scripts/render-music.mjs` gọi trong trình duyệt. Trả về file AAC dạng data URL. */
export async function renderMusic(id: MusicId): Promise<string> {
  const file = await encode(await renderLoop(id));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
