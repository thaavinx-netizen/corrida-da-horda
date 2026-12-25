// Play Hordex: personagens cartoon desenhados só por código (malha, cores, ossos e movimentos). Sem modelos nem texturas de fora.
// Cada personagem é UMA malha com cor por vértice, desenhada duas vezes: contorno preto e cor. A multidão usa BONECOS.assa; o chefe, BONECOS.cria.
const NEVOA = new THREE.Color('#63b85e'), LONGEF = new THREE.Vector2(55, 130); // cor e distância da neblina, divididas com a cena
const BONECOS = (() => {
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LUZ = V(-0.35, 1, 0.6).normalize();
const tela = { value: new THREE.Vector2(1, 1) }, grossura = { value: 1.2 }, nev = { value: NEVOA }, lon = { value: LONGEF }; // tela: tamanho em pixels; grossura: do traço, em pixels
let leve = false; // malha simples, para quem aparece às dezenas

// ---------- materiais ----------
// de onde vêm posição e normal: 'osso' (chefe), 'vat' (multidão assada em textura) ou nada (objetos do cenário)
const FONTE = {
  osso: ['#include <skinning_pars_vertex>', `#include <skinbase_vertex>
    vec3 objectNormal = NORMAL; vec3 transformed = position;
    #include <skinnormal_vertex>
    #include <skinning_vertex>`],
  fixo: ['', 'vec3 objectNormal = NORMAL; vec3 transformed = position;'],
  vat: [`uniform highp sampler2D vat; uniform sampler2D vatL; uniform vec3 vatN; attribute float aId; attribute vec3 aAnim, aLuz;
    vec2 onde(float f) { float i = f * vatN.x + aId, y = floor(i / vatN.y); return (vec2(i - y * vatN.y, y) + 0.5) / vatN.yz; }`,
  `vec4 q0 = texture2D(vat, onde(aAnim.x)), q1 = texture2D(vat, onde(aAnim.y)); vec3 transformed = mix(q0.xyz, q1.xyz, aAnim.z); vLuz = aLuz; vec3 objectNormal = NORMAL;`],
};
const VERT = (tipo, fonte) => `
  attribute vec3 cor;${tipo === 'contorno' ? ' attribute vec3 liso; attribute float traco;' : ''} uniform vec2 tela; uniform float grossura; uniform vec3 luz, brilho;
  varying vec3 vCor, vN, vLuz; varying float vZ;
  #include <common>
  ${FONTE[fonte][0]}
  void main() {
    vCor = cor; vLuz = brilho;
    ${FONTE[fonte][1].replace('NORMAL', fonte !== 'vat' ? (tipo === 'contorno' ? 'liso' : 'normal') : tipo === 'contorno' ? 'texture2D(vatL, onde(aAnim.x)).xyz * 2.0 - 1.0' : 'vec3(mod(q0.w, 256.0), mod(floor(q0.w / 256.0), 256.0), floor(q0.w / 65536.0)) / 127.5 - 1.0')}
    mat4 M = modelMatrix;
    #ifdef USE_INSTANCING
      M = modelMatrix * instanceMatrix;
    #endif
    vec4 mundo = M * vec4(transformed, 1.0); vN = normalize(mat3(M) * objectNormal);
    ${tipo === 'sombra' ? 'mundo.xyz -= luz * (max(mundo.y, 0.0) / luz.y); mundo.y = 0.04;' : ''}
    vec4 v = viewMatrix * mundo; vZ = -v.z; gl_Position = projectionMatrix * v;
    ${tipo === 'contorno' ? `vec2 d = (projectionMatrix * viewMatrix * vec4(vN, 0.0)).xy * tela; // de longe o traço afina, para não virar um borrão preto
    gl_Position.xy += d / max(length(d), 1e-4) * traco * grossura * clamp(16.0 / gl_Position.w, 0.3, 1.0) * 2.0 / tela * gl_Position.w; gl_Position.z += 0.0006 * gl_Position.w;
    if (traco < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);` : ''}
  }`;
const NEVF = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, nev, smoothstep(lon.x, lon.y, vZ));';
const FRAG = {
  cor: `uniform vec3 luz, nev; uniform vec2 lon; varying vec3 vCor, vN, vLuz; varying float vZ;
    void main() { float d = dot(normalize(vN), luz);
      vec3 c = mix(vCor * vec3(0.60, 0.58, 0.78), vCor, smoothstep(0.10, 0.17, d));
      c = mix(c, min(vCor * 1.12 + 0.10, 1.0), smoothstep(0.86, 0.90, d) * 0.75);
      gl_FragColor = vec4(c + vLuz, 1.0); ${NEVF} }`,
  contorno: `uniform vec3 nev; uniform vec2 lon; varying float vZ; void main() { gl_FragColor = vec4(0.075, 0.06, 0.12, 1.0); ${NEVF} }`,
  sombra: 'void main() { gl_FragColor = vec4(0.16, 0.10, 0.36, 0.34); }',
};
const material = (tipo, fonte, extra) => new THREE.ShaderMaterial({
  vertexShader: VERT(tipo, fonte), fragmentShader: FRAG[tipo], skinning: fonte === 'osso',
  uniforms: { tela, grossura, nev, lon, luz: { value: LUZ }, brilho: { value: new THREE.Vector3() }, ...extra },
  side: tipo === 'contorno' ? THREE.BackSide : tipo === 'cor' ? THREE.FrontSide : THREE.DoubleSide,
  // o estêncil impede que duas partes da mesma sombra fiquem mais escuras
  ...(tipo === 'sombra' && { transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }),
});
const FIXO = { cor: material('cor', 'fixo'), contorno: material('contorno', 'fixo') };

// ---------- formas ----------
const lados = n => leve ? Math.max(5, Math.ceil(n * 0.55)) : n;
const esf = (a, b, c) => new THREE.SphereGeometry(1, !leve ? 20 : a < 0.06 ? 6 : a < 0.16 ? 8 : 12, !leve ? 14 : a < 0.06 ? 4 : a < 0.16 ? 6 : 8).scale(a, b ?? a, c ?? a);
const cil = (r1, r2, h, n = 14) => new THREE.CylinderGeometry(r1, r2, h, lados(n));
const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, lados(n));
const torno = (pts, n = 22) => { // perfil girado; a volta é corrigida para a face ficar para fora
  let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) pts = [...pts].reverse();
  return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), lados(n)); };
const aro = (r, g, a, b) => new THREE.TorusGeometry(r, g, leve ? 5 : a, lados(b));
function caixa(w, h, d, r = 0.04) { // caixa de cantos arredondados
  if (leve && Math.max(w, h, d) < 0.2) return new THREE.BoxGeometry(w, h, d);
  const S = leve ? 3 : 5, g = new THREE.BoxGeometry(w, h, d, S, S, S), p = g.attributes.position, n = g.attributes.normal, q = V(), i = V();
  const m = V(w / 2 - r, h / 2 - r, d / 2 - r), lim = [w, h, d];
  for (let k = 0; k < p.count; k++) {
    q.fromBufferAttribute(p, k);
    ['x', 'y', 'z'].forEach((e, j) => { const u = q[e] / lim[j] * 2, a = Math.abs(u); q[e] = Math.sign(u) * (a > 0.9 ? lim[j] / 2 : leve ? m[e] : a > 0.5 ? m[e] + r * 0.5 : m[e] * 0.4); });
    i.copy(q).clamp(m.clone().negate(), m); q.sub(i).normalize(); n.setXYZ(k, q.x, q.y, q.z); q.multiplyScalar(r).add(i); p.setXYZ(k, q.x, q.y, q.z);
  }
  return g;
}
function placa(pontos, esp) { // recorte plano com espessura (lâminas, orelhas)
  const s = new THREE.Shape(pontos.map(p => new THREE.Vector2(p[0], p[1])));
  return new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false }).translate(0, 0, -esp / 2);
}

// ---------- montador: junta tudo em uma malha ----------
class Malha {
  constructor(ossos) { this.o = ossos || { raiz: { i: 0, p: V(0, 0, 0) } }; this.a = { position: [], normal: [], liso: [], cor: [], traco: [], roupa: [], camada: [], skinIndex: [], skinWeight: [] }; this.n = 0; this.idx = []; }
  poe(g, cor, osso = 'raiz', pos = [0, 0, 0], rot = [0, 0, 0], op = {}) {
    const b = this.o[osso], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot));
    m.setPosition(b.p.x + pos[0], b.p.y + pos[1], b.p.z + pos[2]); g.applyMatrix4(m);
    return this.junta(g, cor, () => [b.i, b.i, 1], op);
  }
  junta(g, cor, peso, op = {}) {
    if (op.flat) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
    const p = g.attributes.position, n = g.attributes.normal, A = this.a, c = new THREE.Color(cor), soma = {}, chave = k => [p.getX(k), p.getY(k), p.getZ(k)].map(x => Math.round(x * 2000)).join();
    for (let k = 0; k < p.count; k++) { const s = soma[chave(k)] ||= V(0, 0, 0); s.x += n.getX(k); s.y += n.getY(k); s.z += n.getZ(k); }
    for (let k = 0; k < p.count; k++) {
      const s = soma[chave(k)], l = s.length() || 1, w = peso(p.getX(k), p.getY(k), p.getZ(k));
      A.position.push(p.getX(k), p.getY(k), p.getZ(k)); A.normal.push(n.getX(k), n.getY(k), n.getZ(k)); A.liso.push(s.x / l, s.y / l, s.z / l);
      A.cor.push(c.r, c.g, c.b); A.traco.push(op.traco ?? 1); A.roupa.push(this.R && this.R.includes(cor) ? 1 : 0); A.camada.push(this.cam || 0); A.skinIndex.push(w[0], w[1], 0, 0); A.skinWeight.push(1 - w[2], w[2], 0, 0);
    }
    const ix = g.index ? g.index.array : [...Array(p.count).keys()]; for (const i of ix) this.idx.push(i + this.n); this.n += p.count; return this;
  }
  // membro liso que dobra no meio (braço, perna): a borracha dos bonecos de desenho
  membro(cor, o1, o2, A, B, C, r) {
    const N = leve ? 6 : 12, M = leve ? 7 : 12, K = leve ? 2 : 4, P = [], ix = [], ab = A.distanceTo(B), bc = B.distanceTo(C), T = ab + bc, passos = [];
    for (let k = 1; k <= K; k++) { const a = k / K * Math.PI / 2; passos.push([-Math.cos(a) * r[0], Math.sin(a) * r[0]]); }
    for (let k = 1; k < N; k++) { const s = k / N * T, u = s / T; passos.push([s, u < 0.5 ? r[0] + (r[1] - r[0]) * u * 2 : r[1] + (r[2] - r[1]) * (u - 0.5) * 2]); }
    for (let k = 0; k < K; k++) { const a = k / K * Math.PI / 2; passos.push([T + Math.sin(a) * r[2], Math.cos(a) * r[2]]); }
    const d1 = B.clone().sub(A).normalize(), d2 = C.clone().sub(B).normalize(), em = s => s < ab ? A.clone().addScaledVector(d1, s) : B.clone().addScaledVector(d2, s - ab), pesos = [];
    const put = (v, s) => { P.push(v.x, v.y, v.z); pesos.push(THREE.MathUtils.smoothstep(s, ab - T * 0.13, ab + T * 0.13)); };
    put(em(-r[0]), 0);
    for (const [s, raio] of passos) { const c = em(s), d = s < ab ? d1 : d2, e1 = V(0, 0, 1).cross(d).normalize(), e2 = d.clone().cross(e1);
      for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2; put(c.clone().addScaledVector(e1, Math.cos(a) * raio).addScaledVector(e2, Math.sin(a) * raio), s); } }
    put(em(T + r[2]), T);
    const L = passos.length, fim = 1 + L * M;
    for (let j = 0; j < M; j++) { const j2 = (j + 1) % M; ix.push(0, 1 + j2, 1 + j); for (let i = 0; i < L - 1; i++) { const a = 1 + i * M + j, b = 1 + i * M + j2; ix.push(a, b, b + M, a, b + M, a + M); } ix.push(fim, 1 + (L - 1) * M + j, 1 + (L - 1) * M + j2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
    let k = 0; return this.junta(g, cor, () => [this.o[o1].i, this.o[o2].i, pesos[k++]]);
  }
  geometria() {
    const g = new THREE.BufferGeometry(), t = { traco: 1, roupa: 1, camada: 1, skinIndex: 4, skinWeight: 4 };
    for (const k in this.a) g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(this.a[k], 4) : new THREE.Float32BufferAttribute(this.a[k], t[k] || 3));
    g.setIndex(this.idx); return g;
  }
}

