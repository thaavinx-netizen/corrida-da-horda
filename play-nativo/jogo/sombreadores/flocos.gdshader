shader_type spatial;
// neve caindo e fagulhas subindo: o movimento sai só do relógio da partida
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled, skip_vertex_transform;
#include "comum.gdshaderinc"
global uniform highp float tempo;
uniform vec3 cor = vec3(1.0);
uniform float sobe = -1.6; // metros por segundo
void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz; o.y = mod(o.y + tempo * sobe, 10.0); o.x += sin(tempo * 0.9 + o.z * 3.0) * 0.6;
	VERTEX = (VIEW_MATRIX * vec4(o, 1.0)).xyz + VERTEX * length(MODEL_MATRIX[0].xyz);
}
void fragment() { ALBEDO = linear(cor); }
