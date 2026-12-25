// Personagem com a animação guardada em textura. Uma instância = um boneco.
// INSTANCE_CUSTOM: x = fase, y = primeiro quadro do clipe, z = quadros (negativo: não repete), w = voltas por segundo + 16 * brilho (0 a 15)
#include "comum.gdshaderinc"
uniform sampler2D vat : filter_nearest, repeat_disable;
uniform sampler2D vat_n : filter_nearest, repeat_disable; // normais (contorno: normais lisas)
uniform int vertices;
uniform float nivel = 0.0; // farda do exército: 1 capa, 2 armadura, 3 dourado e brilho. Peças acima do nível ficam escondidas (UV.x: camada da peça)
global uniform highp float tempo;
global uniform vec3 nevoa;
global uniform vec2 longe;
varying float neb;
ivec2 onde(int q, int v) { int i = q * vertices + v; return ivec2(i & 1023, i >> 10); }
void quadros(vec4 d, out int a, out int b, out float m) {
	float n = abs(d.z), v = mod(d.w, 16.0), f;
	if (d.z > 0.0) { f = fract(d.x + tempo * v) * n; a = int(f); b = a + 1; if (b >= int(n)) { b = 0; } }
	else { f = clamp(d.x, 0.0, 1.0) * (n - 1.0); a = int(f); b = min(a + 1, int(n) - 1); }
	m = f - float(a); a += int(d.y); b += int(d.y);
}
// brilho: 0 a 15 aceso (levou tiro); depois fogo, gelo, bomba piscando e fúria
vec3 acende(vec4 d) {
	float k = floor(d.w / 16.0);
	return k < 16.0 ? vec3(k / 15.0) : k < 17.0 ? vec3(0.35, 0.12, 0.0) : k < 18.0 ? vec3(0.0, 0.2, 0.5) : k < 19.0 ? max(0.0, sin(tempo * 9.0 + d.x * 6.0)) * vec3(0.35, 0.12, 0.0) : vec3(0.18, 0.04, 0.0);
}
