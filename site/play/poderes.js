// Play Hordex: poderes, combinações e escolhas.
const ICONES = {
  pontas: '<path d="M5 12l7-7 7 7M5 20l7-7 7 7"/>',
  maos: '<path d="M3 6h9M2 12h7M3 18h9M13 5l7 7-7 7"/>',
  olho: '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="3"/>',
  certeiro: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l9-9"/>',
  elites: '<path d="M4 18h16M4 15l-1-9 5 4 4-7 4 7 5-4-1 9z"/>',
  chefes: '<path d="M5 11a7 7 0 0 1 14 0c0 3-1 4-3 5v4H8v-4c-2-1-3-2-3-5zM9 11h1M14 11h1M12 16v4M4 7L2 3M20 7l2-4"/>',
  perfura: '<circle cx="12" cy="12" r="6"/><path d="M2 12h20M18 8l4 4-4 4"/>',
  dupla: '<path d="M4 16L16 4M10 4h6v6M9 21L21 9M21 15V9h-6"/>',
  longo: '<path d="M3 6v12M3 12h17M14 6l6 6-6 6"/>',
  emboscada: '<path d="M12 21C5 15.500 2 12 2 8.300A5.300 5.300 0 0 1 12 5.800 5.300 5.300 0 0 1 22 8.300C22 12 19 15.500 12 21zM12 9v6M9 12h6"/>',
  golpe: '<path d="M12 21C5 15.500 2 12 2 8.300A5.300 5.300 0 0 1 12 5.800 5.300 5.300 0 0 1 22 8.300C22 12 19 15.500 12 21zM12 6l-2 5 4 2-2 6"/>',
  larga: '<path d="M12 3v18M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3M9 6l3-3 3 3"/>',
  recrutas: '<circle cx="9" cy="7" r="4"/><path d="M2 21c0-5 3-7 7-7s7 2 7 7M19 6v8M15.500 10h7"/>',
  portao: '<path d="M4 21V5h16v16M12 9v8M8 13h8"/>',
  negocio: '<path d="M4 21V5h16v16M8 13h8"/>',
  reforcos: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-4 2-6 6-6s6 2 6 6M14.500 14.500c5-1.500 7.500 1 7.500 5.500"/>',
  armadura: '<path d="M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 3-7 3-8 0z"/>',
  pesado: '<path d="M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5zM12 2v20M4 10h16"/>',
  pes: '<path d="M8 3h7v10l5 3v4H8zM8 16h5M4 21h17"/>',
  muralha: '<path d="M3 21V7h4v3h3V7h4v3h3V7h4v14zM3 15h18M9 15v6M15 15v6"/>',
  vigia: '<path d="M7 21l2-11h6l2 11M6 10h12M8 10V5l4-3 4 3v5M8 16h8"/>',
  lama: '<path d="M2 16c3-3 5 0 8-2s5 1 7-1 4 1 5 2v5H2zM8 9v1M14 6v2M18 9v0"/>',
  bolso: '<circle cx="12" cy="12" r="9"/><path d="M15 8.500c-2-1.500-6-1-6 1.200 0 2.600 6 1.600 6 4.300 0 2.500-4 3-6.300 1.200M12 6v12"/>',
  veterano: '<path d="M12 2l3 6.500 7 .9-5.200 4.900 1.300 7.100L12 17.800l-6.100 3.600 1.300-7.100L2 9.400l7-.9z"/>',
  explode: '<path d="M12 2l2.500 5.500L20 5l-2 5.500 4 3-5 1.500.5 6L12 18l-5.500 3 .5-6-5-1.500 4-3L4 5l5.500 2.500z"/>',
  ricochete: '<path d="M3 20L10 6l5 10 6-12M16 4h5v5"/>',
  tempestade: '<path d="M13 2L5 14h6l-1 8 9-13h-7z"/>',
  gelo: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3"/>',
  fogo: '<path d="M12 2c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>',
  chuva: '<path d="M6 2v14M3 13l3 3 3-3M18 2v14M15 13l3 3 3-3M12 6v15M9 18l3 3 3-3"/>',
  leque: '<path d="M12 21V4M9 7l3-3 3 3M12 21L4 8M4 12V8h4M12 21l8-13M16 8h4v4"/>',
  furia: '<path d="M4 20L16 8M13 5l6 6M16 8l4-4M20 20L8 8M11 5L5 11M8 8L4 4"/>',
  sagrado: '<path d="M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5zM12 7v9M8.500 10.500h7"/>',
  fenix: '<path d="M12 21c-2-3-2-5 0-8 2 3 2 5 0 8zM12 13C10 7 6 5 2 5c0 6 4 9 10 8zM12 13c2-6 6-8 10-8 0 6-4 9-10 8zM12 9V3"/>',
  dourado: '<path d="M4 21V9a8 8 0 0 1 16 0v12M12 8l1.300 2.700 3 .4-2.200 2 .6 3-2.700-1.500L9.300 16l.6-3-2.200-2 3-.4z"/>',
  destino: '<circle cx="12" cy="9" r="6"/><path d="M9 9h.1M15 9h.1M10 14v3h4v-3M4 22l16-5M20 22L4 17"/>'
};
Object.assign(ICONES, {
  vidro: '<path d="M7 3h10l-2 8 4 10H5l4-10zM9 11h6M12 14l-2 3 3 1"/>', pressa: '<circle cx="13" cy="13" r="8"/><path d="M13 8v5l3 2M1 9h4M1 13h2M1 17h4M11 2h4"/>', ganancia: '<circle cx="9" cy="9" r="6"/><path d="M14 13.500a6 6 0 1 1-4 6M9 6v6"/>',
  colosso: '<path d="M4 21V11l4-3V4h8v4l4 3v10h-5v-6H9v6zM10 7h.1M14 7h.1"/>', combo: '<circle cx="8" cy="12" r="5.500"/><circle cx="16" cy="12" r="5.500"/>',
});
const CORES = { ataque: '#d7263d', exercito: '#2b8a3e', defesa: '#2f7bff', sorte: '#b97a00', especial: '#7a2ff0', risco: '#c2410c' };
const pct = (s = '+') => v => s + v.toLocaleString('pt-BR') + '%', mais = v => '+' + v;
const TETO = { comum: 5, especial: 3, risco: 1 }, A_CADA = 4, ABATES_BASE = 28, ABATES_NIVEL = 27, abatesPara = N => ABATES_BASE + ABATES_NIVEL * N; // a cada 4 níveis, a escolha é entre especiais
// v: efeito por nível. ja: vale na hora, em vez de somar
const PODERES = {
  pontas: { g: 'ataque', t: 'Projétil Forte', d: 'Dano dos projéteis', v: 20, f: pct() },
  maos: { g: 'ataque', t: 'Mãos Rápidas', d: 'Velocidade de ataque', v: 15, f: pct() },
  olho: { g: 'ataque', t: 'Olho de Águia', d: 'Chance de causar dano em dobro', v: 10, f: pct() },
  certeiro: { g: 'ataque', t: 'Golpe Certeiro', d: 'Força do dano em dobro', v: 40, f: pct(), pede: 'olho' },
  elites: { g: 'ataque', t: 'Caçador de Elites', d: 'Dano em elites', v: 35, f: pct() },
  chefes: { g: 'ataque', t: 'Caçador de Chefes', d: 'Dano em chefes', v: 30, f: pct() },
  perfura: { g: 'ataque', t: 'Projétil Perfurante', d: 'Chance de atravessar o monstro', v: 14, f: pct() },
  dupla: { g: 'ataque', t: 'Projétil Duplo', d: 'Chance de atirar dois projéteis', v: 14, f: pct() },
  longo: { g: 'ataque', t: 'Longo Alcance', d: 'Alcance dos projéteis', v: 12, f: pct() },
  emboscada: { g: 'ataque', t: 'Emboscada', d: 'Dano em monstro com a vida cheia', v: 28, f: pct() },
  golpe: { g: 'ataque', t: 'Golpe Final', d: 'Dano em monstro com menos de meia vida', v: 28, f: pct() },
  larga: { g: 'ataque', t: 'Projétil Largo', d: 'Área de acerto dos projéteis', v: 20, f: pct() },
  negocio: { g: 'ataque', t: 'Quebra Tudo', d: 'Dano em obstáculos e portões', v: 35, f: pct(), i: 'explode' },
  recrutas: { g: 'exercito', t: 'Recrutas', d: 'Tropas na hora', v: 6, f: mais, ja: 1 },
  portao: { g: 'exercito', t: 'Portão Generoso', d: 'Chance de o portão dar tropas em dobro', v: 20, f: pct() },
  reforcos: { g: 'exercito', t: 'Reforços', d: 'Chance de ganhar 1 tropa por abate', v: 0.7, f: pct() },
  armadura: { g: 'defesa', t: 'Armadura', d: 'Chance de não perder a tropa ao encostar em monstro comum', v: 10, f: pct() },
  pesado: { g: 'defesa', t: 'Escudo Pesado', d: 'Tropas que elites e chefes derrubam', v: 15, f: pct('−') },
  muralha: { g: 'defesa', t: 'Muralha', d: 'Defesa na hora', v: 5, f: mais, ja: 1 },
  vigia: { g: 'defesa', t: 'Vigia', d: 'Chance de não perder defesa quando um monstro passa', v: 12, f: pct() },
  lama: { g: 'defesa', t: 'Chão de Lama', d: 'Velocidade dos monstros', v: 5, f: pct('−') },
  veterano: { g: 'sorte', t: 'Veterano', d: 'Quanto cada abate enche a barra', v: 10, f: pct() },
  vidro: { g: 'risco', t: 'Arma de Vidro', d: 'Dano +60%, mas a defesa cai pela metade', v: 60, f: () => '' },
  pressa: { g: 'risco', t: 'Pressa', d: 'Ataque 40% mais rápido, mas a horda anda 12% mais rápido', v: 40, f: () => '' },
  ganancia: { g: 'risco', t: 'Ganância', d: 'Pontos +25%, mas você perde 20% das tropas agora', v: 25, f: () => '' },
  colosso: { g: 'risco', t: 'Colosso', d: 'Dano em elites e chefes +80%, mas alcance −20%', v: 80, f: () => '' },
  explode: { g: 'especial', t: 'Corpo Explosivo', d: 'Chance de o monstro explodir ao morrer', v: 12, f: pct() },
  ricochete: { g: 'especial', t: 'Ricochete', d: 'Chance de o projétil pular para outro monstro', v: 20, f: pct() },
  tempestade: { g: 'especial', t: 'Tempestade', d: 'Raio em área no monstro mais próximo', v: 1, f: v => `a cada ${4 - v} s` },
  gelo: { g: 'especial', t: 'Projétil de Gelo', d: 'Chance de deixar lento e fazer receber 50% mais dano', v: 6, f: pct() },
  fogo: { g: 'especial', t: 'Projétil de Fogo', d: 'Queima quem foi atingido por 3 s', v: 1, f: v => 'força ' + v },
  chuva: { g: 'especial', t: 'Chuva de Projéteis', d: 'Projéteis que caem do céu a cada 8 s', v: 24, f: mais },
  leque: { g: 'especial', t: 'Ataque em Leque', d: '16% de chance de soltar mais projéteis, na diagonal', v: 2, f: mais },
  furia: { g: 'especial', t: 'Fúria', d: 'Velocidade de ataque por 6 s ao matar elite', v: 40, f: pct() },
  sagrado: { g: 'especial', t: 'Escudo Sagrado', d: 'Monstros bloqueados em cada onda', v: 8, f: v => '' + v },
  fenix: { g: 'especial', t: 'Fênix', d: 'Uma vez, o exército renasce com tropas', v: 20, f: v => '' + v },
  dourado: { g: 'especial', t: 'Portão Dourado', d: 'Chance de o portão dar +5', v: 10, f: pct() },
  destino: { g: 'especial', t: 'Projétil do Destino', d: 'Vida dos chefes', v: 15, f: pct('−') },
};
// dois poderes certos viram um novo, de graça
const COMBOS = {
  inferno: { a: 'fogo', b: 'explode', t: 'Inferno em Cadeia', d: 'Explosões maiores, que espalham fogo' },
  nevasca: { a: 'gelo', b: 'tempestade', t: 'Nevasca', d: 'Os raios deixam lento quem está em volta' },
  enxame: { a: 'ricochete', b: 'dupla', t: 'Enxame', d: 'O projétil pode pular 3 vezes' },
  vendaval: { a: 'leque', b: 'perfura', t: 'Vendaval', d: 'O leque sai o dobro das vezes e sempre atravessa' },
  meteoros: { a: 'chuva', b: 'pontas', t: 'Chuva Devastadora', d: 'Cada projétil do céu fere em área' },
  execucao: { a: 'olho', b: 'golpe', t: 'Execução', d: 'Dano em dobro mata na hora monstro comum ferido' },
  legiao: { a: 'recrutas', b: 'portao', t: 'Legião', d: '+4 tropas no começo de cada onda' },
  fortaleza: { a: 'muralha', b: 'armadura', t: 'Fortaleza', d: '+2 de defesa no começo de cada onda' },
};
const RARO = [{ t: '', n: 1 }, { t: 'Raro', n: 2 }, { t: 'Lendário', n: 3 }];
const novoRl = () => ({ n: 0, a: 0, p: {}, f: [], o: null, c: [], ban: [], troca: 1, bane: 2 }); // nível, abates na barra, poderes, escolhas pendentes, opções, combinações, banidos, trocas e banimentos que restam
let rl = novoRl();
const teto = k => TETO[PODERES[k].g] || TETO.comum, val = (k, l) => +(PODERES[k].v * l).toFixed(2), pw = k => rl.p[k] ? val(k, rl.p[k]) : 0, pp = k => pw(k) / 100, sorte = p => p > 0 && Math.random() < p, tem = c => rl.c.includes(c);
const icone = (k, combo) => `<span class="mi" style="background:${combo ? '#0b7285' : CORES[PODERES[k].g]}"><svg viewBox="0 0 24 24" aria-hidden="true">${combo ? ICONES.combo : ICONES[PODERES[k].i || k]}</svg></span>`;
let escolhendo = false, depois = null, ritmo = 1, escolhaEm = 0, nivelSujo = true, banindo = false;
function sobeBarra(q) { rl.a += q; nivelSujo = true; while (rl.a >= abatesPara(rl.n + 1)) { rl.a -= abatesPara(rl.n + 1); rl.n++; rl.f.push(rl.n % A_CADA ? 'n' : 'e'); SOM.toca('nivel'); } }
// tipos de escolha: n = nível, e = nível especial, p = prêmio (raro ou melhor), l = baú (lendário)
function opcoes(tipo, fora = []) {
  const L = Object.keys(PODERES).filter(k => (PODERES[k].g === 'especial') === (tipo === 'e') && (rl.p[k] || 0) < teto(k) && !rl.ban.includes(k) && !fora.includes(k) && (!PODERES[k].pede || rl.p[PODERES[k].pede]) && !(PODERES[k].g === 'risco' && (tipo === 'l' || Math.random() < 0.55)));
  return () => { if (!L.length) return null; const k = L.splice(Math.floor(Math.random() * L.length), 1)[0], g = PODERES[k].g, x = Math.random(); let r = g === 'especial' || g === 'risco' ? 0 : tipo === 'l' ? 2 : tipo === 'p' ? (x < 0.2 ? 2 : 1) : x < 0.06 ? 2 : x < 0.28 ? 1 : 0; r = Math.min(r, teto(k) - (rl.p[k] || 0) - 1); return { k, r }; };
}
function oferece(d) {
  if (escolhendo) return;
  while (rl.f.length && !rl.o) { const tira = opcoes(rl.f[0]), o = [tira(), tira(), tira()].filter(Boolean); if (o.length) rl.o = o; else { rl.f.shift(); pontua(200); } }
  if (!rl.f.length) { if (d) d(); return; }
  escolhendo = true; banindo = false; depois = d || null; drag = false; if (mudo) return;
  for (const o of rl.o) if (!salvo.visto[o.k]) salvo.visto[o.k] = 1; desenhaEscolha(); $('escolha').hidden = false; escolhaEm = performance.now();
}
const parceiro = k => Object.values(COMBOS).find(c => !tem(c.id) && ((c.a === k && rl.p[c.b]) || (c.b === k && rl.p[c.a]))); for (const k in COMBOS) COMBOS[k].id = k;
function desenhaEscolha() {
  const tipo = rl.f[0], esp = tipo === 'e'; $('escolha').classList.toggle('esp', esp); $('eT').textContent = tipo === 'p' ? 'Prêmio!' : tipo === 'l' ? 'Baú lendário!' : `Nível ${rl.n - rl.f.filter(f => f === 'n' || f === 'e').length + 1}!`; $('eS').textContent = banindo ? 'Toque no poder que não quer mais ver' : esp ? 'Escolha um poder especial' : 'Escolha um poder';
  $('cartas').innerHTML = rl.o.map(({ k, r }) => { const P = PODERES[k], l = rl.p[k] || 0, q = RARO[r].n, c = parceiro(k); return `<button data-k="${k}" class="r${r} ${P.g === 'risco' ? 'risco' : ''}">${icone(k)}<span><em>${l + q}/${teto(k)}</em>${P.t}${r ? `<b class="rar">${RARO[r].t}</b>` : P.g === 'risco' ? '<b class="rar">Risco</b>' : ''}<small>${P.d}${P.g === 'risco' ? '' : `: ${l && !P.ja ? P.f(val(k, l)) + ' → ' : ''}<b>${P.f(val(k, P.ja ? q : l + q))}</b>`}</small>${c ? `<small class="cb">Combina: ${c.t}</small>` : ''}</span></button>`; }).join('');
  $('trocar').disabled = !rl.troca; $('trocar').textContent = `Trocar as 3 (${rl.troca})`; $('banir').disabled = !rl.bane; $('banir').textContent = banindo ? 'Cancelar' : `Banir um (${rl.bane})`; $('cartas').classList.toggle('ban', banindo);
}
function trocar() { if (!escolhendo || !rl.troca) return; const tira = opcoes(rl.f[0], rl.o.map(o => o.k)), o = [tira(), tira(), tira()].filter(Boolean); if (!o.length) return; rl.troca--; rl.o = o; if (!mudo) { for (const x of o) salvo.visto[x.k] = 1; desenhaEscolha(); } }
function banir(k) { const i = rl.o.findIndex(o => o.k === k); if (i < 0 || !rl.bane) return; const novo = opcoes(rl.f[0], rl.o.map(o => o.k))(); if (!novo && rl.o.length === 1) return; rl.bane--; rl.ban.push(k); banindo = false; if (novo) rl.o[i] = novo; else rl.o.splice(i, 1); if (!mudo) { if (novo) salvo.visto[novo.k] = 1; desenhaEscolha(); } }
function pega(k) {
  const o = escolhendo && rl.o && rl.o.find(o => o.k === k); if (!o) return; const q = RARO[o.r].n; rl.f.shift(); rl.o = null; daPoder(k, q);
  sfx('brilho', squadX, 1.4, SZ - 0.5, 2.4, 0.5, 0, 0.8); SOM.toca('poder'); const d = depois; escolhendo = false; depois = null; $('escolha').hidden = true; ritmo = 0.45; nivelSujo = true; oferece(d);
}
function daPoder(k, q = 1) {
  const antes = rl.p[k] || 0; rl.p[k] = Math.min(teto(k), antes + q); q = rl.p[k] - antes; if (!mudo) salvo.visto[k] = 2;
  if (k === 'recrutas') ganhaTropas(val(k, q)); if (k === 'muralha') defesa += val(k, q); if (k === 'sagrado') sagrado += val(k, q); if (k === 'fenix' && !antes) fenix = true;
  if (k === 'vidro') defesa = Math.ceil(defesa / 2); if (k === 'ganancia') perdeTropas(Math.floor(n * 0.2), true);
  for (const id in COMBOS) { const c = COMBOS[id]; if (!tem(id) && rl.p[c.a] && rl.p[c.b]) { rl.c.push(id); if (!mudo) { salvo.visto['c_' + id] = 2; aviso('Combinação!', `${c.t}: ${c.d.toLowerCase()}`, 3); SOM.toca('combo'); } } }
}
const listaPoderes = () => rl.c.map(id => `<div class="pd">${icone(0, 1)}<span>${COMBOS[id].t}<small>${COMBOS[id].d}</small></span></div>`).join('') + Object.keys(PODERES).filter(k => rl.p[k]).map(k => { const P = PODERES[k], f = P.f(pw(k)); return `<div class="pd">${icone(k)}<span><em>${rl.p[k]}/${teto(k)}</em>${P.t}<small>${P.d}${f ? ': ' + f : ''}</small></span></div>`; }).join('');
