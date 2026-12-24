// Play Hordex: regras da partida, sem desenho. O equilíbrio foi medido com ferramentas/play-hordex/simula.cjs, na pasta do projeto.
const ONDAS = 8, DEFESA = 20, CADENCIA = 0.42, VEL = 2.1;
const QTD = [80, 170, 260, 300, 430, 540, 660, 520];       // monstros por onda
const VIDA = [1, 1.4, 2.8, 5.4, 9.5, 16, 25, 36];           // vida do monstro comum em cada onda
const OBST = [26, 75, 190, 400, 800, 1400, 2300, 3800];    // vida do obstáculo
const TROPAS = [8, 10, 14, 18, 22, 28, 34, 40];            // prêmio de tropas
const CHEFE = [1200, 23000];                                // vida dos chefes (ondas 4 e 8)
const alem = (L, o, x) => o < ONDAS ? L[o] : L[ONDAS - 1] * x ** (o - ONDAS + 1); // modo infinito: continua crescendo
const qtdDe = o => Math.min(720, alem(QTD, o, 1.07) + (o >= ONDAS ? 100 : 0)), vidaDe = o => alem(VIDA, o, 1.4), obstDe = o => alem(OBST, o, 1.4), tropasDe = o => alem(TROPAS, o, 1.1);
const ehChefe = o => o % 4 === 3, vidaChefe = o => o < ONDAS ? CHEFE[o >> 2] : CHEFE[1] * 1.4 ** (o - ONDAS + 1), ehFinal = o => o % 8 === 7;
const DIFS = [
  { nome: 'Normal', d: 'Para aprender', cor: '#2b8a3e', vida: 0.85, qtd: 1, vel: 1, pts: 1, luz: [0, 0, 0] },
  { nome: 'Difícil', d: 'Mais forte', cor: '#2f7bff', vida: 1.55, qtd: 1.1, vel: 1.05, pts: 1.5, luz: [0.02, 0.05, 0.2] },
  { nome: 'Pesadelo', d: 'Erro custa caro', cor: '#7a2ff0', vida: 2.3, qtd: 1.2, vel: 1.1, pts: 2.2, luz: [0.14, 0.02, 0.26] },
  { nome: 'Inferno', d: 'Só os melhores', cor: '#d7263d', vida: 3.3, qtd: 1.3, vel: 1.15, pts: 3, luz: [0.32, 0.02, 0.02] },
];
// a dificuldade entra aos poucos: a 1ª onda é quase igual em todas, porque a pessoa começa com 1 soldado
const RAMPA = [0, 0.3, 0.5, 0.65, 0.8, 0.9, 1, 1], pesa = (v, o) => 1 + (v - 1) * RAMPA[Math.min(7, Math.max(0, o))];
const PATENTES = [[0, 'Recruta'], [20000, 'Bronze'], [70000, 'Prata'], [120000, 'Ouro'], [180000, 'Platina'], [260000, 'Diamante'], [360000, 'Lenda']];
// cada herói muda o começo e tem uma habilidade própria, carregada por abates
const HEROIS = {
  besteiro: { nome: 'Besteiro', d: 'Ataque 15% mais rápido', hab: 'Chuva de flechas', ic: 'chuva' },
  maga: { nome: 'Mago', d: 'Começa com outro mago ao lado', hab: 'Meteoro', ic: 'fogo' },
  cavaleiro: { nome: 'Cavaleiro', d: '+5 de defesa e um lanceiro', hab: 'Muro de escudos', ic: 'pesado' },
  barbaro: { nome: 'Bárbaro', d: '+20% de dano, −6 de defesa', hab: 'Grito de fúria', ic: 'furia' },
};
const ALIADOS = { mago: 'Mago', lanceiro: 'Lanceiro', canhao: 'Canhão' };
const MODIF = {
  neblina: { t: 'Neblina', d: 'Você enxerga menos longe', pts: 1.1 }, veloz: { t: 'Horda veloz', d: 'Todos andam 10% mais rápido', pts: 1.2 }, gigantes: { t: 'Gigantes', d: 'Uma elite a mais por onda', pts: 1.2 },
  ouro: { t: 'Febre do ouro', d: 'Gold em dobro', pts: 1 }, arsenal: { t: 'Arsenal', d: 'Você começa com um poder especial', pts: 0.9 }, escassez: { t: 'Escassez', d: 'Menos portões de tropas', pts: 1.25 },
};
const EVENTOS = { nada: ['', ''], corrida: ['Corrida!', 'eles vêm mais rápido'], elites: ['Elites!', 'a linha de frente é dura'], muralha: ['Muralha!', 'guerreiros na frente'], fartura: ['Fartura!', 'portões valem +2'], tronco: ['Caminho fechado!', 'quebre o tronco dos portões'] };
const TURMAS = { escudos: 'escudeiros protegem os de trás', corredores: 'corredores furam a horda', bombas: 'bombardeiros explodem ao morrer' };

let estado = 'menu', modo = 'partida', dif = DIFS[0], nd = 0, heroi = 'besteiro', semente = 0, plano = null, modif = null, onda = -1, ondaT = 0, corre = 0, limpaT = 0, tempo = 0, t = 0, pausado = false;
let n = 1, defesa = DEFESA, squadX = 0, alvoX = 0, faixa = 0, tiroT = 0, pontos = 0, abates = 0, maxTropas = 1, hpOnda = 1, hpDano = 1;
let sagrado = 0, fenix = false, furiaT = 0, raioT = 0, chuvaT = 0, habC = 0, habUsos = 0, habFuria = 0, muroT = 0, perigo = 0, lento = 0;
let comboN = 0, comboT = 0, maiorCombo = 0, perdeuOnda = false, semPerder = true, perfeitas = 0, chefesMortos = 0, quebrados = 0, portoesPegos = 0, dano = {};
let aliados = { mago: 0, lanceiro: 0, canhao: 0 }, aliT = { mago: 2, lanceiro: 1, canhao: 3 }, aliF = { mago: 0, lanceiro: 0, canhao: 0 };
let hordas = [], elites = [], tiros = [], mortos = [], portoes = [], obst = [], caindo = [], premio = null, dupla = null, chefe = null;
const habCusto = () => 70 + 45 * habUsos, multCombo = () => 1 + Math.min(1, comboN / 250);
const pontua = q => { pontos += q * dif.pts * (modif ? modif.pts : 1) * (rl.p.ganancia ? 1.25 : 1); };

