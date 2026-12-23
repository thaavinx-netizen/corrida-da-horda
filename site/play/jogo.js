// Play Hordex: partida única sorteada, 3 faixas, poderes escolhidos durante a partida.
{
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), lim = (v, a, b) => Math.max(a, Math.min(b, v)), num = v => Math.round(v).toLocaleString('pt-BR');
// pista: horda no meio (de -MEIO a MEIO), uma faixa de cada lado (centro em ±LADO). O exército fica parado em z = SZ.
const MEIO = 3, LADO = 4.75, BORDA = 6.5, SZ = 2, CORRE = 9;
const MAXN = 999, MAXTIROS = 700;

// ---------- equilíbrio (medido com ferramentas/play-hordex/simula.cjs, na pasta do projeto) ----------
const ONDAS = 8, DEFESA = 20, CADENCIA = 0.42;
const QTD = [60, 130, 200, 230, 330, 420, 520, 400];        // monstros por onda
const VIDA = [1, 1.1, 1.5, 2.1, 3, 4.3, 6.2, 8.5];            // vida do monstro comum em cada onda
const OBST = [26, 60, 130, 230, 400, 650, 1000, 1500];     // vida do obstáculo
const TROPAS = [8, 10, 14, 18, 22, 28, 34, 40];            // prêmio de tropas
const CHEFE = { 3: 420, 7: 5200 };                         // vida dos chefes (ondas 4 e 8)
const VEL = 2.1, ABATES_BASE = 20, ABATES_NIVEL = 20;      // abates para o nível N: 20 + 20 × N
const DIFS = [
  { nome: 'Normal', d: 'Para aprender o caminho', cor: '#2b8a3e', vida: 1, qtd: 1, vel: 1, pts: 1, luz: [0, 0, 0] },
  { nome: 'Difícil', d: 'Horda maior e mais forte', cor: '#2f7bff', vida: 1.55, qtd: 1.1, vel: 1.05, pts: 1.5, luz: [0.02, 0.05, 0.2] },
  { nome: 'Pesadelo', d: 'Cada erro custa caro', cor: '#7a2ff0', vida: 2, qtd: 1.2, vel: 1.1, pts: 2.2, luz: [0.14, 0.02, 0.26] },
  { nome: 'Inferno', d: 'Só para os melhores', cor: '#d7263d', vida: 2.5, qtd: 1.3, vel: 1.15, pts: 3, luz: [0.32, 0.02, 0.02] },
];
// a dificuldade entra aos poucos: a 1ª onda é quase igual em todas, porque a pessoa começa com 1 soldado
const RAMPA = [0, 0.3, 0.5, 0.65, 0.8, 0.9, 1, 1], pesa = (v, o) => 1 + (v - 1) * RAMPA[Math.max(0, o)];
const PATENTES = [[0, 'Recruta'], [10000, 'Bronze'], [25000, 'Prata'], [45000, 'Ouro'], [75000, 'Platina'], [110000, 'Diamante'], [150000, 'Lenda']];
// DURA: 'partida' = poderes zeram a cada partida; 'temporada' = ficam guardados e valem menos por nível (primeiro número de v)
const DURA = 'partida', T = DURA === 'partida' ? 1 : 0, TETO = [[10, 3], [5, 3]][T], A_CADA = [10, 4][T];
const abatesPara = N => T ? ABATES_BASE + ABATES_NIVEL * N : 40 + 8 * N;

// ---------- cena ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#0f6ffc'); gr.addColorStop(0.16, '#2a9bfd'); gr.addColorStop(0.3, '#4de3fc'); gr.addColorStop(1, '#4de3fc'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  scene.background = new THREE.CanvasTexture(c); }
const NEVOA = new THREE.Color('#63b85e'); scene.fog = new THREE.Fog(NEVOA, 55, 130);
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 200);
const luzes = () => { const s = new THREE.DirectionalLight('#fff3d6', 0.85); s.position.set(-10, 22, 14); return [new THREE.HemisphereLight('#ffffff', '#6fb35a', 0.8), s]; };
scene.add(...luzes());

const TEX = {};
for (const k in IMAGENS) { const im = new Image(), tx = new THREE.Texture(im); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false; im.onload = () => { tx.needsUpdate = true; }; im.src = IMAGENS[k].src; TEX[k] = tx; }
const aspect = k => IMAGENS[k].w / IMAGENS[k].h;
const mat = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.85 }, extra));
const dummy = new THREE.Object3D();

const chao = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#7cd36b')); chao.rotation.x = -Math.PI / 2; chao.position.set(0, -0.03, -80); scene.add(chao);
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

const blobM = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }), blobG = new THREE.CircleGeometry(0.5, 14); blobG.rotateX(-Math.PI / 2);
const DECO = [['c_arvore_verde', 4.2, 6], ['c_arvore_outono', 4, 3], ['c_pinheiro', 4.8, 6], ['c_arbusto', 1.4, 4], ['c_arbusto_flores', 1.4, 3], ['c_arbusto_frutas', 1.4, 2], ['c_rocha_grande', 2.2, 3], ['c_pedra_media', 1.2, 2], ['c_toco', 1, 2], ['c_barril', 1.1, 1], ['c_caixa', 1, 1], ['c_placa', 1.6, 1], ['c_cerca', 1, 3]];
const decoLista = DECO.flatMap(([k, h, w]) => Array(w).fill([k, h])), matas = [];
for (let i = 0; i < 74; i++) {
  const [k, h] = decoLista[i % decoLista.length], g = new THREE.PlaneGeometry(h * aspect(k), h); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: TEX[k], alphaTest: 0.5, side: THREE.DoubleSide })), s = new THREE.Mesh(blobG, blobM), o = new THREE.Group();
  s.position.y = 0.02; s.scale.set(h * aspect(k) * 0.9, 1, h * 0.4); o.add(m, s); o.position.set((i % 2 ? 1 : -1) * rnd(h > 3 ? 9.2 : 7.7, 21), 0, rnd(-115, 14)); o.scale.setScalar(rnd(0.85, 1.35)); scene.add(o); matas.push({ o, m });
}

