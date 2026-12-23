// Play Hordex: o que fica salvo, controles, menus e fim de partida.
const CHAVE = 'playhordex', diaDe = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // o dia vira à meia-noite de Brasília
const salvo = (() => {
  let s = {}; try { s = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) {}
  const base = { v: 2, rec: [0, 0, 0, 0], venceu: [0, 0, 0, 0], jogos: 0, dif: 0, modo: 'partida', gold: 0, tem: ['verde', 'fAzul'], usa: { cor: 'verde', flecha: 'fAzul' }, visto: {}, heroi: 'besteiro', aj: {}, mis: null, conq: [], st: {}, top: [], recInf: 0, dia: null, meio: null, id: '', nome: '' };
  for (const k in base) if (s[k] === undefined) s[k] = base[k]; s.aj = Object.assign({ som: true, musica: true, vibra: true, leve: false }, s.aj); s.v = 2;
  if (!s.id) s.id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)); return s;
})();
function salva() { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch (e) {} }

// ---------- controles ----------
let drag = false, lastX = 0; const teclas = {};
$('c').addEventListener('pointerdown', e => { SOM.liga(); drag = true; lastX = e.clientX; });
addEventListener('pointerdown', () => SOM.liga(), true);
addEventListener('pointermove', e => { if (!drag) return; alvoX = lim(alvoX + (e.clientX - lastX) / Math.min(innerWidth, 520) * 14, -LADO, LADO); lastX = e.clientX; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { drag = false; });
addEventListener('keydown', e => { teclas[e.key] = true; if (e.key === ' ' && estado === 'jogo') { e.preventDefault(); usaHabilidade(); } if (e.key === 'f' && estado === 'jogo') formaB(); }); addEventListener('keyup', e => { teclas[e.key] = false; });
const formaB = () => { estreita = !estreita; $('forma').classList.toggle('fina', estreita); $('forma').setAttribute('aria-label', estreita ? 'Abrir a formação' : 'Fechar a formação'); SOM.toca('botao'); };
$('forma').addEventListener('click', formaB); $('hab').addEventListener('click', () => { if (!usaHabilidade()) { $('hab').classList.remove('nao'); void $('hab').offsetWidth; $('hab').classList.add('nao'); } });
$('cartas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || performance.now() - escolhaEm < 350) return; if (banindo) banir(b.dataset.k); else pega(b.dataset.k); });
$('trocar').addEventListener('click', trocar); $('banir').addEventListener('click', () => { if (!rl.bane) return; banindo = !banindo; desenhaEscolha(); });
const pausa = () => { if (estado !== 'jogo' || escolhendo || pausado) return; pausado = true; drag = false; SOM.musica(false); $('pS').textContent = `${nomeModo()}, onda ${Math.max(1, onda + 1)}. ${modif.t}: ${modif.d.toLowerCase()}`; $('pLista').innerHTML = listaPoderes() || '<p>Nenhum poder ainda.</p>'; $('pausa').hidden = false; };
$('pausaB').addEventListener('click', pausa); document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); SOM.dorme(true); } else SOM.dorme(false); });
const segue = () => { pausado = false; $('pausa').hidden = true; SOM.musica(true); }; $('segue').addEventListener('click', segue);
$('sai').addEventListener('click', () => { $('pausa').hidden = true; pausado = false; termina(false, 'Você desistiu'); });
// botão voltar do Android: devolve true quando o jogo tratou
window.voltaApp = () => { if (!$('tela').hidden) { fechaTela(); return true; } if (!$('pausa').hidden) { segue(); return true; } if (estado === 'jogo') { pausa(); return true; } if (!$('fim').hidden) { inicio(); return true; } return false; };

