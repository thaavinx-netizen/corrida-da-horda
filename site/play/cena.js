// Play Hordex: cena, modelos 3D, exército em formação e efeitos. Os arquivos .js dividem o mesmo escopo global, na ordem do index.html.
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), lim = (v, a, b) => Math.max(a, Math.min(b, v)), num = v => Math.round(v).toLocaleString('pt-BR');
// pista: horda no meio (de -MEIO a MEIO), uma faixa de cada lado (centro em ±LADO). O exército fica parado em z = SZ.
const MEIO = 3, LADO = 4.75, BORDA = 6.5, SZ = 2, CORRE = 9;
const MAXN = 999, MAXTIROS = 700;

// ---------- cena ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const ceuC = document.createElement('canvas'); ceuC.width = 4; ceuC.height = 256; scene.background = new THREE.CanvasTexture(ceuC);
scene.fog = new THREE.Fog(NEVOA, 55, 130);
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 200);
const luzes = () => { const s = new THREE.DirectionalLight('#fff3d6', 0.85); s.position.set(-10, 22, 14); return [new THREE.HemisphereLight('#ffffff', '#6fb35a', 0.8), s]; };
scene.add(...luzes());

const TEX = {};
for (const k in IMAGENS) { const im = new Image(), tx = new THREE.Texture(im); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false; im.onload = () => { tx.needsUpdate = true; }; im.src = IMAGENS[k].src; TEX[k] = tx; }
const aspect = k => IMAGENS[k].w / IMAGENS[k].h;
const mat = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.85 }, extra));
const dummy = new THREE.Object3D();
const manda = (a, q) => { a.updateRange.count = Math.max(1, q * a.itemSize); a.needsUpdate = true; }; // manda para a placa só a parte usada

const chao = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#ffffff')); chao.rotation.x = -Math.PI / 2; chao.position.set(0, -0.03, -80); scene.add(chao);
// pista de pedra: blocos desencontrados, mais claros nas faixas laterais
const pistaTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), px = x => (x + BORDA) / (2 * BORDA) * 512;
  const faixas = [[-BORDA, -MEIO, '#b9a888', 2], [-MEIO, MEIO, '#a39a90', 4], [MEIO, BORDA, '#b9a888', 2]];
  for (const [a, b, cor, q] of faixas) {
    g.fillStyle = '#7d7468'; g.fillRect(px(a), 0, px(b) - px(a), 512); const w = (px(b) - px(a)) / q;
    for (let l = 0; l < 8; l++) for (let i = -1; i <= q; i++) {
      const x0 = Math.max(px(a), px(a) + (i + (l % 2) / 2) * w) + 2, x1 = Math.min(px(b), px(a) + (i + 1 + (l % 2) / 2) * w) - 2; if (x1 - x0 < 6) continue;
      const C = new THREE.Color(cor).offsetHSL(0, 0, ((l * 7 + i * 5 + 9) % 6 - 2.5) * 0.012); g.fillStyle = '#' + C.getHexString(); g.fillRect(x0, l * 64 + 2, x1 - x0, 60);
      g.fillStyle = '#ffffff22'; g.fillRect(x0, l * 64 + 2, x1 - x0, 4);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 200 / 13); t.anisotropy = 4; return t;
})();
const pista = new THREE.Mesh(new THREE.PlaneGeometry(BORDA * 2, 200), new THREE.MeshLambertMaterial({ map: pistaTex })); pista.rotation.x = -Math.PI / 2; pista.position.z = -80; scene.add(pista);
for (const [x, w, h, cor] of [[-BORDA - 0.25, 0.5, 0.55, '#8d8478'], [BORDA + 0.25, 0.5, 0.55, '#8d8478'], [-MEIO - 0.1, 0.22, 0.3, '#6f675d'], [MEIO + 0.1, 0.22, 0.3, '#6f675d']]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 200), mat(cor)); m.position.set(x, h / 2, -80); scene.add(m); }