// ---------- modelos 3D ----------
function leGLB(nome, pronto) {
  try { window.createImageBitmap = undefined; } catch (e) {} // textura por <img>: funciona em qualquer WebView
  const bin = atob(MODELOS[nome]), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(buf.buffer, '', pronto, e => console.error('modelo', nome, e));
}
// Cada quadro da animação é calculado uma vez, ao abrir, e guardado em uma textura: uma multidão inteira sai em um único desenho.
const FPS = 15, LARG = 1024;
function assa(g, alt, CL, MAX) { // CL: nome do clipe -> { de: animações tocadas juntas, fica: não repete }
    const raiz = g.scene, partes = []; let V = 0, mapa = null;
    raiz.updateMatrixWorld(true);
    raiz.traverse(m => { if (m.isMesh) { partes.push({ m, v0: V }); V += m.geometry.attributes.position.count; mapa = mapa || m.material.map; } });
    const val = (a, i, c) => { const v = (a.isInterleavedBufferAttribute ? a.data.array[i * a.data.stride + a.offset + c] : a.array[i * a.itemSize + c]); // a r128 não desfaz a normalização
      const A = a.isInterleavedBufferAttribute ? a.data.array : a.array;
      return !a.normalized ? v : A instanceof Int16Array ? v / 32767 : A instanceof Int8Array ? v / 127 : A instanceof Uint16Array ? v / 65535 : v / 255; };
    const uv = new Float32Array(V * 2), id = new Float32Array(V), glow = new Float32Array(V), pos = new Float32Array(V * 3), ind = [];
    for (const p of partes) {
      const G = p.m.geometry, N = G.attributes.position.count, a = G.attributes, sk = p.m.isSkinnedMesh; p.N = N;
      p.p = new Float32Array(N * 3); p.n = new Float32Array(N * 3); if (sk) { p.j = new Uint16Array(N * 4); p.w = new Float32Array(N * 4); }
      for (let i = 0; i < N; i++) {
        for (let c = 0; c < 3; c++) { p.p[i * 3 + c] = val(a.position, i, c); p.n[i * 3 + c] = val(a.normal, i, c); }
        if (sk) for (let c = 0; c < 4; c++) { p.j[i * 4 + c] = val(a.skinIndex, i, c); p.w[i * 4 + c] = val(a.skinWeight, i, c); }
        if (a.uv && p.m.material.map) { uv[(p.v0 + i) * 2] = val(a.uv, i, 0); uv[(p.v0 + i) * 2 + 1] = val(a.uv, i, 1); }
        id[p.v0 + i] = p.v0 + i; glow[p.v0 + i] = p.m.material.map ? 0 : 1; // sem textura = olhos acesos
      }
      for (let i = 0; i < G.index.count; i++) ind.push(G.index.getX(i) + p.v0);
    }
    const clipes = {}; let F = 0;
    for (const k in CL) { const cs = CL[k].de.map(n => g.animations.find(a => a.name === n)), d = Math.max(...cs.map(c => c.duration)), n = Math.max(2, Math.round(d * FPS)); clipes[k] = { cs, f0: F, n, d, fica: CL[k].fica }; F += n; }
    const D = new Float32Array(LARG * Math.ceil(F * V / LARG) * 4), mix = new THREE.AnimationMixer(raiz), M = new THREE.Matrix4(), s = 1 / alt, oct = v => Math.round((v * 0.5 + 0.5) * 255);
    for (const k in clipes) {
      const C = clipes[k]; mix.stopAllAction(); for (const c of C.cs) mix.clipAction(c).reset().play();
      for (let f = 0; f < C.n; f++) {
        mix.setTime(C.fica ? f / (C.n - 1) * C.d * 0.999 : f / C.n * C.d); raiz.updateMatrixWorld(true);
        for (const p of partes) {
          const E = p.m.isSkinnedMesh ? p.m.skeleton.bones.map((b, i) => M.multiplyMatrices(b.matrixWorld, p.m.skeleton.boneInverses[i]).multiply(p.m.bindMatrix).elements.slice()) : [p.m.matrixWorld.elements];
          for (let i = 0; i < p.N; i++) {
            const x = p.p[i * 3], y = p.p[i * 3 + 1], z = p.p[i * 3 + 2], a = p.n[i * 3], b = p.n[i * 3 + 1], c = p.n[i * 3 + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, H = 0;
            for (let q = 0; q < (p.j ? 4 : 1); q++) {
              const w = p.j ? p.w[i * 4 + q] : 1; if (!w) continue; const e = E[p.j ? p.j[i * 4 + q] : 0];
              X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
              A += w * (e[0] * a + e[4] * b + e[8] * c); B += w * (e[1] * a + e[5] * b + e[9] * c); H += w * (e[2] * a + e[6] * b + e[10] * c);
            }
            const l = Math.hypot(A, B, H) || 1, t = ((C.f0 + f) * V + p.v0 + i) * 4; D[t] = X * s; D[t + 1] = Y * s; D[t + 2] = Z * s; D[t + 3] = oct(A / l) + oct(B / l) * 256 + oct(H / l) * 65536;
          }
        }
      }
    }
    const alto = D.length / 4 / LARG, tx = new THREE.DataTexture(D, LARG, alto, THREE.RGBAFormat, THREE.FloatType); tx.minFilter = tx.magFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true;
    const geo = new THREE.BufferGeometry(), din = q => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * q), q); a.setUsage(THREE.DynamicDrawUsage); return a; }; geo.setIndex(ind);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('aId', new THREE.BufferAttribute(id, 1)); geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); const anim = din(3), luz = din(3); geo.setAttribute('aAnim', anim); geo.setAttribute('aLuz', luz);
    if (mapa) mapa.encoding = THREE.LinearEncoding;
    const m = new THREE.MeshLambertMaterial({ color: '#c4beb6', map: mapa, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      sh.uniforms.vat = { value: tx }; sh.uniforms.vatN = { value: new THREE.Vector3(V, LARG, alto) };
      sh.vertexShader = `uniform highp sampler2D vat; uniform vec3 vatN; attribute float aId, aGlow; attribute vec3 aAnim, aLuz; varying vec3 vLuz; varying float vGlow;
vec4 quadro(float f) { float i = f * vatN.x + aId, y = floor(i / vatN.y); return texture2D(vat, (vec2(i - y * vatN.y, y) + 0.5) / vatN.yz); }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', `vec4 q0 = quadro(aAnim.x), q1 = quadro(aAnim.y); vLuz = aLuz; vGlow = aGlow;
vec3 objectNormal = vec3(mod(q0.w, 256.0), mod(floor(q0.w / 256.0), 256.0), floor(q0.w / 65536.0)) / 127.5 - 1.0;`).replace('#include <begin_vertex>', 'vec3 transformed = mix(q0.xyz, q1.xyz, aAnim.z);');
      sh.fragmentShader = 'varying vec3 vLuz; varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vLuz + vGlow * vec3(0.6, 0.5, 0.0);');
    };
    const mesh = new THREE.InstancedMesh(geo, m, MAX), o = new THREE.Object3D(); mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
    return { mesh, n: 0, MAX,
      // clipe que repete: p em voltas; clipe que fica: p de 0 a 1
      add(x, y, z, h, clipe, p, giro, r, g, b) {
        if (this.n >= MAX) return; const C = clipes[clipe], f = C.fica ? lim(p, 0, 1) * (C.n - 1) : (p - Math.floor(p)) * C.n, a = Math.min(C.n - 1, Math.floor(f)), i = this.n++;
        anim.setXYZ(i, C.f0 + a, C.f0 + (C.fica ? Math.min(C.n - 1, a + 1) : (a + 1) % C.n), f - a); luz.setXYZ(i, r, g, b); o.position.set(x, y, z); o.rotation.set(0, giro, 0); o.scale.setScalar(h); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      },
      fim() { mesh.count = this.n; this.n = 0; mesh.instanceMatrix.needsUpdate = anim.needsUpdate = luz.needsUpdate = true; } };
}
// tipos de monstro: vida em relação ao comum da onda, altura, altura do modelo original
const TIPOS = [{ k: 'lacaio', v: 1, h: 1.2, alt: 2.129 }, { k: 'ladino', v: 1, h: 1.25, alt: 2.256 }, { k: 'mago', v: 1.6, h: 1.35, alt: 2.593 }, { k: 'guerreiro', v: 2.4, h: 1.45, alt: 2.575 }];
const HORDA = [], ELITE = 1.9, altura = e => TIPOS[e.k].h * (e.elite ? ELITE : 1);
let SOLDADO = null, perto = 150; // perto: quantos monstros da frente usam o modelo completo
// Multidão ao fundo: fotos dos próprios modelos correndo, viradas para a câmera. Custa quase nada, então a horda pode ter centenas.
const FUNDO = (() => {
  const Q = 8, LADOQ = 128, MAX = 1200, rt = new THREE.WebGLRenderTarget(Q * LADOQ, 4 * LADOQ, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const base = new THREE.PlaneGeometry(1.5, 1.5), geo = new THREE.InstancedBufferGeometry(), din = q => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * q), q); a.setUsage(THREE.DynamicDrawUsage); return a; };
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv); const P = din(4), L = din(4); geo.setAttribute('aP', P); geo.setAttribute('aL', L);
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, nev: { value: NEVOA } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP, aL; varying vec2 vU; varying vec3 vL; varying float vZ; void main() { float q = mod(aP.w, 8.0), k = floor(aP.w / 8.0); vU = (vec2(q, k) + uv) / vec2(8.0, 4.0); vL = aL.rgb;
      vec4 v = viewMatrix * vec4(aP.x, aP.z * 0.5, aP.y, 1.0); v.xy += position.xy * aP.z; vZ = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform sampler2D t; uniform vec3 nev; varying vec2 vU; varying vec3 vL; varying float vZ; void main() { vec4 c = texture2D(t, vU); if (c.a < 0.4) discard; gl_FragColor = vec4(mix(c.rgb / c.a + vL, nev, smoothstep(55.0, 130.0, vZ)), 1.0); }' });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; geo.instanceCount = 0; scene.add(mesh); let n = 0;
  return {
    fotografa() {
      const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.75, 0.75, 0.75, -0.75, 0.1, 20), a = 0.38; cena.add(...luzes()); cam.position.set(0, 0.5 + Math.sin(a) * 5, Math.cos(a) * 5); cam.lookAt(0, 0.5, 0);
      const cor = new THREE.Color(); renderer.getClearColor(cor); const al = renderer.getClearAlpha(); renderer.setClearColor('#000000', 0); renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.clear();
      HORDA.forEach((H, k) => { cena.add(H.mesh); for (let q = 0; q < Q; q++) { H.add(0, 0, 0, 1, 'anda', q / Q, 0, 0, 0, 0); H.fim(); rt.viewport.set(q * LADOQ, k * LADOQ, LADOQ, LADOQ); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(cena, cam); } scene.add(H.mesh); });
      renderer.setRenderTarget(null); renderer.autoClear = true; renderer.setClearColor(cor, al);
    },
    add(x, z, h, k, fase, r, g, b) { if (n >= MAX) return; P.setXYZW(n, x, z, h, k * 8 + Math.floor((fase - Math.floor(fase)) * 8)); L.setXYZW(n++, r, g, b, 0); },
    fim() { geo.instanceCount = n; n = 0; P.needsUpdate = L.needsUpdate = true; } };
})();
const sombras = new THREE.InstancedMesh(blobG, blobM, 500); sombras.frustumCulled = false; sombras.count = 0; scene.add(sombras); let nSom = 0;
const sombra = (x, z, s) => { if (nSom >= 500) return; dummy.position.set(x, 0.03, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s * 0.6); dummy.updateMatrix(); sombras.setMatrixAt(nSom++, dummy.matrix); };
const aneis = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 28), new THREE.MeshBasicMaterial({ color: '#ff3d3d', transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.visible = false; scene.add(m); return m; });

const orc = new THREE.Group(); let orcA = null; orc.visible = false; scene.add(orc);
let faltam = 6; const pronto = () => { if (--faltam) return; FUNDO.fotografa(); $('carrega').hidden = true; };
const PASSOS = { anda: { de: ['run'] }, bate: { de: ['attack'], fica: 1 }, morre: { de: ['die'], fica: 1 } };
TIPOS.forEach((E, i) => setTimeout(() => leGLB(E.k, g => { HORDA[i] = assa(g, E.alt, PASSOS, 170); pronto(); }), 30 + i * 40));
setTimeout(() => leGLB('besteiro', g => {
  g.scene.traverse(o => { if (o.isMesh && (o.name.includes('Crossbow') || (o.parent && o.parent.name.includes('Crossbow')))) (o.name.includes('Crossbow') ? o : o.parent).scale.multiplyScalar(1.45); });
  SOLDADO = assa(g, 2.236, { corre: { de: ['pernas', 'tronco'] }, atira: { de: ['tronco'] } }, 70); SOLDADO.mesh.material.color.set('#e6e6e6'); pronto();
}), 200);
setTimeout(() => leGLB('orc', g => {
  const mats = []; g.scene.scale.multiplyScalar(1.5 / 3.042); g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material.metalness = 0; o.material.roughness = 0.85; if (o.material.map) o.material.map.encoding = THREE.LinearEncoding; mats.push(o.material); } });
  const mix = new THREE.AnimationMixer(g.scene), acts = {}; for (const c of g.animations) acts[c.name] = mix.clipAction(c); acts.die.setLoop(THREE.LoopOnce); acts.die.clampWhenFinished = true; orc.add(g.scene); let agora = '';
  orcA = { mix, mats, toca(k) { if (k === agora) return; if (acts[agora]) acts[agora].fadeOut(0.12); acts[k].reset().fadeIn(agora ? 0.12 : 0).play(); agora = k; } }; pronto();
}), 240);

// ---------- exército em formação ----------
// Até 36 soldados aparecem um a um. Acima disso, grupos de 10 (e de 100) viram um soldado maior.
const FUSAO = [{ v: 100, h: 2.9 }, { v: 10, h: 2 }, { v: 1, h: 1.3 }], MAXU = 60;
const ux = new Float32Array(MAXU), uz = new Float32Array(MAXU).fill(SZ), px = new Float32Array(MAXU), pz = new Float32Array(MAXU), uh = new Float32Array(MAXU);
let unid = [], raio = 0.35;
function formacao() {
  const cem = n > 360 ? Math.floor((n - 260) / 100) : 0, r = n - cem * 100, dez = Math.min(Math.floor(r / 10), Math.max(0, Math.ceil((r - 36) / 9))); unid = [];
  for (let i = 0; i < cem; i++) unid.push(0); for (let i = 0; i < dez; i++) unid.push(1); for (let i = r - dez * 10; i > 0 && unid.length < MAXU; i--) unid.push(2);
  let area = 0; unid.forEach((t, i) => { const w = (FUSAO[t].h / 1.3) ** 1.7, d = i ? 0.47 * Math.sqrt(area + (w - 1) / 2) : 0; px[i] = Math.cos(i * 2.39996) * d; pz[i] = Math.sin(i * 2.39996) * d * 0.85; area += w; });
  raio = 0.4 * Math.sqrt(area || 1) + 0.3;
}

// ---------- efeitos ----------
let mudo = false; // simulação: sem efeitos
const col = c => new THREE.Color(c), VERM = col('#ff3d5a'), AZUL = col('#2f7bff'), AMAR = col('#ffd23f'), BRAN = col('#ffffff'), MADE = col('#8a5a34');
const flechaG = new THREE.PlaneGeometry(0.85, 0.85 / aspect('flecha')); flechaG.rotateZ(Math.PI / 2); flechaG.rotateX(-Math.PI / 2 + 0.5);
const flechas = new THREE.InstancedMesh(flechaG, new THREE.MeshBasicMaterial({ map: TEX.flecha, alphaTest: 0.3, side: THREE.DoubleSide }), MAXTIROS); flechas.frustumCulled = false; flechas.count = 0; scene.add(flechas);
const rastroG = new THREE.PlaneGeometry(0.09, 2.2); rastroG.rotateX(-Math.PI / 2); rastroG.translate(0, 0, 1.3);
const rastros = new THREE.InstancedMesh(rastroG, new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.6, depthWrite: false }), MAXTIROS); rastros.instanceMatrix = flechas.instanceMatrix; rastros.frustumCulled = false; rastros.count = 0; scene.add(rastros);
const lascas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial(), 400); lascas.frustumCulled = false; lascas.count = 0; lascas.setColorAt(0, BRAN); scene.add(lascas);
let ps = [], shake = 0;
function burst(x, y, z, c, k, pow = 1) { if (mudo) return; for (let i = 0; i < k && ps.length < 400; i++) ps.push({ x, y, z, vx: rnd(-4, 4) * pow, vy: rnd(3, 8) * pow, vz: rnd(-4, 4) * pow, life: rnd(0.4, 0.8), max: 0.8, c }); }
const fxPool = Array.from({ length: 50 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); sp.visible = false; sp.renderOrder = 5; scene.add(sp); return { sp, life: 0 }; });
function sfx(k, x, y, z, s = 1, life = 0.35, vy = 0, grow = 0.6) {
  if (mudo) return; const f = fxPool.find(f => f.life <= 0); if (!f) return;
  f.sp.material.map = TEX[k]; f.sp.material.needsUpdate = true; f.sp.position.set(x, y, z); f.sp.visible = true; f.sp.material.rotation = rnd(-0.3, 0.3); Object.assign(f, { life, max: life, s, ar: aspect(k), vy, grow }); f.sp.scale.set(s * f.ar, s, 1);
}
const v3 = new THREE.Vector3(), tela = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight]; };
const textos = [];
function texto(txt, x, y, z, cor) { if (mudo) return; if (textos.length > 14) textos.shift().d.remove(); const d = document.createElement('div'); d.className = 'fx'; d.textContent = txt; d.style.color = cor; $('hud').appendChild(d); textos.push({ d, x, y, z, life: 1 }); }
let avisoT = 0; function aviso(t, s = '') { if (mudo) return; $('aviso').innerHTML = t + (s ? `<small>${s}</small>` : ''); $('aviso').style.opacity = 1; avisoT = 1.9; }
// número de vida em cima de elites, chefes e obstáculos
const rotulos = Array.from({ length: 14 }, () => { const d = document.createElement('div'); d.className = 'vida'; d.innerHTML = '<span></span><u><i></i></u>'; d.style.display = 'none'; $('rotulos').appendChild(d); return { d, s: d.firstChild, i: d.querySelector('i'), v: -1, c: '' }; });
let nRot = 0;
function rotulo(cls, x, y, z, hp, max) {
  const r = rotulos[nRot++]; if (!r) return; const [a, b] = tela(x, y, z), v = Math.max(1, Math.ceil(hp)); r.d.style.display = ''; r.d.style.transform = `translate(${a}px,${b}px) translate(-50%,-100%)`;
  if (r.c !== cls) r.d.className = 'vida ' + (r.c = cls); if (r.v !== v) { r.v = v; r.s.textContent = num(v); r.i.style.width = lim(hp / max * 100, 3, 100) + '%'; }
}

// ---------- painéis (portões e prêmios) ----------
const painelG = new THREE.PlaneGeometry(2.7, 1.25), texPainel = {};
function painelTex(t, cor) {
  if (texPainel[t + cor]) return texPainel[t + cor]; const c = document.createElement('canvas'); c.width = 270; c.height = 125; const g = c.getContext('2d');
  g.fillStyle = cor; g.fillRect(0, 0, 270, 125); g.fillStyle = '#ffffff30'; g.fillRect(0, 0, 270, 40); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(5, 5, 260, 115);
  g.font = `800 ${t.length > 5 ? 50 : 82}px "Baloo 2", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#1d2440'; g.lineWidth = 12; g.strokeText(t, 135, 70); g.fillStyle = '#fff'; g.fillText(t, 135, 70); return texPainel[t + cor] = new THREE.CanvasTexture(c);
}
const livres = [];
function painel(t, cor) { const m = livres.pop() || new THREE.Mesh(painelG, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.map = painelTex(t, cor); m.material.needsUpdate = true; m.visible = true; m.scale.setScalar(1); scene.add(m); return m; }
const largaPainel = m => { scene.remove(m); livres.push(m); };
// obstáculos: tronco gigante, rocha ou barricada
const CASCA = mat('#8a5a34'), MIOLO = mat('#d9a866'), PEDRA = mat('#8f96a3'), FERRO = mat('#5a4030');
const FORMAS = {
  tronco() { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 3.4, 10), CASCA), c = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.1, 10), MIOLO); t.position.y = 1.7; c.position.y = 3.42; g.add(t, c); for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 5), CASCA); r.position.set(Math.cos(i * 1.26) * 1.35, 0.4, Math.sin(i * 1.26) * 1.35); g.add(r); } return g; },
  rocha() { const g = new THREE.Group(); for (const [x, y, z, s] of [[0, 1.2, 0, 1.5], [-0.8, 0.6, 0.6, 0.8], [0.9, 0.7, 0.5, 0.9], [0.2, 2.5, -0.1, 0.9]]) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s), PEDRA); r.position.set(x, y, z); r.rotation.set(x, y, z); g.add(r); } return g; },
  barricada() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 3.2, 8), CASCA); t.rotation.z = Math.PI / 2; t.position.set(0, 0.4 + i * 0.75, 0); g.add(t); } for (let i = 0; i < 5; i++) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.1, 5), FERRO); e.rotation.x = Math.PI / 2; e.position.set(-1.2 + i * 0.6, 0.8 + (i % 2) * 1.2, 0.8); g.add(e); } return g; },
};
const moldes = {}; for (const k in FORMAS) { moldes[k] = FORMAS[k](); moldes[k].visible = false; const s = new THREE.Mesh(blobG, blobM); s.scale.set(4.2, 1, 3.4); s.position.y = 0.02; moldes[k].add(s); }

