shader_type spatial;
// objetos do cenário: cor, textura opcional e neblina
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled;
#include "comum.gdshaderinc"
#include "tom.gdshaderinc"
uniform vec3 cor = vec3(1.0);
uniform sampler2D tex : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec2 repete = vec2(1.0);
uniform float anda = 0.0;
uniform float recorta = 0.0;
uniform float claro = 1.0;
global uniform vec3 nevoa;
global uniform vec2 longe;
varying float fundo; // a neblina é calculada por ponto: a pista tem só quatro cantos
void vertex() { UV = UV * repete + vec2(0.0, anda); fundo = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; }
void fragment() {
	vec4 t = texture(tex, UV);
	if (t.a < recorta) { discard; }
	ALBEDO = linear(mix(min(tinge(t.rgb) * cor * claro, 1.0), nevoa, smoothstep(longe.x, longe.y, fundo)));
}