const LONGE = -150, horizonte = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TEX.horiz, transparent: true, fog: false, depthWrite: false }));
TEX.horiz.wrapS = THREE.MirroredRepeatWrapping; horizonte.renderOrder = -2; scene.add(horizonte);
const plaCeu = (k, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect(k), h), new THREE.MeshBasicMaterial({ map: TEX[k], transparent: true, fog: false, depthWrite: false, alphaTest: 0.05 })); m.renderOrder = -3; scene.add(m); return m; };
const nuvens = [['n1', 12], ['n2', 9], ['n3', 7], ['n4', 5], ['n5', 6], ['n6', 4], ['n2', 8], ['n3', 6]].map(([k, h], i) => { const m = plaCeu(k, h); m.position.set(rnd(-70, 70), 18 + (i * 37 % 40), LONGE - 8 - i); return { m, v: rnd(0.4, 1.3) }; });

const blobM = new THREE.MeshBasicMaterial({ color: '#1c0f4a', transparent: true, opacity: 0.3, depthWrite: false }), blobG = new THREE.CircleGeometry(0.5, 14); blobG.rotateX(-Math.PI / 2);
const DECO = [['c_arvore_verde', 4.2, 6], ['c_arvore_outono', 4, 3], ['c_pinheiro', 4.8, 6], ['c_arbusto', 1.4, 4], ['c_arbusto_flores', 1.4, 3], ['c_arbusto_frutas', 1.4, 2], ['c_rocha_grande', 2.2, 3], ['c_pedra_media', 1.2, 2], ['c_toco', 1, 2], ['c_barril', 1.1, 1], ['c_caixa', 1, 1], ['c_placa', 1.6, 1], ['c_cerca', 1, 3]];
const decoLista = DECO.flatMap(([k, h, w]) => Array(w).fill([k, h])), matas = [];
// um desenho por figura (13) e um para todas as sombras, em vez de dois por árvore
const matasM = {}; for (const [k, h, q] of DECO) { const g = new THREE.PlaneGeometry(h * aspect(k), h); g.translate(0, h / 2, 0); const M = matasM[k] = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: TEX[k], alphaTest: 0.5, side: THREE.DoubleSide }), q * 3); M.frustumCulled = false; M.count = 0; scene.add(M); }
for (let i = 0; i < 74; i++) { const [k, h] = decoLista[i % decoLista.length]; matas.push({ k, i: matasM[k].count++, x: (i % 2 ? 1 : -1) * rnd(h > 3 ? 9.2 : 7.7, 21), z: rnd(-115, 14), e: rnd(0.85, 1.35), l: h * aspect(k) * 0.9, f: h * 0.4 }); }
const matasS = new THREE.InstancedMesh(blobG, blobM, matas.length); matasS.frustumCulled = false; scene.add(matasS); let matasX = NaN;
function desenhaMatas(dz) { // só refaz as contas quando algo andou
  if (!dz && Math.abs(camera.position.x - matasX) < 0.02) return; matasX = camera.position.x;
  matas.forEach((m, j) => { m.z += dz; if (m.z > 16) m.z -= 131; dummy.position.set(m.x, 0, m.z); dummy.rotation.set(0, Math.atan2(camera.position.x - m.x, camera.position.z - m.z) * 0.85, 0); dummy.scale.setScalar(m.e); dummy.updateMatrix(); matasM[m.k].setMatrixAt(m.i, dummy.matrix); dummy.position.y = 0.02; dummy.rotation.y = 0; dummy.scale.set(m.l * m.e, 1, m.f * m.e); dummy.updateMatrix(); matasS.setMatrixAt(j, dummy.matrix); });
  for (const k in matasM) matasM[k].instanceMatrix.needsUpdate = true; matasS.instanceMatrix.needsUpdate = true;
}