// ---------- poderes ----------
const ICONES = {
  pontas: '<path d="M12 2l5 8-5 3-5-3zM12 13v9M8 19l4-3 4 3"/>',
  maos: '<path d="M3 6h9M2 12h7M3 18h9M13 5l7 7-7 7"/>',
  olho: '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="3"/>',
  certeiro: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l9-9"/>',
  elites: '<path d="M4 18h16M4 15l-1-9 5 4 4-7 4 7 5-4-1 9z"/>',
  chefes: '<path d="M5 11a7 7 0 0 1 14 0c0 3-1 4-3 5v4H8v-4c-2-1-3-2-3-5zM9 11h1M14 11h1M12 16v4M4 7L2 3M20 7l2-4"/>',
  perfura: '<circle cx="12" cy="12" r="6"/><path d="M2 12h20M18 8l4 4-4 4"/>',
  dupla: '<path d="M4 16L16 4M10 4h6v6M9 21L21 9M21 15V9h-6"/>',
  longo: '<path d="M7 3c9 3 9 15 0 18M7 3v18M3 12h18M17 8l4 4-4 4"/>',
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
const CORES = { ataque: '#d7263d', exercito: '#2b8a3e', defesa: '#2f7bff', sorte: '#b97a00', especial: '#7a2ff0' };
const pct = (s = '+') => v => s + v.toLocaleString('pt-BR') + '%', mais = v => '+' + v;
// v: efeito por nível [temporada, partida]
const PODERES = {
  pontas: { g: 'ataque', t: 'Pontas Afiadas', d: 'Dano das flechas', v: [3, 20], f: pct() },
  maos: { g: 'ataque', t: 'Mãos Rápidas', d: 'Velocidade de tiro', v: [3, 15], f: pct() },
  olho: { g: 'ataque', t: 'Olho de Águia', d: 'Chance de causar dano em dobro', v: [2, 10], f: pct() },
  certeiro: { g: 'ataque', t: 'Golpe Certeiro', d: 'Força do dano em dobro', v: [10, 40], f: pct(), pede: 'olho' },
  elites: { g: 'ataque', t: 'Caçador de Elites', d: 'Dano em elites', v: [5, 35], f: pct() },
  chefes: { g: 'ataque', t: 'Caçador de Chefes', d: 'Dano em chefes', v: [4, 30], f: pct() },
  perfura: { g: 'ataque', t: 'Flecha Perfurante', d: 'Chance de atravessar o monstro', v: [2, 14], f: pct() },
  dupla: { g: 'ataque', t: 'Flecha Dupla', d: 'Chance de atirar duas flechas', v: [2, 14], f: pct() },
  longo: { g: 'ataque', t: 'Arco Longo', d: 'Alcance das flechas', v: [3, 12], f: pct() },
  emboscada: { g: 'ataque', t: 'Emboscada', d: 'Dano em monstro com a vida cheia', v: [5, 28], f: pct() },
  golpe: { g: 'ataque', t: 'Golpe Final', d: 'Dano em monstro com menos de meia vida', v: [4, 28], f: pct() },
  larga: { g: 'ataque', t: 'Flecha Larga', d: 'Área de acerto das flechas', v: [3, 20], f: pct() },
  negocio: { g: 'ataque', t: 'Quebra Tudo', d: 'Dano nos obstáculos', v: [4, 35], f: pct(), i: 'explode' },
  recrutas: { g: 'exercito', t: 'Recrutas', d: 'Tropas na hora', v: [1, 6], f: mais },
  portao: { g: 'exercito', t: 'Portão Generoso', d: 'Chance de o portão dar tropas em dobro', v: [3, 20], f: pct() },
  reforcos: { g: 'exercito', t: 'Reforços', d: 'Chance de ganhar 1 tropa por abate', v: [0.2, 1], f: pct() },
  armadura: { g: 'defesa', t: 'Armadura', d: 'Chance de não perder a tropa no contato', v: [2, 10], f: pct() },
  pesado: { g: 'defesa', t: 'Escudo Pesado', d: 'Tropas que elites e chefes derrubam', v: [4, 15], f: pct('−') },
  muralha: { g: 'defesa', t: 'Muralha', d: 'Defesa na hora', v: [1, 5], f: mais },
  vigia: { g: 'defesa', t: 'Vigia', d: 'Chance de não perder defesa quando um monstro passa', v: [2, 12], f: pct() },
  lama: { g: 'defesa', t: 'Chão de Lama', d: 'Velocidade dos monstros', v: [1, 5], f: pct('−') },
  veterano: { g: 'sorte', t: 'Veterano', d: 'Quanto cada abate enche a barra', v: [2, 10], f: pct() },
  explode: { g: 'especial', t: 'Corpo Explosivo', d: 'Chance de o monstro explodir ao morrer', v: [12, 12], f: pct() },
  ricochete: { g: 'especial', t: 'Ricochete', d: 'Chance de a flecha pular para outro monstro', v: [12, 20], f: pct() },
  tempestade: { g: 'especial', t: 'Tempestade', d: 'Raio em área no monstro mais próximo', v: [1, 1], f: v => `a cada ${4 - v} s` },
  gelo: { g: 'especial', t: 'Flecha de Gelo', d: 'Chance de congelar e fazer receber mais dano', v: [6, 6], f: pct() },
  fogo: { g: 'especial', t: 'Flecha de Fogo', d: 'Queima quem foi atingido por 3 s', v: [1, 1], f: v => 'força ' + v },
  chuva: { g: 'especial', t: 'Chuva de Flechas', d: 'Flechas que caem do céu a cada 8 s', v: [12, 12], f: mais },
  leque: { g: 'especial', t: 'Tiro em Leque', d: 'Flechas na diagonal, que alcançam outras faixas', v: [2, 2], f: mais },
  furia: { g: 'especial', t: 'Fúria', d: 'Velocidade de tiro por 6 s ao matar elite', v: [25, 40], f: pct() },
  sagrado: { g: 'especial', t: 'Escudo Sagrado', d: 'Monstros bloqueados em cada onda', v: [1, 8], f: v => '' + v },
  fenix: { g: 'especial', t: 'Fênix', d: 'Uma vez, o exército renasce com tropas', v: [10, 20], f: v => '' + v },
  dourado: { g: 'especial', t: 'Portão Dourado', d: 'Chance de o portão dar +5', v: [10, 10], f: pct() },
  destino: { g: 'especial', t: 'Flecha do Destino', d: 'Vida dos chefes', v: [8, 15], f: pct('−') },
};
const CHAVE = 'playhordex', salvo = { v: 1, rec: [0, 0, 0, 0], venceu: [0, 0, 0, 0], jogos: 0, dif: 0, rl: null };
try { Object.assign(salvo, JSON.parse(localStorage.getItem(CHAVE))); } catch (e) {}
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch (e) {} };
const novoRl = () => ({ n: 0, a: 0, p: {}, f: [], o: null }); // nível, abates na barra, poderes, escolhas pendentes, opções sorteadas
let rl = novoRl();
const teto = k => PODERES[k].g === 'especial' ? TETO[1] : TETO[0], val = (k, l) => PODERES[k].v[T] * l, pw = k => rl.p[k] ? val(k, rl.p[k]) : 0, pp = k => pw(k) / 100, sorte = p => p > 0 && Math.random() < p;
const icone = k => `<span class="mi" style="background:${CORES[PODERES[k].g]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[PODERES[k].i || k]}</svg></span>`;
let escolhendo = false, depois = null, ritmo = 1, escolhaEm = 0, nivelSujo = true;
function contaAbate(e) {
  abates++; if (e.elite && pw('furia')) furiaT = 6; if (sorte(pp('reforcos'))) { ganhaTropas(1); texto('+1', squadX, 2.4, SZ, '#bfe0ff'); }
  rl.a += 1 + pp('veterano'); nivelSujo = true; while (rl.a >= abatesPara(rl.n + 1)) { rl.a -= abatesPara(rl.n + 1); rl.n++; rl.f.push(rl.n % A_CADA ? 'n' : 'e'); }
}
function oferece(d) {
  if (escolhendo) return;
  while (rl.f.length && !rl.o) {
    const esp = rl.f[0] === 'e', L = Object.keys(PODERES).filter(k => (PODERES[k].g === 'especial') === esp && (rl.p[k] || 0) < teto(k) && (!PODERES[k].pede || rl.p[PODERES[k].pede]));
    if (L.length) { rl.o = []; while (rl.o.length < 3 && L.length) rl.o.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); } else { rl.f.shift(); pontos += 200 * dif.pts; }
  }
  if (!rl.f.length) { if (d) d(); return; }
  escolhendo = true; depois = d || null; drag = false; if (mudo) return;
  const tipo = rl.f[0], esp = tipo === 'e'; $('escolha').classList.toggle('esp', esp); $('eT').textContent = tipo === 'p' ? 'Prêmio!' : `Nível ${rl.n - rl.f.filter(f => f !== 'p').length + 1}!`; $('eS').textContent = esp ? 'Escolha um poder especial' : 'Escolha um poder';
  $('cartas').innerHTML = rl.o.map(k => { const P = PODERES[k], l = rl.p[k] || 0; return `<button data-k="${k}">${icone(k)}<span><em>${l + 1}/${teto(k)}</em>${P.t}<small>${P.d}: ${l && !P.g.startsWith('x') && k !== 'recrutas' && k !== 'muralha' ? P.f(val(k, l)) + ' → ' : ''}<b>${P.f(val(k, k === 'recrutas' || k === 'muralha' ? 1 : l + 1))}</b></small></span></button>`; }).join('');
  $('escolha').hidden = false; escolhaEm = performance.now();
}
function pega(k) {
  if (!escolhendo || !rl.o || !rl.o.includes(k)) return; rl.p[k] = (rl.p[k] || 0) + 1; rl.f.shift(); rl.o = null;
  if (k === 'recrutas') ganhaTropas(val(k, 1)); if (k === 'muralha') defesa += val(k, 1); if (k === 'sagrado') sagrado += val(k, 1); if (k === 'fenix' && rl.p[k] === 1) fenix = true;
  sfx('brilho', squadX, 1.4, SZ - 0.5, 2.4, 0.5, 0, 0.8); const d = depois; escolhendo = false; depois = null; $('escolha').hidden = true; ritmo = 0.15; nivelSujo = true; oferece(d);
}
$('cartas').addEventListener('click', e => { const b = e.target.closest('button'); if (b && performance.now() - escolhaEm > 500) pega(b.dataset.k); }); // meio segundo: quem estava arrastando não escolhe sem querer

