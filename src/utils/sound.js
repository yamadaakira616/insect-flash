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
        // Two turns of the ratchet, then a widely spaced pair of settling clicks.
        [0.05, 0.27, 0.44, 0.57, 0.68, 1.02, 1.21, 1.36, 1.48, 1.59, 1.83, 2.12].forEach((time, index) => {
          note(index % 2 ? 470 : 380, time, 0.048, 'triangle', 0.085, 155);
        });
        note(165, 0.07, 0.36, 'sine', 0.075, 205);
        note(196, 1.03, 0.49, 'sine', 0.065, 245);
        break;
      case 'dispense':
        note(294, 0.08, 0.18, 'triangle', 0.075, 165);
        note(493, 0.4, 0.13, 'sine', 0.065);
        note(830, 0.84, 0.23, 'sine', 0.085, 310);
        note(220, 1.08, 0.14, 'triangle', 0.11, 125);
        note(330, 1.27, 0.09, 'triangle', 0.055, 215);
        break;
      case 'arrival':
        note(chord[0] / 2, 0.38, 0.2, 'triangle', 0.1, 120);
        note(chord[0], 0.54, 0.42, 'sine', 0.09);
        note(chord[0] * 1.5, 0.82, 0.42, 'sine', 0.05);
        break;
      case 'charge':
        // Each additional jewel adds one musical beat to the rising phrase.
        chord.forEach((freq, index) => {
          const beat = 0.16 + index * 0.56;
          note(freq, beat, 0.47, 'sine', 0.095);
          note(freq / 2, beat + 0.23, 0.22, 'triangle', 0.05);
        });
        break;
      case 'unlock':
        // The pins catch in order. Leave the last breath silent before the lid opens.
        [0.18, 0.68, 1.16].forEach((time, index) => {
          note(620, time, 0.046, 'triangle', 0.075, 225);
          note(chord[index], time + 0.024, 0.29, 'sine', 0.08);
        });
        note(235, 1.32, 0.22, 'sine', 0.05, 390);
        break;
      case 'burst':
        note(740, 0.015, 0.07, 'triangle', 0.085, 340);
        note(chord[0] / 2, 0.26, 0.68, 'sine', 0.12);
        chord.forEach((freq, index) => {
          note(freq, 0.27 + index * 0.095, 0.46, 'triangle', 0.105);
        });
        note(chord[0] * 2, 1.03, 0.64, 'sine', 0.085);
        if (tier === 'ultimate') note(1568, 1.24, 0.48, 'sine', 0.06);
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
