// Passa os personagens (bonecos.js, ao lado) e as imagens (imagens.js) para arquivos que o Godot lê.
// Uso: NODE_PATH=/opt/node22/lib/node_modules node play-nativo/ferramentas/exporta.cjs
// Rode de novo quando o visual mudar lá. Cada personagem vira dados/<nome>.bin (ver personagens.gd) e uma linha em elenco.json.
const { chromium } = require('playwright'), fs = require('fs'), zlib = require('zlib'), path = require('path');
const raiz = path.resolve(__dirname, '../..'), play = f => fs.readFileSync(path.join(raiz, 'site/play', f), 'utf8'), saida = path.join(__dirname, '../jogo');
const troca = (s, a, b) => { if (!s.includes(a)) throw new Error('bonecos.js mudou, não achei: ' + a); return s.replace(a, b); };
let bon = fs.readFileSync(path.join(__dirname, 'bonecos.js'), 'utf8'); // cópia do site/play com a Artilheira e o Caçador, que só existem no app nativo
bon = troca(bon, 'M = molde(id, true), S', "M = molde(id, !['orc', 'golem'].includes(id)), S"); // chefe é um só: malha completa (o dragão tem peça demais e já fica bom na simples)
bon = troca(bon, 'para: 20 }', 'para: 20, morrer: 30 }');
bon = troca(bon, "c === 'bate' || c === 'voa'", "c === 'bate' || c === 'voa' || c === 'morrer'");
bon = troca(bon, 'return { mesh, n: 0,', 'return { M, clipes, D, L, N, T, alto, s, mesh, n: 0,');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { throw e; });
  await p.setContent('<canvas></canvas>'); await p.addScriptTag({ content: play('lib/three.min.js') }); await p.addScriptTag({ content: bon + ';window.BONECOS=BONECOS' });
  const quem = { goblin: 'm', esqueleto: 'm', xama: 'm', ciclope: 'm', escudeiro: 'm', corredor: 'm', bombardeiro: 'm', elite: 'm', besteiro: 'h', maga: 'h', artilheira: 'h', cacador: 'h', lanceiro: 'h', orc: 'c', golem: 'c', dragao: 'c' };
  const nomes = { m: ['anda', 'bate', 'voa'], h: ['anda', 'bate', 'para'], c: ['anda', 'bate', 'morrer'] }, elenco = {};
  for (const id in quem) {
    const r = await p.evaluate(([id, cl]) => {
      const X = BONECOS.assa(id, cl, 1), A = X.M.g.attributes, N = X.N, nT = N * X.T, idx = X.M.g.index.array;
      const half = THREE.DataUtils && THREE.DataUtils.toHalfFloat || (v => { const f = new Float32Array([v]), x = new Uint32Array(f.buffer)[0], s = x >> 16 & 0x8000, e = (x >> 23 & 255) - 112, m = x & 0x7fffff; if (e <= 0) return e < -10 ? s : s | (((m | 0x800000) >> (1 - e)) + 0x1000 >> 13); return (s | e << 10 | m >> 13) + (m >> 12 & 1); });
      const alto = X.alto, pos = new Uint16Array(1024 * alto * 4), nor = new Uint8Array(1024 * alto * 4);
      for (let i = 0; i < nT; i++) { const z = i * 4, w = X.D[z + 3]; for (let l = 0; l < 3; l++) pos[z + l] = half(X.D[z + l]); nor[z] = w % 256; nor[z + 1] = Math.floor(w / 256) % 256; nor[z + 2] = Math.floor(w / 65536); }
      const cor = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { for (let l = 0; l < 3; l++) cor[i * 4 + l] = Math.round(A.cor.array[i * 3 + l] * 255); cor[i * 4 + 3] = Math.round(A.traco.array[i] * 255); }
      const roupa = Uint8Array.from(A.roupa.array, (v, i) => v + 2 * A.camada.array[i]); // bit 0: a loja troca a cor; o resto: camada da farda
      // malha de longe: junta vértices vizinhos da mesma cor e do mesmo osso num só, que continua usando a animação original
      const P = A.position.array, SI = A.skinIndex.array, SW = A.skinWeight.array, cel = 0.08, grupos = {}, para = new Uint32Array(N);
      for (let i = 0; i < N; i++) { const o = SW[i * 4 + 1] > 0.5 ? SI[i * 4 + 1] : SI[i * 4], k = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]].map(v => Math.round(v / cel)).join() + '|' + cor.slice(i * 4, i * 4 + 4).join() + '|' + o + '|' + roupa[i]; (grupos[k] ||= []).push(i); }
      for (const k in grupos) { const g = grupos[k], c = [0, 0, 0]; for (const i of g) for (let l = 0; l < 3; l++) c[l] += P[i * 3 + l] / g.length; let m = g[0], d = 1e9; for (const i of g) { const e = (P[i * 3] - c[0]) ** 2 + (P[i * 3 + 1] - c[1]) ** 2 + (P[i * 3 + 2] - c[2]) ** 2; if (e < d) { d = e; m = i; } } for (const i of g) para[i] = m; }
      const longe = [], ja = new Set(); for (let t = 0; t < idx.length; t += 3) { const a = para[idx[t]], c = para[idx[t + 1]], d = para[idx[t + 2]]; if (a === c || c === d || a === d) continue; const k = [a, c, d].sort().join(); if (ja.has(k)) continue; ja.add(k); longe.push(a, c, d); }
      const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
      return { info: { n: N, alto, clipes: X.clipes, perto: idx.length, longe: longe.length, vLonge: new Set(longe).size }, partes: [pos, nor, X.L, cor, roupa, Uint32Array.from(idx), Uint32Array.from(longe)].map(b64) };
    }, [id, nomes[quem[id]]]);
    const cru = Buffer.concat(r.partes.map(x => Buffer.from(x, 'base64'))), buf = zlib.gzipSync(cru, { level: 9 }); r.info.bytes = cru.length;
    fs.writeFileSync(path.join(saida, 'dados', id + '.bin.gz'), buf); elenco[id] = r.info; console.log(id, JSON.stringify(r.info), (buf.length / 1024 | 0) + ' KB');
  }
  fs.writeFileSync(path.join(saida, 'dados/elenco.json'), JSON.stringify(elenco, null, 1)); await b.close();
  const I = new Function(play('imagens.js') + ';return IMAGENS')(); for (const k in I) if (!/^(c_|n\d|horiz)/.test(k)) /* mato, nuvens e fundo antigos */ fs.writeFileSync(path.join(saida, 'img', k + '.webp'), Buffer.from(I[k].src.split(',')[1], 'base64'));
})();
