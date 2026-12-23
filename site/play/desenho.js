// Play Hordex: desenho de cada quadro e laço principal.
let retrato = true;
function resize() { const w = innerWidth, h = innerHeight; retrato = w / h < 0.8; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = retrato ? 62 : 52; camera.updateProjectionMatrix(); const W = retrato ? 120 : 320, r = retrato ? 1 : 3, H = W / r / aspect('horiz'); horizonte.scale.set(W, H, 1); horizonte.position.set(0, H * 0.28, LONGE); horizonte.material.map.repeat.set(r, 1); TEX.horiz.repeat.set(r, 1); }
let qual = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(qual); addEventListener('resize', resize); resize();
const poe = (id, v) => { const o = $(id); if (o._v !== v) o.textContent = o._v = v; };
const corTiro = {}, corDe = c => corTiro[c] || (corTiro[c] = new THREE.Color(c));
function desenha(dt) {
  const jogando = estado === 'jogo', ws = corre > 0 && jogando ? CORRE : 0, L = dif.luz, lados = faixa ? Math.min(fx(), 1.5 / raio) : fx(), r = raio * lados; pistaTex.offset.y += ws * dt / 13;
  desenhaMatas(ws * dt);
  for (const c of nuvens) { c.m.position.x += c.v * dt; if (c.m.position.x > 90) c.m.position.x = -90; }
  for (const f of fxPool) { if (f.life <= 0) continue; f.life -= dt; if (f.life <= 0) { f.sp.visible = false; continue; } const p = 1 - f.life / f.max, s = f.s * (1 + f.grow * p); f.sp.scale.set(s * f.ar, s, 1); f.sp.material.opacity = Math.min(1, f.life / f.max * 2.2); f.sp.position.y += f.vy * dt; f.sp.position.z += ws * dt; }
  if (raioM.visible && (raioM.material.opacity -= dt * 4) <= 0) raioM.visible = false;
  desenhaExercito(ws, lados, r); if (HORDA.length === 4 && !faltam) desenhaHorda(dt, ws, L, r);
  if (chefe) { orc.position.set(chefe.x, chefe.morre > 0 && chefe.morre < 0.4 ? (chefe.morre - 0.4) * 4 : 0, chefe.z); if (orcA) { orcA.mix.update(dt); for (const m of orcA.mats) m.emissive.setRGB(chefe.flash > 0 ? 0.14 : chefe.av ? 0.25 : chefe.fogo > 0 ? 0.1 : 0, 0, chefe.frio > 0 ? 0.35 : 0); } }
  const av = chefe && chefe.av; marcaC.visible = !!av && !av.faixa; marcaF.visible = !!av && av.faixa; if (av) { const k = 1 - av.t / av.t0; marcaC.material.opacity = 0.25 + 0.35 * k + (av.t < 0.4 ? Math.sin(t * 40) * 0.15 : 0); marcaC.position.set(av.x, 0.06, SZ); marcaC.scale.setScalar(av.r * (0.7 + 0.3 * k)); marcaF.position.set(av.lado * LADO, 0.06, SZ - 1); marcaF.scale.set(av.lado ? 3.4 : MEIO * 2, 9, 1); }
  sombras.count = nSom; nSom = 0; if (sombras.count) manda(sombras.instanceMatrix, sombras.count);
  for (const p of portoes) { p.m.position.set(p.x, 0.85, p.z); p.m.visible = p.z > -60; p.m.scale.setScalar(1 + Math.max(0, p.pop) * 0.2); } if (premio) { premio.m.position.set(premio.x, premio.y + (premio.solto ? 0 : Math.sin(t * 3) * 0.12), premio.z); premio.m.scale.setScalar(1.1); } if (dupla) for (const p of dupla) { p.m.position.set(p.x, 1 + Math.sin(t * 5 + p.x) * 0.08, p.z); p.m.scale.setScalar(1.05); }
  for (let i = caindo.length - 1; i >= 0; i--) { const c = caindo[i]; c.t += dt * 1.6; c.m.position.z += ws * dt; if (c.t >= 1.5) { scene.remove(c.m); caindo.splice(i, 1); continue; } if (c.forma === 'tronco') { c.m.rotation.z = c.dir * Math.min(1, c.t * c.t * 1.6) * 1.5; c.m.position.y = c.t > 1.1 ? -(c.t - 1.1) * 5 : 0.3; if (c.t > 0.79 && !c.bateu) { c.bateu = 1; shake = Math.max(shake, 0.6); burst(c.x - c.dir * 2.5, 0.5, c.m.position.z, MADE, 20, 1.2); } } else { const k = Math.min(1, c.t * 1.6); c.m.scale.set(1 + k * 0.25, 1 - k * 0.95, 1 + k * 0.25); if (k >= 1) { scene.remove(c.m); caindo.splice(i, 1); } } }
  const nf = Math.min(MAXTIROS, tiros.length); for (let i = 0; i < nf; i++) { const b = tiros[i]; dummy.position.set(b.x, b.alvo ? b.y : 0.6, b.z); dummy.scale.set(1, 1, 1); dummy.rotation.set(b.alvo ? -1.2 : 0, b.vx ? Math.atan2(-b.vx, -b.vz) : 0, 0); dummy.updateMatrix(); flechas.setMatrixAt(i, dummy.matrix); flechas.setColorAt(i, corDe(b.c)); } flechas.count = rastros.count = nf; if (nf) { manda(flechas.instanceMatrix, nf); manda(flechas.instanceColor, nf); }
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.vy -= 20 * dt; p.x += p.vx * dt; p.y = Math.max(0.08, p.y + p.vy * dt); p.z += (p.vz + ws) * dt; p.life -= dt; if (p.life <= 0) ps.splice(i, 1); }
  ps.forEach((p, i) => { dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(p.life / p.max); dummy.rotation.set(p.life * 9, p.life * 7, 0); dummy.updateMatrix(); lascas.setMatrixAt(i, dummy.matrix); lascas.setColorAt(i, p.c); }); lascas.count = ps.length; if (ps.length) { manda(lascas.instanceMatrix, ps.length); manda(lascas.instanceColor, ps.length); }
  shake = Math.max(0, shake - dt * 2.5); const sk = leve ? 0 : shake * 0.6; camera.position.set(squadX * 0.55 + (Math.random() - 0.5) * sk, (retrato ? 12.5 : 9.5) + (Math.random() - 0.5) * sk, retrato ? 13.5 : 11); camera.lookAt(squadX * 0.5, 0, retrato ? -5.5 : -8); renderer.render(scene, camera); desenhaPainel(dt, jogando, r);
}
function desenhaExercito(ws, lados, r) {
  if (!SOLDADO) return; const anda = ws || Math.abs(alvoX - squadX) > 0.25, G = GENTE[heroi];
  for (let i = 0; i < unid.length; i++) {
    const g = Math.max(0, ug[i]) * 0.55, fu = furiaT > 0 || habFuria > 0 ? 0.18 : 0, h = uh[i]; sombra(ux[i], uz[i], h * 0.6);
    if (i === 0 && G) G.add(ux[0], 0, uz[0], h * 1.3, anda ? 'corre' : 'bate', anda ? t * 1.4 : (t * 1.3) % 1, Math.PI - 0.2, 0.05 + g + fu, 0.05 + g, 0.05 + g * 0.3); // o herói
    else if (G) G.add(ux[i], 0, uz[i], h, anda ? 'corre' : 'bate', anda ? t * 1.4 + i * 0.37 : (t * 1.3 + i * 0.37) % 1, Math.PI - 0.2, 0.05 + g + fu, 0.05 + g, 0.05 + g * 0.3); // as tropas são do tipo do herói
    else SOLDADO.add(ux[i], 0, uz[i], i ? h : h * 1.25, anda ? 'corre' : 'atira', t * 1.4 + i * 0.37, Math.PI - 0.4, g + fu + (i ? 0 : 0.08), g + (i ? 0 : 0.06), g * 0.3 + 0.02);
  }
  if (estado === 'jogo') { // aliados ao lado e atrás do exército
    const zA = SZ + r * 0.5 + 0.9, dir = squadX > 0 ? -1 : 1; let q = 0; for (const [k, M] of [['mago', GENTE.maga], ['lanceiro', GENTE.cavaleiro]]) for (let i = 0; i < aliados[k]; i++) { const x = squadX + dir * (Math.min(r, 1.9) + 0.75) * (faixa ? 1 : q % 2 ? -1 : 1), z = zA + Math.floor(q / (faixa ? 1 : 2)) * 1.1; q++; const at = aliF[k] > 0; if (M) M.add(x, 0, z, 1.55, ws ? 'corre' : at ? 'bate' : 'para', ws ? t * 1.4 : at ? 1 - aliF[k] / 0.5 : t * 0.7 + i * 0.3, Math.PI, 0.04, 0.06, 0.14); sombra(x, z, 0.9); }
    canhoes.forEach((c, i) => { c.visible = i < aliados.canhao; if (c.visible) { const x = squadX + (i - (aliados.canhao - 1) / 2) * 1.4, z = Math.min(SZ + r + 1.5, SZ + 3.3); c.scale.setScalar(0.72); c.position.set(x, 0, z + Math.max(0, aliF.canhao) * 0.8); sombra(x, z, 1.3); } });
  } else canhoes.forEach(c => { c.visible = false; });
  SOLDADO.fim(); for (const k in GENTE) GENTE[k].fim();
}
function desenhaHorda(dt, ws, L, r) {
  let q = 0, nb = 0, ne = 0; nRot = 0; const atkZ = SZ - r - 2.4;
  for (const e of hordas) {
    if (e.tipo === 'barril') { if (nb < 40) { dummy.position.set(e.x, 0.53, e.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(e.flash > 0 ? 1.15 : 1); dummy.updateMatrix(); barris.setMatrixAt(nb++, dummy.matrix); sombra(e.x, e.z, 1); } continue; }
    const f = e.flash > 0 ? (e.elite ? 0.2 : 0.5) : 0, pisca = e.tipo === 'bomba' ? 0.25 + Math.sin(t * 9 + e.ph * 6) * 0.2 : 0, R = f + L[0] + (e.elite ? 0.22 : 0) + (e.fogo > 0 ? 0.35 : 0) + pisca * 1.4 + (e.tipo === 'corre' ? 0.32 : 0), G = f + L[1] + (e.fogo > 0 ? 0.12 : 0) + (e.frio > 0 ? 0.2 : 0) + (e.tipo === 'corre' ? 0.26 : 0) + pisca * 0.5, B = f + L[2] + (e.frio > 0 ? 0.5 : 0) + (e.tipo === 'escudo' ? 0.15 : 0), h = altura(e) * (e.tipo === 'escudo' ? 1.2 : e.tipo === 'bomba' ? 1.1 : 1), fase = t * 1.35 * (e.frio > 0 ? 0.35 : e.v > 1 ? 1.7 : 1) + e.ph;
    if (e.elite || e.tipo || q < perto) { if (!e.elite && !e.tipo) q++; const a = !e.past && n > 0 && Math.abs(e.x - squadX) < r + 0.8 ? lim((e.z - atkZ) / 2.4, 0, 1) * 0.35 : 0; HORDA[e.k].add(e.x, 0, e.z, h, a > 0.03 ? 'bate' : 'anda', a > 0.03 ? a : fase, 0, R, G, B); sombra(e.x, e.z, h * 0.62); } else FUNDO.add(e.x, e.z, h, e.k, fase, R, G, B);
    if (e.tipo === 'escudo' && ne < 40) { dummy.position.set(e.x, 0.85, e.z + 0.1); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(e.flash > 0 ? 1.12 : 1); dummy.updateMatrix(); escudosM.setMatrixAt(ne++, dummy.matrix); }
  }
  barris.count = nb; escudosM.count = ne; barris.instanceMatrix.needsUpdate = escudosM.instanceMatrix.needsUpdate = true;
  for (let i = mortos.length - 1; i >= 0; i--) {
    const c = mortos[i]; c.t += dt / (c.bate ? 0.45 : 0.75); c.z += (ws + c.vz) * dt; if (c.t > 1) { if (c.bate) sfx('exP', c.x, 0.7, c.z, 1, 0.25); else if (Math.random() < 0.35) burst(c.x, c.y + 0.4, c.z, BRAN, 3, 0.5); mortos.splice(i, 1); continue; }
    if (!c.bate) { c.x += c.vx * dt; c.y = Math.max(0, c.y + c.vy * dt); c.vy -= 19 * dt; c.rx += c.vr * dt; if (c.y <= 0 && c.t > 0.3) { c.vr = 0; c.rx = -1.5; c.vz *= 0.8; c.vx *= 0.8; } } const some = c.bate ? 0 : lim((c.t - 0.6) / 0.4, 0, 1), f = !c.bate && c.t < 0.14 ? 0.7 : some * 0.4;
    HORDA[c.k].add(c.x, c.y, c.z, altura(c) * (1 - some * 0.85), c.bate ? 'bate' : 'morre', c.bate ? c.t : Math.min(0.5, c.t), c.giro, f + L[0], f + L[1], f + L[2], c.rx);
  }
  HORDA.forEach(H => H.fim()); FUNDO.fim();
  aneis.forEach((a, i) => { const e = elites[i]; a.visible = !!e; if (e) { a.position.x = e.x; a.position.z = e.z; a.scale.setScalar(1 + Math.sin(t * 6) * 0.08); } });
  for (const e of elites) if (e.z > -42 && !e.past && !(chefe && Math.abs(e.z - chefe.z) < 4)) rotulo('', e.x, altura(e) + 0.25, e.z, e.hp, e.max);
  if (chefe && chefe.hp > 0) { rotulo('ch', chefe.x, (chefe.final ? 3.6 : 2.6) * 1.55, chefe.z, chefe.hp, chefe.max); sombra(chefe.x, chefe.z, 3); }
  for (const o of obst) { o.m.position.set(o.x + (o.treme > 0 ? rnd(-0.05, 0.05) : 0), 0, o.z); const k = o.hp / o.max, e = k < 0.25 ? 3 : k < 0.5 ? 2 : k < 0.75 ? 1 : 0; if (o.e !== e) { o.e = e; for (const c of o.m.children) if (c.name) c.visible = +c.name.slice(5) < e; } rotulo('ob' + (o.prazo > 0 && o.prazo < 6 ? ' corra' : ''), o.x, 1.1, o.z + 1.6, o.hp, o.max); if (o.prazo > 0) rotulo('tp', o.x, 2.9, o.z + 1.2, o.prazo, 17); }
  for (let i = nRot; i < rotulos.length; i++) if (rotulos[i].d.style.display !== 'none') rotulos[i].d.style.display = 'none';
}
function desenhaPainel(dt, jogando, r) {
  $('tropas').style.display = jogando && n > 0 ? 'block' : 'none'; if (jogando) { const [x, y] = tela(squadX, 0, SZ + r * fz() + 1); $('tropas').style.left = x + 'px'; $('tropas').style.top = Math.min(innerHeight - 96, y + 26) + 'px'; poe('tropas', n); }
  poe('pontos', num(pontos)); poe('defesaN', defesa); if ((avisoT -= dt) < 0.3) $('aviso').style.opacity = 0; const m = comboN >= 10; $('combo').style.opacity = m ? 1 : 0; if (m) poe('combo', `${comboN} abates\npontos ×${multCombo().toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}`);
  const c = Math.min(1, habC / habCusto()), H = $('hab'); if (H._c !== (c * 50 | 0)) { H._c = c * 50 | 0; H.style.setProperty('--p', c * 360 + 'deg'); H.classList.toggle('cheia', c >= 1); }
  if (nivelSujo) { nivelSujo = false; const q = abatesPara(rl.n + 1), [a, b] = $('nivelB').querySelectorAll('b'); a.textContent = 'Nível ' + rl.n; b.textContent = Math.floor(rl.a) + '/' + q; $('nivelB').firstElementChild.style.width = Math.min(100, rl.a / q * 100) + '%'; }
  const io = modo + onda; if (io !== desenha.o) { desenha.o = io; const b = Math.floor(Math.max(0, onda) / ONDAS) * ONDAS; $('ondas').innerHTML = Array.from({ length: ONDAS }, (_, i) => `<i class="${ehChefe(i) ? 'chefe' : ''}"><b style="width:${b + i <= onda ? 100 : 0}%"></b></i>`).join('') + (modo === 'infinito' ? `<span>Onda ${Math.max(1, onda + 1)}</span>` : ''); }
  for (let i = textos.length - 1; i >= 0; i--) { const f = textos[i]; f.life -= dt; f.y += dt * 1.5; if (f.life <= 0) { soltaTexto(f); textos.splice(i, 1); continue; } const [x, y] = tela(f.x, f.y, f.z); f.d.style.opacity = Math.min(1, f.life * 2); f.d.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + Math.max(0, f.life - 0.8) * 2})`; }
}
// Se o celular não acompanha, baixa a resolução e o número de modelos completos, um degrau por vez.
let ultimo = performance.now(), nq = 0, somaQ = 0, lentosQ = 0, piorQ = 0, ruins = 0;
function ajustaLeve() { leve = salvo.aj.leve; perto = leve ? 60 : 150; qual = Math.min(devicePixelRatio, leve ? 1.25 : 2); renderer.setPixelRatio(qual); resize(); }
function medeQuadros(ms) {
  if (ms > 500) return; nq++; somaQ += ms; if (ms > 30) lentosQ++; piorQ = Math.max(piorQ, ms); if (somaQ < 1500) return; const m = somaQ / nq, engasga = lentosQ / nq > 0.08; poe('fps', `${Math.round(1000 / m)} quadros/s, pior ${Math.round(piorQ)} ms`); nq = somaQ = lentosQ = piorQ = 0; ruins = m > 22 || engasga ? ruins + 1 : 0;
  if (ruins > (m > 22 ? 0 : 1) && (qual > 1 || perto > 40)) { ruins = 0; if (perto > 80) perto -= 40; else if (qual > 1) { qual = Math.max(1, qual - 0.35); renderer.setPixelRatio(qual); resize(); } else perto = 40; }
}
// Antes de abrir o menu, desenha uma vez tudo que pode aparecer. Sem isso, a primeira explosão, o primeiro portão novo e o primeiro chefe travavam a partida.
function aquece() {
  const volta = []; for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) { painelTex('+' + v, v >= 5 ? CORP.ouro : CORP.mais); painelTex('+' + v, CORP.cresce); } for (let o = 1; o < ONDAS; o++) for (let v = -(3 + 2 * o); v < 0; v++) painelTex('−' + -v, CORP.menos);
  painelTex('?', CORP.misterio); for (const v of TROPAS) painelTex('+' + v, '#e89a00'); painelTex('DEFESA', '#1fa35a'); painelTex('PODER', '#7a2ff0'); painelTex('LENDÁRIO', '#b8860b'); for (const k in ALIADOS) painelTex(ALIADOS[k].toUpperCase(), '#0b7285');
  for (const L of [TEX, texPainel, TIROS]) for (const k in L) if (L[k].image && L[k].image.width) renderer.initTexture(L[k]);
  for (const k in moldes) { volta.push([moldes[k], 'pai', moldes[k].parent]); scene.add(moldes[k]); } const pn = painel('+1', CORP.mais);
  scene.traverse(o => { volta.push([o, 'visible', o.visible], [o, 'frustumCulled', o.frustumCulled]); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) { volta.push([o, 'count', 0]); o.count = 1; } });
  renderer.render(scene, camera); for (const [o, k, v] of volta.reverse()) if (k === 'pai') { if (!v) scene.remove(o); } else o[k] = v; largaPainel(pn);
}
function quadro(agora) {
  requestAnimationFrame(quadro); const ms = agora - ultimo; ultimo = agora; if (estado === 'menu' || pausado || escolhendo || faltam) return; medeQuadros(ms);
  const real = Math.min(0.066, ms / 1000); if (lento > 0) { lento -= real; ritmo = 0.22; } const dt = real * ritmo; ritmo = Math.min(1, ritmo + real * 2.5);
  if (estado === 'jogo') { const dir = (teclas.ArrowRight || teclas.d ? 1 : 0) - (teclas.ArrowLeft || teclas.a ? 1 : 0); alvoX = lim(alvoX + dir * 13 * dt, -LADO, LADO); const p = Math.ceil(dt / 0.034); for (let i = 0; i < p && estado === 'jogo'; i++) passo(dt / p); } else t += dt;
  desenha(dt); if (estado === 'jogo' && !(lento > 0)) oferece();
}