// ---------- personagens (desenhados em bonecos.js) ----------
// tipos de monstro: vida em relação ao comum da onda e altura
const TIPOS = [{ k: 'goblin', v: 1, h: 1.2 }, { k: 'esqueleto', v: 1, h: 1.25 }, { k: 'xama', v: 1.6, h: 1.35 }, { k: 'ciclope', v: 2.4, h: 1.45 }];
// quem aparece: os 4 tipos comuns e, depois deles, um personagem próprio para cada função especial
const CARAS = [...TIPOS.map(T => T.k), 'escudeiro', 'corredor', 'bombardeiro', 'elite'], ESPECIAL = { escudo: 4, corre: 5, bomba: 6 }, cara = e => e.elite ? 7 : ESPECIAL[e.tipo] || e.k;
const HORDA = [], ELITE = 1.9, altura = e => TIPOS[e.k].h * (e.elite ? ELITE : 1);
let perto = 90; // perto: quantos monstros da frente usam o modelo completo
// Multidão ao fundo: fotos dos próprios modelos correndo, viradas para a câmera. Custa quase nada, então a horda pode ter centenas.
const FUNDO = (() => {
  const Q = 16, LADOQ = 128, MAX = 1500, rt = new THREE.WebGLRenderTarget(Q * LADOQ, 4 * LADOQ, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const base = new THREE.PlaneGeometry(1.5, 1.5), geo = new THREE.InstancedBufferGeometry(), din = q => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * q), q); a.setUsage(THREE.DynamicDrawUsage); return a; };
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv); const P = din(4), L = din(4); geo.setAttribute('aP', P); geo.setAttribute('aL', L);
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, nev: { value: NEVOA }, lon: { value: LONGEF } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP, aL; varying vec2 vU; varying vec3 vL; varying float vZ; void main() { float q = mod(aP.w, 16.0), k = floor(aP.w / 16.0); vU = (vec2(q, k) + uv) / vec2(16.0, 4.0); vL = aL.rgb;
      vec4 v = viewMatrix * vec4(aP.x, aP.z * 0.5, aP.y, 1.0); v.xy += position.xy * aP.z; vZ = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform sampler2D t; uniform vec3 nev; uniform vec2 lon; varying vec2 vU; varying vec3 vL; varying float vZ; void main() { vec4 c = texture2D(t, vU); if (c.a < 0.4) discard; gl_FragColor = vec4(mix(c.rgb / c.a + vL, nev, smoothstep(lon.x, lon.y, vZ)), 1.0); }' });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; geo.instanceCount = 0; scene.add(mesh); let n = 0;
  return { mat: m,
    fotografa() {
      const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.75, 0.75, 0.75, -0.75, 0.1, 20), a = 0.38; const { tela } = BONECOS, w0 = tela.x, h0 = tela.y; tela.set(LADOQ, LADOQ); cam.position.set(0, 0.5 + Math.sin(a) * 5, Math.cos(a) * 5); cam.lookAt(0, 0.5, 0);
      const cor = new THREE.Color(); renderer.getClearColor(cor); const al = renderer.getClearAlpha(); renderer.setClearColor('#000000', 0); renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.clear();
      HORDA.slice(0, 4).forEach((H, k) => { cena.add(H.mesh); for (let q = 0; q < Q; q++) { H.add(0, 0, 0, 1, 'anda', q / Q, 0, 0, 0, 0); H.fim(); rt.viewport.set(q * LADOQ, k * LADOQ, LADOQ, LADOQ); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(cena, cam); } scene.add(H.mesh); });
      renderer.setRenderTarget(null); renderer.autoClear = true; renderer.setClearColor(cor, al); tela.set(w0, h0);
    },
    add(x, z, h, k, fase, r, g, b) { if (n >= MAX) return; P.setXYZW(n, x, z, h, k * Q + Math.floor((fase - Math.floor(fase)) * Q)); L.setXYZW(n++, r, g, b, 0); },
    fim() { geo.instanceCount = n; if (n) { manda(P, n); manda(L, n); } n = 0; } };
})();
const sombras = new THREE.InstancedMesh(blobG, blobM, 500); sombras.frustumCulled = false; sombras.count = 0; scene.add(sombras); let nSom = 0;
const sombra = (x, z, s) => { if (nSom >= 500) return; dummy.position.set(x, 0.03, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s * 0.6); dummy.updateMatrix(); sombras.setMatrixAt(nSom++, dummy.matrix); };
const aneis = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 28), new THREE.MeshBasicMaterial({ color: '#ff3d3d', transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.visible = false; scene.add(m); return m; });