// Tudo que muda o equilíbrio sai de um saco com o mesmo conteúdo em toda partida: só a ordem é sorteada. Assim nenhuma partida rankeada é mais fácil que outra.
function sorteador(s) { s >>>= 0; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
function sorteiaPartida(sem) {
  const r = sorteador(sem), mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }, ks = o => mix(Object.keys(o)), P = { mod: ks(MODIF)[0], cen: ks(CENARIOS)[0], ondas: [] };
  const bloco = b => { // 8 ondas por bloco; no infinito, os blocos se repetem com outra ordem
    const ev = mix(['corrida', 'elites', 'muralha', 'fartura', 'tronco']), pr = mix(['poder', 'bau', 'escudo', 'aliado', 'tropas', 'bau']), formas = mix(['tronco', 'rocha', 'barricada']), lados = mix([1, 1, 1, -1, -1, -1, -1]), tu = mix(['escudos', 'escudos', 'corredores', 'corredores', 'bombas', 'bombas']), al = ks(ALIADOS), mi = mix([1, 1, 1, 0, 0, 0, 0]), du = mix([['tropas', 'poder'], ['aliado', 'escudo'], ['tropas', 'aliado']]);
    for (let i = 0; i < ONDAS; i++) { const p = i === 0 ? 'tropas' : i === 7 ? 'tropas' : pr.pop(); P.ondas.push({ ev: i === 0 || i === 3 || i === 7 ? 'nada' : ev.pop(), premio: p, lado: i ? lados.pop() : -1, forma: p === 'bau' ? 'bau' : p === 'aliado' ? 'gaiola' : formas[i % 3], ali: al[i % 3], turma: i ? tu.pop() || 'escudos' : '', misterio: i ? mi.pop() : 0, sorte: r(), dupla: i === 1 || i === 3 || i === 5 ? du.pop() : null, ali2: al[(i + 1) % 3] }); }
  };
  P.garante = i => { while (P.ondas.length <= i) bloco(); }; P.garante(0); return P;
}
function novaPartida(d, sem, m = 'partida', h = 'besteiro') {
  nd = d; dif = DIFS[d]; modo = m; heroi = h; semente = sem === undefined ? Math.floor(Math.random() * 2 ** 32) : sem; plano = sorteiaPartida(semente); modif = MODIF[plano.mod]; limpaCena(); rl = novoRl();
  n = 1; defesa = DEFESA; squadX = alvoX = 0; tiroT = 0; pontos = abates = tempo = 0; maxTropas = 1; sagrado = 0; fenix = false; furiaT = habFuria = muroT = lento = 0; raioT = 1; chuvaT = 4; onda = -1; corre = 0.8; limpaT = 0; ritmo = 1; escolhendo = false; pausado = false; nivelSujo = true;
  habC = habUsos = comboN = comboT = maiorCombo = perfeitas = chefesMortos = quebrados = portoesPegos = 0; perdeuOnda = false; semPerder = true; dano = {}; aliados = { mago: 0, lanceiro: 0, canhao: 0 }; estreita = false;
  uz.fill(SZ); ux.fill(0); uh.fill(0); ug.fill(0); if (h === 'maga') aliados.mago = 1; if (h === 'cavaleiro') { defesa += 5; aliados.lanceiro = 1; } if (h === 'barbaro') defesa -= 6; if (plano.mod === 'arsenal') rl.f.push('e');
  formacao(); estado = 'jogo';
}
// guarda o começo de cada onda, para continuar se o app fechar
let voltas = 0; // quantas vezes esta partida já foi retomada
function guardaPartida() { if (mudo) return; salvo.meio = JSON.parse(JSON.stringify({ voltas, nd, modo, heroi, semente, onda, n, defesa, pontos, abates, tempo, maxTropas, fenix, habC, habUsos, maiorCombo, semPerder, perfeitas, chefesMortos, quebrados, portoesPegos, dano, aliados, estreita, rl, dia: diaDe() })); salva(); }
function retomaPartida(m) {
  novaPartida(m.nd, m.semente, m.modo, m.heroi); onda = m.onda - 1; n = m.n; defesa = m.defesa; pontos = m.pontos; abates = m.abates; tempo = m.tempo; maxTropas = m.maxTropas; fenix = m.fenix; habC = m.habC; habUsos = m.habUsos; maiorCombo = m.maiorCombo; semPerder = m.semPerder; perfeitas = m.perfeitas; chefesMortos = m.chefesMortos; quebrados = m.quebrados; portoesPegos = m.portoesPegos; dano = m.dano; aliados = m.aliados; estreita = m.estreita; rl = m.rl; retomada = true; formacao(); corre = 1.6;
}
let retomada = false; // a onda retomada não dá de novo os bônus de começo de onda
function limpaCena() { hordas = []; elites = []; tiros = []; mortos = []; chefe = null; orc.visible = false; for (const c of caindo) scene.remove(c.m); caindo = []; tiraLaterais(); if (dupla) for (const p of dupla) largaPainel(p.m); dupla = null; }
function tiraLaterais() { for (const p of portoes) largaPainel(p.m); portoes = []; for (const o of obst) scene.remove(o.m); obst = []; if (premio) largaPainel(premio.m); premio = null; }