// ---------- ossos ----------
const PAIS = { quadril: 'raiz', peito: 'quadril', cabeca: 'peito', bracoE: 'peito', anteE: 'bracoE', maoE: 'anteE', bracoD: 'peito', anteD: 'bracoD', maoD: 'anteD', coxaE: 'quadril', canelaE: 'coxaE', peE: 'canelaE', coxaD: 'quadril', canelaD: 'coxaD', peD: 'canelaD', pano: 'peito', pano2: 'pano', ponta: 'cabeca', orelhaE: 'cabeca', orelhaD: 'cabeca' };
const NOMES = ['raiz', ...Object.keys(PAIS)];
function ossos({ perna = 0.5, tronco = 0.5, ombro = 0.29, quadril = 0.13, braco = 0.46, abre = 0.42, pescoco = 0.06, costas = -0.2, ponta = 0.4, orelha = 0.3 }) {
  const h = perna + 0.08, y = h + tronco, o = { raiz: V(0, 0, 0), quadril: V(0, h, 0), peito: V(0, h + tronco * 0.3, 0), cabeca: V(0, y + pescoco, 0), pano: V(0, y - 0.02, costas), pano2: V(0, y - 0.3, costas - 0.04) };
  o.ponta = V(0, y + pescoco + ponta, -0.03); o.orelhaE = V(orelha, y + pescoco + 0.24, 0); o.orelhaD = V(-orelha, y + pescoco + 0.24, 0);
  for (const [l, s] of [['E', 1], ['D', -1]]) {
    const om = V(s * ombro, y - 0.09, 0), d = V(s * Math.sin(abre), -Math.cos(abre), 0);
    o['braco' + l] = om; o['ante' + l] = om.clone().addScaledVector(d, braco * 0.5); o['mao' + l] = om.clone().addScaledVector(d, braco);
    o['coxa' + l] = V(s * quadril, h, 0); o['canela' + l] = V(s * quadril, h - perna * 0.48, 0.01); o['pe' + l] = V(s * quadril, 0.08, 0);
  }
  const r = {}; NOMES.forEach((n, i) => r[n] = { i, p: o[n] }); return r;
}
// peças comuns
const PELE = '#ffc48f', LADOS = [['E', 1], ['D', -1]];
function pernas(m, cor, bota, r = 0.105, rp = 0.12) { for (const [l] of LADOS) {
  const o = m.o; m.membro(cor, 'coxa' + l, 'canela' + l, o['coxa' + l].p, o['canela' + l].p, o['pe' + l].p.clone().add(V(0, 0.07, 0)), [r * 1.15, r, r * 0.95]);
  if (bota) m.poe(cil(rp, rp * 0.95, 0.15), bota, 'pe' + l, [0, 0.07, 0]); m.poe(esf(rp * 1.02, rp * 0.72, rp * 1.5), bota || cor, 'pe' + l, [0, 0.005, 0.05]); } }
function bracos(m, manga, mao, r = 0.085, rm = 0.1) { for (const [l] of LADOS) {
  const o = m.o; m.membro(manga, 'braco' + l, 'ante' + l, o['braco' + l].p, o['ante' + l].p, o['mao' + l].p, [r * 1.2, r, r * 0.95]); m.poe(esf(rm), mao, 'mao' + l); } }
const olhos = (m, x, y, z, r = 0.035, cor = '#1b1426', alto = 1.5) => LADOS.forEach(([, s]) => m.poe(esf(r, r * alto, r * 0.6), cor, 'cabeca', [s * x, y, z], [0, 0, 0], { traco: 0 }));
const espada = (m, mao, L, lam, cabo, larg = 0.075) => { // aponta para a frente (+z) com o braço caído
  m.poe(placa([[-larg, 0], [larg, 0], [larg, L * 0.8], [0, L], [-larg, L * 0.8]], 0.05), lam, mao, [0, 0, 0.14], [Math.PI / 2, 0, 0], { flat: true });
  m.poe(caixa(larg * 4.2, 0.09, 0.08, 0.025), cabo, mao, [0, 0, 0.13]); m.poe(cil(0.035, 0.035, 0.3), cabo, mao, [0, 0, -0.02], [Math.PI / 2, 0, 0]); m.poe(esf(0.055), cabo, mao, [0, 0, -0.18]); };