// ---------- partida ----------
let estado = 'menu', dif = DIFS[0], nd = 0, plano = [], onda = -1, ondaT = 0, corre = 0, limpaT = 0, tempo = 0, t = 0, pausado = false;
let n = 1, defesa = DEFESA, squadX = 0, alvoX = 0, faixa = 0, tiroT = 0, pontos = 0, abates = 0, maxTropas = 1, hpOnda = 1;
let sagrado = 0, fenix = false, furiaT = 0, raioT = 0, chuvaT = 0;
let hordas = [], elites = [], tiros = [], mortos = [], portoes = [], obst = [], premio = null, chefe = null;
// Tudo que muda o equilíbrio (prêmios, eventos, lados) sai de um saco com o mesmo conteúdo em toda partida: só a ordem é sorteada. Assim nenhuma partida rankeada é mais fácil que outra.
const EVENTOS = { nada: ['', ''], corrida: ['Corrida!', 'eles vêm mais rápido'], elites: ['Elites!', 'a linha de frente é dura'], muralha: ['Muralha!', 'guerreiros na frente'], fartura: ['Fartura!', 'portões valem +2'], tronco: ['Caminho fechado!', 'quebre o tronco dos portões'] };
function sorteiaPartida(semente) {
  let s = semente >>> 0; const r = () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  const embaralha = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const ev = embaralha(['corrida', 'elites', 'muralha', 'fartura', 'tronco']), pr = embaralha(['poder', 'poder', 'escudo', 'tropas', 'tropas', 'tropas']), formas = embaralha(['tronco', 'rocha', 'barricada']), lados = embaralha([1, 1, 1, -1, -1, -1, -1]);
  return Array.from({ length: ONDAS }, (_, i) => ({ ev: i === 0 || i === 3 || i === 7 ? 'nada' : ev.pop(), premio: i === 0 || i === 7 ? 'tropas' : pr.pop(), lado: i ? lados.pop() : -1, forma: formas[i % 3] })); // lado: onde ficam os portões
}
function novaPartida(d, semente) {
  nd = d; dif = DIFS[d]; plano = sorteiaPartida(semente === undefined ? Math.random() * 2 ** 32 : semente); limpaCena();
  if (T) rl = novoRl(); else rl = salvo.rl || (salvo.rl = novoRl());
  n = 1; defesa = DEFESA; squadX = alvoX = 0; tiroT = 0; pontos = abates = tempo = 0; maxTropas = 1; sagrado = 0; fenix = pw('fenix') > 0; furiaT = 0; raioT = 1; chuvaT = 4; onda = -1; corre = 0.8; limpaT = 0; ritmo = 1; escolhendo = false; pausado = false; nivelSujo = true;
  uz.fill(SZ); ux.fill(0); uh.fill(0); formacao(); estado = 'jogo';
}
function limpaCena() { hordas = []; elites = []; tiros = []; mortos = []; chefe = null; orc.visible = false; tiraLaterais(); }
function tiraLaterais() { for (const p of portoes) largaPainel(p.m); portoes = []; for (const o of obst) scene.remove(o.m); obst = []; if (premio) largaPainel(premio.m); premio = null; }
function comecaOnda() {
  onda++; ondaT = 0; limpaT = 0; const P = plano[onda], ev = P.ev, C = CHEFE[onda], fv = pesa(dif.vida, onda), hp = hpOnda = VIDA[onda] * fv; sagrado = Math.max(sagrado, pw('sagrado'));
  const total = Math.round(QTD[onda] * pesa(dif.qtd, onda) * (ev === 'corrida' ? 0.72 : ev === 'elites' ? 0.7 : ev === 'fartura' ? 1.15 : 1)), nE = (onda ? 1 : 0) + (ev === 'elites' ? 3 : 0) + (onda > 4 ? 1 : 0);
  const cheio = onda < 1 ? 0.62 : onda < 3 ? 0.82 : 0.94, cols = onda < 1 ? 8 : 11, lx = (cols - 1) / 2 * 0.55, fundo = total / cols / cheio * 0.64, z0 = -38;
  const nova = [], els = []; for (let j = 0; j < nE; j++) els.push({ x: rnd(-1.6, 1.6), z: z0 - (ev === 'elites' ? 1 + j * 3 : fundo * (j + 0.6) / nE) });
  for (let l = 0; nova.length < total; l++) for (let c = 0; c < cols && nova.length < total; c++) {
    if (Math.random() > (l < 3 && ev !== 'muralha' ? cheio * (0.4 + l * 0.2) : cheio)) continue; const x = -lx + c * 0.55 + rnd(-0.12, 0.12), z = z0 - l * 0.64 + rnd(-0.15, 0.15); if (els.some(e => (e.x - x) ** 2 + (e.z - z) ** 2 < 1.3)) continue;
    const q = Math.random(), k = ev === 'muralha' && l < 3 ? 3 : q < 0.5 ? 0 : q < 0.93 - onda * 0.035 ? 1 : q < 0.96 - onda * 0.015 || onda < 2 ? 2 : 3; nova.push({ x, z, k, hp: hp * TIPOS[k].v, max: hp * TIPOS[k].v, ph: Math.random(), flash: 0, frio: 0, desc: 0, fogo: 0, past: false, ult: 0 });
  }
  for (const e of els) { const o = { ...e, k: 3, elite: true, hp: Math.round(30 * hp), ph: Math.random(), flash: 0, frio: 0, desc: 0, fogo: 0, past: false, ult: 0 }; o.max = o.hp; nova.push(o); elites.push(o); }
  nova.sort((a, b) => b.z - a.z); hordas = hordas.concat(nova);
  if (C) { const v = Math.round(C * fv * (1 - pp('destino'))); chefe = { x: 0, z: z0 - (onda === 7 ? 9 : 6), hp: v, max: v, atk: 0, flash: 0, frio: 0, desc: 0, fogo: 0, final: onda === ONDAS - 1, morre: 0 }; hordas = hordas.filter(e => (e.x) ** 2 + (e.z - chefe.z) ** 2 > 4); orc.scale.setScalar(chefe.final ? 3.6 : 2.6); orc.visible = true; orcA && orcA.toca('run'); }
  // faixas laterais
  const lx2 = P.lado * LADO, valor = ev === 'fartura' ? 2 : 1, q = Math.round(14 * (ev === 'tronco' ? 1.5 : 1));
  for (let j = 0; j < q; j++) { const g5 = sorte(pp('dourado')), v = g5 ? 5 : valor * (sorte(pp('portao')) ? 2 : 1), m = painel('+' + v, v >= 5 ? '#e89a00' : '#1f8fff'); portoes.push({ x: lx2, z: -18 - j * (ev === 'tronco' ? 3.2 : 4.6), v, m }); }
  if (ev === 'tronco') poeObst('tronco', lx2, -13, OBST[onda] * 0.4 * fv, null);
  const v = P.premio === 'tropas' ? TROPAS[onda] : P.premio === 'escudo' ? 6 + onda : 1, txt = P.premio === 'tropas' ? '+' + v : P.premio === 'escudo' ? 'ESCUDO' : 'PODER';
  poeObst(P.forma, -lx2, -15, OBST[onda] * fv, { tipo: P.premio, v, x: -lx2, z: -18, y: 4.6, solto: false, m: painel(txt, { tropas: '#e89a00', escudo: '#1fa35a', poder: '#7a2ff0' }[P.premio]) });
  aviso(C ? (chefe.final ? 'Chefão!' : 'Chefe!') : EVENTOS[ev][0] || `Onda ${onda + 1}`, C || !EVENTOS[ev][1] ? '' : EVENTOS[ev][1]);
}
function poeObst(forma, x, z, hp, pr) { const m = moldes[forma].clone(); m.visible = true; m.position.set(x, 0, z); m.rotation.y = forma === 'barricada' ? 0 : rnd(0, 6); scene.add(m); obst.push({ x, z, hp, max: hp, m, pr, treme: 0, c: forma === 'rocha' ? BRAN : MADE }); if (pr) premio = pr; }
function ganhaTropas(q) { n = Math.min(MAXN, n + q); maxTropas = Math.max(maxTropas, n); formacao(); }
function perdeTropas(q) { q = Math.min(n, q); n -= q; formacao(); return q; }
const inteiro = v => Math.floor(v) + (Math.random() < v % 1 ? 1 : 0);
function perdeDefesa(q, x) {
  if (sorte(pp('vigia'))) { texto('Vigia!', x, 1.6, SZ + 1, '#bfe0ff'); return; } if (sagrado > 0) { sagrado--; burst(x, 0.8, SZ, AMAR, 6); return; }
  defesa = Math.max(0, defesa - q); if (mudo) return; texto('-' + q, x, 1.6, SZ + 1.5, '#ff5c74'); shake = Math.max(shake, 0.3); const D = $('defesa'); D.classList.add('hit'); setTimeout(() => D.classList.remove('hit'), 180);
}