function comecaOnda() {
  onda++; ondaT = 0; limpaT = 0; perdeuOnda = false; plano.garante(onda); const P = plano.ondas[onda], ev = P.ev, fv = pesa(dif.vida, onda), hp = hpOnda = vidaDe(onda) * fv; hpDano = onda < ONDAS ? hp : VIDA[ONDAS - 1] * 1.15 ** (onda - ONDAS + 1) * fv; // no infinito, explosões e fogo crescem menos que a vida
  if (!retomada) { sagrado = Math.max(sagrado, pw('sagrado')); if (tem('legiao')) ganhaTropas(4); if (tem('fortaleza')) defesa += 2; } retomada = false; guardaPartida();
  const total = Math.round(qtdDe(onda) * pesa(dif.qtd, onda) * (ev === 'corrida' ? 0.72 : ev === 'elites' ? 0.7 : ev === 'fartura' ? 1.15 : 1)), nE = (onda ? 1 : 0) + (ev === 'elites' ? 3 : 0) + (onda > 4 ? 1 : 0) + (onda && plano.mod === 'gigantes' ? 1 : 0);
  const cheio = onda < 1 ? 0.7 : onda < 3 ? 0.88 : 0.97, cols = onda < 1 ? 10 : 12, lx = (cols - 1) / 2 * 0.5, fundo = total / cols / cheio * 0.56, z0 = -38;
  const bicho = (x, z, k, v, extra) => Object.assign({ x, z, k, hp: v, max: v, ph: Math.random(), flash: 0, frio: 0, desc: 0, fogo: 0, past: false, ult: 0, tipo: '', v: 1 }, extra);
  const nova = [], els = []; for (let j = 0; j < nE; j++) els.push({ x: rnd(-1.6, 1.6), z: z0 - (ev === 'elites' ? 1 + j * 3 : fundo * (j + 0.6) / nE) });
  const perto2 = (x, z) => els.some(e => (e.x - x) ** 2 + (e.z - z) ** 2 < (e.r || 1.3));
  // turma da onda: escudeiros na frente, corredores no fundo, bombardeiros e barris espalhados
  const q = 2 + Math.floor(onda * 0.7), turma = [];
  if (P.turma === 'escudos') for (let j = 0; j < Math.min(q, 6); j++) turma.push({ x: rnd(-2.3, 2.3), z: z0 + 0.7 - j * 2.2, r: 0.8, k: 3, v: 7, tipo: 'escudo' });
  if (P.turma === 'corredores') for (let j = 0; j < q * 2; j++) turma.push({ x: rnd(-2.5, 2.5), z: z0 - 8 - rnd(0, fundo), r: 0.2, k: 1, v: 2, tipo: 'corre', vel: 2.3 });
  if (P.turma === 'bombas') for (let j = 0; j < q * 2; j++) turma.push({ x: rnd(-2.4, 2.4), z: z0 - rnd(1, fundo), r: 0.4, k: 2, v: 2.2, tipo: 'bomba' });
  if (onda > 1) for (let j = 0; j < 2 + (onda > 4 ? 1 : 0); j++) turma.push({ x: rnd(-2, 2), z: z0 - 1.5 - fundo * (j + rnd(0, 0.6)) / 3, r: 0.7, k: 0, v: 4, tipo: 'barril' });
  els.push(...turma);
  for (let l = 0; nova.length < total; l++) for (let c = 0; c < cols && nova.length < total; c++) {
    if (Math.random() > (l < 3 && ev !== 'muralha' ? cheio * (0.4 + l * 0.2) : cheio)) continue; const x = -lx + c * 0.5 + rnd(-0.1, 0.1), z = z0 - l * 0.56 + rnd(-0.13, 0.13); if (perto2(x, z)) continue;
    const u = Math.random(), k = ev === 'muralha' && l < 3 ? 3 : u < 0.5 ? 0 : u < 0.93 - Math.min(8, onda) * 0.035 ? 1 : u < 0.96 - Math.min(8, onda) * 0.015 || onda < 2 ? 2 : 3; nova.push(bicho(x, z, k, hp * TIPOS[k].v));
  }
  for (const e of els) { if (e.tipo) nova.push(bicho(e.x, e.z, e.k, hp * e.v, { tipo: e.tipo, v: e.vel || 1 })); else { const o = bicho(e.x, e.z, 3, Math.round(30 * hp), { elite: true }); nova.push(o); elites.push(o); } }
  nova.sort((a, b) => b.z - a.z); hordas = hordas.concat(nova);
  if (ehChefe(onda)) { const v = Math.round(vidaChefe(onda) * fv * (1 - pp('destino'))), f = ehFinal(onda); chefe = { x: 0, z: z0 - (f ? 9 : 6), hp: v, max: v, atk: 0, flash: 0, frio: 0, desc: 0, fogo: 0, final: f, morre: 0, mira: 3, av: null }; hordas = hordas.filter(e => e.x ** 2 + (e.z - chefe.z) ** 2 > 4); orc.scale.setScalar(f ? 3.6 : 2.6); orc.visible = true; orcA && orcA.toca('anda'); SOM.toca('chefe'); aviso(f ? 'Chefão!' : 'Chefe!', 'saia da marca vermelha'); }
  poeLaterais(P, ev, fv);
}
const CORP = { mais: '#1f8fff', ouro: '#e89a00', cresce: '#0ca678', menos: '#d7263d', misterio: '#7a2ff0' };
function mudaPainel(p) { const v = p.v, s = p.tipo === 'misterio' ? '?' : v < 0 ? '−' + -v : '+' + v; p.m.material.map = painelTex(s, p.tipo === 'misterio' ? CORP.misterio : v < 0 ? CORP.menos : p.alvo ? CORP.cresce : v >= 5 ? CORP.ouro : CORP.mais); }
function poeLaterais(P, ev, fv) {
  const lx = P.lado * LADO, valor = ev === 'fartura' ? 2 : 1, q = Math.round(14 * (ev === 'tronco' ? 1.5 : 1) * (plano.mod === 'escassez' ? 0.75 : 1)), passoZ = ev === 'tronco' ? 3.2 : 4.6, r = sorteador(P.sorte * 2 ** 32), v0 = [Math.floor(r() * 3) + 2, Math.floor(r() * 3) + 6];
  for (let j = 0; j < q; j++) {
    // alvo: portão que cresce quando leva flechas. Os vermelhos tiram tropas, mas também crescem.
    const mis = P.misterio && j === 9, neg = onda > 0 && (j === v0[1] || j === 11), cre = !neg && !mis && (j === v0[0] || j === 10), g5 = !neg && !cre && !mis && sorte(pp('dourado')), v = neg ? -(3 + 2 * Math.min(12, onda)) : cre ? 1 : g5 ? 5 : valor * (sorte(pp('portao')) ? 2 : 1), m = painel('+1', CORP.mais);
    const p = { x: lx, z: -18 - j * passoZ, v, m, tipo: mis ? 'misterio' : '', alvo: neg || cre, max: v + 4 + Math.min(12, onda), carga: 0, pop: 0 }; mudaPainel(p); portoes.push(p);
  }
  if (ev === 'tronco') poeObst('tronco', lx, -13, obstDe(onda) * 0.4 * fv, null);
  const pr = montaPremio(P.premio, P.ali); poeObst(P.forma, -lx, -15, obstDe(onda) * fv * (P.premio === 'bau' ? 0.8 : 1), Object.assign(pr, { x: -lx, z: -18, y: 4.6, solto: false })); if (P.premio === 'bau') obst[obst.length - 1].prazo = 17;
}
function montaPremio(tipo, ali) {
  const v = tipo === 'tropas' ? Math.round(tropasDe(onda)) : tipo === 'escudo' ? 6 + Math.min(12, onda) : 1, txt = { tropas: '+' + v, escudo: 'DEFESA', poder: 'PODER', bau: 'LENDÁRIO', aliado: ALIADOS[ali].toUpperCase() }[tipo];
  return { tipo, v, ali, m: painel(txt, { tropas: '#e89a00', escudo: '#1fa35a', poder: '#7a2ff0', bau: '#b8860b', aliado: '#0b7285' }[tipo]) };
}
function poeObst(forma, x, z, hp, pr) { const m = moldes[forma].clone(); m.visible = true; m.position.set(x, 0, z); m.rotation.y = 0; scene.add(m); obst.push({ x, z, hp, max: hp, m, pr, forma, treme: 0, prazo: 0, c: forma === 'rocha' || forma === 'gaiola' ? BRAN : MADE }); if (pr) premio = pr; }
function recebe(p) {
  if (p.tipo === 'tropas') { ganhaTropas(p.v); texto('+' + p.v, squadX, 2.8, SZ, '#ffe23f', 'g'); } else if (p.tipo === 'escudo') { defesa += p.v; texto('Defesa +' + p.v, squadX, 2.8, SZ, '#8dffb8'); }
  else if (p.tipo === 'aliado') { if (aliados[p.ali] < 3) { aliados[p.ali]++; texto(ALIADOS[p.ali] + '!', squadX, 2.8, SZ, '#7ff0ff', 'g'); } else { ganhaTropas(20); texto('+20', squadX, 2.8, SZ, '#ffe23f', 'g'); } } else rl.f.push(p.tipo === 'bau' ? 'l' : 'p');
  pontua(100); SOM.toca('premio'); vibra(40); for (let h = 0; h < 5; h++) sfx('brilho', squadX + rnd(-1.4, 1.4), rnd(0.8, 2.2), SZ, rnd(1.2, 2.2), rnd(0.4, 0.8), 2, 0.6); burst(squadX, 1, SZ, AMAR, 30, 1.3);
}
function ganhaTropas(q) { n = Math.min(MAXN, n + q); maxTropas = Math.max(maxTropas, n); formacao(); }
function perdeTropas(q, quis) { q = Math.min(n, q); n -= q; if (q && !quis) { perdeuOnda = true; semPerder = false; comboN = 0; SOM.toca('ai'); } formacao(); return q; }
const inteiro = v => Math.floor(v) + (Math.random() < v % 1 ? 1 : 0);
function perdeDefesa(q, x) {
  if (sorte(pp('vigia'))) { texto('Vigia!', x, 1.6, SZ + 1, '#bfe0ff'); return; } if (sagrado > 0) { sagrado--; burst(x, 0.8, SZ, AMAR, 6); return; }
  defesa = Math.max(0, defesa - q); perdeuOnda = true; comboN = 0; if (mudo) return; SOM.toca('ai'); vibra(30); texto('-' + q, x, 1.6, SZ + 1.5, '#ff5c74'); shake = Math.max(shake, 0.3); const D = $('defesa'); D.classList.add('hit'); setTimeout(() => D.classList.remove('hit'), 180);
}

