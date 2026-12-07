let ctx = null;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}
function tone(freq, type, vol, start, dur) {
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.frequency.value = freq; o.type = type;
    const t = c.currentTime + start;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur);
  } catch {}
}

// ===== ゲーム音 =====
export function playFlash() { tone(660, 'sine', 0.05, 0, 0.08); }
export function playCorrect() {
  [[523,'sine',0.3,0,0.25],[659,'sine',0.3,0.15,0.25],[784,'sine',0.3,0.3,0.35]]
    .forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}
export function playWrong() { tone(180, 'sawtooth', 0.2, 0, 0.4); }
export function playLevelUp() {
  [[523,'sine',0.3,0,0.2],[659,'sine',0.3,0.15,0.2],[784,'sine',0.3,0.3,0.2],[1047,'sine',0.4,0.45,0.5]]
    .forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}
export function playPerfect() {
  // 全問正解ファンファーレ（豪華版）
  [[523,'sine',0.35,0,0.15],[659,'sine',0.35,0.1,0.15],[784,'sine',0.35,0.2,0.15],
   [1047,'sine',0.4,0.3,0.2],[1319,'sine',0.4,0.45,0.2],[1568,'sine',0.5,0.6,0.5],
   [2093,'triangle',0.3,0.75,0.8]]
    .forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}
export function playCombo() { tone(880, 'sine', 0.15, 0, 0.15); }
export function playCountdown() { tone(440, 'sine', 0.1, 0, 0.1); }
export function playGo() { tone(880, 'triangle', 0.3, 0, 0.2); }
export function playCoinGet() {
  // コイン獲得（ビッグボーナス時）
  [[1047,'sine',0.3,0,0.1],[1319,'sine',0.3,0.08,0.1],[1568,'sine',0.3,0.16,0.1],[2093,'sine',0.4,0.24,0.3]]
    .forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}

// ===== ガチャ音 =====
export function playGachaTick() {
  tone(400 + Math.random() * 300, 'square', 0.04, 0, 0.05);
}
export function playGachaSlowTick() {
  tone(350 + Math.random() * 150, 'triangle', 0.07, 0, 0.12);
}
export function playGachaReveal(rarity) {
  const fanfares = {
    common: [[440,'sine',0.2,0,0.2],[550,'sine',0.2,0.15,0.3]],
    rare: [[523,'sine',0.3,0,0.15],[659,'sine',0.3,0.12,0.15],[880,'sine',0.3,0.25,0.4]],
    superRare: [
      [659,'sine',0.35,0,0.15],[784,'sine',0.35,0.12,0.15],[988,'sine',0.35,0.24,0.15],
      [1175,'sine',0.4,0.36,0.5],[1568,'triangle',0.3,0.5,0.4],
    ],
    ultra: [
      [523,'sine',0.3,0,0.1],[659,'sine',0.3,0.08,0.1],[784,'sine',0.3,0.16,0.1],
      [1047,'sine',0.4,0.24,0.15],[1319,'sine',0.4,0.35,0.15],[1568,'sine',0.5,0.46,0.2],
      [2093,'triangle',0.4,0.6,0.6],[1047,'sawtooth',0.15,0.7,0.5],
    ],
    legend: [
      [261,'sawtooth',0.2,0,0.3],[523,'sine',0.4,0.1,0.2],[659,'sine',0.4,0.2,0.2],
      [784,'sine',0.4,0.3,0.2],[1047,'sine',0.5,0.4,0.2],[1319,'sine',0.5,0.5,0.25],
      [1568,'sine',0.5,0.6,0.25],[2093,'sine',0.6,0.72,0.3],[2637,'triangle',0.5,0.88,0.6],
      [1047,'triangle',0.2,0.9,0.8],[523,'sawtooth',0.1,1.0,0.6],
    ],
  };
  (fanfares[rarity] ?? fanfares.common).forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}
export function playGachaFlash() {
  tone(1200, 'sine', 0.25, 0, 0.06);
  tone(1600, 'sine', 0.2, 0.04, 0.06);
}

// 開封の各場面で鳴らす短い音。音量は波形ごとの最大値。
const capsuleChords = {
  classic:  [523, 659, 784],
  aurora:   [523, 698, 880, 1047],
  legend:   [392, 494, 587, 784, 988],
  ultimate: [392, 523, 659, 784, 1047, 1319],
};