const orc = new THREE.Group(); let orcA = null; orc.visible = false; scene.add(orc);
const GENTE = {}, MAXU = 60; // heróis, tropas e aliados
// um personagem por vez, para a tela de abertura não travar
const PREPARA = [...CARAS.map((k, i) => () => { HORDA[i] = BONECOS.assa(k, ['anda', 'bate', 'voa'], i < 4 ? 170 : 60); scene.add(HORDA[i].mesh); }),
  ...['besteiro', 'maga', 'cavaleiro', 'barbaro', 'lanceiro'].map(k => () => { GENTE[k] = BONECOS.assa(k, ['anda', 'bate', 'para'], MAXU + 6); scene.add(GENTE[k].mesh); }),
  () => { orcA = BONECOS.cria('orc'); orc.add(orcA.g); }, () => { FUNDO.fotografa(); $('carrega').hidden = true; if (aoAbrir) aoAbrir(); }];
let faltam = PREPARA.length, aoAbrir = null; const prepara = () => { PREPARA[PREPARA.length - faltam](); if (--faltam) setTimeout(() => prepara(), 0); };
setTimeout(() => prepara(), 30);

// ---------- exército em formação ----------
// Até 36 soldados aparecem um a um. Acima disso, grupos de 10 (e de 100) viram um soldado maior.
const FUSAO = [{ v: 100, h: 2.9 }, { v: 10, h: 2 }, { v: 1, h: 1.3 }];
const ux = new Float32Array(MAXU), uz = new Float32Array(MAXU).fill(SZ), px = new Float32Array(MAXU), pz = new Float32Array(MAXU), uh = new Float32Array(MAXU);
let unid = [], raio = 0.35, estreita = false; const fx = () => estreita ? 0.6 : 1.12, fz = () => estreita ? 1.5 : 0.95; // largura e fundo da formação
const ug = new Float32Array(MAXU); // brilho de quem acabou de entrar
function formacao() {
  if (n <= 0) { unid = []; return; }
  const cem = n > 360 ? Math.floor((n - 260) / 100) : 0, r = n - cem * 100, dez = Math.min(Math.floor(r / 10), Math.max(0, Math.ceil((r - 36) / 9))); unid = [];
  for (let i = 0; i < cem; i++) unid.push(0); for (let i = 0; i < dez; i++) unid.push(1); for (let i = r - dez * 10; i > 0 && unid.length < MAXU; i--) unid.push(2);
  let area = 0; unid.forEach((t, i) => { const w = (FUSAO[t].h / 1.3) ** 1.7, d = i ? 0.47 * Math.sqrt(area + (w - 1) / 2) : 0; px[i] = Math.cos(i * 2.39996) * d; pz[i] = Math.sin(i * 2.39996) * d * 0.85; area += w; });
  raio = 0.4 * Math.sqrt(area || 1) + 0.3;
}