// ---------- visuais: cor é [matiz, saturação x, brilho x] ----------
const VISUAIS = {
  verde: { tipo: 'cor', t: 'Original', c: '#3f9c86', cor: null }, azul: { tipo: 'cor', t: 'Azul real', c: '#2f6fe0', cor: [218, 1.5, 1], p: 300 }, vermelho: { tipo: 'cor', t: 'Vermelho', c: '#d7343d', cor: [357, 1.5, 1], p: 300 }, roxo: { tipo: 'cor', t: 'Roxo', c: '#7a3fe0', cor: [265, 1.4, 1], p: 500 }, rosa: { tipo: 'cor', t: 'Rosa', c: '#ee5fa7', cor: [330, 1.6, 1.25], p: 700 }, preto: { tipo: 'cor', t: 'Sombra', c: '#2b2f3f', cor: [230, 0.35, 0.45], p: 1000 }, branco: { tipo: 'cor', t: 'Gelo', c: '#dbeaf5', cor: [205, 0.5, 1.9], p: 1200 },
  bronze: { tipo: 'cor', t: 'Bronze', c: '#b06a35', cor: [25, 1.3, 0.95], q: 'vencedor' }, dourado: { tipo: 'cor', t: 'Dourado', c: '#f0b41e', cor: [44, 2, 1.25], q: 'pesadelo' }, infernal: { tipo: 'cor', t: 'Infernal', c: '#ff5a1f', cor: [14, 2.2, 1.1], q: 'inferno' }, limao: { tipo: 'cor', t: 'Limão', c: '#a5d92b', cor: [80, 1.8, 1.25], q: 'infinito15' },
  fAzul: { tipo: 'flecha', t: 'Azul', c: '#6fb8ff' }, fVerde: { tipo: 'flecha', t: 'Verde', c: '#66e08a', p: 200 }, fRosa: { tipo: 'flecha', t: 'Rosa', c: '#ff8ad0', p: 200 }, fRoxa: { tipo: 'flecha', t: 'Roxa', c: '#b48aff', p: 350 }, fBranca: { tipo: 'flecha', t: 'Branca', c: '#ffffff', p: 500 },
  fOuro: { tipo: 'flecha', t: 'Ouro', c: '#ffcf33', q: 'combo1000' }, fSangue: { tipo: 'flecha', t: 'Rubi', c: '#ff4d5e', q: 'chefes25' },
};
const ROUPA_COR = { besteiro: '#3f9c86', maga: '#6f64a8', cavaleiro: '#d9333a', barbaro: '#8a7a68' }; // cor original de cada herói
// ---------- conquistas: premio é um visual exclusivo ou gold ----------
const CONQ = {
  primeira: { t: 'Primeiro sangue', d: 'Elimine 1.000 monstros', v: () => salvo.st.abates, m: 1000, g: 100 }, vencedor: { t: 'Vencedor', d: 'Vença uma partida', v: () => salvo.st.vitorias, m: 1, x: 'bronze' }, massacre: { t: 'Massacre', d: 'Elimine 50.000 monstros', v: () => salvo.st.abates, m: 50000, g: 800 },
  chefes25: { t: 'Caça-chefes', d: 'Derrote 25 chefes', v: () => salvo.st.chefes, m: 25, x: 'fSangue' }, combo1000: { t: 'Sem parar', d: 'Faça um combo de 1.000 abates', v: () => salvo.st.combo, m: 1000, x: 'fOuro' }, intocavel: { t: 'Intocável', d: 'Vença sem perder nenhuma tropa', v: () => salvo.st.semPerder, m: 1, g: 500 },
  pesadelo: { t: 'Sem dormir', d: 'Vença no Pesadelo', v: () => salvo.venceu[2], m: 1, x: 'dourado' }, inferno: { t: 'Dono do Inferno', d: 'Vença no Inferno', v: () => salvo.venceu[3], m: 1, x: 'infernal' }, infinito15: { t: 'Resistência', d: 'Chegue à onda 15 no Infinito', v: () => salvo.st.ondaInf, m: 15, x: 'limao' },
  combos: { t: 'Alquimista', d: 'Descubra as 8 combinações', v: () => Object.keys(COMBOS).filter(k => salvo.visto['c_' + k]).length, m: 8, g: 600 }, diarios: { t: 'Todo dia', d: 'Jogue o desafio em 7 dias', v: () => salvo.st.dias, m: 7, g: 400 }, herois: { t: 'Elenco completo', d: 'Vença com os 4 heróis', v: () => Object.keys(salvo.st.venceuCom || {}).length, m: 4, g: 500 },
};
const confereConq = () => { const L = []; for (const k in CONQ) { const C = CONQ[k]; if (salvo.conq.includes(k) || (C.v() || 0) < C.m) continue; salvo.conq.push(k); if (C.x) salvo.tem.push(C.x); else salvo.gold += C.g; L.push(k); } return L; };
// ---------- missões do dia ----------
const MISSOES = { abates: ['Elimine {} monstros', 2000, 4000], vitorias: ['Vença {} partida', 1], chefes: ['Derrote {} chefes', 2, 4], quebrados: ['Quebre {} obstáculos ou barris', 10, 20], portoes: ['Passe por {} portões', 60, 120], perfeitas: ['Faça {} ondas sem perder tropa nem defesa', 5, 10], combo: ['Faça um combo de {} abates', 200, 400], habs: ['Use a habilidade {} vezes', 4, 8], diario: ['Jogue o desafio do dia', 1], ondas: ['Vença {} ondas', 12, 20] }, PAGA_MIS = [80, 120, 160];
function missoes() {
  const d = diaDe(); if (!salvo.mis || salvo.mis.d !== d) { const r = sorteador(semDia(d) ^ 0x51ab), ks = Object.keys(MISSOES), L = []; while (L.length < 3) { const k = ks.splice(Math.floor(r() * ks.length), 1)[0], M = MISSOES[k]; L.push({ k, m: M[1 + Math.floor(r() * (M.length - 1))], v: 0, ok: false }); } salvo.mis = { d, L }; salva(); } return salvo.mis.L;
}
const semDia = d => { let h = 2166136261; for (const c of 'playhordex' + d) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const doDia = () => { const s = semDia(diaDe()), P = sorteiaPartida(s); return { s, heroi: Object.keys(HEROIS)[Math.floor(sorteador(s ^ 77)() * 4)], mod: MODIF[P.mod], cen: CENARIOS[P.cen] }; }, DIF_DIA = 1;

// ---------- início ----------
const patente = p => PATENTES.filter(x => p >= x[0]).pop()[1], relogio = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), nomeModo = () => ({ partida: dif.nome, diario: 'Desafio do dia', infinito: 'Infinito ' + dif.nome })[modo];
const aberta = i => i === 0 || salvo.venceu[i - 1] > 0, moeda = q => `<span class="moeda">${num(q)}</span>`; let fotos = {};
function inicio() {
  estado = 'menu'; if (trocaVersao()) return; limpaCena(); for (const id of ['fim', 'pausa', 'escolha']) $(id).hidden = true; $('hud').style.visibility = 'hidden'; $('inicio').hidden = false; SOM.musica(false); if (!aberta(salvo.dif)) salvo.dif = 0;
  const m = Math.max(...salvo.rec), prox = PATENTES.find(p => p[0] > m), M = salvo.modo, D = doDia(), feito = salvo.dia && salvo.dia.d === diaDe() ? salvo.dia.p : 0;
  $('patente').innerHTML = `<span>Patente <b>${patente(m)}</b></span><span>${prox ? `faltam ${num(prox[0] - m)} para ${prox[1]}` : 'a mais alta'}</span>`; $('ouro').innerHTML = moeda(salvo.gold);
  for (const b of $('modos').children) b.setAttribute('aria-pressed', b.dataset.m === M);
  $('modoD').innerHTML = M === 'diario' ? `<div class="cartao"><b>${D.mod.t}: ${D.mod.d.toLowerCase()}</b><span>${HEROIS[D.heroi].nome}, ${DIFS[DIF_DIA].nome}, ${D.cen.t}. A mesma partida para todo mundo, até meia-noite.</span><span>${feito ? 'Seu melhor hoje: ' + num(feito) : 'Você ainda não jogou hoje.'}</span></div>`
    : `${M === 'infinito' ? `<p class="linha">Ondas sem fim, cada vez mais fortes. ${salvo.recInf ? 'Recorde: ' + num(salvo.recInf) : ''}</p>` : ''}<div id="difs">${DIFS.map((d, i) => `<button data-i="${i}" style="--c:${d.cor}" class="${aberta(i) ? i === salvo.dif ? 'sel' : '' : 'trava'}"><b class="n">${d.nome}</b><small>${!aberta(i) ? `Vença o ${DIFS[i - 1].nome}` : M === 'partida' && salvo.rec[i] ? 'Recorde ' + num(salvo.rec[i]) : `${d.d}, pontos ×${d.pts.toLocaleString('pt-BR')}`}</small></button>`).join('')}</div>`;
  const h = M === 'diario' ? D.heroi : salvo.heroi; $('herois').innerHTML = Object.keys(HEROIS).map(k => `<button data-h="${k}" class="${k === h ? 'sel' : ''}" ${M === 'diario' && k !== h ? 'disabled' : ''}>${fotos[k] ? `<img src="${fotos[k]}" alt="">` : ''}<b>${HEROIS[k].nome}</b></button>`).join(''); $('heroiD').innerHTML = `${HEROIS[h].d}. Habilidade: <b>${HEROIS[h].hab}</b>`;
  const s = salvo.meio, da = s && s.onda > 0 && (s.voltas || 0) < 3 && (s.modo !== 'diario' || s.dia === diaDe()); $('continua').hidden = !da; if (da) $('continua').textContent = `Continuar da onda ${s.onda + 1} (${num(s.pontos)} pontos)`;
  $('nMis').hidden = !missoes().some(q => !q.ok);
}
$('modos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { salvo.modo = b.dataset.m; salva(); SOM.toca('botao'); inicio(); } });
$('modoD').addEventListener('click', e => { const b = e.target.closest('#difs button'); if (b && aberta(+b.dataset.i)) { salvo.dif = +b.dataset.i; salva(); SOM.toca('botao'); inicio(); } });
$('herois').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { salvo.heroi = b.dataset.h; salva(); SOM.toca('botao'); inicio(); } });
function veste() { const v = VISUAIS[salvo.usa.cor] || VISUAIS.verde; vesteExercito(v.cor, estado === 'menu' ? salvo.heroi : heroi); corBase = (VISUAIS[salvo.usa.flecha] || VISUAIS.fAzul).c; }
function entra() {
  $('inicio').hidden = true; $('fim').hidden = true; $('hud').style.visibility = ''; ajustaLeve(); veste(); flechas.material.map = TIROS[heroi] || TEX.flecha; vesteCenario(plano.cen, plano.mod === 'neblina'); $('forma').classList.toggle('fina', estreita); $('hab').innerHTML = `<span><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[HEROIS[heroi].ic]}</svg></span>`; $('hab').setAttribute('aria-label', 'Habilidade: ' + HEROIS[heroi].hab); $('hab')._c = -1;
  aviso(`${modif.t}`, modif.d.toLowerCase(), 2.4); SOM.musica(true); $('dica').style.opacity = salvo.jogos < 2 ? 1 : 0; setTimeout(() => { $('dica').style.opacity = 0; }, 7000);
}
function joga() { const M = salvo.modo, D = M === 'diario' && doDia(); voltas = 0; D ? novaPartida(DIF_DIA, D.s, M, D.heroi) : novaPartida(salvo.dif, undefined, M, salvo.heroi); entra(); }
$('jogar').addEventListener('click', joga); $('deNovo').addEventListener('click', joga); $('voltar').addEventListener('click', inicio);
$('continua').addEventListener('click', () => { const m = salvo.meio; if (!m) return; voltas = (m.voltas || 0) + 1; m.voltas = voltas; retomaPartida(JSON.parse(JSON.stringify(m))); salva(); entra(); });