export function playCapsuleCue(phase, tier = 'classic') {
  const voices = new Set();
  let bus;
  let stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    bus?.disconnect();
    for (const voice of voices) voice.stop();
  }

  try {
    const context = getCtx();
    if (context.state === 'closed') return stop;
    if (context.state === 'suspended') context.resume().catch(stop);
    bus = context.createGain();
    bus.connect(context.destination);
    const now = context.currentTime;

    function note(freq, start, duration, type, volume, endFreq = freq) {
      const time = now + start;
      const osc = context.createOscillator();
      const envelope = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(volume, time + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      osc.connect(envelope).connect(bus);
      voices.add(osc);
      osc.onended = () => {
        osc.disconnect();
        envelope.disconnect();
        voices.delete(osc);
        if (!voices.size) bus.disconnect();
      };
      osc.start(time);
      osc.stop(time + duration);
    }

    const chord = capsuleChords[tier] ?? capsuleChords.classic;
    switch (phase) {
      case 'turning':
        [0, 0.17, 0.32, 0.45, 0.56, 0.65, 0.72].forEach((time, index) => {
          note(410 + index * 15, time, 0.032, 'triangle', 0.1, 140);
        });
        break;
      case 'arrival':
        note(810, 0.03, 0.27, 'sine', 0.085, 320);
        note(252, 0.37, 0.16, 'triangle', 0.16, 120);
        break;
      case 'charge':
        chord.forEach((freq, index) => {
          note(freq, index * (0.72 / (chord.length - 1)), 0.25, 'sine', 0.1);
        });
        break;
      case 'burst':
        // 合わせ目が割れる瞬間に音を合わせ、高音を順に重ねる。
        chord.forEach((freq, index) => {
          note(freq, 0.30 + index * 0.075, 0.38, 'triangle', 0.12);
        });
        note(chord[0] / 2, 0.30, 0.59, 'sine', 0.14);
        if (tier === 'ultimate') note(1568, 0.76, 0.29, 'sine', 0.085);
        break;
      default:
        stop();
    }
  } catch {
    stop();
  }
  return stop;
}

// ===== バトル音 =====
export function playBattleAttack() {
  // 剣の振り音（ノイズ風）
  tone(200, 'sawtooth', 0.15, 0, 0.08);
  tone(300, 'sawtooth', 0.1, 0.03, 0.1);
}
export function playBattleHit() {
  // 打撃音
  tone(100, 'square', 0.3, 0, 0.05);
  tone(150, 'sawtooth', 0.2, 0.02, 0.1);
}
export function playBattleCritical() {
  // クリティカル（高音インパクト）
  tone(1200, 'sine', 0.3, 0, 0.05);
  tone(880, 'square', 0.25, 0.04, 0.1);
  tone(440, 'sawtooth', 0.2, 0.08, 0.15);
}
export function playBattleWin() {
  [[523,'sine',0.35,0,0.2],[659,'sine',0.35,0.15,0.2],[784,'sine',0.35,0.3,0.2],
   [1047,'sine',0.4,0.45,0.3],[1319,'sine',0.4,0.65,0.3],[1047,'triangle',0.3,0.85,0.5]]
    .forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}
export function playBattleLose() {
  [[392,'sine',0.25,0,0.4],[330,'sine',0.25,0.3,0.4],[261,'sine',0.3,0.6,0.6]]
    .forEach(([f,t,v,s,d]) => tone(f,t,v,s,d));
}
export function playBattleStart() {
  tone(440, 'triangle', 0.2, 0, 0.1);
  tone(660, 'triangle', 0.25, 0.1, 0.15);
  tone(880, 'triangle', 0.3, 0.22, 0.25);
}

// ===== スクイーズガチャ音 =====
export function playSqueezeSquish() { tone(150 + Math.random() * 60, 'sine', 0.12, 0, 0.09); }
export function playSqueezeBounce() { tone(320, 'sine', 0.12, 0, 0.08); tone(430, 'sine', 0.1, 0.06, 0.1); }
export function playSqueezePop() {
  tone(200, 'square', 0.2, 0, 0.05);
  tone(600, 'triangle', 0.25, 0.03, 0.12);
  tone(900, 'sine', 0.2, 0.08, 0.18);
}
export function playSqueezeRare() {
  [660, 880, 1100, 1320].forEach((f, i) => tone(f, 'sine', 0.18, i * 0.09, 0.22));
}