// ---------- elenco ----------
const ELENCO = { // roupa: cores que a loja pode trocar
  besteiro: { roupa: ['#35b45c', '#1f8a4c'], nome: 'Besteiro', jeito: 'Pernas compridas e cachecol ao vento', ataque: 'tiro', ritmo: 0.75, escala: 1.02, corpo: { costas: -0.15, perna: 0.66, ombro: 0.27 }, faz(m) {
    const V1 = '#35b45c', V2 = '#1f8a4c', C = '#7a4a2b';
    pernas(m, '#4a4f6b', C); bracos(m, V1, C);
    m.poe(torno([[0, 0.56], [0.17, 0.55], [0.235, 0.42], [0.25, 0.2], [0.29, -0.06], [0.27, -0.09], [0, -0.09]]), V1, 'quadril');
    m.poe(torno([[0.262, 0], [0.285, 0.02], [0.285, 0.08], [0.255, 0.1]]), C, 'quadril', [0, 0.08, 0]); m.poe(caixa(0.11, 0.1, 0.05, 0.02), '#ffce3a', 'quadril', [0, 0.13, 0.28]);
    // capuz com ponta caída e rosto liso
    m.poe(esf(0.3, 0.31, 0.3), V2, 'cabeca', [0, 0.2, -0.02]); m.poe(cone(0.21, 0.62), V2, 'cabeca', [0, 0.42, -0.36], [-1.2, 0, 0]);
    m.poe(esf(0.235, 0.225, 0.2), PELE, 'cabeca', [0, 0.17, 0.125]); olhos(m, 0.085, 0.18, 0.318);
    m.poe(torno([[0.14, 0.1], [0.27, 0.03], [0.33, -0.09], [0.3, -0.11], [0, -0.1]]), V2, 'cabeca', [0, -0.08, 0]);
    m.poe(aro(0.185, 0.075, 10, 20), '#ff4b4b', 'cabeca', [0, -0.05, 0.01], [PI / 2 + 0.1, 0, 0]); m.poe(caixa(0.2, 0.44, 0.07, 0.025), '#ff4b4b', 'pano', [0, -0.18, 0]); m.poe(caixa(0.23, 0.4, 0.06, 0.025), '#ff4b4b', 'pano2', [0, -0.16, 0.04]); m.poe(caixa(0.245, 0.09, 0.07, 0.025), '#fff3dc', 'pano2', [0, -0.27, 0.04]);
    // aljava
    m.poe(cil(0.1, 0.085, 0.44), C, 'peito', [0.05, 0.2, -0.29], [0, 0, 0.45]); [-0.04, 0.03, 0.08].forEach((x, i) => { m.poe(cone(0.045, 0.13, 6), ['#ff5a4e', '#fff3dc', '#ff5a4e'][i], 'peito', [x - 0.08, 0.47 + i * 0.015, -0.3], [0, 0, 0.45], { flat: true }); });
    // besta: aponta para onde o antebraço aponta (-y)
    m.poe(caixa(0.09, 0.62, 0.1, 0.03), '#a8642f', 'maoD', [0, -0.16, 0.08]); m.poe(caixa(0.06, 0.24, 0.05, 0.02), '#ffce3a', 'maoD', [0, -0.2, 0.15]);
    for (const s of [1, -1]) m.membro('#c9d3e6', 'maoD', 'maoD', m.o.maoD.p.clone().add(V(0, -0.44, 0.08)), m.o.maoD.p.clone().add(V(s * 0.2, -0.4, 0.08)), m.o.maoD.p.clone().add(V(s * 0.33, -0.24, 0.08)), [0.04, 0.036, 0.028]);
  } },
  maga: { roupa: ['#7b4be0', '#5a2fc0'], nome: 'Mago', jeito: 'Flutua, com chapéu gigante e estrelas em volta', ataque: 'magia', ritmo: 1.05, voa: 0.24, corpo: { perna: 0.36, tronco: 0.46, costas: 0, ponta: 0.62 }, faz(m) {
    const R = '#7b4be0', R2 = '#5a2fc0', O = '#ffce3a';
    bracos(m, R, PELE, 0.095);
    for (const [l] of LADOS) m.poe(torno([[0.05, 0.1], [0.12, 0], [0.14, -0.07], [0.09, -0.07]]), O, 'mao' + l, [0, 0.1, 0]);
    m.poe(torno([[0, 0.58], [0.16, 0.57], [0.23, 0.45], [0.23, 0.2], [0.3, -0.05], [0.37, -0.3], [0.34, -0.32], [0, -0.28]]), R, 'quadril');
    m.poe(torno([[0.345, -0.25], [0.375, -0.24], [0.395, -0.32], [0.35, -0.33]]), O, 'quadril'); m.poe(torno([[0.24, 0], [0.275, 0.02], [0.265, 0.09], [0.23, 0.1]]), O, 'quadril', [0, 0.1, 0]);
    m.poe(esf(0.26, 0.26, 0.25), PELE, 'cabeca', [0, 0.18, 0]); olhos(m, 0.09, 0.2, 0.235);
    // barba, nariz e chapéu torto
    m.poe(torno([[0, -0.42], [0.07, -0.3], [0.17, -0.12], [0.22, 0.03], [0.16, 0.1], [0, 0.11]]).scale(1, 1, 0.62), '#f4f1ff', 'cabeca', [0, 0.07, 0.15], [-0.12, 0, 0]); m.poe(esf(0.05), '#ffab76', 'cabeca', [0, 0.13, 0.265]);
    m.poe(torno([[0, 0.02], [0.32, 0.01], [0.5, -0.05], [0.49, -0.09], [0, -0.05]]), R2, 'cabeca', [0, 0.32, -0.01], [-0.1, 0, 0]);
    m.poe(torno([[0.31, 0], [0.27, 0.13], [0.225, 0.32], [0, 0.36]]), R2, 'cabeca', [0, 0.31, -0.01], [-0.1, 0, 0]); m.membro(R2, 'cabeca', 'ponta', m.o.cabeca.p.clone().add(V(0, 0.58, -0.05)), m.o.ponta.p.clone().add(V(0.02, 0.16, -0.05)), m.o.ponta.p.clone().add(V(0.3, 0.24, -0.1)), [0.215, 0.135, 0.02]); m.poe(esf(0.07), O, 'ponta', [0.35, 0.22, -0.1]);
    [0, 1, 2].forEach(i => { const a = i / 3 * PI * 2; m.poe(placa([...Array(10)].map((_, j) => { const b = j / 10 * PI * 2 + PI / 2, q = j % 2 ? 0.055 : 0.12; return [cos(b) * q, sin(b) * q]; }), 0.05), O, 'pano', [sin(a) * 0.66, -0.12 + i * 0.09, cos(a) * 0.66], [0, a, 0], { flat: true }); });
    m.poe(torno([[0.27, 0], [0.305, 0.01], [0.285, 0.09], [0.25, 0.09]]), O, 'cabeca', [0, 0.315, -0.01], [-0.1, 0, 0]);
    // cajado
    m.poe(cil(0.038, 0.045, 1.25), '#8a5230', 'maoD', [0, 0, 0.12], [Math.PI / 2, 0, 0]); m.poe(torno([[0.03, 0], [0.12, 0.1], [0.1, 0.2], [0.06, 0.1]], 8), O, 'maoD', [0, 0, 0.7], [Math.PI / 2, 0, 0]); m.poe(esf(0.13), '#4fe3ff', 'maoD', [0, 0, 0.92]);
  } },
  cavaleiro: { roupa: ['#2f6df0'], nome: 'Cavaleiro', jeito: 'Baixinho, com um escudo quase do tamanho dele', ataque: 'corte', ritmo: 0.85, corpo: { ombro: 0.33, perna: 0.32 }, faz(m) {
    const A = '#c5d0e6', A2 = '#8f9dbd', B = '#2f6df0', O = '#ffce3a';
    pernas(m, A2, A, 0.115, 0.13); bracos(m, A2, A, 0.095, 0.11);
    m.poe(torno([[0, 0.56], [0.18, 0.55], [0.27, 0.43], [0.27, 0.2], [0.26, 0], [0, -0.02]]), A, 'quadril'); 
    m.poe(torno([[0.2, 0.52], [0.285, 0.42], [0.29, 0.1], [0.34, -0.17], [0.31, -0.18], [0, -0.1]]), B, 'quadril'); m.poe(torno([[0.275, 0], [0.31, 0.02], [0.305, 0.09], [0.27, 0.1]]), '#6b3f26', 'quadril', [0, 0.06, 0]); m.poe(caixa(0.12, 0.11, 0.05, 0.02), O, 'quadril', [0, 0.11, 0.3]);
    for (const [l, s] of LADOS) m.poe(esf(0.165, 0.135, 0.165), A, 'braco' + l, [s * 0.01, 0.04, 0]);
    // elmo de balde com fenda e penacho
    m.poe(torno([[0, 0.5], [0.13, 0.48], [0.235, 0.4], [0.275, 0.26], [0.27, 0], [0.23, -0.06], [0, -0.06]]), A, 'cabeca'); m.poe(caixa(0.36, 0.085, 0.14, 0.03), '#1b1426', 'cabeca', [0, 0.22, 0.215], [0, 0, 0], { traco: 0 }); m.poe(caixa(0.065, 0.3, 0.06, 0.02), O, 'cabeca', [0, 0.17, 0.275]);
    m.poe(placa([[0.02, 0], [0.16, 0.1], [0.12, 0.27], [-0.08, 0.36], [-0.32, 0.28], [-0.44, 0.02], [-0.32, 0.08], [-0.2, 0.02]].map(p => [p[0] * 1.3, p[1] * 1.3]), 0.12), '#ff4b4b', 'cabeca', [0, 0.42, 0], [0, -Math.PI / 2, 0], { flat: true });
    espada(m, 'maoD', 0.85, '#eef4ff', O);
    // escudo
    const e = [[-0.27, 0.3], [0, 0.36], [0.27, 0.3], [0.27, 0], [0.16, -0.24], [0, -0.38], [-0.16, -0.24], [-0.27, 0]].map(p => [p[0] * 1.65, p[1] * 1.6 + 0.08]); m.poe(placa(e, 0.07), O, 'maoE', [0.1, 0.02, 0.06], [0, 0.7, 0], { flat: true }); m.poe(placa(e.map(p => [p[0] * 0.78, p[1] * 0.78]), 0.1), B, 'maoE', [0.108, 0.02, 0.066], [0, 0.7, 0], { flat: true, traco: 0.5 }); m.poe(esf(0.08, 0.08, 0.06), O, 'maoE', [0.145, 0.02, 0.1], [0, 0.7, 0]);
  } },
  barbaro: { roupa: ['#5a3d8a', '#9a5230'], nome: 'Bárbaro', jeito: 'Tronco enorme, perninhas e um chifre quebrado', ataque: 'corte', ritmo: 1.25, escala: 1.12, corpo: { ombro: 0.45, tronco: 0.62, perna: 0.3, quadril: 0.16, braco: 0.64, abre: 0.5, pescoco: -0.02 }, faz(m) {
    const P = '#f0a068', C = '#8a5230', S = '#9a5230', R = '#ff7a2f';
    pernas(m, '#5a3d8a', C, 0.125, 0.14); bracos(m, P, P, 0.145, 0.15); for (const [l] of LADOS) m.poe(cil(0.165, 0.155, 0.17), C, 'mao' + l, [l === 'E' ? -0.05 : 0.05, 0.11, 0], [0, 0, l === 'E' ? 0.42 : -0.42]);
    m.poe(torno([[0, 0.58], [0.2, 0.57], [0.35, 0.42], [0.31, 0.2], [0.24, 0.02], [0, -0.03]]).scale(1.24, 1.14, 0.98), P, 'quadril'); m.poe(torno([[0.24, 0.13], [0.285, 0.1], [0.31, -0.13], [0.27, -0.14], [0, -0.08]]).scale(1.14, 1, 1.06), S, 'quadril'); m.poe(esf(0.085, 0.085, 0.05), '#ffce3a', 'quadril', [0, 0.05, 0.31]);
    m.membro(C, 'peito', 'peito', m.o.peito.p.clone().add(V(0.3, 0.38, 0.2)), m.o.peito.p.clone().add(V(0.02, 0.19, 0.31)), m.o.peito.p.clone().add(V(-0.25, -0.08, 0.22)), [0.045, 0.045, 0.045]);
    m.poe(esf(0.25, 0.25, 0.24), P, 'cabeca', [0, 0.17, 0.02]); olhos(m, 0.085, 0.2, 0.245, 0.034); m.poe(torno([[0, -0.3], [0.09, -0.22], [0.2, -0.06], [0.25, 0.08], [0.18, 0.13], [0, 0.13]]).scale(1, 1, 0.75), R, 'cabeca', [0, 0.05, 0.11]); m.poe(esf(0.055), '#e08a52', 'cabeca', [0, 0.155, 0.27]);
    m.poe(torno([[0, 0.27], [0.14, 0.24], [0.24, 0.13], [0.275, 0], [0, 0]]), '#8f9dbd', 'cabeca', [0, 0.25, 0.01], [-0.12, 0, 0]); m.poe(torno([[0.25, -0.03], [0.295, -0.02], [0.295, 0.05], [0.25, 0.06]]), '#ffce3a', 'cabeca', [0, 0.26, 0.01], [-0.12, 0, 0]);
    const hc = (x, y) => m.o.cabeca.p.clone().add(V(x, y, 0.01)); m.membro('#fff0cf', 'cabeca', 'cabeca', hc(0.24, 0.36), hc(0.47, 0.42), hc(0.52, 0.72), [0.095, 0.075, 0.02]); m.poe(cil(0.075, 0.095, 0.16, 7), '#fff0cf', 'cabeca', [-0.29, 0.38, 0.01], [0, 0, 1.2], { flat: true });
    m.poe(cil(0.045, 0.045, 1.05), '#6b3f26', 'maoD', [0, 0, 0.28], [Math.PI / 2, 0, 0]); const l = [[0, -0.09], [0.2, -0.24], [0.33, -0.17], [0.38, 0], [0.33, 0.17], [0.2, 0.24], [0, 0.09]].map(p => [p[0] * 1.3, p[1] * 1.35]);
    for (const s of [1, -1]) m.poe(placa(l.map(p => [p[0], p[1]]), 0.075), '#dfe8fb', 'maoD', [0, 0, 0.66], [Math.PI / 2, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2], { flat: true }); m.poe(esf(0.085), '#ffce3a', 'maoD', [0, 0, 0.66]);
  } },
  goblin: { nome: 'Goblin', jeito: 'Orelhas que batem e um saco de roubo nas costas', ataque: 'corte', ritmo: 0.8, mau: 1, vida: 2, escala: 0.78, corcunda: 0.22, corpo: { perna: 0.3, tronco: 0.42, ombro: 0.24, braco: 0.52, pescoco: 0.02, costas: -0.24, orelha: 0.29 }, faz(m) {
    const G = '#7ed13c', G2 = '#5cae2a', C = '#9a4f2c';
    pernas(m, G2, null, 0.085, 0.12); bracos(m, G, G, 0.075, 0.105);
    m.poe(torno([[0, 0.46], [0.14, 0.45], [0.21, 0.32], [0.24, 0.12], [0.18, 0], [0, -0.04]]), G, 'quadril'); m.poe(torno([[0.2, 0.36], [0.255, 0.14], [0.29, -0.12], [0.25, -0.13], [0, -0.06]]), C, 'quadril'); m.poe(torno([[0.245, 0], [0.275, 0.015], [0.27, 0.07], [0.23, 0.08]]), '#ffce3a', 'quadril', [0, 0.05, 0]);
    m.poe(esf(0.34, 0.28, 0.29), G, 'cabeca', [0, 0.2, 0.03]); m.poe(cone(0.065, 0.24, 10), G2, 'cabeca', [0, 0.14, 0.38], [1.75, 0, 0]);
    for (const [, s] of LADOS) { m.poe(esf(0.085, 0.085, 0.05), '#fff27a', 'cabeca', [s * 0.13, 0.24, 0.275], [0, s * 0.35, 0], { traco: 0.6 }); m.poe(esf(0.032, 0.05, 0.03), '#1b1426', 'cabeca', [s * 0.115, 0.235, 0.325], [0, 0, 0], { traco: 0 }); m.poe(cone(0.15, 0.62, 10).scale(1, 1, 0.42), G, 'orelha' + (s > 0 ? 'E' : 'D'), [s * 0.25, 0.05, -0.02], [0, 0, -s * 1.35]); m.poe(cone(0.085, 0.42, 8).scale(1, 1, 0.42), '#ff9d8a', 'orelha' + (s > 0 ? 'E' : 'D'), [s * 0.2, 0.04, 0.028], [0, 0, -s * 1.35], { traco: 0 }); m.poe(cone(0.028, 0.09, 6), '#fff', 'cabeca', [s * 0.09, 0.065, 0.285], [0, 0, 0]); }
    m.poe(torno([[0, -0.3], [0.2, -0.27], [0.31, -0.1], [0.27, 0.12], [0.1, 0.25], [0.14, 0.36], [0, 0.32]], 16), '#d9b98a', 'pano', [0, -0.06, -0.2], [-0.25, 0, 0.2]); m.poe(aro(0.1, 0.035, 8, 14), '#ff4b4b', 'pano', [-0.05, 0.18, -0.26], [PI / 2 - 0.25, 0.2, 0]); m.poe(caixa(0.17, 0.17, 0.05, 0.02), '#b98d58', 'pano', [0.05, -0.1, -0.49], [0.1, 0, 0.3]);
    m.poe(torno([[0.05, 0], [0.06, 0.2], [0.13, 0.42], [0.14, 0.6], [0.08, 0.67], [0, 0.68]], 8), '#a8642f', 'maoD', [0, 0, -0.08], [Math.PI / 2, 0, 0], { flat: true }); [[0, 0.14], [0.13, 0], [-0.13, 0], [0, -0.14]].forEach(([x, y]) => m.poe(cone(0.035, 0.11, 6), '#e6ecfa', 'maoD', [x * 1.1, y * 1.1, 0.42], [y ? (y > 0 ? 0 : Math.PI) : 0, 0, x ? -Math.sign(x) * Math.PI / 2 : 0]));
  } },
  esqueleto: { nome: 'Esqueleto', jeito: 'Flecha na testa e cabeça que solta do corpo', ataque: 'corte', ritmo: 0.9, mau: 1, vida: 3, escala: 0.95, corpo: { ombro: 0.24, quadril: 0.1, braco: 0.5 }, faz(m) {
    const B = '#fff4dc', B2 = '#e0cfae', T = '#5b4a8a';
    pernas(m, B2, null, 0.05, 0.085); bracos(m, B2, B, 0.045, 0.085);
    for (const [l] of LADOS) { m.poe(esf(0.07), B, 'canela' + l); m.poe(esf(0.06), B, 'ante' + l); }
    m.poe(cil(0.05, 0.05, 0.4), B2, 'quadril', [0, 0.18, 0]); m.poe(esf(0.16, 0.09, 0.11), B, 'quadril', [0, 0.02, 0]); [[0.45, 0.2], [0.34, 0.19], [0.23, 0.15]].forEach(([y, r]) => m.poe(aro(r, 0.042, 6, 14).scale(1, 0.75, 1), B, 'quadril', [0, y, 0], [Math.PI / 2 + 0.12, 0, 0]));
    m.poe(torno([[0.14, 0.06], [0.2, 0.02], [0.25, -0.18], [0.2, -0.2], [0, -0.1]], 9), T, 'quadril', [0, 0, 0], [0, 0, 0], { flat: true });
    m.poe(esf(0.29, 0.265, 0.28), B, 'cabeca', [0, 0.24, 0]); m.poe(caixa(0.3, 0.17, 0.24, 0.06), B, 'cabeca', [0, 0.03, 0.06]);
    for (const [, s] of LADOS) { m.poe(esf(0.085, 0.095, 0.05), '#1b1426', 'cabeca', [s * 0.115, 0.22, 0.245], [0, s * 0.4, 0], { traco: 0 }); m.poe(esf(0.032), '#ff5a3c', 'cabeca', [s * 0.112, 0.215, 0.295], [0, 0, 0], { traco: 0 }); } m.poe(cone(0.034, 0.07, 3), '#1b1426', 'cabeca', [0, 0.115, 0.26], [0, 0, 0], { traco: 0 }); [-0.07, 0, 0.07].forEach(x => m.poe(caixa(0.018, 0.09, 0.03, 0.007), '#1b1426', 'cabeca', [x, 0.02, 0.172], [0, 0, 0], { traco: 0 }));
    m.poe(torno([[0, 0.24], [0.12, 0.21], [0.21, 0.13], [0.25, 0], [0, 0]], 10), '#b8733c', 'cabeca', [0.06, 0.38, -0.02], [-0.1, 0, -0.24], { flat: true }); m.poe(cil(0.034, 0.034, 1.12, 8), '#a8642f', 'cabeca', [0, 0.36, 0.02], [0, 0, PI / 2 + 0.22]); m.poe(cone(0.085, 0.2, 6), '#dfe8fb', 'cabeca', [-0.6, 0.226, 0.02], [0, 0, PI / 2 + 0.22], { flat: true }); for (const a of [0, PI / 2]) m.poe(placa([[-0.09, 0], [0.09, 0.02], [0.13, 0.2], [0, 0.14], [-0.13, 0.2]], 0.03), '#ff4b4b', 'cabeca', [0.44, 0.458, 0.02], [a, 0, -PI / 2 + 0.22], { flat: true }); 
    espada(m, 'maoD', 0.72, '#b9a99a', '#7a4a2b', 0.07);
  } },
  orc: { nome: 'Orc chefão', jeito: 'Corcunda, cabeça pequena e estandarte nas costas', ataque: 'martelo', ritmo: 1.1, mau: 1, vida: 26, escala: 2.15, corcunda: 0.16, corpo: { costas: -0.34, perna: 0.36, tronco: 0.62, ombro: 0.47, quadril: 0.18, braco: 0.62, abre: 0.36, pescoco: -0.08 }, faz(m) {
    const G = '#2fa37c', G2 = '#1f7f66', C = '#6b3f26', F = '#59607f', K = '#fff0cf';
    pernas(m, G2, C, 0.15, 0.17); bracos(m, G, G, 0.15, 0.155); for (const [l, s] of LADOS) { m.poe(cil(0.17, 0.165, 0.17), F, 'mao' + l, [-s * 0.05, 0.14, 0], [0, 0, s * 0.36]); }
    m.poe(torno([[0, 0.66], [0.25, 0.64], [0.44, 0.48], [0.42, 0.22], [0.34, 0], [0, -0.05]]).scale(1, 1, 0.82), G, 'quadril'); m.poe(torno([[0.35, 0.14], [0.385, 0.1], [0.41, -0.16], [0.36, -0.17], [0, -0.1]], 11).scale(1, 1, 0.88), C, 'quadril', [0, 0, 0], [0, 0, 0], { flat: true }); m.poe(torno([[0.36, 0], [0.42, 0.02], [0.42, 0.1], [0.36, 0.12]]).scale(1, 1, 0.88), F, 'quadril', [0, 0.05, 0]); m.poe(esf(0.1, 0.1, 0.05), '#ff4b4b', 'quadril', [0, 0.11, 0.37]);
    for (const [l, s] of LADOS) { m.poe(torno([[0, 0.2], [0.14, 0.17], [0.24, 0.05], [0.26, -0.06], [0, -0.04]], 9), F, 'braco' + l, [s * 0.03, 0.04, 0], [0, 0, -s * 0.35], { flat: true }); [[-0.1, 0.12], [0.06, 0.2]].forEach(([z, a]) => m.poe(cone(0.055, 0.2, 7), K, 'braco' + l, [s * (0.09 + a * 0.2), 0.26 - Math.abs(z) * 0.2, z], [z * 2, 0, -s * 0.45])); }
    m.poe(esf(0.25, 0.23, 0.24), G, 'cabeca', [0, 0.17, 0.1]); m.poe(caixa(0.4, 0.18, 0.24, 0.08), G, 'cabeca', [0, 0.05, 0.2]); m.poe(caixa(0.36, 0.07, 0.1, 0.03), G2, 'cabeca', [0, 0.255, 0.31], [0.2, 0, 0]);
    for (const [, s] of LADOS) { m.poe(esf(0.05, 0.034, 0.03), '#ffe14a', 'cabeca', [s * 0.1, 0.2, 0.325], [0, 0, s * 0.3], { traco: 0 }); m.poe(cone(0.05, 0.2, 9), K, 'cabeca', [s * 0.14, 0.14, 0.315], [0.12, 0, -s * 0.12]); m.poe(cone(0.075, 0.24, 8).scale(1, 1, 0.5), G, 'cabeca', [s * 0.31, 0.24, 0.05], [0, 0, -s * 1.1]); }
    m.poe(placa([[-0.24, -0.06], [0.1, 0], [0.12, 0.14], [0.02, 0.2], [-0.04, 0.12], [-0.12, 0.2], [-0.18, 0.08], [-0.3, 0.1]], 0.09), '#1b1426', 'cabeca', [0, 0.36, 0.1], [0, -Math.PI / 2, 0], { flat: true });
    m.poe(cil(0.05, 0.05, 1.75, 9), C, 'pano', [0, 0.42, -0.08], [-0.1, 0, 0]); m.poe(cil(0.045, 0.045, 0.85, 9), C, 'pano', [0, 1.17, -0.13], [0, 0, PI / 2]); m.poe(cone(0.09, 0.26, 7), K, 'pano', [0, 1.4, -0.18], [-0.1, 0, 0]);
    m.poe(placa([[-0.34, 0], [0.34, 0], [0.34, -0.62], [0.2, -0.5], [0.08, -0.74], [-0.08, -0.55], [-0.22, -0.7], [-0.34, -0.55]], 0.05), '#e8353f', 'pano', [0, 1.15, -0.08], [-0.05, 0, 0], { flat: true }); m.poe(esf(0.14, 0.13, 0.03), K, 'pano', [0, 0.92, -0.06]); m.poe(caixa(0.14, 0.1, 0.05, 0.02), K, 'pano', [0, 0.8, -0.055]); for (const [, s] of LADOS) m.poe(esf(0.036, 0.042, 0.02), '#1b1426', 'pano', [s * 0.055, 0.915, -0.025], [0, 0, 0], { traco: 0 });
    m.poe(cil(0.055, 0.055, 1.15), C, 'maoD', [0, 0, 0.28], [Math.PI / 2, 0, 0]); m.poe(caixa(0.36, 0.66, 0.34, 0.05), '#8f9dbd', 'maoD', [0, 0, 0.8]); for (const s of [1, -1]) m.poe(caixa(0.41, 0.1, 0.39, 0.04), '#ffce3a', 'maoD', [0, s * 0.24, 0.8]);
  } },
  // ----- só no jogo -----
  lanceiro: { nome: 'Lanceiro', jeito: 'Magrelo, com chapéu de ferro e uma lança enorme', ataque: 'estocada', ritmo: 0.7, corpo: { perna: 0.62, ombro: 0.26, tronco: 0.5 }, faz(m) {
    const L = '#ff9a2e', L2 = '#d96f16', A = '#c5d0e6', C = '#7a4a2b';
    pernas(m, '#4a4f6b', C, 0.09, 0.115); bracos(m, L2, C, 0.08, 0.1);
    m.poe(torno([[0, 0.55], [0.16, 0.54], [0.22, 0.4], [0.21, 0.15], [0.27, -0.1], [0, -0.08]]), L, 'quadril'); m.poe(torno([[0.21, 0], [0.25, 0.02], [0.25, 0.08], [0.2, 0.1]]), C, 'quadril', [0, 0.1, 0]);
    m.poe(esf(0.24, 0.25, 0.23), PELE, 'cabeca', [0, 0.16, 0]); olhos(m, 0.085, 0.17, 0.225); m.poe(esf(0.13, 0.035, 0.04), '#5a3420', 'cabeca', [0, 0.085, 0.225]);
    m.poe(torno([[0, 0.2], [0.13, 0.17], [0.22, 0.06], [0.24, 0], [0.42, -0.07], [0.41, -0.1], [0, -0.03]]), A, 'cabeca', [0, 0.27, 0], [-0.08, 0, 0]);
    m.poe(cil(0.035, 0.035, 2, 8), C, 'maoD', [0, 0, 0.35], [PI / 2, 0, 0]); m.poe(placa([[-0.1, 0], [0, -0.06], [0.1, 0], [0.12, 0.12], [0, 0.42], [-0.12, 0.12]], 0.06), '#eef4ff', 'maoD', [0, 0, 1.33], [PI / 2, 0, 0], { flat: true }); m.poe(placa([[0, 0], [0, 0.26], [-0.46, 0.13]], 0.04), '#ff4b4b', 'maoD', [0, 0, 0.98], [PI / 2, 0, 0], { flat: true });
  } },
  // ----- heróis do app nativo (este jogo ainda não usa) -----
  artilheira: { roupa: ['#ffb920', '#f0930f'], nome: 'Artilheira', jeito: 'Baixinha com um morteiro maior que ela', ataque: 'corte', ritmo: 1.1, corpo: { perna: 0.3, tronco: 0.42, ombro: 0.25, braco: 0.44, pescoco: 0.02 }, faz(m) {
    const R = '#ffb920', R2 = '#f0930f', C = '#7a4a2b', H = '#e0315a', A = '#454d78', O = '#ffce3a', N = '#2d3150';
    pernas(m, '#4a4f6b', C, 0.1, 0.135); bracos(m, R, C, 0.085, 0.115);
    m.poe(torno([[0, 0.47], [0.16, 0.46], [0.23, 0.33], [0.24, 0.12], [0.31, -0.12], [0.28, -0.14], [0, -0.08]]), R, 'quadril'); m.poe(torno([[0.245, 0], [0.28, 0.02], [0.28, 0.09], [0.24, 0.1]]), C, 'quadril', [0, 0.05, 0]); m.poe(caixa(0.12, 0.11, 0.05, 0.02), O, 'quadril', [0, 0.1, 0.275]);
    m.poe(aro(0.17, 0.06, 10, 20), '#fff3dc', 'cabeca', [0, -0.03, 0.01], [PI / 2 + 0.1, 0, 0]);
    // cabelo, franja, marias-chiquinhas e óculos na testa
    m.poe(esf(0.31, 0.3, 0.29), H, 'cabeca', [0, 0.23, -0.04]); m.poe(esf(0.25, 0.235, 0.21), PELE, 'cabeca', [0, 0.17, 0.1]); olhos(m, 0.095, 0.16, 0.3, 0.038); for (const [, s] of LADOS) { m.poe(esf(0.045, 0.025, 0.02), '#ff8f7a', 'cabeca', [s * 0.155, 0.095, 0.268], [0, s * 0.5, 0], { traco: 0 }); m.poe(esf(0.13, 0.16, 0.13), H, 'cabeca', [s * 0.37, 0.12, -0.05], [0, 0, s * 0.35]); m.poe(cone(0.1, 0.26, 10), H, 'cabeca', [s * 0.43, -0.09, -0.05], [PI, 0, s * 0.25]); m.poe(esf(0.06), O, 'cabeca', [s * 0.315, 0.24, -0.04]); }
    m.poe(esf(0.2, 0.075, 0.07), H, 'cabeca', [0.07, 0.345, 0.235], [0.3, 0, -0.2]); m.poe(aro(0.27, 0.035, 8, 20), C, 'cabeca', [0, 0.38, -0.07], [PI / 2 - 0.3, 0, 0]);
    for (const [, s] of LADOS) { m.poe(cil(0.105, 0.105, 0.09, 16), O, 'cabeca', [s * 0.115, 0.46, 0.215], [PI / 2 - 0.45, 0, 0]); m.poe(cil(0.075, 0.075, 0.03, 16), '#8fe9ff', 'cabeca', [s * 0.115, 0.483, 0.262], [PI / 2 - 0.45, 0, 0], { traco: 0 }); }
    // morteiro nas costas, passando por cima do ombro direito
    const e = V(-0.24, 0.86, 0.36).normalize(), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), e)), giro = [q.x, q.y, q.z], em = d => [-0.36 + e.x * d, 0.36 + e.y * d, -0.3 + e.z * d];
    m.poe(torno([[0, -0.72], [0.2, -0.68], [0.29, -0.5], [0.25, 0], [0.27, 0.74], [0.2, 0.74], [0.2, 0.5], [0, 0.5]]), A, 'peito', em(0), giro); m.poe(cil(0.2, 0.2, 0.02, 18), '#120d1f', 'peito', em(0.7), giro, { traco: 0 });
    for (const [d, r1] of [[0.72, 0.33], [0.2, 0.285], [-0.42, 0.32]]) m.poe(torno([[r1 - 0.09, -0.06], [r1 - 0.02, -0.06], [r1, 0], [r1 - 0.02, 0.06], [r1 - 0.09, 0.06]]), O, 'peito', em(d), giro);
    m.membro(C, 'peito', 'peito', m.o.peito.p.clone().add(V(-0.17, 0.28, 0.1)), m.o.peito.p.clone().add(V(0.02, 0.1, 0.25)), m.o.peito.p.clone().add(V(0.2, -0.06, 0.15)), [0.04, 0.04, 0.04]);
    // bomba na mão
    m.poe(esf(0.19), N, 'maoE', [0.03, -0.1, 0.1]); m.poe(cil(0.06, 0.06, 0.07, 10), '#59607f', 'maoE', [0.03, -0.1, 0.3], [PI / 2, 0, 0]); m.membro('#d9b98a', 'maoE', 'maoE', m.o.maoE.p.clone().add(V(0.03, -0.1, 0.32)), m.o.maoE.p.clone().add(V(0.05, -0.1, 0.4)), m.o.maoE.p.clone().add(V(0.1, -0.09, 0.44)), [0.022, 0.022, 0.022]); m.poe(placa([...Array(12)].map((_, i) => { const a = i / 12 * PI * 2, r = i % 2 ? 0.05 : 0.12; return [cos(a) * r, sin(a) * r]; }), 0.05), '#ffe14a', 'maoE', [0.13, -0.09, 0.48], [PI / 2, 0, 0], { flat: true });
  }, ajuste(P, a, k) { P.bracoE = [P.bracoE[0] * 0.6 - 0.25, 0, 0.2]; P.anteE = [-1.15, 0, 0]; P.bracoD = [-0.5, 0, -0.5]; P.anteD = [-1.9, 0, 0.5]; P.maoD = [0, 0, 0];
    if (a === 'bate') { const s = faixa(k, 0, 0.32) * (1 - faixa(k, 0.36, 0.42)), c = faixa(k, 0.36, 0.42) * (1 - faixa(k, 0.5, 0.95)); P.peito = [s * 0.3 - c * 0.4, 0, 0]; P.cabeca = [-s * 0.2 + c * 0.35, 0, 0]; P.coxaE = [-0.5 * c - 0.3 * s, 0, 0.12]; P.coxaD = [0.4 * c - 0.3 * s, 0, -0.12]; P.canelaE = P.canelaD = [0.6 * s + 0.35 * c, 0, 0]; P.y = -0.07 * s - 0.03 * c; } } },
  cacador: { roupa: ['#17b9a8', '#0e8f86'], nome: 'Caçador', jeito: 'Magrelo de máscara tribal, com um bumerangue gigante', ataque: 'corte', ritmo: 0.95, corpo: { perna: 0.66, tronco: 0.48, ombro: 0.25, quadril: 0.11, braco: 0.54, pescoco: 0.05 }, faz(m) {
    const P = '#b06a42', T = '#17b9a8', T2 = '#0e8f86', K = '#fff0cf', L = '#ff7a2f', C = '#7a4a2b', Y = '#ffce3a', p = m.o.cabeca.p;
    pernas(m, P, null, 0.075, 0.11); bracos(m, P, P, 0.068, 0.095); for (const [l, s] of LADOS) { m.poe(cil(0.095, 0.095, 0.1), Y, 'pe' + l, [0, 0.13, 0]); m.poe(cil(0.1, 0.095, 0.11), T, 'mao' + l, [-s * 0.045, 0.1, 0], [0, 0, s * 0.42]); }
    m.poe(torno([[0, 0.53], [0.14, 0.52], [0.21, 0.4], [0.17, 0.12], [0.16, -0.02], [0, -0.05]]), P, 'quadril');
    for (const [r1, y, c, n] of [[0.26, -0.24, T2, 9], [0.21, -0.12, T, 9]]) m.poe(torno([[0.14, 0.1], [0.18, 0.08], [r1, y], [r1 - 0.04, y - 0.01], [0, 0]], n), c, 'quadril', [0, 0.03, 0], [0, y * 4, 0], { flat: true }); m.poe(torno([[0.17, 0], [0.21, 0.01], [0.21, 0.08], [0.17, 0.09]]), Y, 'quadril', [0, 0.06, 0]);
    m.poe(aro(0.15, 0.04, 8, 18), K, 'cabeca', [0, -0.05, 0.02], [PI / 2 + 0.25, 0, 0]); for (const x of [-0.08, 0, 0.08]) m.poe(cone(0.032, 0.11, 7), K, 'cabeca', [x, -0.14, 0.17 - abs(x) * 0.3], [PI, 0, 0]);
    m.poe(esf(0.23, 0.25, 0.22), P, 'cabeca', [0, 0.18, -0.03]);
    // juba de folhas em volta da máscara comprida
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.38; m.poe(placa([[-0.05, 0], [0.05, 0], [0.1, 0.2], [0, 0.46 - abs(i - 4) * 0.025], [-0.1, 0.2]], 0.05), [T, L, Y][i % 3], 'cabeca', [-sin(a) * -0.2, 0.26 + cos(a) * 0.2, 0.07 - (i % 2) * 0.05], [-0.12, 0, -a], { flat: true }); }
    const oval = e => [...Array(18)].map((_, i) => { const a = i / 18 * PI * 2, y = sin(a); return [cos(a) * 0.255 * e * (y < 0 ? 1 - y * y * 0.3 : 1), y * 0.37 * e]; });
    m.poe(placa(oval(1), 0.12), C, 'cabeca', [0, 0.19, 0.18], [-0.06, 0, 0], { flat: true }); m.poe(placa(oval(0.86), 0.12), K, 'cabeca', [0, 0.19, 0.215], [-0.06, 0, 0], { flat: true, traco: 0.4 });
    for (const [, s] of LADOS) { m.poe(esf(0.068, 0.04, 0.02), '#1b1426', 'cabeca', [s * 0.1, 0.235, 0.277], [0, 0, s * 0.3], { traco: 0 }); m.poe(esf(0.02), Y, 'cabeca', [s * 0.095, 0.235, 0.29], [0, 0, 0], { traco: 0 }); m.poe(caixa(0.1, 0.035, 0.02, 0.008), T, 'cabeca', [s * 0.13, 0.13, 0.273], [0, 0, -s * 0.35], { traco: 0 }); m.poe(caixa(0.085, 0.035, 0.02, 0.008), T, 'cabeca', [s * 0.115, 0.07, 0.27], [0, 0, -s * 0.35], { traco: 0 }); }
    m.poe(caixa(0.055, 0.2, 0.06, 0.02), L, 'cabeca', [0, 0.17, 0.285], [-0.06, 0, 0], { traco: 0.5 }); m.poe(placa([[0, 0.09], [0.06, 0], [0, -0.09], [-0.06, 0]], 0.03), L, 'cabeca', [0, 0.4, 0.262], [-0.06, 0, 0], { flat: true, traco: 0 }); m.poe(caixa(0.12, 0.04, 0.02, 0.01), '#1b1426', 'cabeca', [0, 0, 0.268], [0, 0, 0], { traco: 0 });
    // bumerangue: seguro por uma ponta, a dobra para fora
    const asa = (a, b, l) => { const d = [b[0] - a[0], b[1] - a[1]], h = Math.hypot(...d), n = [-d[1] / h * l, d[0] / h * l]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; }, mao = (g, c, op) => m.poe(g, c, 'maoD', [0, 0, 0], [PI / 2, 0, 0], op);
    mao(placa([[0.1, -0.2], [0.13, -0.08], [-0.2, 0.58], [0.13, 1.24], [0.1, 1.36], [-0.02, 1.38], [-0.14, 1.28], [-0.48, 0.7], [-0.52, 0.58], [-0.48, 0.46], [-0.14, -0.12], [-0.02, -0.22]], 0.1), L, { flat: true });
    for (const [a, b, c] of [[[-0.12, 0.14], [-0.17, 0.23], K], [[-0.12, 1.02], [-0.17, 0.93], K], [[-0.33, 0.52], [-0.33, 0.64], T]]) mao(placa(asa(a, b, 0.15), 0.115), c, { flat: true, traco: 0 });
  }, ajuste(P, a) { if (a === 'para') { P.bracoD = [-0.3, 0, -0.28]; P.anteD = [-1.0, 0, 0]; } } },
  xama: { nome: 'Xamã', alt: 1.3, jeito: 'Escondido atrás de uma máscara com penas', ataque: 'magia', ritmo: 1, mau: 1, corpo: { perna: 0.26, tronco: 0.4, ombro: 0.25, braco: 0.46, pescoco: 0 }, faz(m) {
    const P = '#39b8b0', M = '#c9753a', K = '#fff0cf';
    pernas(m, P, null, 0.08, 0.115); bracos(m, P, P, 0.075, 0.1); m.poe(torno([[0, 0.44], [0.17, 0.42], [0.24, 0.2], [0.33, -0.16], [0.28, -0.17], [0, -0.1]], 11), '#e0b13e', 'quadril', [0, 0, 0], [0, 0, 0], { flat: true });
    m.poe(esf(0.24, 0.26, 0.2), P, 'cabeca', [0, 0.16, -0.06]); m.poe(placa([[-0.2, -0.32], [0.2, -0.32], [0.33, -0.05], [0.36, 0.34], [0.22, 0.52], [-0.22, 0.52], [-0.36, 0.34], [-0.33, -0.05]], 0.1), M, 'cabeca', [0, 0.1, 0.2], [-0.1, 0, 0], { flat: true });
    for (const [, s] of LADOS) { m.poe(esf(0.095, 0.075, 0.03), K, 'cabeca', [s * 0.15, 0.25, 0.25], [0, 0, s * 0.35], { traco: 0.6 }); m.poe(esf(0.045, 0.045, 0.03), '#ff3d3d', 'cabeca', [s * 0.14, 0.245, 0.28], [0, 0, 0], { traco: 0 }); m.poe(caixa(0.05, 0.16, 0.03, 0.01), K, 'cabeca', [s * 0.27, 0.06, 0.25], [0, 0, s * 0.2], { traco: 0 }); }
    m.poe(caixa(0.3, 0.1, 0.04, 0.015), '#3a1b14', 'cabeca', [0, -0.08, 0.28], [0, 0, 0], { traco: 0 }); [-0.09, 0, 0.09].forEach(x => m.poe(cone(0.035, 0.08, 6), K, 'cabeca', [x, -0.065, 0.3], [PI, 0, 0], { traco: 0 }));
    [[-0.5, '#2fc4b8'], [0, '#ffce3a'], [0.5, '#2fc4b8']].forEach(([a, c]) => m.poe(placa([[-0.03, 0], [0.03, 0], [0.085, 0.18], [0, 0.36], [-0.085, 0.18]], 0.04), c, 'cabeca', [a * 0.42, 0.6, 0.16], [-0.15, 0, -a], { flat: true }));
    m.poe(cil(0.035, 0.045, 1.05, 8), '#6b3f26', 'maoD', [0, 0, 0.1], [PI / 2, 0, 0]); m.poe(esf(0.13, 0.12, 0.14), K, 'maoD', [0, 0, 0.68]); for (const [, s] of LADOS) m.poe(esf(0.035), '#1b1426', 'maoD', [s * 0.05, -0.115, 0.7], [0, 0, 0], { traco: 0 });
  } },
  ciclope: { nome: 'Ciclope', jeito: 'Um olho só, um chifre e um pedregulho na mão', ataque: 'corte', ritmo: 1.1, mau: 1, corpo: { perna: 0.26, tronco: 0.56, ombro: 0.4, quadril: 0.15, braco: 0.6, abre: 0.45, pescoco: -0.1 }, faz(m) {
    const A = '#6f86f2', C = '#7a4a2b', K = '#fff0cf';
    pernas(m, A, null, 0.12, 0.15); bracos(m, A, A, 0.125, 0.14); m.poe(torno([[0, 0.6], [0.22, 0.57], [0.37, 0.4], [0.4, 0.18], [0.3, 0], [0, -0.05]]).scale(1, 1, 0.88), A, 'quadril'); m.poe(torno([[0.38, 0.1], [0.42, 0.05], [0.37, -0.15], [0.32, -0.16], [0, -0.08]], 11).scale(1, 1, 0.9), C, 'quadril', [0, 0, 0], [0, 0, 0], { flat: true });
    m.poe(esf(0.28, 0.27, 0.26), A, 'cabeca', [0, 0.2, 0.07]); m.poe(esf(0.155, 0.155, 0.08), '#fff', 'cabeca', [0, 0.24, 0.28]); m.poe(esf(0.065, 0.08, 0.04), '#1b1426', 'cabeca', [0, 0.225, 0.355], [0, 0, 0], { traco: 0 }); m.poe(caixa(0.36, 0.07, 0.1, 0.03), '#3a2a5a', 'cabeca', [0, 0.4, 0.26], [0.2, 0, 0]);
    m.poe(cone(0.09, 0.38, 10), K, 'cabeca', [0, 0.58, 0.1], [0.25, 0, 0]); for (const [, s] of LADOS) { m.poe(cone(0.04, 0.12, 8), K, 'cabeca', [s * 0.1, 0.08, 0.3]); m.poe(cone(0.08, 0.2, 8).scale(1, 1, 0.5), A, 'cabeca', [s * 0.32, 0.24, 0.04], [0, 0, -s * 1.3]); }
    m.poe(cil(0.055, 0.045, 0.75, 8), C, 'maoD', [0, 0, 0.18], [PI / 2, 0, 0]); m.poe(new THREE.DodecahedronGeometry(0.27), '#a3abc4', 'maoD', [0, 0, 0.64], [0.4, 0.3, 0], { flat: true });
  } },
  escudeiro: { nome: 'Escudeiro', jeito: 'Porco que usa uma porta como escudo', ataque: 'corte', ritmo: 1, mau: 1, corpo: { perna: 0.26, tronco: 0.5, ombro: 0.33, quadril: 0.14, braco: 0.46, pescoco: 0 }, faz(m) {
    const P = '#ff9fb2', C = '#8a5230', F = '#59607f';
    pernas(m, P, F, 0.11, 0.13); bracos(m, P, P, 0.105, 0.12); m.poe(torno([[0, 0.54], [0.2, 0.52], [0.33, 0.34], [0.35, 0.12], [0.25, -0.03], [0, -0.05]]), F, 'quadril');
    m.poe(esf(0.29, 0.27, 0.26), P, 'cabeca', [0, 0.2, 0]); m.poe(cil(0.115, 0.13, 0.12, 12), '#ff7f98', 'cabeca', [0, 0.16, 0.28], [PI / 2, 0, 0]); olhos(m, 0.13, 0.25, 0.24);
    for (const [, s] of LADOS) { m.poe(esf(0.025, 0.04, 0.02), '#8a2f45', 'cabeca', [s * 0.045, 0.16, 0.345], [0, 0, 0], { traco: 0 }); m.poe(cone(0.12, 0.24, 8).scale(1, 1, 0.5), P, 'cabeca', [s * 0.24, 0.44, 0], [0.3, 0, -s * 0.6]); m.poe(cone(0.035, 0.12, 6), '#fff', 'cabeca', [s * 0.16, 0.1, 0.23]); }
    m.poe(torno([[0, 0.16], [0.12, 0.13], [0.2, 0.04], [0.21, 0], [0, 0]]), F, 'cabeca', [0, 0.4, -0.02]); m.poe(cone(0.05, 0.2, 7), '#ffce3a', 'cabeca', [0, 0.62, -0.02]);
    for (const x of [-0.32, 0, 0.32]) m.poe(caixa(0.31, 1.04, 0.1, 0.03), x ? '#3f8df0' : '#5aa4ff', 'peito', [x, -0.08, 0.5]); for (const y of [-0.42, 0.26]) m.poe(caixa(1.04, 0.11, 0.14, 0.03), '#ffce3a', 'peito', [0, y, 0.5]); m.poe(esf(0.075), '#ffce3a', 'peito', [0.33, -0.08, 0.58]);
  }, ajuste(P, a) { if (a !== 'voa') { P.bracoE = [-1.0, 0, 0.1]; P.anteE = [-0.5, 0, -0.3]; P.bracoD = [-1.0, 0, -0.1]; P.anteD = [-0.5, 0, 0.3]; } } },
  corredor: { nome: 'Corredor', jeito: 'Diabrete de pés enormes que corre com os braços para trás', ataque: 'corte', ritmo: 0.7, mau: 1, corpo: { perna: 0.44, tronco: 0.36, ombro: 0.2, quadril: 0.1, braco: 0.5, pescoco: 0.02, costas: -0.14 }, faz(m) {
    const C = '#ff5238', E = '#c42f25', K = '#fff0cf';
    pernas(m, C, null, 0.07, 0.1); for (const [l] of LADOS) m.poe(esf(0.13, 0.09, 0.25), E, 'pe' + l, [0, 0.02, 0.12]); bracos(m, C, E, 0.06, 0.09); m.poe(torno([[0, 0.4], [0.12, 0.39], [0.19, 0.27], [0.16, 0.08], [0.14, -0.02], [0, -0.05]]), C, 'quadril'); m.poe(torno([[0.15, 0.08], [0.19, 0.04], [0.18, -0.08], [0.13, -0.1], [0, -0.06]]), '#3a2a5a', 'quadril');
    m.poe(esf(0.27, 0.24, 0.25), C, 'cabeca', [0, 0.18, 0.02]); for (const [, s] of LADOS) { m.poe(esf(0.07, 0.08, 0.04), '#ffe14a', 'cabeca', [s * 0.11, 0.21, 0.235], [0, s * 0.3, -s * 0.4], { traco: 0.6 }); m.poe(esf(0.028, 0.045, 0.02), '#1b1426', 'cabeca', [s * 0.1, 0.205, 0.28], [0, 0, 0], { traco: 0 }); m.membro(K, 'cabeca', 'cabeca', m.o.cabeca.p.clone().add(V(s * 0.15, 0.34, 0)), m.o.cabeca.p.clone().add(V(s * 0.28, 0.48, -0.02)), m.o.cabeca.p.clone().add(V(s * 0.2, 0.7, -0.06)), [0.07, 0.055, 0.012]); }
    m.poe(caixa(0.2, 0.05, 0.03, 0.01), '#fff', 'cabeca', [0, 0.075, 0.235], [0.2, 0, 0], { traco: 0.6 });
    m.membro(E, 'pano', 'pano2', m.o.pano.p.clone().add(V(0, -0.28, 0)), m.o.pano2.p.clone().add(V(0, -0.12, -0.18)), m.o.pano2.p.clone().add(V(0, 0.02, -0.52)), [0.045, 0.04, 0.03]); m.poe(cone(0.11, 0.2, 4), E, 'pano2', [0, 0.08, -0.62], [-1.2, 0, 0], { flat: true });
  }, ajuste(P, a) { P.pano = [0.2, 0, P.pano[2] * 0.3]; if (a === 'anda') { P.q[0] = 0.42; P.cabeca[0] -= 0.4; P.bracoE = [1.25, 0, 0.35]; P.bracoD = [1.25, 0, -0.35]; P.anteE = P.anteD = [-0.15, 0, 0]; } } },
  bombardeiro: { nome: 'Bombardeiro', jeito: 'Toupeira de óculos que carrega uma bomba maior que a cabeça', ataque: 'corte', ritmo: 1, mau: 1, corpo: { perna: 0.26, tronco: 0.44, ombro: 0.25, braco: 0.56, pescoco: -0.02 }, faz(m) {
    const T = '#8f6a58', R = '#ffb8a8', B = '#ffce3a', N = '#2d3150';
    pernas(m, T, '#5a3420', 0.09, 0.12); bracos(m, T, R, 0.08, 0.11); m.poe(torno([[0, 0.48], [0.17, 0.46], [0.27, 0.28], [0.27, 0.08], [0.18, -0.03], [0, -0.05]]), T, 'quadril'); m.poe(torno([[0.27, 0.14], [0.3, 0.1], [0.29, -0.06], [0.2, -0.08], [0, -0.06]]), '#ff7a2f', 'quadril');
    m.poe(esf(0.27, 0.24, 0.27), T, 'cabeca', [0, 0.16, 0.03]); m.poe(cone(0.13, 0.26, 10), T, 'cabeca', [0, 0.11, 0.32], [1.6, 0, 0]); m.poe(esf(0.065), '#ff6f7f', 'cabeca', [0, 0.115, 0.45]); m.poe(caixa(0.07, 0.09, 0.03, 0.01), '#fff', 'cabeca', [0, 0.0, 0.33], [0, 0, 0], { traco: 0.6 });
    for (const [, s] of LADOS) { m.poe(cil(0.095, 0.095, 0.08, 12), B, 'cabeca', [s * 0.11, 0.24, 0.25], [PI / 2 - 0.2, 0, 0]); m.poe(cil(0.07, 0.07, 0.03, 12), '#8fe9ff', 'cabeca', [s * 0.11, 0.248, 0.292], [PI / 2 - 0.2, 0, 0], { traco: 0 }); }
    m.poe(esf(0.35), N, 'peito', [0, 0.98, 0.04]); m.poe(cil(0.1, 0.1, 0.1, 10), '#59607f', 'peito', [0.1, 1.31, 0.04], [0, 0, -0.3]); m.membro('#d9b98a', 'peito', 'peito', m.o.peito.p.clone().add(V(0.11, 1.36, 0.04)), m.o.peito.p.clone().add(V(0.15, 1.48, 0.04)), m.o.peito.p.clone().add(V(0.26, 1.52, 0.04)), [0.03, 0.03, 0.03]);
    m.poe(placa([...Array(12)].map((_, i) => { const a = i / 12 * PI * 2, r = i % 2 ? 0.07 : 0.17; return [cos(a) * r, sin(a) * r]; }), 0.05), '#ffe14a', 'peito', [0.33, 1.54, 0.05], [0, 0, 0], { flat: true }); m.poe(esf(0.08, 0.05, 0.03), '#ffffff', 'peito', [-0.14, 1.12, 0.33], [0, 0, 0.6], { traco: 0 });
  }, ajuste(P, a) { if (a !== 'voa') { P.bracoE = [-2.75, 0, 0.12]; P.bracoD = [-2.75, 0, -0.12]; P.anteE = [-0.25, 0, -0.1]; P.anteD = [-0.25, 0, 0.1]; P.peito[0] *= 0.4; } } },
  elite: { nome: 'Elite', jeito: 'Cavaleiro sombrio de chifres, capa e espadão', ataque: 'corte', ritmo: 1.1, mau: 1, corpo: { ombro: 0.38, perna: 0.42, tronco: 0.54, quadril: 0.14, braco: 0.54, costas: -0.26 }, faz(m) {
    const A = '#4b4070', A2 = '#352c54', R = '#c04bff', K = '#fff0cf';
    pernas(m, A2, A, 0.12, 0.14); bracos(m, A2, A, 0.1, 0.12); m.poe(torno([[0, 0.58], [0.2, 0.57], [0.33, 0.44], [0.28, 0.2], [0.24, 0], [0, -0.03]]), A, 'quadril'); m.poe(torno([[0.26, 0.1], [0.3, 0.06], [0.33, -0.2], [0.28, -0.21], [0, -0.1]], 9), R, 'quadril', [0, 0, 0], [0, 0, 0], { flat: true }); m.poe(esf(0.09, 0.09, 0.05), R, 'quadril', [0, 0.36, 0.3]);
    for (const [l, s] of LADOS) { m.poe(torno([[0, 0.18], [0.12, 0.15], [0.21, 0.04], [0.23, -0.06], [0, -0.04]], 9), A, 'braco' + l, [s * 0.03, 0.04, 0], [0, 0, -s * 0.35], { flat: true }); m.poe(cone(0.06, 0.24, 7), R, 'braco' + l, [s * 0.12, 0.28, 0], [0, 0, -s * 0.4]); }
    m.poe(torno([[0, 0.46], [0.14, 0.44], [0.25, 0.33], [0.27, 0.16], [0.23, -0.05], [0, -0.06]]), A, 'cabeca'); m.poe(caixa(0.34, 0.1, 0.12, 0.03), '#120d1f', 'cabeca', [0, 0.2, 0.2], [0, 0, 0], { traco: 0 }); for (const [, s] of LADOS) { m.poe(esf(0.045, 0.034, 0.03), '#ff7af0', 'cabeca', [s * 0.09, 0.2, 0.265], [0, 0, s * 0.3], { traco: 0 }); m.membro(K, 'cabeca', 'cabeca', m.o.cabeca.p.clone().add(V(s * 0.22, 0.3, 0)), m.o.cabeca.p.clone().add(V(s * 0.5, 0.36, 0.02)), m.o.cabeca.p.clone().add(V(s * 0.48, 0.74, 0.08)), [0.085, 0.075, 0.015]); }
    m.poe(caixa(0.56, 0.5, 0.06, 0.025), '#8a24c9', 'pano', [0, -0.2, 0]); m.poe(caixa(0.66, 0.5, 0.06, 0.025), '#8a24c9', 'pano2', [0, -0.22, 0]); espada(m, 'maoD', 1.15, '#e6d9ff', R, 0.115);
  }, ajuste(P) { P.pano[2] = 0; P.pano2[2] = 0; } },
  // ----- chefes só do app nativo -----
  golem: { nome: 'Golem de pedra', jeito: 'Pilha de rochas com musgo e um cristal no peito', ataque: 'martelo', ritmo: 1.2, mau: 1, corpo: { perna: 0.32, tronco: 0.66, ombro: 0.6, quadril: 0.24, braco: 0.78, abre: 0.3, pescoco: 0.04 }, faz(m) {
    const A = '#9aa0ba', A2 = '#7a7f9e', A3 = '#b6bcd2', V1 = '#6cc24a', L = '#4fe3ff', o = m.o, F = { flat: true }, T0 = { traco: 0 }, pedra = (a, b, c, d = 0) => (d ? new THREE.IcosahedronGeometry(1, 0) : new THREE.DodecahedronGeometry(1)).scale(a, b, c);
    for (const [l, s] of LADOS) {
      m.poe(pedra(0.2, 0.19, 0.2), A2, 'coxa' + l, [0, -0.06, 0], [0.3, s, 0], F); m.poe(pedra(0.24, 0.2, 0.28), A, 'pe' + l, [s * 0.02, 0.06, 0.05], [0, s * 0.4, 0], F);
      m.poe(pedra(0.32, 0.28, 0.3), A3, 'braco' + l, [s * 0.05, 0.08, 0], [0.4, s * 0.5, 0], F); m.poe(esf(0.24, 0.09, 0.22), V1, 'braco' + l, [s * 0.05, 0.31, -0.01], [0, 0, -s * 0.25]); m.poe(pedra(0.19, 0.24, 0.19), A2, 'ante' + l, [-s * 0.03, 0.12, 0], [0, s, 0], F);
      m.poe(pedra(0.26, 0.26, 0.26), A, 'ante' + l, [s * 0.05, -0.18, 0.02], [0.5, 0, s * 0.3], F); m.poe(pedra(0.34, 0.3, 0.34), A3, 'mao' + l, [s * 0.03, -0.1, 0.05], [0.2, s * 0.7, 0], F); for (const z of [-0.03, 0.12]) m.poe(caixa(0.05, 0.16, 0.05, 0.015), L, 'ante' + l, [s * 0.27, -0.2, z], [0, 0, s * 0.2], T0);
    }
    m.poe(pedra(0.36, 0.24, 0.3), A2, 'quadril', [0, 0.02, 0], [0, 0.3, 0], F); m.poe(pedra(0.62, 0.42, 0.42), A, 'peito', [0, 0.26, -0.02], [0.1, 0.5, 0.05], F); m.poe(pedra(0.3, 0.24, 0.24, 1), A3, 'peito', [-0.27, 0.12, 0.2], [0.5, 0.2, 0], F); m.poe(pedra(0.26, 0.2, 0.22, 1), A3, 'peito', [0.3, 0.08, 0.2], [0.1, 0.9, 0], F);
    m.poe(new THREE.OctahedronGeometry(0.17).scale(0.9, 1.35, 0.6), L, 'peito', [0, 0.2, 0.42], [0, 0, 0], F); m.poe(torno([[0.2, -0.04], [0.27, 0], [0.2, 0.04]], 8), A2, 'peito', [0, 0.2, 0.38], [PI / 2, 0, 0], F);
    m.poe(pedra(0.27, 0.23, 0.24), A3, 'cabeca', [0, 0.2, 0.14], [0, 0.4, 0], F); m.poe(caixa(0.46, 0.1, 0.16, 0.03), A2, 'cabeca', [0, 0.27, 0.29], [0.15, 0, 0]); m.poe(caixa(0.34, 0.12, 0.2, 0.04), A2, 'cabeca', [0, 0.05, 0.26]); for (const [, s] of LADOS) m.poe(esf(0.055, 0.04, 0.03), L, 'cabeca', [s * 0.11, 0.185, 0.355], [0, 0, 0], T0);
    m.poe(esf(0.24, 0.1, 0.2), V1, 'cabeca', [0.02, 0.4, 0.1]); m.poe(cil(0.018, 0.02, 0.2, 6), '#3f8f34', 'cabeca', [0.08, 0.55, 0.1], [0, 0, -0.25]); for (const s of [1, -1]) m.poe(esf(0.075, 0.03, 0.05), '#8fe06a', 'cabeca', [0.1 + s * 0.06, 0.65, 0.1], [0, 0, s * 0.5]);
  } },
  dragao: { nome: 'Dragão', jeito: 'Barrigudo, bate as asas sem parar e cospe fogo', ataque: 'martelo', ritmo: 1.1, mau: 1, voa: 0.3, corpo: { perna: 0.32, tronco: 0.62, ombro: 0.3, quadril: 0.2, braco: 0.4, abre: 0.3, pescoco: 0.2, costas: -0.3 }, faz(m) {
    const R = '#ea4335', R2 = '#b9262b', B = '#ffdc8f', K = '#fff0cf', W = '#ff9a2e', o = m.o, c = o.cabeca.p, p = o.pano.p, F = { flat: true };
    pernas(m, R, null, 0.15, 0.17); for (const [l] of LADOS) for (const x of [-0.09, 0, 0.09]) m.poe(cone(0.04, 0.13, 7), K, 'pe' + l, [x, 0, 0.27], [PI / 2, 0, 0]);
    m.poe(torno([[0, 0.66], [0.17, 0.62], [0.32, 0.42], [0.42, 0.18], [0.36, -0.06], [0, -0.14]]), R, 'quadril'); m.poe(esf(0.31, 0.39, 0.2), B, 'quadril', [0, 0.22, 0.25]); for (const y of [0.02, 0.17, 0.32, 0.46]) m.poe(caixa(0.44 - Math.abs(y - 0.2) * 0.6, 0.03, 0.04, 0.012), '#e8b45f', 'quadril', [0, y, 0.45 - Math.abs(y - 0.2) * 0.32], [0, 0, 0], { traco: 0 });
    m.membro(R, 'peito', 'cabeca', o.peito.p.clone().add(V(0, 0.34, 0.02)), c.clone().add(V(0, -0.1, 0)), c.clone().add(V(0, 0.14, 0.04)), [0.2, 0.17, 0.17]);
    // cabeça com focinho, chifres e dentes
    m.poe(esf(0.29, 0.25, 0.28), R, 'cabeca', [0, 0.24, 0.06]); m.poe(caixa(0.38, 0.2, 0.42, 0.09), R, 'cabeca', [0, 0.18, 0.36]); m.poe(caixa(0.33, 0.09, 0.36, 0.04), B, 'cabeca', [0, 0.045, 0.33], [0.12, 0, 0]);
    for (const [, s] of LADOS) { m.poe(esf(0.05, 0.035, 0.05), R2, 'cabeca', [s * 0.1, 0.285, 0.52]); m.poe(esf(0.085, 0.095, 0.05), '#fff27a', 'cabeca', [s * 0.165, 0.34, 0.25], [0, s * 0.45, -s * 0.2], { traco: 0.6 }); m.poe(esf(0.028, 0.065, 0.03), '#1b1426', 'cabeca', [s * 0.17, 0.335, 0.3], [0, 0, 0], { traco: 0 }); m.poe(caixa(0.17, 0.05, 0.08, 0.02), R2, 'cabeca', [s * 0.16, 0.42, 0.26], [0, 0, s * 0.4]);
      m.membro(K, 'cabeca', 'cabeca', c.clone().add(V(s * 0.17, 0.42, -0.02)), c.clone().add(V(s * 0.34, 0.62, -0.12)), c.clone().add(V(s * 0.3, 0.88, -0.2)), [0.085, 0.065, 0.015]); for (const z of [0.38, 0.5]) m.poe(cone(0.032, 0.1, 6), '#fff', 'cabeca', [s * 0.155, 0.075, z], [PI, 0, 0]);
      // braço curto e asa: a asa vai no osso do braço, que bate
      m.membro(R, 'peito', 'peito', o.peito.p.clone().add(V(s * 0.27, 0.22, 0.12)), o.peito.p.clone().add(V(s * 0.4, 0.06, 0.24)), o.peito.p.clone().add(V(s * 0.3, 0.04, 0.42)), [0.085, 0.07, 0.07]); m.poe(cone(0.035, 0.12, 6), K, 'peito', [s * 0.3, 0.03, 0.52], [PI / 2, 0, 0]);
      const l = s > 0 ? 'E' : 'D', b = o['braco' + l].p, as = [[0, -0.04], [0.42, 0.52], [1.02, 0.78], [1.34, 0.36], [1.0, 0.3], [0.94, -0.06], [0.62, 0.06], [0.44, -0.3], [0.2, -0.14]].map(q => [q[0] * s, q[1]]); m.poe(placa(s > 0 ? as : as.reverse(), 0.05), W, 'braco' + l, [0, 0.02, -0.2], [0, 0, 0], F);
      m.membro(R2, 'braco' + l, 'braco' + l, b.clone().add(V(0, 0, -0.18)), b.clone().add(V(s * 0.42, 0.56, -0.19)), b.clone().add(V(s * 1.04, 0.82, -0.2)), [0.075, 0.06, 0.03]); m.poe(cone(0.05, 0.18, 7), K, 'braco' + l, [s * 0.42, 0.68, -0.19]); for (const [x, y] of [[0.95, -0.02], [0.46, -0.24]]) m.membro(R2, 'braco' + l, 'braco' + l, b.clone().add(V(s * 0.42, 0.52, -0.17)), b.clone().add(V(s * (0.21 + x / 2), 0.25 + y / 2, -0.165)), b.clone().add(V(s * x, y, -0.17)), [0.03, 0.024, 0.015]); }
    for (const [y, z, q] of [[0.52, -0.06, 0.2], [0.36, -0.24, 0.2], [0.1, -0.2, 0.17]]) m.poe(cone(0.08, q, 5).scale(0.6, 1, 1), W, 'cabeca', [0, y, z], [-0.9, 0, 0], F);
    m.membro(R, 'pano', 'pano2', p.clone().add(V(0, -0.5, 0.1)), p.clone().add(V(0.05, -0.62, -0.3)), p.clone().add(V(0.45, -0.5, -0.62)), [0.2, 0.13, 0.04]); m.poe(cone(0.13, 0.26, 4), W, 'pano2', [0.5, -0.18, -0.6], [0, 0, -1.0], F);
  }, ajuste(P, a, k, t) { P.pano = [0, sin(t * passo(this, a)) * 0.15, 0]; P.pano2 = [0, 0, 0]; if (a === 'morrer') return; const f = sin(t * passo(this, a)) * 0.38, h = a === 'bate' ? faixa(k, 0, 0.38) * (1 - faixa(k, 0.42, 0.55)) : 0, g = a === 'bate' ? faixa(k, 0.42, 0.55) * (1 - faixa(k, 0.72, 1)) : 0;
    P.bracoE = [0, 0.3, f + h * 0.5 - g * 0.5]; P.bracoD = [0, -0.3, -f - h * 0.5 + g * 0.5]; P.anteE = P.anteD = [0, 0, 0]; P.coxaE = [-0.35, 0, 0.12]; P.coxaD = [-0.25, 0, -0.12]; P.canelaE = [0.6, 0, 0]; P.canelaD = [0.75, 0, 0]; P.peito = [0.06 - h * 0.35 + g * 0.5, 0, 0]; P.cabeca = [-0.05 - h * 0.45 + g * 0.35, 0, 0]; } },
};

