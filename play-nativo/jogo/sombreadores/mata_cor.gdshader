shader_type spatial;
// árvores, pedras, cercas e poças dos cenários. Peça sem contorno (cor com alfa zero) sai na cor chapada, sem luz.
render_mode unshaded, cull_back, fog_disabled, shadows_disabled, ambient_light_disabled, skip_vertex_transform;
#include "comum.gdshaderinc"
#include "volta.gdshaderinc"
global uniform vec3 luz;
global uniform vec3 nevoa;
global uniform vec2 longe;
varying vec3 nor;
varying float neb;
void vertex() {
	vec4 p = MODEL_MATRIX * vec4(VERTEX, 1.0); p.z += volta(MODEL_MATRIX[3].z); p = VIEW_MATRIX * p;
	VERTEX = p.xyz; nor = mat3(MODEL_MATRIX) * NORMAL; neb = smoothstep(longe.x, longe.y, -p.z);
}
void fragment() {
	float d = dot(normalize(nor), luz);
	vec3 c = mix(COLOR.rgb * vec3(0.60, 0.58, 0.78), COLOR.rgb, smoothstep(0.10, 0.17, d));
	c = mix(c, min(COLOR.rgb * 1.12 + 0.10, 1.0), smoothstep(0.86, 0.90, d) * 0.75);
	ALBEDO = linear(mix(COLOR.a < 0.01 ? COLOR.rgb : c, nevoa, neb));
}