// ---------- fim de partida ----------
function fimDaPartida() {
  const R = resumo, S = salvo.st, soma = (k, v) => { S[k] = (S[k] || 0) + v; }, maior = (k, v) => { S[k] = Math.max(S[k] || 0, v); }, hoje = diaDe(), ondas = R.venceu ? ONDAS : Math.max(0, onda); salvo.meio = null; rl.f = []; rl.o = null; salvo.jogos++;
  const p0 = patente(Math.max(...salvo.rec)); let antes = 0, abriu = null;
  if (modo === 'partida') { antes = salvo.rec[nd]; salvo.rec[nd] = Math.max(antes, pontos); if (R.venceu) { abriu = !salvo.venceu[nd] && DIFS[nd + 1]; salvo.venceu[nd]++; } }
  else if (modo === 'infinito') { antes = salvo.recInf; salvo.recInf = Math.max(antes, pontos); maior('ondaInf', onda + 1); }
  else { const jogou = salvo.dia && salvo.dia.d === hoje; antes = jogou ? salvo.dia.p : 0; if (!jogou) soma('dias', 1); salvo.dia = { d: hoje, p: Math.max(antes, pontos) }; }
  soma('abates', abates); soma('chefes', chefesMortos); if (R.venceu) { soma('vitorias', 1); if (semPerder) soma('semPerder', 1); (S.venceuCom = S.venceuCom || {})[heroi] = 1; } maior('combo', maiorCombo);
  const gold = Math.floor(pontos / (modo === 'infinito' ? 1000 : 600)) * (plano.mod === 'ouro' ? 2 : 1); salvo.gold += gold; const novas = [], fez = { abates, vitorias: +R.venceu, chefes: chefesMortos, quebrados, portoes: portoesPegos, perfeitas, habs: habUsos, diario: +(modo === 'diario'), ondas };
  missoes().forEach((q, i) => { if (q.ok) return; q.v = q.k === 'combo' ? Math.max(q.v, maiorCombo) : q.v + fez[q.k]; if (q.v >= q.m) { q.ok = true; salvo.gold += PAGA_MIS[i]; novas.push(`Missão cumprida: +${PAGA_MIS[i]} de gold`); } });
  for (const k of confereConq()) novas.push(`Conquista: ${CONQ[k].t} (${CONQ[k].x ? VISUAIS[CONQ[k].x].t + ' liberado' : '+' + CONQ[k].g + ' de gold'})`);
  if (pontos > 0) { salvo.top.push({ p: pontos, m: modo, d: nd, h: heroi, o: R.venceu ? 0 : onda + 1, t: hoje }); salvo.top.sort((a, b) => b.p - a.p); salvo.top.length = Math.min(10, salvo.top.length); } const p1 = patente(Math.max(...salvo.rec)); Object.assign(R, { pontos, gold, recorde: pontos > antes, patente: p1 }); salva();
  if (rankLigado() && pontos > 0) rankEnvia({ modo: modo === 'diario' ? 'diario' : modo, nd, heroi, onda: onda + 1, pontos }).catch(() => {}); // sem internet, a partida só fica no aparelho
  SOM.musica(false); SOM.toca(R.venceu ? 'vitoria' : 'derrota'); setTimeout(() => {
    if (estado === 'menu' || estado === 'jogo') return; $('fimT').textContent = R.venceu ? 'Vitória!' : modo === 'infinito' ? 'Fim da linha' : 'Fim de jogo'; $('fimS').textContent = R.venceu ? `${nomeModo()} em ${relogio(tempo)}` : `${R.motivo} na onda ${R.onda}${modo === 'infinito' ? '' : ' de ' + ONDAS} (${nomeModo()})`; $('fimPts').textContent = num(pontos);
    $('fimRec').innerHTML = `${R.recorde ? 'Novo recorde!' : (modo === 'diario' ? 'Seu melhor hoje: ' : 'Seu recorde: ') + num(antes)} ${moeda('+' + gold)}`; $('fimN').innerHTML = [p0 !== p1 && 'Você agora é ' + p1, abriu && abriu.nome + ' liberado', ...novas].filter(Boolean).map(x => `<div class="nova">${x}</div>`).join('');
    $('fimL').innerHTML = [['Abates', num(abates)], ['Melhor poder', R.melhor ? `${R.melhor[0]} (${num(R.melhor[1])} de dano)` : 'nenhum'], ['Maior combo', num(maiorCombo)], ['Ondas perfeitas', perfeitas], ['Maior exército', num(maxTropas)], ['Nível', rl.n], ...(R.L.length > 1 ? R.L.map(([a, b]) => [a, num(b) + ' pts']) : [])].map(([a, b]) => `<div class="lin"><span>${a}</span><b>${b}</b></div>`).join('') + listaPoderes(); $('fimL').scrollTop = 0; $('fim').hidden = false;
  }, R.venceu ? 500 : 900);
}
const abreImagem = src => new Promise((ok, er) => { const i = new Image(); i.onload = () => ok(i); i.onerror = er; i.src = src; });
async function imagemDoResultado() {
  const R = resumo, c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'), fonte = (t, p = 800) => `${p} ${t}px "Baloo 2",system-ui,sans-serif`; try { await document.fonts.load(fonte(60)); } catch (e) {}
  try { const f = await abreImagem('fundo.webp'), k = Math.max(W / f.width, H / f.height); g.drawImage(f, (W - f.width * k) / 2, (H - f.height * k) / 2, f.width * k, f.height * k); } catch (e) { g.fillStyle = '#2f8ffc'; g.fillRect(0, 0, W, H); }
  const esc = (t, y, tam, cor, borda = 14) => { g.font = fonte(tam); g.textAlign = 'center'; g.lineJoin = 'round'; if (borda) { g.lineWidth = borda; g.strokeStyle = '#14306b'; g.strokeText(t, W / 2, y); } g.fillStyle = cor; g.fillText(t, W / 2, y); };
  esc('PLAY', 130, 74, '#ffd23f'); esc('HORDEX', 262, 150, '#ffffff', 20); if (fotos[heroi]) try { g.drawImage(await abreImagem(fotos[heroi]), W / 2 - 190, 280, 380, 430); } catch (e) {}
  g.fillStyle = '#ffffff'; g.beginPath(); const x = 80, y = 700, w = W - 160, h = 570, r = 50; g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill();
  esc(num(R.pontos) + ' pontos', 830, 112, '#2f7bff', 0); esc(R.venceu ? `Venci: ${nomeModo()} em ${relogio(tempo)}` : `${nomeModo()}, onda ${R.onda}`, 912, 54, '#1d2440', 0);
  [['Abates', num(abates)], ['Maior combo', num(maiorCombo)], ['Melhor poder', R.melhor ? R.melhor[0] : 'nenhum'], ['Patente', R.patente]].forEach(([a, b], i) => { const Y = 1000 + i * 72; g.textAlign = 'left'; g.font = fonte(46, 600); g.fillStyle = '#5c6176'; g.fillText(a, 140, Y); g.textAlign = 'right'; g.font = fonte(46); g.fillStyle = '#1d2440'; g.fillText(b, W - 140, Y); }); return c;
}
$('manda').addEventListener('click', async () => {
  const B = $('manda'); if (B.disabled) return; B.disabled = true; try {
    const c = await imagemDoResultado(), txt = `Fiz ${num(resumo.pontos)} pontos no Play Hordex. Consegue mais?`;
    if (window.AppPlay && AppPlay.compartilhar) { AppPlay.compartilhar(c.toDataURL('image/png').split(',')[1], txt); return; }
    const b = await new Promise(ok => c.toBlob(ok, 'image/png')), f = new File([b], 'play-hordex.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: txt }); return; } mostraTela('Seu resultado', `<img class="res" src="${c.toDataURL('image/jpeg', 0.9)}" alt="Imagem com o seu resultado"><p>Para compartilhar direto daqui, instale o app mais novo. Por enquanto, tire um print.</p>`);
  } catch (e) { if (e.name !== 'AbortError') mostraTela('Não deu para compartilhar', '<p>Tente de novo daqui a pouco.</p>'); } finally { B.disabled = false; }
});

// ---------- loja, missões, álbum, ranking e ajustes ----------
let telaAtual = '';
function mostraTela(titulo, corpo) { $('tT').textContent = titulo; $('tC').innerHTML = corpo; $('tela').hidden = false; }
function fechaTela() { $('tela').hidden = true; telaAtual = ''; if (estado === 'menu') inicio(); }
$('tX').addEventListener('click', fechaTela);
const TELAS = {
  loja: () => ['Loja', `<p>Só muda a aparência. ${moeda(salvo.gold)}</p>` + [['cor', 'Cor do exército'], ['flecha', 'Cor do projétil']].map(([tp, t]) => `<h3>${t}</h3><div class="loja">${Object.keys(VISUAIS).filter(k => VISUAIS[k].tipo === tp).map(k => { const V = VISUAIS[k], meu = salvo.tem.includes(k), uso = salvo.usa[tp] === k; return `<button data-v="${k}" class="${uso ? 'sel' : ''}" ${!meu && (V.q || salvo.gold < V.p) ? 'disabled' : ''}><i style="background:${k === 'verde' ? ROUPA_COR[salvo.heroi] : V.c}"></i><b>${V.t}</b><small>${uso ? 'Em uso' : meu ? 'Usar' : V.q ? 'Conquista: ' + CONQ[V.q].t : moeda(V.p)}</small></button>`; }).join('')}</div>`).join('')],
  missoes: () => ['Missões', `<h3>Hoje</h3>` + missoes().map((q, i) => barra(MISSOES[q.k][0].replace('{}', num(q.m)), q.v, q.m, moeda(PAGA_MIS[i]), q.ok)).join('') + '<h3>Conquistas</h3>' + Object.keys(CONQ).map(k => { const C = CONQ[k]; return barra(C.t, C.v() || 0, C.m, C.x ? `<span class="exc"><i style="background:${VISUAIS[C.x].c}"></i>${VISUAIS[C.x].t}</span>` : moeda(C.g), salvo.conq.includes(k), C.d); }).join('')],
  album: () => { const ks = Object.keys(PODERES), cs = Object.keys(COMBOS), q = ks.filter(k => salvo.visto[k]).length + cs.filter(k => salvo.visto['c_' + k]).length, item = (v, ic, t, d) => v ? `<div class="pd">${ic}<span>${t}${v === 1 ? ' <em>nunca usado</em>' : ''}<small>${d}</small></span></div>` : '<div class="pd oculto"><span class="mi">?</span><span>Não descoberto</span></div>'; return ['Álbum', `<p>${q} de ${ks.length + cs.length} descobertos</p><h3>Combinações</h3>` + cs.map(k => { const C = COMBOS[k], v = salvo.visto['c_' + k]; return v ? item(2, icone(0, 1), C.t, C.d) : `<div class="pd oculto">${icone(0, 1)}<span>${salvo.visto[C.a] ? PODERES[C.a].t : '?'} + ${salvo.visto[C.b] ? PODERES[C.b].t : '?'}</span></div>`; }).join('') + [['ataque', 'Ataque'], ['exercito', 'Exército'], ['defesa', 'Defesa'], ['sorte', 'Sorte'], ['risco', 'Risco'], ['especial', 'Especiais']].map(([g, t]) => `<h3>${t}</h3>` + ks.filter(k => PODERES[k].g === g).map(k => item(salvo.visto[k], icone(k), PODERES[k].t, PODERES[k].d)).join('')).join('')]; },
  ranking: () => ['Ranking', `<div class="abas" id="rAbas">${[['meus', 'Meus'], ['partida', 'Geral'], ['diario', 'Hoje'], ['infinito', 'Infinito']].map(([k, t]) => `<button data-r="${k}" aria-pressed="${k === rAba}">${t}</button>`).join('')}</div>${rankLigado() ? '<label class="nome">Seu apelido<input id="apelido" maxlength="14" autocomplete="off" value=""></label>' : ''}<div id="rL"></div>`],
  ajustes: () => ['Ajustes', [['som', 'Sons', ''], ['musica', 'Música', 'Acelera quando a horda chega perto'], ['vibra', 'Vibração', ''], ['leve', 'Menos efeitos', 'Para celular mais simples ou se o jogo travar']].map(([k, t, d]) => `<button class="liga" data-a="${k}" role="switch" aria-checked="${salvo.aj[k]}"><span>${t}${d ? `<small>${d}</small>` : ''}</span><i></i></button>`).join('')],
};
const barra = (t, v, m, premio, ok, d) => `<div class="mis ${ok ? 'ok' : ''}"><div><b>${t}</b>${ok ? '<span>Feito</span>' : premio}</div>${d ? `<small>${d}</small>` : ''}<u><i style="width:${ok ? 100 : Math.min(100, v / m * 100)}%"></i></u><small>${num(ok ? m : Math.min(v, m))} de ${num(m)}</small></div>`;
let rAba = 'meus'; const limpo = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
const linhaR = (i, nome, det, p) => `<div class="lin r"><i>${i + 1}</i><span>${nome}<small>${det}</small></span><b>${num(p)}</b></div>`;
async function enchRanking() {
  const L = $('rL'), aba = rAba; if (aba === 'meus') { L.innerHTML = salvo.top.map((x, i) => linhaR(i, x.m === 'diario' ? 'Desafio do dia' : (x.m === 'infinito' ? 'Infinito ' : '') + DIFS[x.d].nome, `${HEROIS[x.h].nome}, ${x.o ? 'onda ' + x.o : 'vitória'}, ${x.t.slice(8)}/${x.t.slice(5, 7)}`, x.p)).join('') || '<p>Jogue uma partida para aparecer aqui.</p>'; return; }
  if (!rankLigado()) { L.innerHTML = '<p>O ranking entre jogadores ainda não está ligado. Seus recordes já ficam guardados em Meus.</p>'; return; } L.innerHTML = '<p>Buscando...</p>';
  try { const R = await rankTop(aba); if (telaAtual !== 'ranking' || rAba !== aba) return; L.innerHTML = (R || []).map((x, i) => linhaR(i, limpo(x.apelido), `${(HEROIS[x.heroi] || {}).nome || ''}, ${(DIFS[x.dif] || {}).nome || ''}, onda ${+x.onda}`, +x.pontos)).join('') || '<p>Ninguém pontuou ainda. Seja o primeiro.</p>'; } catch (e) { if (rAba === aba && $('rL')) $('rL').innerHTML = '<p>Sem conexão com o ranking. Tente de novo daqui a pouco.</p>'; }
}
function abreTela(k) { const y = telaAtual === k ? $('tC').scrollTop : 0; telaAtual = k; const [t, c] = TELAS[k](); mostraTela(t, c); $('tC').scrollTop = y; if (k === 'ranking') { if ($('apelido')) $('apelido').value = salvo.nome; enchRanking(); } }
$('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { SOM.toca('botao'); abreTela(b.dataset.t); } });
$('tC').addEventListener('input', e => { if (e.target.id === 'apelido') { salvo.nome = e.target.value.trim().slice(0, 14); salva(); } });
$('tC').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const v = b.dataset.v, a = b.dataset.a; if (b.dataset.r) { rAba = b.dataset.r; abreTela('ranking'); return; }
  if (a) { salvo.aj[a] = !salvo.aj[a]; salva(); if (a === 'leve') ajustaLeve(); if (a === 'vibra') vibra(60); SOM.toca('botao'); abreTela('ajustes'); return; }
  if (v) { const V = VISUAIS[v]; if (!salvo.tem.includes(v)) { if (V.q || salvo.gold < V.p) return; salvo.gold -= V.p; salvo.tem.push(v); SOM.toca('premio'); } else SOM.toca('botao'); salvo.usa[V.tipo] = v; salva(); veste(); abreTela('loja'); }
});
aoAbrir = () => { for (const c in CENARIOS) vesteCenario(c, false); aquece(); vesteCenario('campo', false); for (const k in GENTE) fotos[k] = fotoDe(GENTE[k], 'para', -0.35); fotos.besteiro = fotoDe(SOLDADO, 'atira', -0.35); veste(); console.log('Play Hordex pronto', navigator.onLine ? 'com internet' : 'sem internet', navigator.serviceWorker && navigator.serviceWorker.controller ? 'do aparelho' : 'da rede'); if (estado === 'menu') inicio(); };