// ---------- flechas e dano ----------
let nTiro = 0; const conta = (k, q) => { dano[k] = (dano[k] || 0) + q; };
function atira(x, z, f, vx = 0) { if (tiros.length < MAXTIROS) tiros.push({ x, z, vx, vz: -38, vida: 0.92 * (1 + pp('longo')) * (rl.p.colosso ? 0.8 : 1), f, id: ++nTiro, pulos: 0, leque: vx !== 0, c: corFlecha() }); }
function corFlecha() { const L = []; if (rl.p.fogo) L.push('#ff7a1f'); if (rl.p.gelo) L.push('#8fe9ff'); if (rl.p.tempestade) L.push('#fff27a'); if (rl.p.ricochete) L.push('#7dff8a'); if (rl.p.explode) L.push('#ff5c74'); return L.length ? L[Math.floor(Math.random() * L.length)] : corBase; }
let corBase = '#6fb8ff', critou = false;
// por quanto multiplica a força de uma flecha neste alvo; o que cada poder somou vai para o resumo final
function multi(e, tipo, f) {
  let q = 1; const soma = (k, v) => { if (v > 0) { conta(k, q * v * f); q *= 1 + v; } }; critou = false; soma('pontas', pp('pontas')); if (heroi === 'barbaro') q *= 1.2; soma('vidro', pp('vidro'));
  if (tipo === 'obst') soma('negocio', pp('negocio'));
  else { if (tipo === 'elite') soma('elites', pp('elites')); if (tipo === 'chefe') soma('chefes', pp('chefes')); if (tipo) soma('colosso', pp('colosso')); if (e.hp >= e.max) soma('emboscada', pp('emboscada')); else if (e.hp < e.max / 2) soma('golpe', pp('golpe')); if (e.frio > 0) soma('gelo', 0.5); }
  if (sorte(pp('olho'))) { critou = true; soma('olho', 1 + 2 * pp('certeiro')); if (tem('execucao') && !tipo && e.hp < e.max / 2) q = Math.max(q, (e.hp + 0.01) / f); } return q;
}
function efeitos(e, forte) { if (rl.p.fogo) e.fogo = 3; if (rl.p.gelo && e.desc <= 0 && sorte(pp('gelo'))) congela(e, forte); }
function congela(e, forte) { if (e.desc > 0) return; e.frio = 1.5; e.desc = forte ? 7.5 : 4; }
// toda morte de monstro passa por aqui
function fere(e, q, fonte) {
  if (e.hp <= 0) return; if (fonte) conta(fonte, Math.min(q, e.hp)); e.hp -= q; e.flash = 0.07; if (e.hp > 0) return;
  if (e.tipo === 'barril') { estoura(e, 2.7, 6, 'barril'); quebrados++; return; }
  abates++; habC++; comboN++; comboT = 1.2; maiorCombo = Math.max(maiorCombo, comboN); sobeBarra(1 + pp('veterano')); if (e.elite && rl.p.furia) furiaT = 6; if (sorte(pp('reforcos'))) { ganhaTropas(1); texto('+1', squadX, 2.4, SZ, '#bfe0ff'); }
  pontua((e === chefe ? (chefe.final ? 3000 : 1000) : e.elite ? 150 : 6 + 2 * Math.min(12, onda)) * multCombo()); if (e === chefe) { morreChefe(); return; } SOM.toca(e.elite ? 'elite' : 'abate');
  if (!mudo) { voaMorto(e, 1); if (Math.random() < 0.5) burst(e.x, 0.8, e.z, BRAN, 2, 0.6); if (e.elite) { burst(e.x, 1.4, e.z, VERM, 26, 1.4); sfx('exG', e.x, 1.3, e.z, 3, 0.5); shake = Math.max(shake, 0.4); vibra(25); } }
  if (e.tipo === 'bomba') estoura(e, 2, 3.5, ''); if (sorte(pp('explode'))) { sfx('exM', e.x, 0.8, e.z, 1.9, 0.3, 0, 0.8); const g = tem('inferno'); area(e.x, e.z, g ? 2.5 : 1.7, 2.5 * hpDano, e, 'explode', g ? v => { v.fogo = 3; } : null); }
}
// o monstro é jogado para o alto, gira e se desfaz
function voaMorto(e, forca) { if (e.z < -44 || mortos.length > (leve ? 30 : 100)) return; mortos.push({ x: e.x, y: 0, z: e.z, vx: rnd(-3, 3) * forca, vy: rnd(4, 8) * forca * (e.elite ? 1.2 : 1), vz: rnd(-7, -2) * forca, t: 0, k: e.k, elite: e.elite, tipo: e.tipo, giro: rnd(-1, 1), rx: 0, vr: rnd(-9, -4), bate: false }); }
function estoura(e, r, q, fonte) { sfx('exG', e.x, 1, e.z, r * 1.5, 0.45, 0, 0.7); burst(e.x, 1, e.z, AMAR, 16, 1.3); shake = Math.max(shake, 0.25); SOM.toca('explode'); area(e.x, e.z, r, q * hpDano, e, fonte); }
function area(x, z, r, q, menos, fonte, extra) { for (const v of hordas) if (v !== menos && v.hp > 0 && !v.past && (v.x - x) ** 2 + (v.z - z) ** 2 < r * r) { fere(v, q, fonte); if (extra && v.hp > 0) extra(v); } if (chefe && chefe.hp > 0 && (chefe.x - x) ** 2 + (chefe.z - z) ** 2 < (r + 1) ** 2) fere(chefe, q, fonte); }
function morreChefe() {
  chefesMortos++; lento = chefe.final ? 1.6 : 0.9; burst(chefe.x, 2, chefe.z, VERM, 90, 2); burst(chefe.x, 2, chefe.z, AMAR, 50, 2); shake = 1.2; vibra([80, 40, 160]); SOM.toca('chefeMorre'); for (let i = 0; i < 6; i++) sfx(i % 2 ? 'exM' : 'exG', chefe.x + rnd(-2, 2), rnd(1, 4), chefe.z, rnd(1.8, 3.4), rnd(0.4, 0.8)); orcA && orcA.toca('morrer'); chefe.morre = 1.6; chefe.av = null;
  if (chefe.final && modo !== 'infinito') for (const e of hordas) if (e.hp > 0) { e.hp = 0; if (e.tipo === 'barril') continue; abates++; pontua(6); if (!mudo) voaMorto(e, 1.3); }
}
function quebra(o) {
  quebrados++; pontua(100); SOM.toca('quebra'); vibra(35); if (!mudo) { burst(o.x, 1.6, o.z, o.c, 45, 1.5); sfx('exG', o.x, 1.8, o.z, 2.6, 0.5); shake = Math.max(shake, 0.5); caindo.push({ m: o.m, t: 0, dir: Math.sign(o.x), forma: o.forma, x: o.x }); } else scene.remove(o.m);
  if (o.forma === 'tronco') for (const e of hordas) if (e.hp > 0 && Math.abs(e.z - o.z) < 1.8) fere(e, 8 * hpDano, ''); // o tronco tomba para dentro da pista e esmaga quem estiver ali
  if (o.pr) o.pr.solto = true;
}
// grade para achar monstros perto sem comparar todos
const GX = 8, GZ = 110, grade = new Int32Array(GX * GZ), prox = new Int32Array(4000), celX = x => lim(Math.floor(x + 4), 0, GX - 1), celZ = z => lim(Math.floor(z + 100), 0, GZ - 1); let largos = [];
function fazGrade() { grade.fill(-1); largos = []; const m = Math.min(4000, hordas.length); for (let i = 0; i < m; i++) { const e = hordas[i]; if (e.elite || e.tipo === 'escudo' || e.tipo === 'barril') largos.push(e); const c = celZ(e.z) * GX + celX(e.x); prox[i] = grade[c]; grade[c] = i; } }
function achaMonstro(b, larg) {
  const cx = celX(b.x), cz = celZ(b.z); for (const e of largos) if (e.hp > 0 && e.ult !== b.id && Math.abs(e.x - b.x) < (e.tipo === 'barril' ? 0.55 : 0.8) * larg && Math.abs(e.z - b.z) < 0.7) return e;
  const r2 = 0.2 * larg * larg; for (let z = Math.max(0, cz - 1); z <= Math.min(GZ - 1, cz + 1); z++) for (let x = Math.max(0, cx - 1); x <= Math.min(GX - 1, cx + 1); x++) for (let i = grade[z * GX + x]; i >= 0; i = prox[i]) { const e = hordas[i]; if (e.hp > 0 && !e.elite && e.ult !== b.id && (e.x - b.x) ** 2 + (e.z - b.z) ** 2 < r2) return e; }
  return null;
}
function numero(q, x, y, z, forte) { if (mudo || leve) return; if (critou) { if (forte || Math.random() < 0.12) texto(num(q) + '!', x, y + 0.4, z, '#ffd23f', 'crit'); } else if (forte && Math.random() < 0.1) texto(num(q), x + rnd(-0.5, 0.5), y, z, '#ffffff', 'p'); }
// a flecha avança; devolve true quando acaba. Força que sobra de uma morte segue para o próximo monstro.
function voa(b, dt, larg) {
  b.vida -= dt; if (b.vida <= 0) return true; const passos = Math.ceil(38 * dt / 0.6), d = dt / passos;
  for (let p = 0; p < passos; p++) {
    b.x += b.vx * d; b.z += b.vz * d;
    if (Math.abs(b.x) > MEIO) {
      for (const o of obst) if (o.hp > 0 && Math.abs(b.x - o.x) < 1.6 && Math.abs(b.z - o.z) < 1.3) { const q = b.f * multi(o, 'obst', b.f); o.hp -= q; o.treme = 0.1; numero(q, b.x, 2, o.z + 1.3, true); if (Math.random() < 0.35) burst(b.x, 1.4, o.z + 1.3, o.c, 1, 0.5); if (o.hp <= 0) quebra(o); return true; }
      for (const g of portoes) if (g.alvo && g.v < g.max && g.z < SZ - 2 && Math.abs(g.z - b.z) < 0.5 && Math.abs(b.x - g.x) < 1.5) { g.carga += b.f * (1 + pp('negocio')); const c = 1.6 * hpOnda; if (g.carga >= c) { const s = Math.min(g.max - g.v, Math.floor(g.carga / c)); g.carga = 0; g.v += s; if (g.v === 0) g.v = 1; g.pop = 1; mudaPainel(g); } return true; }
      continue;
    }
    if (chefe && chefe.hp > 0 && Math.abs(b.x - chefe.x) < (chefe.final ? 1.7 : 1.3) * larg && Math.abs(b.z - chefe.z) < 0.9) { efeitos(chefe, true); if (Math.random() < 0.3) burst(b.x, 1.5, chefe.z + 0.8, AMAR, 1, 0.5); const q = b.f * multi(chefe, 'chefe', b.f); numero(q, b.x, 3, chefe.z, true); fere(chefe, q); return true; }
    const e = achaMonstro(b, larg); if (!e) continue;
    const m = multi(e, e.elite ? 'elite' : '', b.f), q = b.f * m, hp = e.hp; e.ult = b.id; numero(q, e.x, altura(e), e.z, e.elite); efeitos(e, e.elite); fere(e, q);
    if (q > hp) { b.f -= hp / m; if (b.f > 0.3) continue; }
    if (b.leque && tem('vendaval')) { b.f = Math.max(b.f, 0.5); if (++b.pulos < 6) continue; return true; }
    if (sorte(pp('perfura'))) { conta('perfura', b.f); continue; }
    if (b.pulos < (tem('enxame') ? 3 : 1) && sorte(pp('ricochete'))) { const v = vizinho(e); if (v) { const dx = v.x - e.x, dz = v.z - e.z, l = Math.hypot(dx, dz) || 1; b.pulos++; b.f = Math.max(b.f, 0.6); conta('ricochete', b.f); b.vx = dx / l * 38; b.vz = dz / l * 38; b.vida = l / 38 + 0.1; continue; } }
    return true;
  }
  return false;
}
function vizinho(e) { let v = null, m = 25; const cz = celZ(e.z); for (let z = Math.max(0, cz - 3); z <= Math.min(GZ - 1, cz + 3); z++) for (let x = 0; x < GX; x++) for (let i = grade[z * GX + x]; i >= 0; i = prox[i]) { const o = hordas[i], d = (o.x - e.x) ** 2 + (o.z - e.z) ** 2; if (o !== e && o.hp > 0 && d < m && d > 0.5) { m = d; v = o; } } return v; }
const frente = () => { let v = null; for (const e of hordas) if (e.hp > 0 && !e.past && e.tipo !== 'barril' && (!v || e.z > v.z)) v = e; return v || (chefe && chefe.hp > 0 ? chefe : null); };
function choveFlechas(q, v, fonte) { const L = hordas.filter(e => e.hp > 0 && !e.past && e.z > v.z - 9), E = elites.filter(e => e.hp > 0); for (let i = 0; i < q; i++) { const a = E.length && i % 6 === 5 ? E[i % E.length] : chefe && i % 4 === 3 && chefe.hp > 0 ? chefe : L[Math.floor(Math.random() * L.length)]; if (a) tiros.push({ x: a.x, z: a.z, y: 8 + i * 0.3, alvo: a, fonte, c: corFlecha() }); } }
function poderesNoTempo(dt) {
  furiaT -= dt; habFuria -= dt; if (rl.p.tempestade && (raioT -= dt) <= 0) { const v = frente(); if (v && v.z > -42) { raioT = 4 - pw('tempestade'); raioM.position.set(v.x, 0, v.z); raioM.material.opacity = 1; raioM.visible = !mudo; SOM.toca('raio'); burst(v.x, 0.8, v.z, AMAR, 12); const g = tem('nevasca'); area(v.x, v.z, g ? 2.6 : 1.8, 6 * hpDano, null, 'tempestade', g ? e => congela(e, e.elite) : null); } }
  if (rl.p.chuva && (chuvaT -= dt) <= 0) { const v = frente(); if (v && v.z > -42) { chuvaT = 8; choveFlechas(pw('chuva'), v, 'chuva'); } }
  // aliados: atacam sozinhos a frente da horda, em qualquer faixa
  const base = 0.5 * n + 2.5 * hpDano;
  for (const k in aliados) { aliF[k] -= dt; if (!aliados[k] || corre) continue; aliT[k] -= dt * aliados[k]; if (aliT[k] > 0) continue; const v = frente(); if (!v || v.z < -36) { aliT[k] = 0.3; continue; }
    aliT[k] = { mago: 2.8, lanceiro: 2.2, canhao: 4.6 }[k]; aliF[k] = 0.5; const x = v.x, z = v.z - (k === 'canhao' ? 1.5 : 0.5);
    if (k === 'lanceiro') { for (const e of hordas) if (e.hp > 0 && !e.past && Math.abs(e.x - x) < 0.6 && e.z > v.z - 9) fere(e, base * 0.8, 'lanceiro'); if (chefe && chefe.hp > 0 && Math.abs(chefe.x - x) < 1.6 && chefe.z > v.z - 9) fere(chefe, base * 2, 'lanceiro'); if (!mudo) for (let i = 0; i < 6; i++) sfx('exP', x, 0.7, v.z - i * 1.5, 0.8, 0.25 + i * 0.03); }
    else { const r = k === 'mago' ? 1.8 : 2.7; SOM.toca(k === 'mago' ? 'magia' : 'explode'); sfx(k === 'mago' ? 'exM' : 'exG', x, 1, z, r * 1.7, 0.4, 0, 0.6); burst(x, 1, z, k === 'mago' ? AZUL : AMAR, 12, 1.2); area(x, z, r, base * (k === 'mago' ? 1 : 1.6), null, k); } }
}
function usaHabilidade() {
  if (estado !== 'jogo' || escolhendo || pausado || corre || habC < habCusto()) return false; const v = frente(); if (!v || v.z < -42) return false; habC = 0; habUsos++; SOM.toca('hab'); vibra(60);
  if (heroi === 'besteiro') choveFlechas(80, v, 'hab');
  if (heroi === 'maga') { const z = v.z - 2.5; for (let i = 0; i < 5; i++) sfx(i % 2 ? 'exM' : 'exG', v.x * 0.4 + rnd(-1.8, 1.8), rnd(1, 3), z + rnd(-2, 2), rnd(3, 5), rnd(0.4, 0.8)); burst(0, 1, z, VERM, 70, 2); shake = 1; area(v.x * 0.4, z, 4.2, 18 * hpDano + 1.8 * n, null, 'hab', e => { e.fogo = 3; }); }
  if (heroi === 'cavaleiro') { muroT = 4.5; for (const e of hordas) if (!e.past) e.z -= 5; if (chefe) chefe.z -= 4; for (let i = -3; i <= 3; i++) sfx('exP', i, 1, SZ - 5, 1.6, 0.6); }
  if (heroi === 'barbaro') { habFuria = 6; burst(squadX, 1, SZ, VERM, 50, 1.6); }
  aviso(HEROIS[heroi].hab + '!', '', 1.2); return true;
}