// ---------- efeitos ----------
let mudo = false, leve = false; // mudo: simulação, sem efeitos; leve: ajuste "menos efeitos"
const col = c => new THREE.Color(c), VERM = col('#ff3d5a'), AZUL = col('#2f7bff'), AMAR = col('#ffd23f'), BRAN = col('#ffffff'), MADE = col('#8a5a34');
const flechaG = new THREE.PlaneGeometry(0.85, 0.85 / aspect('flecha')); flechaG.rotateZ(Math.PI / 2); flechaG.rotateX(-Math.PI / 2 + 0.5);
const flechas = new THREE.InstancedMesh(flechaG, new THREE.MeshBasicMaterial({ map: TEX.flecha, alphaTest: 0.3, side: THREE.DoubleSide }), MAXTIROS); flechas.frustumCulled = false; flechas.count = 0; scene.add(flechas);
flechas.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXTIROS * 3).fill(1), 3);
TEX.flecha.image.addEventListener('load', () => { const im = TEX.flecha.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.min(255, Math.max(p[i], p[i + 1], p[i + 2]) * 1.1); g.putImageData(d, 0, 0); const t = TEX.flecha.clone(); t.image = c; t.needsUpdate = true; TIROS.besteiro = t; flechas.material.map = t; });
// cada herói atira uma coisa; em cinza, porque a cor vem do poder ou da loja
const TIROS = {}; for (const [k, f] of Object.entries({
  maga: g => { const r = g.createRadialGradient(84, 30, 2, 84, 30, 27); r.addColorStop(0, '#fff'); r.addColorStop(0.5, '#eee'); r.addColorStop(1, '#8a8a8a'); g.fillStyle = r; g.beginPath(); g.moveTo(4, 30); g.lineTo(76, 6); g.arc(84, 30, 25, -1.9, 1.9); g.closePath(); g.fill(); g.stroke(); },
  cavaleiro: g => { g.fillStyle = '#b9b9b9'; g.fillRect(4, 25, 84, 10); g.strokeRect(4, 25, 84, 10); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(124, 30); g.lineTo(84, 10); g.lineTo(92, 30); g.lineTo(84, 50); g.closePath(); g.fill(); g.stroke(); },
  barbaro: g => { g.fillStyle = '#b9b9b9'; g.fillRect(4, 25, 112, 10); g.strokeRect(4, 25, 112, 10); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(78, 24); g.lineTo(66, 3); g.quadraticCurveTo(96, -3, 122, 3); g.lineTo(108, 24); g.lineTo(108, 36); g.lineTo(122, 57); g.quadraticCurveTo(96, 63, 66, 57); g.lineTo(78, 36); g.closePath(); g.fill(); g.stroke(); },
})) { const c = document.createElement('canvas'); c.width = 128; c.height = 60; const g = c.getContext('2d'); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#222'; f(g); const t = TIROS[k] = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
const rastroG = new THREE.PlaneGeometry(0.09, 2.2); rastroG.rotateX(-Math.PI / 2); rastroG.translate(0, 0, 1.3);
const rastros = new THREE.InstancedMesh(rastroG, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), MAXTIROS); rastros.instanceMatrix = flechas.instanceMatrix; rastros.instanceColor = flechas.instanceColor; rastros.frustumCulled = false; rastros.count = 0; scene.add(rastros);
const lascas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial(), 400); lascas.frustumCulled = false; lascas.count = 0; lascas.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1200), 3); scene.add(lascas);
let ps = [], shake = 0;
function burst(x, y, z, c, k, pow = 1) { if (mudo) return; if (leve) k = Math.ceil(k / 3); for (let i = 0; i < k && ps.length < 400; i++) ps.push({ x, y, z, vx: rnd(-4, 4) * pow, vy: rnd(3, 8) * pow, vz: rnd(-4, 4) * pow, life: rnd(0.4, 0.8), max: 0.8, c }); }
const fxPool = Array.from({ length: 50 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.brilho, transparent: true, depthWrite: false, fog: false })); sp.visible = false; sp.renderOrder = 5; scene.add(sp); return { sp, life: 0 }; });
function sfx(k, x, y, z, s = 1, life = 0.35, vy = 0, grow = 0.6) {
  if (mudo) return; const f = fxPool.find(f => f.life <= 0); if (!f) return;
  f.sp.material.map = TEX[k]; f.sp.position.set(x, y, z); f.sp.visible = true; f.sp.material.rotation = rnd(-0.3, 0.3); Object.assign(f, { life, max: life, s, ar: aspect(k), vy, grow }); f.sp.scale.set(s * f.ar, s, 1);
}
const v3 = new THREE.Vector3(), tela = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight]; };
const textos = [], textosL = [], soltaTexto = f => { f.d.style.display = 'none'; textosL.push(f.d); };
function texto(txt, x, y, z, cor, cls = '') { if (mudo) return; if (textos.length > 14) soltaTexto(textos.shift()); const d = textosL.pop() || $('hud').appendChild(document.createElement('div')); d.className = 'fx ' + cls; d.textContent = txt; d.style.color = cor; d.style.display = ''; textos.push({ d, x, y, z, life: 1 }); }
let avisoT = 0; function aviso(t, s = '', dura = 1.9) { if (mudo) return; $('aviso').innerHTML = t + (s ? `<small>${s}</small>` : ''); $('aviso').style.opacity = 1; avisoT = dura; }
// número de vida em cima de elites, chefes e obstáculos
const rotulos = Array.from({ length: 16 }, () => { const d = document.createElement('div'); d.className = 'vida'; d.innerHTML = '<span></span><u><i></i></u>'; d.style.display = 'none'; $('rotulos').appendChild(d); return { d, s: d.firstChild, i: d.querySelector('i'), v: -1, c: '' }; });
let nRot = 0;
function rotulo(cls, x, y, z, hp, max) {
  const r = rotulos[nRot++]; if (!r) return; let [a, b] = tela(x, y, z); if (cls === 'ch') b = Math.max(b, 118); const v = Math.max(1, Math.ceil(hp)); if (r.d.style.display) r.d.style.display = ''; r.d.style.transform = `translate(${a}px,${b}px) translate(-50%,-100%)`;
  if (r.c !== cls) r.d.className = 'vida ' + (r.c = cls); if (r.v !== v) { r.v = v; r.s.textContent = num(v); r.i.style.width = lim(hp / max * 100, 3, 100) + '%'; }
}