// ---------- sem internet: sw.js guarda o jogo no aparelho e baixa versões novas em segundo plano ----------
let versaoNova = null; // versão já baixada, à espera de a pessoa estar no menu
function trocaVersao() { if (!versaoNova || estado !== 'menu' || !$('tela').hidden) return false; $('carrega').textContent = 'Atualizando o jogo...'; $('carrega').hidden = false; versaoNova.postMessage('troca'); versaoNova = null; return true; }
if (navigator.serviceWorker) {
  const S = navigator.serviceWorker, tinha = !!S.controller; let recarregou = false;
  S.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
  S.register('sw.js', { updateViaCache: 'none' }).then(R => {
    const olha = w => { if (!w) return; const v = () => { if (w.state === 'installed' && S.controller) { versaoNova = w; trocaVersao(); } }; v(); w.addEventListener('statechange', v); };
    olha(R.waiting); olha(R.installing); R.addEventListener('updatefound', () => olha(R.installing)); document.addEventListener('visibilitychange', () => { if (!document.hidden) R.update().catch(() => {}); });
    S.ready.then(() => console.log('Play Hordex guardado no aparelho'));
  }).catch(e => console.log('Play Hordex sem cópia no aparelho', e.message));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

inicio(); requestAnimationFrame(quadro);