// ---------- flechas e dano ----------
function atira(x, z, f, vx = 0) { if (tiros.length < MAXTIROS) tiros.push({ x, z, vx, vz: -38, vida: 0.92 * (1 + pp('longo')), f, id: ++nTiro, pulou: false }); }
let nTiro = 0;
// quanto uma flecha de força f tira do alvo
function multi(e, tipo) {
  let q = 1 + pp('pontas'); if (tipo === 'obst') q *= 1 + pp('negocio');
  else { if (tipo === 'elite') q *= 1 + pp('elites'); if (tipo === 'chefe') q *= 1 + pp('chefes'); if (e.hp >= e.max) q *= 1 + pp('emboscada'); else if (e.hp < e.max / 2) q *= 1 + pp('golpe'); if (e.frio > 0) q *= 1.5; }
  if (sorte(pp('olho'))) q *= 2 * (1 + pp('certeiro')); return q;
}
function efeitos(e, forte) { if (rl.p.fogo) e.fogo = 3; if (rl.p.gelo && e.desc <= 0 && sorte(pp('gelo'))) { e.frio = 1.5; e.desc = forte ? 7.5 : 4; } }
// toda morte de monstro passa por aqui
function fere(e, q) {
  if (e.hp <= 0) return; e.hp -= q; e.flash = 0.07; if (e.hp > 0) return;
  contaAbate(e); pontos += (e === chefe ? (chefe.final ? 3000 : 1000) : e.elite ? 150 : 6 + 2 * onda) * dif.pts;
  if (e === chefe) { morreChefe(); return; }
  if (!mudo) {
    if (e.z > -40 && mortos.length < 70) mortos.push({ x: e.x, z: e.z, t: 0, k: e.k, elite: e.elite, giro: rnd(-0.5, 0.5), bate: false }); if (Math.random() < 0.6) burst(e.x, 0.8, e.z, BRAN, 2, 0.6);
    if (e.elite) { burst(e.x, 1.4, e.z, VERM, 26, 1.4); sfx('exG', e.x, 1.3, e.z, 3, 0.5); shake = Math.max(shake, 0.4); }
  }
  if (sorte(pp('explode'))) { sfx('exM', e.x, 0.8, e.z, 1.9, 0.3, 0, 0.8); area(e.x, e.z, 1.7, 2.5 * hpOnda, e); }
}
function area(x, z, r, q, menos) { for (const v of hordas) if (v !== menos && v.hp > 0 && (v.x - x) ** 2 + (v.z - z) ** 2 < r * r) fere(v, q); if (chefe && chefe.hp > 0 && (chefe.x - x) ** 2 + (chefe.z - z) ** 2 < (r + 1) ** 2) fere(chefe, q); }
function morreChefe() {
  burst(chefe.x, 2, chefe.z, VERM, 90, 2); burst(chefe.x, 2, chefe.z, AMAR, 50, 2); shake = 1; for (let i = 0; i < 6; i++) sfx(i % 2 ? 'exM' : 'exG', chefe.x + rnd(-2, 2), rnd(1, 4), chefe.z, rnd(1.8, 3.4), rnd(0.4, 0.8)); orcA && orcA.toca('die'); chefe.morre = 1.6;
  if (chefe.final) for (const e of hordas) if (e.hp > 0) { e.hp = 0; abates++; pontos += 6 * dif.pts; if (!mudo && mortos.length < 90) mortos.push({ x: e.x, z: e.z, t: rnd(-0.4, 0), k: e.k, elite: e.elite, giro: rnd(-0.5, 0.5), bate: false }); }
}
function quebra(o) {
  if (!mudo) { burst(o.x, 1.6, o.z, o.c, 45, 1.5); sfx('exG', o.x, 1.8, o.z, 3.4, 0.5); shake = Math.max(shake, 0.5); } scene.remove(o.m); pontos += 100 * dif.pts; if (o.pr) o.pr.solto = true;
}
// grade para achar monstros perto sem comparar todos
const GX = 8, GZ = 110, grade = new Int32Array(GX * GZ), prox = new Int32Array(3000), celX = x => lim(Math.floor(x + 4), 0, GX - 1), celZ = z => lim(Math.floor(z + 100), 0, GZ - 1);
function fazGrade() { grade.fill(-1); for (let i = 0; i < hordas.length; i++) { const e = hordas[i], c = celZ(e.z) * GX + celX(e.x); prox[i] = grade[c]; grade[c] = i; } }
function achaMonstro(b, larg) {
  const cx = celX(b.x), cz = celZ(b.z); for (const e of elites) if (e.hp > 0 && e.ult !== b.id && Math.abs(e.x - b.x) < 0.75 * larg && Math.abs(e.z - b.z) < 0.7) return e;
  const r2 = 0.2 * larg * larg; for (let z = Math.max(0, cz - 1); z <= Math.min(GZ - 1, cz + 1); z++) for (let x = Math.max(0, cx - 1); x <= Math.min(GX - 1, cx + 1); x++) for (let i = grade[z * GX + x]; i >= 0; i = prox[i]) { const e = hordas[i]; if (e.hp > 0 && !e.elite && e.ult !== b.id && (e.x - b.x) ** 2 + (e.z - b.z) ** 2 < r2) return e; }
  return null;
}
// a flecha avança; devolve true quando acaba. Força que sobra de uma morte segue para o próximo monstro.
function voa(b, dt, larg) {
  b.vida -= dt; if (b.vida <= 0) return true; const passos = Math.ceil(38 * dt / 0.6), d = dt / passos;
  for (let p = 0; p < passos; p++) {
    b.x += b.vx * d; b.z += b.vz * d;
    if (Math.abs(b.x) > MEIO) { for (const o of obst) if (o.hp > 0 && Math.abs(b.x - o.x) < 1.6 && Math.abs(b.z - o.z) < 1.3) { o.hp -= b.f * multi(o, 'obst'); o.treme = 0.1; if (Math.random() < 0.35) burst(b.x, 1.4, o.z + 1.3, o.c, 1, 0.5); if (o.hp <= 0) quebra(o); return true; } continue; }
    if (chefe && chefe.hp > 0 && Math.abs(b.x - chefe.x) < (chefe.final ? 1.7 : 1.3) * larg && Math.abs(b.z - chefe.z) < 0.9) { efeitos(chefe, true); if (Math.random() < 0.3) burst(b.x, 1.5, chefe.z + 0.8, AMAR, 1, 0.5); fere(chefe, b.f * multi(chefe, 'chefe')); return true; }
    const e = achaMonstro(b, larg); if (!e) continue;
    const m = multi(e, e.elite ? 'elite' : ''), q = b.f * m, hp = e.hp; e.ult = b.id; efeitos(e, e.elite); fere(e, q);
    if (q > hp) { b.f -= hp / m; if (b.f > 0.3) continue; }
    if (sorte(pp('perfura'))) continue;
    if (!b.pulou && sorte(pp('ricochete'))) { const v = vizinho(e); if (v) { const dx = v.x - e.x, dz = v.z - e.z, l = Math.hypot(dx, dz) || 1; b.pulou = true; b.f = Math.max(b.f, 0.6); b.vx = dx / l * 38; b.vz = dz / l * 38; b.vida = l / 38 + 0.1; continue; } }
    return true;
  }
  return false;
}
function vizinho(e) { let v = null, m = 25; const cz = celZ(e.z); for (let z = Math.max(0, cz - 3); z <= Math.min(GZ - 1, cz + 3); z++) for (let x = 0; x < GX; x++) for (let i = grade[z * GX + x]; i >= 0; i = prox[i]) { const o = hordas[i], d = (o.x - e.x) ** 2 + (o.z - e.z) ** 2; if (o !== e && o.hp > 0 && d < m && d > 0.5) { m = d; v = o; } } return v; }
const raioM = (() => { const s = new THREE.Shape(); [[-0.3, 0], [0.5, 3.4], [-0.1, 3.4], [0.7, 7], [-0.5, 7], [-1, 2.700], [-0.35, 2.700]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false })); m.visible = false; m.renderOrder = 6; scene.add(m); return m; })();
function poderesNoTempo(dt) {
  furiaT -= dt; const frente = () => { let v = null; for (const e of hordas) if (e.hp > 0 && !e.past && (!v || e.z > v.z)) v = e; return v || (chefe && chefe.hp > 0 ? chefe : null); };
  if (pw('tempestade') && (raioT -= dt) <= 0) { const v = frente(); if (v && v.z > -42) { raioT = 4 - pw('tempestade'); raioM.position.set(v.x, 0, v.z); raioM.material.opacity = 1; raioM.visible = !mudo; burst(v.x, 0.8, v.z, AMAR, 12); area(v.x, v.z, 1.8, 6 * hpOnda, null); } }
  if (pw('chuva') && (chuvaT -= dt) <= 0) { const v = frente(); if (v && v.z > -42) { chuvaT = 8; const L = hordas.filter(e => e.hp > 0 && e.z > v.z - 9); for (let i = 0; i < pw('chuva') * 2; i++) { const a = i % 6 === 5 && elites.find(e => e.hp > 0) || (chefe && i % 4 === 3 && chefe.hp > 0 ? chefe : L[Math.floor(Math.random() * L.length)]); if (a) tiros.push({ x: a.x, z: a.z, y: 8 + i * 0.3, alvo: a }); } } }
}