// Farda do exército: capa (1), armadura (2) e enfeites dourados (3). Fica escondida na malha até a tropa crescer (uniform nivel).
const FARDA = { besteiro: { r: 0.27, z: -0.4, ch: 0.74 }, maga: { r: 0.25, z: -0.16, ch: 0.7 }, artilheira: { r: 0.26, z: -0.16, ch: 0.56 }, cacador: { r: 0.21, z: -0.1, ch: 0.82 } };
function farda(m, id) {
  const F = FARDA[id]; if (!F) return; const o = m.o, y = o.bracoE.p.y - o.peito.p.y + 0.06, w = o.bracoE.p.x, V1 = '#e8353f', A = '#d3dcf0', O = '#ffce3a', L = q => { m.cam = q; };
  L(1); // capa: casca aberta nas costas, com barra dourada
  const casca = (r1, r2, h, cor, dy) => { const g = new THREE.CylinderGeometry(r1, r2, h, 10, 3, true, PI * 0.5, PI), v = g.clone(), n = v.attributes.normal, ix = v.index.array; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } for (const q of [g, v]) m.poe(q.scale(1, 1, 0.62), cor, 'peito', [0, y - h / 2 + dy, F.z + 0.06], [0.1, 0, 0]); };
  casca(w + 0.07, w + 0.24, F.ch, V1, 0); casca(w + 0.245, w + 0.262, 0.08, O, -F.ch + 0.03); m.poe(aro(w * 0.8, 0.055, 8, 16).scale(1, 0.9, 1), V1, 'peito', [0, y + 0.03, F.z * 0.4], [PI / 2 - 0.15, 0, 0]);
  L(2); // ombreiras, peitoral, punhos e caneleiras
  for (const [l, s] of LADOS) { m.poe(esf(0.18, 0.15, 0.18), A, 'braco' + l, [s * 0.03, 0.04, 0]); m.poe(cil(0.125, 0.12, 0.13, 12), A, 'mao' + l, [-s * 0.045, 0.12, 0], [0, 0, s * 0.42]); }
  m.poe(torno([[0.1, 0.5], [F.r - 0.03, 0.46], [F.r + 0.045, 0.32], [F.r + 0.03, 0.14], [F.r - 0.03, 0.12]]), A, 'quadril', [0, 0, 0.05]);
  L(3); // pontas nas ombreiras e plaqueta no peito
  for (const [l, s] of LADOS) m.poe(cone(0.075, 0.26, 8), O, 'braco' + l, [s * 0.1, 0.24, 0], [0, 0, -s * 0.4]); m.poe(new THREE.OctahedronGeometry(0.1).scale(1, 1.2, 0.5), '#4fe3ff', 'quadril', [0, 0.32, F.r + 0.05], [0, 0, 0], { flat: true });
  L(0);
}

