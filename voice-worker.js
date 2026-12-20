// voice-worker.js — 集中ガード v46：キャラの声（chibi-tts）を作る裏方（モジュールの Web Worker）
// ・読みはこちらで決める（カナ＋アクセントの ' と区切りの / _）。chibi-yomi は使わない（読み込みもしない）
// ・声のモデルは Hugging Face の決まった版（vendor/chibi-runtime/js/catalog.mjs の revision）から取り、大きさと SHA-256 を確かめる。
//   取ったものはブラウザの Cache Storage（chibi-runtime）に入れ、次からはそこから読む。消えていたら取り直す
// ・端末に取り込んだ声のファイル（.gguf）があれば、そちらを使う（主人公専用の声に替えるとき）
// ・文字はどこにも送らない（読みを作るのも声を作るのもこの端末の中）
import { runtime, layer1 } from './vendor/chibi-runtime/js/tts.mjs';
import { fetchModel } from './vendor/chibi-runtime/js/fetch.mjs';
import { place } from './vendor/chibi-runtime/js/load.mjs';
import { reader as symbolReader } from './vendor/chibi-runtime/js/frontend.js';

const S = { synth: null, frontend: null, voices: [], sampleRate: 24000, maxTokens: 0, pitchValues: 4, source: '' };

async function init(msg) {
  const tts = await runtime();
  let bytes;
  if (msg.voiceFile) {
    bytes = new Uint8Array(msg.voiceFile);
    S.source = 'local';
  } else {
    bytes = await fetchModel('chibi-tts:int4', { progress: (f) => postMessage({ type: 'progress', f: f }) });
    S.source = 'hub';
  }
  place(tts, bytes);
  S.synth = tts.Synthesizer.from_reserved();
  S.voices = S.synth.voices();
  S.sampleRate = S.synth.sample_rate();
  S.maxTokens = S.synth.max_tokens();
  S.pitchValues = S.synth.pitch_values();
  S.frontend = symbolReader(S.synth.symbols());
  return { voices: S.voices, sampleRate: S.sampleRate, source: S.source };
}

// 1つの読み（区切り _ で長すぎるときは分ける）→ 音とトークンごとの長さ
function say(msg) {
  const parts = [];
  const tryOne = (reading) => {
    const L = layer1(reading, { sentence: msg.sentence || '' });
    const r = S.frontend.fromLayer1(L.symbols, L.pitch, S.pitchValues);
    if (!r) throw new Error('読めない記号があります');
    if (r.ids.length > S.maxTokens - 12) return false;
    parts.push(r);
    return true;
  };
  if (!tryOne(msg.reading)) {
    // 長いときは _ ごとに分けて作り、あとでつなぐ
    parts.length = 0;
    msg.reading.split('_').filter(Boolean).forEach((seg) => { if (!tryOne(seg)) throw new Error('文が長すぎます'); });
  }
  const vi = typeof msg.voice === 'number' ? msg.voice : Math.max(0, S.voices.indexOf(msg.voice));
  const chunks = [], tokens = [];
  for (const r of parts) {
    const a = S.synth.synthesize(Uint32Array.from(r.ids), Uint32Array.from(r.stress), vi,
      msg.speed || 1, msg.pitchShift || 0, msg.pitchRange == null ? 1 : msg.pitchRange, 0, new Float32Array(0), new Float32Array(0));
    const dur = S.synth.durations();
    const syms = r.symbols || [];
    // durations はトークン（ids）ごとのフレーム数（1フレーム 256 サンプル）。symbols[i] が ids[i] の記号
    for (let i = 0; i < r.ids.length; i++) tokens.push({ s: syms[i] || '', f: dur[i] || 0 });
    chunks.push(a);
  }
  const n = chunks.reduce((s, c) => s + c.length, 0);
  const audio = new Float32Array(n);
  let o = 0;
  for (const c of chunks) { audio.set(c, o); o += c.length; }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(audio[i]));
  if (peak > 0.99) for (let i = 0; i < n; i++) audio[i] *= 0.99 / peak;
  return { audio: audio, sampleRate: S.sampleRate, tokens: tokens, hop: 256 };
}

self.onmessage = async (e) => {
  const m = e.data || {};
  try {
    if (m.type === 'init') {
      const r = await init(m);
      postMessage(Object.assign({ type: 'ready' }, r));
    } else if (m.type === 'say') {
      if (!S.synth) throw new Error('まだ声の準備ができていません');
      const t0 = performance.now();
      const r = say(m);
      postMessage({ type: 'audio', id: m.id, audio: r.audio, sampleRate: r.sampleRate, tokens: r.tokens, hop: r.hop, ms: performance.now() - t0 }, [r.audio.buffer]);
    }
  } catch (err) {
    postMessage({ type: 'error', id: m.id, stage: m.type, message: String(err && err.message || err) });
  }
};
