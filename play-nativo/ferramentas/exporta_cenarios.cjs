// Passa os cenários (cenarios.js, ao lado) para arquivos que o Godot lê: dados/cen_<nome>.bin.gz, uma linha em cenarios.json e as imagens da pista e do fundo.
// Uso: NODE_PATH=/opt/node22/lib/node_modules node play-nativo/ferramentas/exporta_cenarios.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const raiz = path.resolve(__dirname, '../..'), saida = path.join(__dirname, '../jogo'), le = f => fs.readFileSync(path.join(raiz, f), 'utf8');
// une vértices iguais: menos conta para a placa de vídeo do celular
const junta = m => { const r = { pos: [], nor: [], liso: [], cor: [], traco: [], idx: [] }, ja = {}; for (const i of m.idx) { const v = ['pos', 'nor', 'liso', 'cor'].map(a => m[a].slice(i * 3, i * 3 + 3)), k = v.map(a => a.map(x => Math.round(x * 500)).join()).join('|') + '|' + m.traco[i]; if (!(k in ja)) { ja[k] = r.traco.length; ['pos', 'nor', 'liso', 'cor'].forEach((a, q) => r[a].push(...v[q])); r.traco.push(m.traco[i]); } r.idx.push(ja[k]); } return r; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { throw e; }); await p.setContent('<canvas></canvas>');
  await p.addScriptTag({ content: le('site/play/lib/three.min.js') }); await p.addScriptTag({ content: le('play-nativo/ferramentas/bonecos.js') + le('play-nativo/ferramentas/cenarios.js') + ';window.CENARIOS_3D = CENARIOS_3D' });
  const todos = {};
  for (const k of ['campo', 'neve', 'deserto', 'vulcao']) {
    const r = await p.evaluate(k => CENARIOS_3D(k), k), partes = [], pecas = []; let desenhados = 0;
    for (const { nome, malha, onde } of r.pecas) {
      const m = junta(malha);
      const n = m.traco.length, F = a => Buffer.from(Float32Array.from(a).buffer), troca = []; for (let i = 0; i < m.idx.length; i += 3) troca.push(m.idx[i], m.idx[i + 2], m.idx[i + 1]); // o Godot vira as faces para o outro lado
      const cor = [], liso = []; for (let i = 0; i < n; i++) { cor.push(m.cor[i * 3], m.cor[i * 3 + 1], m.cor[i * 3 + 2], Math.min(1, m.traco[i])); liso.push(m.liso[i * 3], m.liso[i * 3 + 1], m.liso[i * 3 + 2], 0); }
      partes.push(F(m.pos), F(m.nor), F(cor), F(liso), Buffer.from(Int32Array.from(troca).buffer), F(onde.flat())); pecas.push({ nome, n, idx: troca.length, q: onde.length, traco: m.traco.some(v => v > 0) }); desenhados += n * onde.length;
    }
    const cru = Buffer.concat(partes), gz = zlib.gzipSync(cru, { level: 9 }); todos[k] = { bytes: cru.length, pecas }; fs.writeFileSync(path.join(saida, `dados/cen_${k}.bin.gz`), gz);
    for (const i of ['pista', 'fundo']) fs.writeFileSync(path.join(saida, `img/${i}_${k}.webp`), Buffer.from(r[i].split(',')[1], 'base64'));
    console.log(k, (gz.length / 1024 | 0) + ' KB,', desenhados, 'vértices por volta:', pecas.map(q => `${q.nome} ${q.n}x${q.q}`).join(', '));
  }
  fs.writeFileSync(path.join(saida, 'dados/cenarios.json'), JSON.stringify(todos, null, 1)); await b.close();
})();