// ---------- movimentos (tudo conta, nenhum arquivo de animação) ----------
const { sin, cos, abs, max, min, PI } = Math, faixa = (t, a, b) => { t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const passo = (E, acao) => acao.startsWith('anda') ? (E.ataque === 'martelo' ? 6 : 10) : 2.6; // velocidade do ciclo de cada ação
function pose(id, E, acao, t, k) { // devolve ângulos [x, y, z] por osso; k = 0..1 dentro da ação
  const tipo = E.ataque, P = { q: [0, 0, 0], y: 0 }, arma = { tiro: 1, magia: 1 }[tipo], b = passo(E, acao), F = f => max(1, Math.round(f / b)) * b, s = sin(t * F(2.6)); // tudo gira em múltiplos do ciclo, para a animação repetir sem salto
  Object.assign(P, { peito: [0.03 + s * 0.03, 0, 0], cabeca: [-s * 0.03, 0, 0], bracoE: [-0.15, 0, 0.12 + s * 0.04], anteE: [-0.7, 0, 0], bracoD: [-0.25, 0, -0.1 - s * 0.04], anteD: [-0.95, 0, 0], maoD: [0, 0, 0], maoE: [0, 0, 0], coxaE: [-0.06, 0, 0.09], coxaD: [0.06, 0, -0.09], canelaE: [0.08, 0, 0], canelaD: [0.08, 0, 0], peE: [0, 0, 0], peD: [0, 0, 0] });
  if (tipo === 'tiro') { P.bracoD = [-0.45, 0.35, 0.25]; P.anteD = [-1.12, 0, 0]; P.bracoE = [-0.75, -0.5, -0.2]; P.anteE = [-1.0, 0, -0.45]; }
  if (tipo === 'magia') { P.bracoD = [-0.35, 0, -0.25]; P.anteD = [-1.2, 0, 0]; }
  if (tipo === 'martelo') { P.bracoD = [-0.1, 0, -0.1]; P.anteD = [-1.25, 0, 0]; P.peito[0] = 0.14 + s * 0.04; }
  if (acao === 'anda') {
    const w = t * b, a = sin(w), c = cos(w); P.y = abs(c) * 0.07; P.q = [0.1, a * 0.12, c * 0.04];
    P.coxaE = [-a * 0.85, 0, 0.03]; P.coxaD = [a * 0.85, 0, -0.03]; P.canelaE = [max(0, c) * 1.15 + 0.1, 0, 0]; P.canelaD = [max(0, -c) * 1.15 + 0.1, 0, 0];
    P.peito = [0.1, -a * 0.24, 0]; P.cabeca = [-0.12, a * 0.12, 0]; if (!arma) { P.bracoE = [a * 0.75, 0, 0.14]; P.bracoD[0] += -a * 0.35; }
  }
  if (acao === 'bate') {
    if (tipo === 'tiro') { const r = faixa(k, 0.3, 0.36) * (1 - faixa(k, 0.4, 0.9)); P.bracoD[0] += -r * 0.45; P.bracoE[0] += -r * 0.4; P.peito[0] -= r * 0.28; P.q[0] = -r * 0.1; P.coxaE[0] = -0.4; P.coxaD[0] = 0.4; P.canelaE[0] = 0.4; P.cabeca[0] = r * 0.2; }
    else if (tipo === 'magia') { const sobe = faixa(k, 0, 0.32) * (1 - faixa(k, 0.36, 0.48)), joga = faixa(k, 0.36, 0.48) * (1 - faixa(k, 0.65, 1)); P.bracoD = [-0.35 - sobe * 2 - joga * 1.1, 0, -0.25]; P.anteD = [-1.2 + sobe * 0.9 + joga * 1.1, 0, 0]; P.maoD = [joga * 0.75, 0, 0]; P.bracoE = [-0.3 - sobe * 1.8 - joga * 1.2, 0, 0.35]; P.anteE = [-0.4, 0, 0]; P.peito = [-sobe * 0.25 + joga * 0.35, 0, 0]; P.y = sobe * 0.1; }
    else if (tipo === 'giro') { const g = faixa(k, 0.12, 0.8); P.q = [0.05, -g * PI * 4 - faixa(k, 0, 0.12) * 0.5 + faixa(k, 0.8, 1) * 0.5, 0]; const e = faixa(k, 0.05, 0.16) * (1 - faixa(k, 0.82, 1)); P.bracoD = [-0.25 - e * 0.1, 0, -0.1 - e * 1.05]; P.anteD = [-0.95 * (1 - e), 0, 0]; P.maoD = [e * 1.45, 0, 0]; P.bracoE = [0, 0, 0.12 + e * 1.0]; P.coxaE = [-0.35 * e, 0, 0.3 * e]; P.coxaD = [0.35 * e, 0, -0.3 * e]; P.canelaE = P.canelaD = [0.35 * e, 0, 0]; P.y = -0.05 * e; }
    else if (tipo === 'estocada') { const r = faixa(k, 0, 0.3) * (1 - faixa(k, 0.34, 0.46)), g = faixa(k, 0.34, 0.46) * (1 - faixa(k, 0.62, 1)), a = max(r, g); P.bracoD = [-0.25 + r * 0.9 - g * 1.0, 0, -0.1]; P.anteD = [-0.95 - r * 0.5 + g * 0.75, 0, 0]; P.maoD = [r * 0.8 + g * 1.45, 0, 0]; P.peito = [-r * 0.15 + g * 0.4, -r * 0.4 + g * 0.4, 0]; P.coxaE = [-0.1 - g * 0.7, 0, 0.09]; P.canelaE = [0.1 + g * 0.6, 0, 0]; P.coxaD = [0.06 + g * 0.5, 0, -0.09]; P.cabeca = [-g * 0.3, 0, 0]; }
    else { const arma2 = faixa(k, 0, 0.38) * (1 - faixa(k, 0.42, 0.55)), bate = faixa(k, 0.42, 0.55) * (1 - faixa(k, 0.72, 1)), f = tipo === 'martelo' ? 1.15 : 1; P.bracoD = [-0.25 - arma2 * 2.3 * f - bate * 0.7, 0, -0.1 + bate * 0.3]; P.anteD = [-0.95 + bate * 0.75, 0, 0]; P.maoD = [bate * 0.95, 0, 0]; P.peito = [-arma2 * 0.3 + bate * 0.5 * f, arma2 * -0.4 + bate * 0.45, 0]; P.cabeca = [arma2 * 0.15 - bate * 0.3, 0, 0]; P.coxaE = [-0.1 - bate * 0.6, 0, 0.09]; P.canelaE = [0.1 + bate * 0.5, 0, 0]; P.coxaD = [0.06 + bate * 0.45, 0, -0.09]; P.y = arma2 * 0.05 - bate * 0.05; if (tipo === 'martelo') { P.bracoE = [-0.4 - arma2 * 1.9 - bate * 0.6, 0, -0.1]; } }
  }
  const an = acao === 'anda', v = an ? 1 : 0; // o que balança: cachecol, saco, ponta do chapéu, orelhas
  P.pano = tipo === 'magia' ? [0, t * b / 3, 0] : id === 'goblin' ? [abs(sin(t * b)) * 0.14 * v, 0, s * 0.03] : id === 'orc' ? [0, 0, sin(t * b) * 0.05] : [0.3 + v * 0.6 + sin(t * F(7)) * 0.12, 0, -1.05 + v * 0.3 + sin(t * F(5)) * 0.12];
  P.pano2 = [0.15 + v * 0.25, 0, -0.15 + sin(t * F(5) - 1.1) * 0.35]; P.ponta = [-v * 0.35, 0, sin(t * F(2.2)) * 0.16];
  const o = an ? sin(t * F(20)) * 0.42 : max(0, sin(t * F(1.7)) - 0.75) * sin(t * F(26)) * 2; P.orelhaE = [0, v * 0.35, o]; P.orelhaD = [0, -v * 0.35, -o];
  if (E.voa) { P.y = P.y * 0.3 + E.voa + sin(t * F(2.4)) * 0.05; P.q[0] += v * 0.16; }
  if (E.corcunda) { P.peito[0] += E.corcunda; P.cabeca[0] -= E.corcunda; }
  if (id === 'esqueleto') P.cab = an ? abs(sin(t * b)) * 0.09 : max(0, s - 0.8) * 0.9;
  if (acao === 'morrer') { if (id === 'esqueleto') P.cab = sin(min(1, k / 0.6) * PI) * 0.35 + faixa(k, 0, 0.5) * 0.5; const c = faixa(k, 0, 0.55), q = faixa(k, 0.5, 0.62) * (1 - faixa(k, 0.62, 0.78)); P.q = [-c * PI / 2, 0, c * 0.15]; P.y = -99; P.morto = c; P.pulo = sin(min(1, k / 0.55) * PI) * 0.45 + q * 0.12; P.bracoE = [-0.4, 0, c * 1.5]; P.bracoD = [-0.4, 0, -c * 1.4]; P.anteE = P.anteD = [-0.3, 0, 0]; P.coxaE = [-0.5 * c, 0, 0.35]; P.coxaD = [-0.15 * c, 0, -0.3]; P.canelaE = [0.8 * c, 0, 0]; P.cabeca = [-0.2, 0.3 * c, 0]; }
  // arremessado pelo golpe: quem gira o corpo é o jogo, aqui só braços, pernas e cabeça se espalham
  if (acao === 'voa') { const c = faixa(k, 0, 0.35); P.y = 0; P.q = [0, 0, 0]; P.peito = [-0.35 * c, 0, 0]; P.cabeca = [-0.5 * c, 0.3 * c, 0]; P.bracoE = [-0.6 * c, 0, 0.2 + 1.7 * c]; P.bracoD = [-0.6 * c, 0, -0.2 - 1.7 * c]; P.anteE = P.anteD = [-0.4, 0, 0]; P.coxaE = [-0.9 * c, 0, 0.45 * c]; P.coxaD = [0.3 * c, 0, -0.4 * c]; P.canelaE = [0.9 * c, 0, 0]; P.canelaD = [0.5 * c, 0, 0]; if (id === 'esqueleto') P.cab = 0.55 * c; }
  if (E.ajuste) E.ajuste(P, acao, k, t);
  return P;
}

const moldes = {};
function molde(id, simples) {
  const ch = id + simples; if (moldes[ch]) return moldes[ch]; leve = simples;
  const E = ELENCO[id], o = ossos(E.corpo), m = new Malha(o); m.R = E.roupa; E.faz(m); farda(m, id); const g = m.geometria(); leve = false;
  return moldes[ch] = { g, o, inv: NOMES.map(n => new THREE.Matrix4().makeTranslation(-o[n].p.x, -o[n].p.y, -o[n].p.z)) };
}
function esqueletoDe(id, M) { // ossos com a pose aplicada
  const E = ELENCO[id], B = {}, lista = NOMES.map(n => B[n] = new THREE.Bone()), hq = M.o.quadril.p.y, hc = M.o.cabeca.p.y - M.o.peito.p.y; let at = null;
  NOMES.forEach(n => { const p = PAIS[n]; if (p) { B[p].add(B[n]); B[n].position.copy(M.o[n].p).sub(M.o[p].p); } });
  return { B, lista, poe(acao, t, k, macio = 1) { const P = pose(id, E, acao, t, k); at = macio < 1 && at || {};
    for (const n in P) { if (!Array.isArray(P[n])) continue; const a = at[n] = at[n] || P[n].slice(); for (let i = 0; i < 3; i++) a[i] += (P[n][i] - a[i]) * macio; B[n === 'q' ? 'quadril' : n].rotation.set(a[0], a[1], a[2]); }
    B.quadril.position.y = P.morto !== undefined ? hq * (1 - P.morto) + 0.2 * P.morto + P.pulo : hq + P.y; B.cabeca.position.y = hc + (P.cab || 0); } };
}
// um personagem com ossos de verdade: movimento contínuo e passagem suave entre ações (chefe)
function cria(id) {
  const M = molde(id, false), S = esqueletoDe(id, M), g = new THREE.Group(), sk = new THREE.Skeleton(S.lista, M.inv), I = new THREE.Matrix4(), brilho = { value: new THREE.Vector3() }; g.add(S.B.raiz);
  for (const t of ['sombra', 'contorno', 'cor']) { const m = new THREE.SkinnedMesh(M.g, material(t, 'osso', { brilho })); m.bind(sk, I); m.frustumCulled = false; m.renderOrder = { sombra: 1, contorno: 0.5, cor: 0 }[t]; g.add(m); }
  let acao = 'para', k = 0, t = 0; S.poe(acao, 0, 0);
  return { g, brilho: brilho.value, toca(a) { if (a !== acao) { acao = a; k = 0; } }, anda(dt) { t += dt; k += dt / (acao === 'bate' ? ELENCO[id].ritmo : 1.1); if (acao === 'bate' && k >= 1) k -= 1; S.poe(acao, t, min(1, k), 1 - Math.exp(-dt * 22)); } };
}
// Multidão: cada quadro da animação é calculado uma vez, ao abrir, e guardado em textura. Todos os iguais saem em dois desenhos (contorno e cor).
const LARG = 1024, QUADROS = { anda: 16, bate: 18, voa: 8, para: 20 };
function assa(id, nomes, MAX) {
  const M = molde(id, true), S = esqueletoDe(id, M), A = M.g.attributes, N = A.position.count, s = 1 / (ELENCO[id].alt || M.o.cabeca.p.y + 0.45), clipes = {}; let T = 0;
  for (const c of nomes) { clipes[c] = { f0: T, n: QUADROS[c], fica: c === 'bate' || c === 'voa' }; T += QUADROS[c]; }
  const alto = Math.ceil(T * N / LARG), D = new Float32Array(LARG * alto * 4), L = new Uint8Array(LARG * alto * 4), oct = v => Math.round((v * 0.5 + 0.5) * 255), P = A.position.array, Q = A.normal.array, R = A.liso.array, J = A.skinIndex.array, W = A.skinWeight.array, X = new THREE.Matrix4();
  for (const c of nomes) for (let f = 0, C = clipes[c]; f < C.n; f++) {
    const k = C.fica ? f / (C.n - 1) : f / C.n; S.poe(c, k * 2 * PI / passo(ELENCO[id], c), k); S.B.raiz.updateMatrixWorld(true);
    const E = S.lista.map((b, i) => X.multiplyMatrices(b.matrixWorld, M.inv[i]).elements.slice());
    for (let i = 0; i < N; i++) {
      const v = i * 3, o = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let q = 0; q < 2; q++) { const w = W[i * 4 + q]; if (!w) continue; const e = E[J[i * 4 + q]]; for (let l = 0; l < 3; l++) { o[l] += w * (e[l] * P[v] + e[4 + l] * P[v + 1] + e[8 + l] * P[v + 2] + e[12 + l]); o[3 + l] += w * (e[l] * Q[v] + e[4 + l] * Q[v + 1] + e[8 + l] * Q[v + 2]); o[6 + l] += w * (e[l] * R[v] + e[4 + l] * R[v + 1] + e[8 + l] * R[v + 2]); } }
      const a = Math.hypot(o[3], o[4], o[5]) || 1, b = Math.hypot(o[6], o[7], o[8]) || 1, z = ((C.f0 + f) * N + i) * 4; for (let l = 0; l < 3; l++) { D[z + l] = o[l] * s; L[z + l] = oct(o[6 + l] / b); } D[z + 3] = oct(o[3] / a) + oct(o[4] / a) * 256 + oct(o[5] / a) * 65536;
    }
  }
  const tex = (d, tipo) => { const t = new THREE.DataTexture(d, LARG, alto, THREE.RGBAFormat, tipo); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const u = { vat: { value: tex(D, THREE.FloatType) }, vatL: { value: tex(L, THREE.UnsignedByteType) }, vatN: { value: new THREE.Vector3(N, LARG, alto) } };
  const geo = new THREE.BufferGeometry(), din = q => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * q), q); a.setUsage(THREE.DynamicDrawUsage); return a; }, anim = din(3), luz = din(3), cor = new THREE.BufferAttribute(A.cor.array.slice(), 3);
  geo.setIndex(M.g.index); geo.setAttribute('position', A.position); geo.setAttribute('traco', A.traco); geo.setAttribute('cor', cor); geo.setAttribute('aId', new THREE.BufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1)); geo.setAttribute('aAnim', anim); geo.setAttribute('aLuz', luz);
  const mesh = new THREE.InstancedMesh(geo, material('cor', 'vat', u), MAX), traco = new THREE.InstancedMesh(geo, material('contorno', 'vat', u), MAX), o = new THREE.Object3D(); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); traco.instanceMatrix = mesh.instanceMatrix; mesh.add(traco); traco.renderOrder = 0.5; /* depois da cor: o que está coberto nem é pintado */ for (const m of [mesh, traco]) { m.frustumCulled = false; m.count = 0; }
  return { mesh, n: 0, MAX, roupaDe: '',
    // clipe que repete: p em voltas; clipe que fica: p de 0 a 1
    add(x, y, z, h, clipe, p, giro, r, g, b, rx = 0) {
      if (this.n >= MAX) return; const C = clipes[clipe], f = C.fica ? min(1, max(0, p)) * (C.n - 1) : (p - Math.floor(p)) * C.n, a = min(C.n - 1, Math.floor(f)), i = this.n++;
      anim.setXYZ(i, C.f0 + a, C.f0 + (C.fica ? min(C.n - 1, a + 1) : (a + 1) % C.n), f - a); luz.setXYZ(i, r, g, b); o.position.set(x, y, z); o.rotation.set(rx, giro, 0); o.scale.setScalar(h); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    },
    fim() { const q = mesh.count = traco.count = this.n; this.n = 0; if (q) for (const a of [mesh.instanceMatrix, anim, luz]) { a.updateRange.count = q * a.itemSize; a.needsUpdate = true; } },
    // troca a cor da roupa: [matiz, saturação x, brilho x], ou null para a original
    veste(c) { const id = c ? c.join() : ''; if (id === this.roupaDe) return; this.roupaDe = id; const K = new THREE.Color(), h = {}, B = A.cor.array; for (let i = 0; i < N; i++) { if (!A.roupa.array[i]) continue; K.setRGB(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); if (c) { K.getHSL(h); K.setHSL(c[0] / 360, min(1, h.s * c[1]), min(0.93, h.l * c[2])); } cor.setXYZ(i, K.r, K.g, K.b); } cor.needsUpdate = true; } };
}
// objetos do cenário no mesmo traço: devolve um grupo com contorno e cor
const geo = f => { leve = true; const m = new Malha(); f((...a) => m.poe(...a.slice(0, 2), 'raiz', ...a.slice(2))); leve = false; return m.geometria(); };
const objeto = f => { const G = geo(f), g = new THREE.Group(); for (const t of ['contorno', 'cor']) g.add(new THREE.Mesh(G, FIXO[t])); return g; };
return { ELENCO, tela: tela.value, grossura, assa, cria, geo, objeto, FIXO, esf, cil, cone, torno, caixa, placa };
})();