// ---------- regras do jogo, sem desenho ----------
function passo(dt) {
  t += dt; tempo += dt; squadX += (alvoX - squadX) * Math.min(1, dt * 12); faixa = squadX < -MEIO ? -1 : squadX > MEIO ? 1 : 0;
  const esc = faixa ? Math.min(1, 1.5 / raio) : 1, r = raio * esc;
  for (let i = 0; i < unid.length; i++) { // cada soldado corre para o seu lugar
    if (uh[i] < 0.1) { ux[i] = squadX + rnd(-0.6, 0.6); uz[i] = SZ + 0.8; } uh[i] += (FUSAO[unid[i]].h - uh[i]) * Math.min(1, dt * 9); ux[i] += (squadX + px[i] * esc - ux[i]) * Math.min(1, dt * 11); uz[i] += (SZ + pz[i] / Math.sqrt(esc) - uz[i]) * Math.min(1, dt * 11);
  }
  for (let i = unid.length; i < MAXU; i++) uh[i] = 0;
  if (corre > 0) { corre -= dt; if (corre <= 0) { corre = 0; comecaOnda(); } }
  const ws = corre > 0 ? CORRE : 0; ondaT += dt;
  // tiros: no máximo 30 flechas por salva; com mais tropas, cada flecha fica mais forte
  if (!corre && n > 0) {
    const k = Math.min(n, 30), f = n / k; tiroT += k * dt / CADENCIA * (1 + pp('maos')) * (furiaT > 0 ? 1 + pp('furia') : 1);
    while (tiroT >= 1) { tiroT--; const i = Math.floor(Math.random() * unid.length); let x = ux[i] + rnd(-0.12, 0.12); x = faixa ? lim(x, faixa * LADO - 1.4, faixa * LADO + 1.4) : lim(x, -MEIO + 0.1, MEIO - 0.1); const z = uz[i] - 0.4; atira(x, z, f); if (sorte(pp('dupla'))) atira(x + 0.25, z, f); if (rl.p.leque && Math.random() < 0.16) for (let q = 1; q <= rl.p.leque; q++) for (const s of [-1, 1]) atira(x, z, f, s * 5 * q); }
  }
  poderesNoTempo(dt); fazGrade(); const larg = 1 + pp('larga');
  for (let i = tiros.length - 1; i >= 0; i--) { const b = tiros[i]; let fim; if (b.alvo) { b.y -= 26 * dt; b.x = b.alvo.x; b.z = b.alvo.z; fim = b.y < 0.6; if (fim) fere(b.alvo, 2 * hpOnda); } else fim = voa(b, dt, larg); if (fim) { tiros[i] = tiros[tiros.length - 1]; tiros.pop(); } }
  // horda
  const vel = (VEL + 0.07 * onda) * pesa(dif.vel, onda) * (onda >= 0 && plano[onda].ev === 'corrida' ? 1.45 : 1) * (1 - pp('lama')), queima = 0.9 * pw('fogo') * hpOnda * dt; let vivos = 0;
  for (const e of hordas) {
    if (e.hp <= 0) continue; if (e.fogo > 0) { e.fogo -= dt; const f = e.flash; fere(e, e.elite ? queima * 2 : queima); e.flash = f; if (e.hp <= 0) continue; } if (e.frio > 0) e.frio -= dt; if (e.desc > 0) e.desc -= dt; e.flash -= dt;
    e.z += (e.past ? 7 : vel * (e.frio > 0 ? 0.35 : 1)) * dt + ws * dt;
    if (!e.past && n > 0 && e.z > SZ - r - 0.2 && Math.abs(e.x - squadX) < r + 0.25) {
      e.hp = 0; let q = e.elite ? inteiro((6 + 2 * onda) * (1 - pp('pesado'))) : sorte(pp('armadura')) ? 0 : 1; if (q && sagrado > 0) { sagrado--; q = 0; burst(e.x, 0.8, e.z, AMAR, 5); } q = perdeTropas(q);
      if (!mudo) { mortos.push({ x: e.x, z: e.z, t: 0.35, k: e.k, elite: e.elite, giro: 0, bate: true }); if (q) { burst(e.x, 0.5, e.z + 0.5, AZUL, 5); shake = Math.max(shake, 0.2); if (e.elite) texto('-' + q, squadX, 2.2, SZ, '#ffb0b8'); } } continue;
    }
    if (!e.past && e.z > SZ + 0.8) { e.past = true; perdeDefesa(e.elite ? 4 : 1, e.x); }
    if (e.z > 11) { e.hp = 0; continue; } if (!e.past) vivos++;
  }
  if (hordas.length) hordas = hordas.filter(e => e.hp > 0); if (elites.length) elites = elites.filter(e => e.hp > 0);
  // chefe
  if (chefe) {
    const c = chefe; if (c.hp > 0) {
      vivos++; if (c.fogo > 0) { c.fogo -= dt; fere(c, queima * 3); } if (c.frio > 0) c.frio -= dt; if (c.desc > 0) c.desc -= dt; c.flash -= dt; const para = SZ - (faixa ? 0.6 : r) - 1.4;
      if (!(c.frio > 0) && c.hp > 0) {
        if (c.z < para) { c.z = Math.min(para, c.z + vel * 0.95 * dt); orcA && orcA.toca('run'); }
        else { orcA && orcA.toca('attack'); c.atk -= dt; if (c.atk <= 0) { c.atk = 0.5; if (faixa) perdeDefesa(c.final ? 3 : 2, c.x); else { const q = perdeTropas(inteiro((c.final ? 9 : 5) * (1 - pp('pesado')))); if (q) texto('-' + q, squadX, 2.4, SZ, '#ffb0b8'); burst(squadX, 0.6, SZ - r, AZUL, 10); shake = 0.5; } } }
        c.x += (lim(squadX, -1.2, 1.2) - c.x) * Math.min(1, dt * 1.2);
      }
    } else { c.z += ws * dt; if (c.morre > 0) { c.morre -= dt; if (c.morre <= 0) { orc.visible = false; if (c.final) { termina(true); return; } chefe = null; } } }
  }
  // portões: param atrás do tronco enquanto ele existir
  const tranca = obst.find(o => !o.pr && o.hp > 0); let atras = tranca ? tranca.z - 2.2 : 99;
  for (let i = 0; i < portoes.length; i++) {
    const p = portoes[i], z = p.z; p.z = Math.max(p.z, Math.min(atras, p.z + 5.6 * dt)) + ws * dt; if (tranca) atras = p.z - 1.6;
    if (z < SZ && p.z >= SZ) { if (Math.abs(squadX - p.x) < 2) { ganhaTropas(p.v); pontos += 2 * p.v * dif.pts; texto('+' + p.v, squadX + rnd(-0.8, 0.8), 2, SZ, '#ffe23f'); sfx('brilho', p.x, 1, SZ, 2, 0.35, 0, 0.7); burst(p.x, 0.6, SZ, AMAR, 6); largaPainel(p.m); portoes.splice(i--, 1); continue; } }
    if (p.z > 8) { largaPainel(p.m); portoes.splice(i--, 1); }
  }
  for (const o of obst) { o.z += ws * dt; o.treme -= dt; } if (obst.some(o => o.hp <= 0)) obst = obst.filter(o => o.hp > 0);
  if (premio) { const p = premio; if (p.solto) { p.y += (0.9 - p.y) * Math.min(1, dt * 5); p.z += 8 * dt; } p.z += ws * dt;
    if (p.solto && p.z >= SZ && Math.abs(squadX - p.x) < 2.1) {
      if (p.tipo === 'tropas') { ganhaTropas(p.v); texto('+' + p.v, squadX, 2.8, SZ, '#ffe23f'); } else if (p.tipo === 'escudo') { defesa += p.v; texto('Defesa +' + p.v, squadX, 2.8, SZ, '#8dffb8'); } else rl.f.push('p');
      pontos += 100 * dif.pts; for (let h = 0; h < 5; h++) sfx('brilho', squadX + rnd(-1.4, 1.4), rnd(0.8, 2.2), SZ, rnd(1.2, 2.2), rnd(0.4, 0.8), 2, 0.6); burst(p.x, 1, SZ, AMAR, 30, 1.3); largaPainel(p.m); premio = null; }
    else if (p.z > SZ + 2.5) { largaPainel(p.m); premio = null; } }
  // fim da onda: horda morta. O que sobrou nas laterais vai embora.
  if (onda >= 0 && !corre && !vivos && !(chefe && chefe.final) && !(premio && premio.solto)) { limpaT += dt; if (limpaT > 0.7) { pontos += 250 * dif.pts; if (onda >= ONDAS - 1) { termina(true); return; } corre = 1.7; } }
  if (corre > 0 && corre < 0.2) tiraLaterais();
  if (n <= 0 && fenix) { fenix = false; ganhaTropas(pw('fenix')); texto('Fênix!', squadX, 2.4, SZ, '#ffd23f'); burst(squadX, 0.8, SZ, AMAR, 40, 1.5); }
  if (n <= 0) { burst(squadX, 0.5, SZ, AZUL, 30, 1.5); termina(false, 'Seu exército caiu'); } else if (defesa <= 0) termina(false, 'A horda passou');
}
let resumo = null;
function termina(venceu, motivo) {
  if (estado !== 'jogo') return; estado = venceu ? 'venceu' : 'perdeu'; const L = [['Monstros e ondas', pontos]];
  if (venceu) { const a = Math.min(n, 400) * 8 * dif.pts, b = defesa * 60 * dif.pts, c = Math.max(0, 300 - tempo) * 12 * dif.pts; L.push([`Tropas vivas (${n})`, a], [`Defesa que sobrou (${defesa})`, b], ['Rapidez', c]); pontos += a + b + c; } pontos = Math.round(pontos);
  resumo = { venceu, motivo, L, onda: onda + 1 }; if (mudo) return;
  const antes = salvo.rec[nd], melhor = Math.max(...salvo.rec); salvo.jogos++; salvo.rec[nd] = Math.max(antes, pontos); const abriu = venceu && !salvo.venceu[nd] && DIFS[nd + 1]; if (venceu) salvo.venceu[nd]++; salva();
  setTimeout(() => { const abre = () => mostraFim(antes, melhor, abriu); if (T) { rl.f = []; rl.o = null; abre(); } else oferece(abre); }, venceu ? 300 : 900);
}
function mostraFim(antes, melhor, abriu) {
  const R = resumo, p0 = patente(melhor), p1 = patente(Math.max(melhor, pontos)); $('fimT').textContent = R.venceu ? 'Vitória!' : 'Fim de jogo'; $('fimS').textContent = R.venceu ? `${dif.nome} vencido em ${relogio(tempo)}` : `${R.motivo} na onda ${R.onda} de ${ONDAS} (${dif.nome})`; $('fimPts').textContent = num(pontos);
  $('fimRec').textContent = [pontos > antes ? 'Novo recorde!' : 'Seu recorde: ' + num(antes), p0 !== p1 ? 'Você agora é ' + p1 : '', abriu ? abriu.nome + ' liberado' : ''].filter(Boolean).join(' · ');
  $('fimL').innerHTML = R.L.concat([['Abates', abates], ['Maior exército', maxTropas], ['Nível', rl.n]]).map(([a, b]) => `<div class="lin"><span>${a}</span><b>${num(b)}</b></div>`).join('') + listaPoderes(); $('fim').hidden = false;
}
const listaPoderes = () => Object.keys(PODERES).filter(k => rl.p[k]).map(k => `<div class="pd">${icone(k)}<span><em>${rl.p[k]}/${teto(k)}</em>${PODERES[k].t}<small>${PODERES[k].d}: ${PODERES[k].f(pw(k))}</small></span></div>`).join('');
const patente = p => PATENTES.filter(x => p >= x[0]).pop()[1], relogio = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---------- desenho ----------
let retrato = true;
function resize() { const w = innerWidth, h = innerHeight; retrato = w / h < 0.8; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = retrato ? 62 : 52; camera.updateProjectionMatrix(); const W = retrato ? 120 : 320, r = retrato ? 1 : 3, H = W / r / aspect('horiz'); horizonte.scale.set(W, H, 1); horizonte.position.set(0, H * 0.28, LONGE); TEX.horiz.repeat.set(r, 1); }
let qual = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(qual); addEventListener('resize', resize); resize();
const poe = (id, v) => { const o = $(id); if (o._v !== v) o.textContent = o._v = v; };
function desenha(dt) {
  const jogando = estado === 'jogo', ws = corre > 0 && jogando ? CORRE : 0, L = dif.luz, esc = faixa ? Math.min(1, 1.5 / raio) : 1; pistaTex.offset.y += ws * dt / 13;
  for (const m of matas) { m.o.position.z += ws * dt; if (m.o.position.z > 16) m.o.position.z -= 131; m.m.rotation.y = Math.atan2(camera.position.x - m.o.position.x, camera.position.z - m.o.position.z) * 0.85; }
  for (const c of nuvens) { c.m.position.x += c.v * dt; if (c.m.position.x > 90) c.m.position.x = -90; }
  for (const f of fxPool) { if (f.life <= 0) continue; f.life -= dt; if (f.life <= 0) { f.sp.visible = false; continue; } const p = 1 - f.life / f.max, s = f.s * (1 + f.grow * p); f.sp.scale.set(s * f.ar, s, 1); f.sp.material.opacity = Math.min(1, f.life / f.max * 2.2); f.sp.position.y += f.vy * dt; f.sp.position.z += ws * dt; }
  if (raioM.visible && (raioM.material.opacity -= dt * 4) <= 0) raioM.visible = false;
  // exército
  if (SOLDADO) { for (let i = 0; i < unid.length; i++) { 
      SOLDADO.add(ux[i], 0, uz[i], uh[i], ws || Math.abs(alvoX - squadX) > 0.25 ? 'corre' : 'atira', t * 1.4 + i * 0.37, Math.PI - 0.4, 0, 0, furiaT > 0 ? 0 : 0.02); sombra(ux[i], uz[i], uh[i] * 0.6); }
    SOLDADO.fim(); }
  // horda: os da frente com o modelo completo, o resto com a foto. A lista já vem da frente para trás.
  if (HORDA.length === 4 && !faltam) {
    let q = 0; nRot = 0; const atkZ = SZ - raio * esc - 2.4;
    for (const e of hordas) {
      const f = e.flash > 0 ? (e.elite ? 0.2 : 0.5) : 0, R = f + L[0] + (e.elite ? 0.22 : 0) + (e.fogo > 0 ? 0.35 : 0), G = f + L[1] + (e.fogo > 0 ? 0.12 : 0) + (e.frio > 0 ? 0.2 : 0), B = f + L[2] + (e.frio > 0 ? 0.5 : 0), h = altura(e), fase = e.frio > 0 ? e.ph : t * 1.35 + e.ph;
      if (e.elite || q < perto) { if (!e.elite) q++; const a = !e.past && n > 0 && Math.abs(e.x - squadX) < raio * esc + 0.8 ? lim((e.z - atkZ) / 2.4, 0, 1) * 0.35 : 0; HORDA[e.k].add(e.x, 0, e.z, h, a > 0.03 ? 'bate' : 'anda', a > 0.03 ? a : fase, 0, R, G, B); sombra(e.x, e.z, h * 0.62); } else FUNDO.add(e.x, e.z, h, e.k, fase, R, G, B);
    }
    for (let i = mortos.length - 1; i >= 0; i--) { const c = mortos[i]; c.t += dt / (c.bate ? 0.45 : 0.7); c.z += ws * dt; if (c.t > (c.bate ? 1 : 1.45)) { if (c.bate) sfx('exP', c.x, 0.7, c.z, 1, 0.25); mortos.splice(i, 1); continue; } const some = c.bate ? 0 : lim((c.t - 1.1) / 0.35, 0, 1), f = !c.bate && c.t < 0.1 ? 0.6 : 0; HORDA[c.k].add(c.x, -some * 0.6, c.z, altura(c), c.bate ? 'bate' : 'morre', Math.max(0, c.t), c.giro, f + L[0], f + L[1], f + L[2]); }
    HORDA.forEach(H => H.fim()); FUNDO.fim();
    aneis.forEach((a, i) => { const e = elites[i]; a.visible = !!e; if (e) { a.position.x = e.x; a.position.z = e.z; a.scale.setScalar(1 + Math.sin(t * 6) * 0.08); } });
    for (const e of elites) if (e.z > -46 && !e.past) rotulo('', e.x, altura(e) + 0.25, e.z, e.hp, e.max);
    if (chefe && chefe.hp > 0) { rotulo('ch', chefe.x, (chefe.final ? 3.6 : 2.6) * 1.55, chefe.z, chefe.hp, chefe.max); sombra(chefe.x, chefe.z, 3); }
    for (const o of obst) { o.m.position.set(o.x + (o.treme > 0 ? rnd(-0.05, 0.05) : 0), 0, o.z); rotulo('ob', o.x, 1.1, o.z + 1.6, o.hp, o.max); }
    for (let i = nRot; i < rotulos.length; i++) if (rotulos[i].d.style.display !== 'none') rotulos[i].d.style.display = 'none';
  }
  if (chefe) { orc.position.set(chefe.x, chefe.morre > 0 && chefe.morre < 0.4 ? (chefe.morre - 0.4) * 4 : 0, chefe.z); if (orcA) { orcA.mix.update(dt); for (const m of orcA.mats) m.emissive.setRGB(chefe.flash > 0 ? 0.14 : chefe.fogo > 0 ? 0.1 : 0, 0, chefe.frio > 0 ? 0.35 : 0); } }
  sombras.count = nSom; nSom = 0; sombras.instanceMatrix.needsUpdate = true;
  for (const p of portoes) { p.m.position.set(p.x, 0.85, p.z); p.m.visible = p.z > -60; } if (premio) { premio.m.position.set(premio.x, premio.y + (premio.solto ? 0 : Math.sin(t * 3) * 0.12), premio.z); premio.m.scale.setScalar(1.1); }
  tiros.forEach((b, i) => { dummy.position.set(b.x, b.alvo ? b.y : 0.6, b.z); dummy.scale.set(1, 1, 1); dummy.rotation.set(b.alvo ? -1.2 : 0, b.vx ? Math.atan2(-b.vx, -b.vz) : 0, 0); dummy.updateMatrix(); if (i < MAXTIROS) flechas.setMatrixAt(i, dummy.matrix); }); flechas.count = rastros.count = Math.min(MAXTIROS, tiros.length); flechas.instanceMatrix.needsUpdate = true;
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.vy -= 20 * dt; p.x += p.vx * dt; p.y = Math.max(0.08, p.y + p.vy * dt); p.z += (p.vz + ws) * dt; p.life -= dt; if (p.life <= 0) ps.splice(i, 1); }
  ps.forEach((p, i) => { dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(p.life / p.max); dummy.rotation.set(p.life * 9, p.life * 7, 0); dummy.updateMatrix(); lascas.setMatrixAt(i, dummy.matrix); lascas.setColorAt(i, p.c); }); lascas.count = ps.length; lascas.instanceMatrix.needsUpdate = true; if (lascas.instanceColor) lascas.instanceColor.needsUpdate = true;
  shake = Math.max(0, shake - dt * 2.5); camera.position.set(squadX * 0.55 + (Math.random() - 0.5) * shake * 0.6, (retrato ? 12.5 : 9.5) + (Math.random() - 0.5) * shake * 0.6, retrato ? 13.5 : 11); camera.lookAt(squadX * 0.5, 0, retrato ? -5.5 : -8); renderer.render(scene, camera);
  // painel
  $('tropas').style.display = jogando && n > 0 ? 'block' : 'none'; if (jogando) { const [x, y] = tela(squadX, 0, SZ + raio * esc + 1); $('tropas').style.left = x + 'px'; $('tropas').style.top = y + 26 + 'px'; poe('tropas', n); }
  poe('pontos', num(pontos) + ' pts'); poe('defesaN', defesa); if ((avisoT -= dt) < 0.3) $('aviso').style.opacity = 0;
  if (nivelSujo) { nivelSujo = false; const q = abatesPara(rl.n + 1), [a, b] = $('nivelB').querySelectorAll('b'); a.textContent = 'Nível ' + rl.n; b.textContent = Math.floor(rl.a) + '/' + q; $('nivelB').firstElementChild.style.width = Math.min(100, rl.a / q * 100) + '%'; }
  if (onda !== desenha.o) { desenha.o = onda; $('ondas').innerHTML = VIDA.map((_, i) => `<i class="${CHEFE[i] ? 'chefe' : ''}"><b style="width:${i <= onda ? 100 : 0}%"></b></i>`).join(''); }
  for (let i = textos.length - 1; i >= 0; i--) { const f = textos[i]; f.life -= dt; f.y += dt * 1.5; if (f.life <= 0) { f.d.remove(); textos.splice(i, 1); continue; } const [x, y] = tela(f.x, f.y, f.z); f.d.style.opacity = Math.min(1, f.life * 2); f.d.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + Math.max(0, f.life - 0.8) * 2})`; }
}
// Se o celular não acompanha, baixa a resolução e o número de modelos completos, um degrau por vez.
let ultimo = performance.now(), nq = 0, somaQ = 0;
function medeQuadros(ms) {
  if (ms > 200) return; nq++; somaQ += ms; if (somaQ < 1500) return; const m = somaQ / nq; poe('fps', Math.round(1000 / m) + ' quadros/s'); nq = somaQ = 0;
  if (m > 22 && (qual > 1 || perto > 40)) { if (perto > 80) perto -= 40; else if (qual > 1) { qual = Math.max(1, qual - 0.35); renderer.setPixelRatio(qual); resize(); } else perto = 40; }
}
function quadro(agora) {
  requestAnimationFrame(quadro); const ms = agora - ultimo; ultimo = agora; if (estado === 'menu' || pausado || escolhendo || faltam) return; medeQuadros(ms);
  const real = Math.min(0.066, ms / 1000), dt = real * ritmo; ritmo = Math.min(1, ritmo + real * 1.2);
  if (estado === 'jogo') { const dir = (teclas.ArrowRight || teclas.d ? 1 : 0) - (teclas.ArrowLeft || teclas.a ? 1 : 0); alvoX = lim(alvoX + dir * 13 * dt, -LADO, LADO); const p = Math.ceil(dt / 0.034); for (let i = 0; i < p && estado === 'jogo'; i++) passo(dt / p); } else t += dt;
  desenha(dt); if (estado === 'jogo') oferece();
}

// ---------- controles e telas ----------
let drag = false, lastX = 0; const teclas = {};
$('c').addEventListener('pointerdown', e => { drag = true; lastX = e.clientX; });
addEventListener('pointermove', e => { if (!drag) return; alvoX = lim(alvoX + (e.clientX - lastX) / Math.min(innerWidth, 520) * 14, -LADO, LADO); lastX = e.clientX; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { drag = false; });
addEventListener('keydown', e => { teclas[e.key] = true; }); addEventListener('keyup', e => { teclas[e.key] = false; });
const pausa = () => { if (estado !== 'jogo' || escolhendo || pausado) return; pausado = true; drag = false; $('pS').textContent = `Onda ${Math.max(1, onda + 1)} de ${ONDAS} · ${dif.nome}`; $('pLista').innerHTML = listaPoderes(); $('pausa').hidden = false; };
$('pausaB').addEventListener('click', pausa); document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });
$('segue').addEventListener('click', () => { pausado = false; $('pausa').hidden = true; });
$('sai').addEventListener('click', () => { $('pausa').hidden = true; pausado = false; termina(false, 'Você desistiu'); });
const aberta = i => i === 0 || salvo.venceu[i - 1] > 0;
function inicio() {
  estado = 'menu'; limpaCena(); $('fim').hidden = true; $('hud').style.visibility = 'hidden'; $('inicio').hidden = false; if (!aberta(salvo.dif)) salvo.dif = 0; const m = Math.max(...salvo.rec), prox = PATENTES.find(p => p[0] > m);
  $('patente').innerHTML = `Patente: <b>${patente(m)}</b>${prox ? `<br>Faltam ${num(prox[0] - m)} pontos para ${prox[1]}` : ''}`;
  $('difs').innerHTML = DIFS.map((D, i) => `<button data-i="${i}" style="--c:${D.cor}" class="${aberta(i) ? i === salvo.dif ? 'sel' : '' : 'trava'}"><span><span class="n">${D.nome}</span><small>${aberta(i) ? D.d : `Vença o ${DIFS[i - 1].nome} para abrir`}</small></span><span class="r">${salvo.rec[i] ? num(salvo.rec[i]) : '×' + D.pts.toLocaleString('pt-BR')}<small>${salvo.rec[i] ? 'recorde' : 'pontos'}</small></span></button>`).join('');
}
$('difs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && aberta(+b.dataset.i)) { salvo.dif = +b.dataset.i; salva(); inicio(); } });
function joga() { $('inicio').hidden = true; $('fim').hidden = true; $('hud').style.visibility = ''; novaPartida(salvo.dif); $('dica').style.opacity = salvo.jogos < 2 ? 1 : 0; setTimeout(() => { $('dica').style.opacity = 0; }, 7000); }
$('jogar').addEventListener('click', joga); $('deNovo').addEventListener('click', joga); $('voltar').addEventListener('click', inicio);
// gancho dos testes
inicio(); requestAnimationFrame(quadro);
}
