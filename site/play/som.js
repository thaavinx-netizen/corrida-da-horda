// Play Hordex: sons, música e vibração. Tudo é gerado na hora pelo Web Audio, sem arquivos.
const SOM = (() => {
  let ac = null, sai = null, mus = null, ruidoB = null, prox = 0, passo = 0, ligada = false; const ult = {};
  function liga() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch (e) { return; } const cp = ac.createDynamicsCompressor(); cp.connect(ac.destination); sai = ac.createGain(); sai.gain.value = 0.5; sai.connect(cp); mus = ac.createGain(); mus.gain.value = 0.16; mus.connect(cp);
    ruidoB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruidoB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // nota: frequência inicial e final, duração, volume, forma da onda, atraso
  function nota(f0, f1, dur, vol, forma = 'square', at = 0, para = sai) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = forma; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(para); o.start(t); o.stop(t + dur + 0.02); }
  function ruido(f, dur, vol, at = 0, tipo = 'lowpass', para = sai) { const t = ac.currentTime + at, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoB; q.type = tipo; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(q).connect(g).connect(para); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); }
  const sobe = (L, passo, vol, forma) => L.forEach((f, i) => nota(f, f, passo * 1.8, vol, forma, i * passo));
  // [intervalo mínimo em ms, som]
  const S = {
    tiro_besteiro: [95, () => ruido(3200, 0.04, 0.05, 0, 'highpass')], tiro_maga: [110, () => nota(rnd(620, 760), 1150, 0.09, 0.035, 'sine')], tiro_cavaleiro: [110, () => ruido(1500, 0.08, 0.07, 0, 'bandpass')], tiro_barbaro: [110, () => ruido(850, 0.1, 0.09, 0, 'bandpass')], abate: [55, () => nota(rnd(260, 420), 90, 0.07, 0.07, 'triangle')], elite: [80, () => { nota(220, 50, 0.3, 0.3, 'sawtooth'); ruido(900, 0.25, 0.3); }],
    portao: [60, () => sobe([660, 990], 0.05, 0.14, 'triangle')], ruim: [100, () => nota(240, 90, 0.35, 0.25, 'sawtooth')], ai: [120, () => nota(180, 70, 0.14, 0.2, 'square')], quebra: [80, () => { ruido(700, 0.4, 0.6); nota(120, 40, 0.3, 0.4, 'triangle'); }],
    explode: [90, () => { ruido(420, 0.35, 0.45); nota(95, 32, 0.3, 0.4, 'sine'); }], raio: [100, () => ruido(5000, 0.18, 0.25, 0, 'bandpass')], magia: [100, () => nota(420, 1100, 0.2, 0.12, 'sine')], premio: [100, () => sobe([523, 659, 784, 1047], 0.07, 0.18, 'triangle')], poder: [100, () => sobe([440, 659, 880], 0.06, 0.16, 'triangle')],
    nivel: [300, () => sobe([392, 523, 659], 0.07, 0.15, 'square')], combo: [300, () => sobe([523, 784, 1047, 1568], 0.08, 0.2, 'triangle')], onda: [300, () => sobe([330, 440, 554], 0.09, 0.14, 'triangle')], alerta: [200, () => { nota(880, 880, 0.12, 0.2); nota(880, 880, 0.12, 0.2, 'square', 0.2); }],
    chefe: [500, () => { nota(70, 45, 1, 0.5, 'sawtooth'); ruido(250, 0.9, 0.5); }], chefeMorre: [500, () => { ruido(500, 1.2, 0.8); nota(160, 28, 1.2, 0.6, 'sawtooth'); sobe([523, 659, 784, 1047], 0.12, 0.2, 'triangle'); }], hab: [300, () => { nota(180, 900, 0.35, 0.25, 'sawtooth'); ruido(1500, 0.4, 0.3, 0.1); }],
    vitoria: [500, () => sobe([523, 523, 659, 784, 659, 784, 1047], 0.13, 0.22, 'triangle')], derrota: [500, () => sobe([392, 330, 262, 196], 0.2, 0.2, 'triangle')], botao: [40, () => nota(520, 700, 0.05, 0.1, 'triangle')],
  };
  // música em lá menor: baixo, batida e arpejo. O perigo acelera e acrescenta camadas.
  const BAIXO = [110, 110, 87.31, 98], ACORDE = [[220, 261.6, 329.6], [220, 261.6, 392], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  function musica() {
    if (!ac || !ligada || ac.state !== 'running') return; if (prox < ac.currentTime) prox = ac.currentTime + 0.05;
    while (prox < ac.currentTime + 0.25) {
      const at = prox - ac.currentTime, p = typeof perigo === 'number' ? perigo : 0, b = Math.floor(passo / 16) % 4, s = passo % 16;
      if (s % 4 === 0 || (p > 0.5 && s % 4 === 2)) nota(BAIXO[b], BAIXO[b] * 0.98, 0.2, 0.5, 'triangle', at, mus); if (s % 8 === 0 || (p > 0.7 && s % 4 === 0)) nota(120, 40, 0.14, 0.9, 'sine', at, mus); if (s % 8 === 4) ruido(1800, 0.1, 0.4, at, 'highpass', mus); if (p > 0.35 && s % 2) ruido(7000, 0.03, 0.2, at, 'highpass', mus);
      const A = ACORDE[b]; if (s % 2 === 0) nota(A[(s / 2) % 3] * (s > 8 ? 2 : 1), A[(s / 2) % 3] * (s > 8 ? 2 : 1), 0.12, 0.22 + p * 0.12, 'square', at, mus); passo++; prox += 60 / (104 + 62 * p) / 4;
    }
  }
  setInterval(musica, 80);
  return { liga, musica(q) { ligada = q && salvo.aj.musica; }, toca(k) { if (mudo || !ac || !salvo.aj.som || ac.state !== 'running') return; const s = S[k], a = performance.now(); if (!s || a - (ult[k] || 0) < s[0]) return; ult[k] = a; s[1](); }, dorme(q) { if (ac) (q ? ac.suspend() : ac.resume()).catch(() => {}); }, estado: () => ac && ac.state, nomes: () => Object.keys(S) };
})();
const vibra = p => { if (!mudo && salvo.aj.vibra && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
