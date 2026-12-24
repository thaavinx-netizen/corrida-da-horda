// Passa do jogo atual (site/play) para o Godot o que é só dado: poderes, visuais, conquistas, missões, ícones, objetos do cenário e sons.
// Uso: NODE_PATH=/opt/node22/lib/node_modules node play-nativo/ferramentas/exporta_dados.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const raiz = path.resolve(__dirname, '../../site/play'), saida = path.join(__dirname, '../jogo');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => { throw e; }); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (/^(data|blob):$/.test(u.protocol)) return r.continue(); const f = path.join(raiz, u.pathname === '/' ? 'index.html' : u.pathname); if (u.host !== 'x.test' || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); let c = fs.readFileSync(f);
    if (f.endsWith('som.js')) c = c.toString().replace('return { liga,', 'return { para(x, r) { ac = x; ruidoB = r; sai = mus = x.destination; }, S, passoMusica(p, s) { const b = Math.floor(s / 16) % 4; prox = 0; return [BAIXO, ACORDE, b]; }, nota, ruido, BAIXO, ACORDE, liga,'); // abre o que precisamos para gravar
    r.fulfill({ body: c, contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); });
  await p.goto('https://x.test/'); await p.waitForFunction(() => document.getElementById('carrega').hidden, null, { timeout: 60000, polling: 100 });
  const dados = await p.evaluate(() => {
    const P = {}; for (const k in PODERES) { const x = PODERES[k]; P[k] = { g: x.g, t: x.t, d: x.d, v: x.v, ja: !!x.ja, pede: x.pede || '', ic: x.i || k, teto: teto(k), txt: Array.from({ length: teto(k) }, (_, i) => x.f(val(k, i + 1))) }; }
    const C = {}; for (const k in CONQ) { const { t, d, m, g, x } = CONQ[k]; C[k] = { t, d, m, g: g || 0, x: x || '' }; }
    const V = {}; for (const k in VISUAIS) { const x = VISUAIS[k]; V[k] = { tipo: x.tipo, t: x.t, c: x.c, cor: x.cor || [], p: x.p || 0, q: x.q || '' }; }
    return { poderes: P, combos: COMBOS, visuais: V, conquistas: C, missoes: MISSOES, icones: ICONES, cores: CORES };
  });
  fs.writeFileSync(path.join(saida, 'dados/jogo.json'), JSON.stringify(dados, null, 1));
  // objetos do cenário: posição, normal, normal lisa, cor e traço
  const obj = await p.evaluate(() => {
    const o = {}, poe = (k, g) => { const A = g.attributes, a = n => Array.from(A[n].array, v => +v.toFixed(4)); o[k] = { pos: a('position'), nor: a('normal'), liso: a('liso'), cor: a('cor'), traco: a('traco'), idx: Array.from(g.index.array) }; };
    for (const k in moldes) poe(k, moldes[k].children[0].geometry); poe('canhao', canhoes[0].children[0].geometry); poe('barril', barrilG); return o;
  });
  fs.writeFileSync(path.join(saida, 'dados/objetos.json.gz'), zlib.gzipSync(JSON.stringify(obj), { level: 9 }));
  for (const k in obj) console.log(k, obj[k].pos.length / 3, 'vértices');
  // tiros de cada herói, em cinza
  const tiros = await p.evaluate(() => { const r = { maga: TIROS.maga.image.toDataURL('image/png'), besteiro: TIROS.besteiro.image.toDataURL('image/png') };
    const faz = (k, w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#222'; f(g); r[k] = c.toDataURL('image/png'); };
    faz('artilheira', 96, 64, g => { const q = g.createRadialGradient(52, 22, 2, 58, 32, 30); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#ddd'); q.addColorStop(1, '#7a7a7a'); g.fillStyle = q; g.beginPath(); g.arc(60, 32, 26, 0, 7); g.fill(); g.stroke(); });
    faz('cacador', 96, 96, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(12, 16); g.quadraticCurveTo(10, 4, 24, 8); g.quadraticCurveTo(86, 22, 88, 48); g.quadraticCurveTo(86, 74, 24, 88); g.quadraticCurveTo(10, 92, 12, 80); g.quadraticCurveTo(50, 62, 54, 48); g.quadraticCurveTo(50, 34, 12, 16); g.closePath(); g.fill(); g.stroke(); });
    return r; });
  for (const k in tiros) fs.writeFileSync(path.join(saida, `img/tiro_${k}.png`), Buffer.from(tiros[k].split(',')[1], 'base64'));
  fs.copyFileSync(path.join(raiz, 'fundo.webp'), path.join(saida, 'img/fundo.webp'));
  // sons: os mesmos osciladores, gravados. Os que sorteiam ganham variações.
  const T = 32000, wav = a => { const n = a.length, h = Buffer.alloc(44 + n * 2); h.write('RIFF', 0); h.writeUInt32LE(36 + n * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(T, 24); h.writeUInt32LE(T * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n * 2, 40); a.forEach((v, i) => h.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2)); return h; };
  fs.mkdirSync(path.join(saida, 'sons'), { recursive: true }); const espera = {};
  const grava = (k, a, corta) => { let n = a.length; if (corta) while (n > 400 && Math.abs(a[n - 1]) < 0.0008) n--; let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); const g = m > 0.98 ? 0.98 / m : 1; fs.writeFileSync(path.join(saida, 'sons', k + '.wav'), wav(a.slice(0, n).map(v => v * g))); return [n / T, m]; };
  const faz = (k, dur, musica) => p.evaluate(async ([k, dur, T, musica]) => {
    const x = new OfflineAudioContext(1, Math.ceil(dur * T), T), r = x.createBuffer(1, T, T), d = r.getChannelData(0); for (let i = 0; i < T; i++) d[i] = Math.random() * 2 - 1; SOM.para(x, r);
    if (!musica) SOM.S[k][1](); else { const { nota, ruido, BAIXO, ACORDE } = SOM, q = musica.p, passo = 60 / musica.bpm / 4; for (let i = 0; i < 64; i++) { const at = i * passo, B = Math.floor(i / 16) % 4, s = i % 16, A = ACORDE[B];
      if (s % 4 === 0 || (q > 0.5 && s % 4 === 2)) nota(BAIXO[B], BAIXO[B] * 0.98, 0.2, 0.5, 'triangle', at); if (s % 8 === 0 || (q > 0.7 && s % 4 === 0)) nota(120, 40, 0.14, 0.9, 'sine', at); if (s % 8 === 4) ruido(1800, 0.1, 0.4, at, 'highpass'); if (q > 0.35 && s % 2) ruido(7000, 0.03, 0.2, at, 'highpass');
      if (s % 2 === 0) nota(A[(s / 2) % 3] * (s > 8 ? 2 : 1), A[(s / 2) % 3] * (s > 8 ? 2 : 1), 0.12, 0.22 + q * 0.12, 'square', at); } }
    return Array.from((await x.startRendering()).getChannelData(0));
  }, [k, dur, T, musica]);
  for (const k of await p.evaluate(() => Object.keys(SOM.S))) { espera[k] = await p.evaluate(k => SOM.S[k][0], k); const varia = { abate: 4, tiro_maga: 3, tiro_besteiro: 2, tiro_cavaleiro: 2, tiro_barbaro: 2, quebra: 2, explode: 2 }[k] || 1; for (let i = 0; i < varia; i++) grava(varia > 1 ? k + '_' + i : k, await faz(k, 2.4), true); }
  const mus = [[0, 104], [0.5, 135], [1, 166]]; for (const [i, [q, bpm]] of mus.entries()) console.log('musica', i, grava('musica_' + i, (await faz('', 64 * 15 / bpm, { p: q, bpm })).map(v => v * 0.4), false));
  fs.writeFileSync(path.join(saida, 'dados/sons.json'), JSON.stringify(espera)); await b.close();
})();