// ---------- um passo do jogo ----------
function passo(dt) {
  t += dt; tempo += dt; squadX += (alvoX - squadX) * Math.min(1, dt * 22); faixa = squadX < -MEIO ? -1 : squadX > MEIO ? 1 : 0; const lados = faixa ? Math.min(fx(), 1.5 / raio) : fx(), r = raio * lados;
  for (let i = 0; i < unid.length; i++) { // cada soldado corre para o seu lugar
    if (uh[i] < 0.1) { ux[i] = squadX + rnd(-0.6, 0.6); uz[i] = SZ + 0.8; ug[i] = 1; } if (ug[i] > 0) ug[i] -= dt * 1.6; uh[i] += (FUSAO[unid[i]].h - uh[i]) * Math.min(1, dt * 9); ux[i] += (squadX + px[i] * lados - ux[i]) * Math.min(1, dt * 11); uz[i] += (SZ + pz[i] * fz() * (faixa ? Math.sqrt(fx() / lados) : 1) - uz[i]) * Math.min(1, dt * 11);
  }
  for (let i = unid.length; i < MAXU; i++) uh[i] = 0;
  if (corre > 0) { corre -= dt; if (corre < 0.2) tiraLaterais(); if (corre <= 0) { corre = 0; comecaOnda(); } }
  const ws = corre > 0 ? CORRE : 0; ondaT += dt; if (comboN && !corre && (comboT -= dt) <= 0) comboN = 0;
  // tiros: no máximo 30 flechas por salva; com mais tropas, cada flecha fica mais forte
  if (!corre && n > 0) {
    const k = Math.min(n, 30), f = n / k; tiroT += k * dt / CADENCIA * (1 + pp('maos')) * (1 + pp('pressa')) * (heroi === 'besteiro' ? 1.15 : 1) * (furiaT > 0 ? 1 + pp('furia') : 1) * (habFuria > 0 ? 2.5 : 1); if (tiroT >= 1) SOM.toca('tiro_' + heroi);
    while (tiroT >= 1) { tiroT--; const i = Math.floor(Math.random() * unid.length); let x = ux[i] + rnd(-0.12, 0.12); x = faixa ? lim(x, faixa * LADO - 1.4, faixa * LADO + 1.4) : lim(x, -MEIO + 0.1, MEIO - 0.1); const z = uz[i] - 0.4; atira(x, z, f); if (sorte(pp('dupla'))) { atira(x + 0.25, z, f); conta('dupla', f); } if (rl.p.leque && Math.random() < (tem('vendaval') ? 0.3 : 0.16)) for (let q = 1; q <= rl.p.leque; q++) for (const s of [-1, 1]) { atira(x, z, f, s * 5 * q); conta('leque', f * 0.6); } }
  }
  poderesNoTempo(dt); fazGrade(); const larg = 1 + pp('larga');
  for (let i = tiros.length - 1; i >= 0; i--) { const b = tiros[i]; let fim; if (b.alvo) { b.y -= 26 * dt; b.x = b.alvo.x; b.z = b.alvo.z; fim = b.y < 0.6; if (fim) { const q = (b.fonte === 'hab' ? 5 : 2) * hpDano + (b.fonte === 'hab' ? n * 0.25 : 0); fere(b.alvo, q, b.fonte); if (tem('meteoros')) area(b.x, b.z, 1, q * 0.6, b.alvo, 'chuva'); } } else fim = voa(b, dt, larg); if (fim) { tiros[i] = tiros[tiros.length - 1]; tiros.pop(); } }
  // horda
  muroT -= dt; const vel = (VEL + 0.07 * Math.min(14, onda)) * pesa(dif.vel, onda) * (onda >= 0 && plano.ondas[onda].ev === 'corrida' ? 1.45 : 1) * (plano.mod === 'veloz' ? 1.1 : 1) * (rl.p.pressa ? 1.12 : 1) * (1 - pp('lama')) * (muroT > 0 ? 0.12 : 1), queima = 0.9 * pw('fogo') * hpDano * dt; let vivos = 0, maisPerto = -60;
  for (const e of hordas) {
    if (e.hp <= 0) continue; if (e.fogo > 0) { e.fogo -= dt; const f = e.flash; fere(e, e.elite ? queima * 2 : queima || 0.5 * hpDano * dt, 'fogo'); e.flash = f; if (e.hp <= 0) continue; } if (e.frio > 0) e.frio -= dt; if (e.desc > 0) e.desc -= dt; e.flash -= dt;
    e.z += (e.past ? 7 : vel * e.v * (e.frio > 0 ? 0.35 : 1)) * dt + ws * dt;
    if (!e.past && n > 0 && e.z > SZ - r - 0.2 && e.z < SZ + 1.5 && Math.abs(e.x - squadX) < r + 0.25) {
      e.hp = 0; let q = e.elite ? inteiro((6 + 2 * Math.min(12, onda)) * (1 - pp('pesado')) * (aliados.lanceiro ? 0.75 : 1)) : e.tipo === 'bomba' || e.tipo === 'barril' ? 4 : e.tipo === 'escudo' ? 3 : sorte(pp('armadura')) ? 0 : 1; if (q && sagrado > 0) { sagrado--; q = 0; burst(e.x, 0.8, e.z, AMAR, 5); } q = perdeTropas(q);
      if (!mudo) { if (e.tipo === 'barril' || e.tipo === 'bomba') sfx('exG', e.x, 1, e.z, 3, 0.4); else mortos.push({ x: e.x, y: 0, z: e.z, vx: 0, vy: 0, vz: 0, t: 0.35, k: e.k, elite: e.elite, tipo: e.tipo, giro: 0, rx: 0, vr: 0, bate: true }); if (q) { burst(e.x, 0.5, e.z + 0.5, AZUL, 5); shake = Math.max(shake, 0.2); if (q > 2) { texto('-' + q, squadX, 2.2, SZ, '#ffb0b8'); vibra(30); } } } continue;
    }
    if (!e.past && e.z > SZ + 0.8) { e.past = true; if (e.tipo !== 'barril') perdeDefesa(e.elite ? 4 : 1, e.x); }
    if (e.z > 11) { e.hp = 0; continue; } if (!e.past && e.tipo !== 'barril') { vivos++; if (e.z > maisPerto) maisPerto = e.z; }
  }
  tiraMortos(hordas); tiraMortos(elites); if (chefe && chefe.hp > 0) maisPerto = Math.max(maisPerto, chefe.z);
  perigo += (lim((maisPerto + 26) / 24, 0, 1) - perigo) * Math.min(1, dt * 2); passoChefe(dt, vel, queima, r, ws); if (chefe && chefe.hp > 0) vivos++; if (estado !== 'jogo') return;
  passoLaterais(dt, ws);
  // fim da onda: horda morta. O que sobrou nas laterais vai embora.
  if (onda >= 0 && !corre && !vivos && !(chefe && chefe.final && modo !== 'infinito') && !(premio && premio.solto)) { limpaT += dt; if (limpaT > 0.7) fechaOnda(); }
  if (n <= 0 && fenix) { fenix = false; ganhaTropas(pw('fenix')); texto('Fênix!', squadX, 2.4, SZ, '#ffd23f', 'g'); burst(squadX, 0.8, SZ, AMAR, 40, 1.5); }
  if (n <= 0) { burst(squadX, 0.5, SZ, AZUL, 30, 1.5); termina(false, 'Seu exército caiu'); } else if (defesa <= 0) termina(false, 'A horda passou');
}
function tiraMortos(L) { let j = 0; for (let i = 0; i < L.length; i++) if (L[i].hp > 0) { if (i !== j) L[j] = L[i]; j++; } L.length = j; } // sem criar lista nova a cada passo
function fechaOnda() {
  hordas = hordas.filter(e => e.tipo !== 'barril'); pontua(250); if (!perdeuOnda) { perfeitas++; pontua(400); } if (onda >= ONDAS - 1 && modo !== 'infinito') { termina(true); return; }
  plano.garante(onda + 1); const d = plano.ondas[onda].dupla, P = plano.ondas[onda + 1]; corre = d ? 3.4 : 2.4; comboT = 1.6; SOM.toca('onda');
  if (d) dupla = d.map((k, i) => Object.assign(montaPremio(k, i ? plano.ondas[onda].ali2 : plano.ondas[onda].ali), { x: i ? 1.6 : -1.6, z: SZ - 22, y: 1 }));
  const o = onda + 2, av = [EVENTOS[P.ev][1], TURMAS[P.turma]].filter(Boolean).join(', '); aviso(`${perdeuOnda ? '' : '<em>Onda perfeita!</em>'}Onda ${o}${ehChefe(o - 1) ? (ehFinal(o - 1) ? ': chefão' : ': chefe') : ''}`, d ? 'escolha um lado: você só leva um prêmio' : av, corre);
}
function passoChefe(dt, vel, queima, r, ws) {
  const c = chefe; if (!c) return;
  if (c.hp <= 0) { c.z += ws * dt; if (c.morre > 0) { c.morre -= dt; if (c.morre <= 0) { orc.visible = false; if (c.final && modo !== 'infinito') { if (!perdeuOnda) { perfeitas++; pontua(400); } termina(true); return; } chefe = null; } } return; }
  if (c.fogo > 0) { c.fogo -= dt; fere(c, queima * 3, 'fogo'); if (c.hp <= 0) return; } if (c.frio > 0) c.frio -= dt; if (c.desc > 0) c.desc -= dt; c.flash -= dt;
  // golpe avisado: marca o chão onde o exército está; quem sai a tempo não perde nada
  if (c.av) { c.av.t -= dt; if (c.av.t <= 0) { const a = c.av; c.av = null; c.mira = c.final ? 4 : 5.5; const pegou = a.faixa ? faixa === a.lado : Math.abs(squadX - a.x) < a.r + Math.min(r, 1.4) * 0.5; if (!mudo) { for (let i = 0; i < 4; i++) sfx('exG', a.x + rnd(-1.5, 1.5), 1, SZ + rnd(-1.5, 1.5), 3, 0.45); shake = Math.max(shake, 0.8); vibra(70); SOM.toca('explode'); } if (pegou) { const q = perdeTropas(inteiro((4 + n * 0.16) * (1 - pp('pesado')))); texto('-' + q, squadX, 2.6, SZ, '#ff5c74', 'g'); } else texto('Desviou!', squadX, 2.6, SZ, '#8dffb8'); } }
  else if (c.z > -34 && (c.mira -= dt) <= 0) { const todo = c.final && Math.random() < 0.45; c.av = { x: todo ? faixa * LADO : squadX, r: 2, faixa: todo, lado: faixa, t: c.final ? 1.35 : 1.5, t0: c.final ? 1.35 : 1.5 }; SOM.toca('alerta'); }
  if (c.frio > 0) return; const para = SZ - (faixa ? 0.6 : r) - 1.4;
  if (c.z < para) { c.z = Math.min(para, c.z + vel * 0.95 * dt); orcA && orcA.toca('anda'); }
  else { orcA && orcA.toca('bate'); c.atk -= dt; if (c.atk <= 0) { c.atk = 0.5; if (faixa) perdeDefesa(c.final ? 3 : 2, c.x); else { const q = perdeTropas(inteiro((c.final ? 9 : 5) * (1 - pp('pesado')))); if (q) texto('-' + q, squadX, 2.4, SZ, '#ffb0b8'); burst(squadX, 0.6, SZ - r, AZUL, 10); shake = 0.5; } } }
  c.x += (lim(squadX, -1.2, 1.2) - c.x) * Math.min(1, dt * 1.2);
}
function pegaPortao(p) {
  let v = p.v; portoesPegos++;
  if (p.tipo === 'misterio') { const s = Math.random(); if (s < 0.5) { v = 8 + 3 * Math.min(12, onda); } else if (s < 0.7) { rl.f.push('p'); texto('Poder!', squadX, 2.6, SZ, '#d7b8ff', 'g'); v = 0; } else v = -Math.max(2, Math.ceil(n * 0.15)); }
  if (v > 0) { ganhaTropas(v); pontua(2 * v); texto('+' + v, squadX + rnd(-0.8, 0.8), 2, SZ, '#ffe23f', v > 4 ? 'g' : ''); SOM.toca('portao'); } else if (v < 0) { v = -perdeTropas(Math.min(n - 1, -v)); texto('−' + -v, squadX, 2.2, SZ, '#ff5c74', 'g'); SOM.toca('ruim'); vibra(50); }
  sfx('brilho', p.x, 1, SZ, 2, 0.35, 0, 0.7); burst(p.x, 0.6, SZ, v < 0 ? VERM : AMAR, 6);
}
function passoLaterais(dt, ws) {
  // portões: param atrás do tronco enquanto ele existir
  const tranca = obst.find(o => !o.pr && o.hp > 0); let atras = tranca ? tranca.z - 2.2 : 99;
  for (let i = 0; i < portoes.length; i++) {
    const p = portoes[i], z = p.z; p.z = Math.max(p.z, Math.min(atras, p.z + 5.6 * dt)) + ws * dt; if (tranca) atras = p.z - 1.6; if (p.pop > 0) p.pop -= dt * 5;
    if (z < SZ && p.z >= SZ && Math.abs(squadX - p.x) < 2) { pegaPortao(p); largaPainel(p.m); portoes.splice(i--, 1); continue; } if (p.z > 8) { largaPainel(p.m); portoes.splice(i--, 1); }
  }
  for (const o of obst) { o.z += ws * dt; o.treme -= dt; if (o.prazo > 0 && o.hp > 0 && !corre && (o.prazo -= dt) <= 0) { o.hp = 0; if (o.pr === premio) { largaPainel(premio.m); premio = null; } burst(o.x, 1, o.z, BRAN, 20); scene.remove(o.m); texto('Trancou!', o.x, 2, o.z, '#ffb0b8'); } } if (obst.some(o => o.hp <= 0)) obst = obst.filter(o => o.hp > 0);
  if (premio) { const p = premio; if (p.solto) { p.y += (0.9 - p.y) * Math.min(1, dt * 5); p.z += 8 * dt; } p.z += ws * dt; if (p.solto && p.z >= SZ && Math.abs(squadX - p.x) < 2.1) { largaPainel(p.m); premio = null; recebe(p); } else if (p.z > SZ + 2.5) { largaPainel(p.m); premio = null; } }
  if (dupla) { for (const p of dupla) p.z += ws * dt; if (dupla[0].z >= SZ || !corre) { const p = dupla[squadX < 0 ? 0 : 1]; for (const q of dupla) largaPainel(q.m); dupla = null; recebe(p); } }
}
let resumo = null;
function termina(venceu, motivo) {
  if (estado !== 'jogo') return; estado = venceu ? 'venceu' : 'perdeu'; const M = dif.pts * modif.pts * (rl.p.ganancia ? 1.25 : 1), L = [['Monstros e ondas', pontos]];
  if (venceu) { const a = Math.min(n, 400) * 8 * M, b = defesa * 60 * M, c = Math.max(0, 300 - tempo) * 12 * M; L.push([`Tropas vivas (${n})`, a], [`Defesa (${defesa})`, b], ['Rapidez', c]); pontos += a + b + c; if (semPerder) { L.push(['Sem perder tropas', 5000 * M]); pontos += 5000 * M; } } pontos = Math.round(pontos);
  const ativos = Object.entries(dano).filter(([k]) => PODERES[k] || ALIADOS[k] || k === 'hab').sort((a, b) => b[1] - a[1])[0]; resumo = { venceu, motivo, L, onda: onda + 1, melhor: ativos && ativos[1] > 0 ? [ativos[0] === 'hab' ? HEROIS[heroi].hab : ALIADOS[ativos[0]] || PODERES[ativos[0]].t, Math.round(ativos[1])] : null };
  if (!mudo) fimDaPartida();
}