// ---------- painéis (portões e prêmios) ----------
const painelG = new THREE.PlaneGeometry(2.7, 1.25), texPainel = {};
function painelTex(t, cor) {
  if (texPainel[t + cor]) return texPainel[t + cor]; const c = document.createElement('canvas'); c.width = 270; c.height = 125; const g = c.getContext('2d');
  g.fillStyle = cor; g.fillRect(0, 0, 270, 125); g.fillStyle = '#ffffff30'; g.fillRect(0, 0, 270, 40); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(5, 5, 260, 115);
  g.font = `800 ${t.length > 7 ? 38 : t.length > 4 ? 50 : 82}px "Baloo 2", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#1d2440'; g.lineWidth = 12; g.strokeText(t, 135, 70); g.fillStyle = '#fff'; g.fillText(t, 135, 70); return texPainel[t + cor] = new THREE.CanvasTexture(c);
}
const livres = [];
function painel(t, cor) { const m = livres.pop() || new THREE.Mesh(painelG, new THREE.MeshBasicMaterial({ map: painelTex('+1', '#1f8fff'), side: THREE.DoubleSide })); m.material.map = painelTex(t, cor); m.visible = true; m.scale.setScalar(1); scene.add(m); return m; }
const largaPainel = m => { scene.remove(m); livres.push(m); };
// obstáculos: tronco gigante, rocha ou barricada. baú: só abre se quebrar a tempo. gaiola: aliado preso.
const { objeto, cil, cone, torno, caixa } = BONECOS, CASCA = '#a5642f', MIOLO = '#ffd59a', PEDRA = '#a9b1cc', FERRO = '#59607f', OURO = '#ffce3a', DEITA = [0, 0, Math.PI / 2], CHATO = { flat: true };
const FORMAS = {
  tronco: () => objeto(poe => { poe(cil(1.15, 1.45, 3.4, 18), CASCA, [0, 1.7, 0]); poe(cil(1.02, 1.02, 0.1, 18), MIOLO, [0, 3.42, 0]); poe(cil(0.55, 0.55, 0.1, 14), '#e8b06a', [0, 3.45, 0], [0, 0, 0], { traco: 0 }); for (let i = 0; i < 5; i++) poe(cone(0.42, 1.3, 9), CASCA, [Math.cos(i * 1.26) * 1.35, 0.4, Math.sin(i * 1.26) * 1.35]); }),
  rocha: () => objeto(poe => { for (const [x, y, z, s] of [[0, 1.2, 0, 1.5], [-0.8, 0.6, 0.6, 0.8], [0.9, 0.7, 0.5, 0.9], [0.2, 2.5, -0.1, 0.9]]) poe(new THREE.DodecahedronGeometry(s), PEDRA, [x, y, z], [x, y, z], CHATO); }),
  barricada: () => objeto(poe => { for (let i = 0; i < 4; i++) { poe(cil(0.4, 0.4, 3.2, 14), i % 2 ? '#b8733c' : CASCA, [0, 0.4 + i * 0.75, 0], DEITA); for (const x of [-1.62, 1.62]) poe(cil(0.32, 0.32, 0.04, 14), MIOLO, [x, 0.4 + i * 0.75, 0], DEITA, { traco: 0 }); } for (let i = 0; i < 5; i++) poe(cone(0.17, 1.1, 9), '#dfe8fb', [-1.2 + i * 0.6, 0.8 + (i % 2) * 1.2, 0.8], [Math.PI / 2, 0, 0]); }),
  bau: () => objeto(poe => { poe(caixa(2.6, 1.4, 1.7, 0.08), CASCA, [0, 0.7, 0]); poe(cil(0.85, 0.85, 2.6, 18), '#b8733c', [0, 1.4, 0], DEITA); for (const x of [-1, 0, 1]) { poe(caixa(0.28, 1.5, 1.85, 0.05), OURO, [x, 0.72, 0]); poe(cil(0.93, 0.93, 0.28, 18), OURO, [x, 1.4, 0], DEITA); } poe(caixa(0.6, 0.6, 0.24, 0.06), '#fff0a8', [0, 1.3, 1]); }),
  gaiola: () => objeto(poe => { for (const y of [0.12, 3]) poe(caixa(2.6, 0.24, 2, 0.06), FERRO, [0, y, 0]); for (let i = 0; i < 6; i++) for (const z of [-0.9, 0.9]) poe(cil(0.08, 0.08, 2.9, 9), '#c5d0e6', [-1.2 + i * 0.48, 1.55, z]); }),
};
const RACHA = new THREE.MeshBasicMaterial({ color: '#1a0f08', side: THREE.DoubleSide });
const moldes = {}; for (const k in FORMAS) { const g = moldes[k] = FORMAS[k](); g.visible = false; const s = new THREE.Mesh(blobG, blobM); s.scale.set(4.2, 1, 3.4); s.position.y = 0.02; g.add(s);
  if (k !== 'gaiola') for (let q = 0; q < 3; q++) { const r = new THREE.Group(); r.name = 'racha' + q; const z = { tronco: 1.36, rocha: 1.75, barricada: 0.5, bau: 1.02 }[k]; let x = -0.7 + q * 0.6, y = 0.5 + (q % 2) * 0.5; for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.62), RACHA), a = (i % 2 ? 0.7 : -0.6) + q * 0.2; p.position.set(x, y, z); p.rotation.z = a; r.add(p); x -= Math.sin(a) * 0.5; y += Math.cos(a) * 0.48; } r.visible = false; g.add(r); } }
const canhoes = Array.from({ length: 3 }, () => { const g = objeto(poe => { const a = [-Math.PI / 2 + 0.35, 0, 0]; poe(cil(0.28, 0.4, 1.5, 16), '#3d4468', [0, 0.75, -0.2], a); poe(cil(0.36, 0.36, 0.2, 16), OURO, [0, 0.98, -0.85], a); poe(cil(0.2, 0.2, 0.03, 12), '#120d1f', [0, 1.02, -0.97], a, { traco: 0 }); for (const x of [-0.5, 0.5]) { poe(cil(0.45, 0.45, 0.16, 18), CASCA, [x, 0.45, 0.1], DEITA); poe(cil(0.14, 0.14, 0.22, 10), OURO, [x, 0.45, 0.1], DEITA); } }); g.visible = false; scene.add(g); return g; });
const barrilG = BONECOS.geo(poe => { poe(torno([[0, -0.52], [0.36, -0.52], [0.45, 0], [0.36, 0.52], [0, 0.52]], 18), '#e8353f'); for (const y of [-0.3, 0.3]) poe(cil(0.44, 0.44, 0.09, 18), '#4a2a35', [0, y, 0]); poe(cil(0.07, 0.07, 0.16, 8), MIOLO, [0, 0.6, 0]); });
const barris = new THREE.InstancedMesh(barrilG, BONECOS.FIXO.cor, 40), barrisT = new THREE.InstancedMesh(barrilG, BONECOS.FIXO.contorno, 40); barrisT.instanceMatrix = barris.instanceMatrix;
for (const m of [barris, barrisT]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
// marca no chão de onde o chefe vai bater
const marcaC = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#ff1f1f', transparent: true, depthWrite: false })), marcaF = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), marcaC.material);
for (const m of [marcaC, marcaF]) { m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.visible = false; scene.add(m); }

// ---------- cenários ----------
// tons: [saturação x, brilho x, matiz] aplicados só nos verdes das figuras
const CENARIOS = {
  campo: { t: 'Campos', chao: '#7cd36b', nevoa: '#63b85e', ceu: ['#0f6ffc', '#2a9bfd', '#4de3fc'], pista: '#ffffff' },
  neve: { t: 'Neve', chao: '#eaf4ff', nevoa: '#d3e6f7', ceu: ['#4f8fd0', '#8fc1ea', '#dff1ff'], pista: '#dfe9f7', tom: [0.15, 1.75, 205] },
  deserto: { t: 'Deserto', chao: '#eec983', nevoa: '#e9bd78', ceu: ['#f08a3c', '#f7b35c', '#ffe0a0'], pista: '#ffe2b8', tom: [0.8, 1.25, 40] },
  vulcao: { t: 'Vulcão', chao: '#4a3b40', nevoa: '#6b2f2a', ceu: ['#2a1020', '#6d1f22', '#e0572a'], pista: '#b39c9c', tom: [0.5, 0.45, 8] },
};
const texCen = {}; let cenario = '';
function texDoCenario(k, C, nome) {
  const im = TEX[k].image; if (!C.tom || !im.width) return TEX[k]; const id = nome + k; if (texCen[id]) return texCen[id];
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data, X = new THREE.Color(), h = {}, [ks, kl, mz] = C.tom;
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; X.setRGB(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255).getHSL(h); const a = h.h * 360; if (h.s < 0.18 || a < 55 || a > 185) continue; X.setHSL(mz / 360, Math.min(1, h.s * ks), Math.min(0.96, h.l * kl)); p[i] = X.r * 255; p[i + 1] = X.g * 255; p[i + 2] = X.b * 255; }
  g.putImageData(d, 0, 0); const t = TEX[k].clone(); t.image = c; t.needsUpdate = true; return texCen[id] = t;
}
function vesteCenario(nome, neblina) {
  const C = CENARIOS[nome]; scene.fog.near = neblina ? 30 : 55; scene.fog.far = neblina ? 92 : 130; LONGEF.set(scene.fog.near, scene.fog.far); if (cenario === nome) return; cenario = nome;
  const g = ceuC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, C.ceu[0]); gr.addColorStop(0.16, C.ceu[1]); gr.addColorStop(0.3, C.ceu[2]); gr.addColorStop(1, C.ceu[2]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); scene.background.needsUpdate = true;
  NEVOA.set(C.nevoa); scene.fog.color.set(C.nevoa); chao.material.color.set(C.chao); pista.material.color.set(C.pista); for (const k in matasM) matasM[k].material.map = texDoCenario(k, C, nome); const h = texDoCenario('horiz', C, nome); h.wrapS = THREE.MirroredRepeatWrapping; h.repeat.copy(TEX.horiz.repeat); horizonte.material.map = h;
}
vesteCenario('campo', false);


// ---------- cores do exército ----------
const vesteExercito = (cor, quem = 'besteiro') => { if (GENTE[quem]) GENTE[quem].veste(cor); }; // cor: [matiz, saturação x, brilho x], trocada só na roupa
// foto de um boneco, para os cartões
function fotoDe(M, clipe, giro) {
  const { tela } = BONECOS, w0 = tela.x, h0 = tela.y, W = 180, H = 204, rt = new THREE.WebGLRenderTarget(W, H), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 20), pai = M.mesh.parent; cena.add(M.mesh); tela.set(W, H); M.n = 0; M.add(0, 0, 0, 1, clipe, 0.2, giro, 0, 0, 0); M.fim(); cam.position.set(0, 1.05, 3.8); cam.lookAt(0, 0.72, 0);
  const al = renderer.getClearAlpha(); renderer.setClearColor('#000000', 0); renderer.setRenderTarget(rt); renderer.render(cena, cam); const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(null); renderer.setClearAlpha(al); rt.dispose(); tela.set(w0, h0); pai.add(M.mesh); M.fim();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H); for (let y = 0; y < H; y++) d.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); x.putImageData(d, 0, 0); return c.toDataURL();
}
const raioM = (() => { const s = new THREE.Shape(); [[-0.3, 0], [0.5, 3.4], [-0.1, 3.4], [0.7, 7], [-0.5, 7], [-1, 2.700], [-0.35, 2.700]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false })); m.visible = false; m.renderOrder = 6; scene.add(m); return m; })();
