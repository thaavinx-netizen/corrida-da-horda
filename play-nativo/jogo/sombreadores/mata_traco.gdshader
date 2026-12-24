shader_type spatial;
// contorno das peças do cenário
render_mode unshaded, cull_front, fog_disabled, shadows_disabled, ambient_light_disabled, skip_vertex_transform;
#include "comum.gdshaderinc"
#include "volta.gdshaderinc"
global uniform float grossura;
global uniform vec3 nevoa;
global uniform vec2 longe;
varying float neb;
void vertex() { // CUSTOM0: normal lisa
	vec4 v = MODEL_MATRIX * vec4(VERTEX, 1.0); v.z += volta(MODEL_MATRIX[3].z); v = VIEW_MATRIX * v; neb = smoothstep(longe.x, longe.y, -v.z);
	vec4 c = PROJECTION_MATRIX * v;
	vec2 d = (PROJECTION_MATRIX * vec4(mat3(MODELVIEW_MATRIX) * CUSTOM0.xyz, 0.0)).xy * VIEWPORT_SIZE;
	c.xy += d / max(length(d), 1e-4) * COLOR.a * grossura * clamp(16.0 / c.w, 0.3, 1.0) * 2.0 / VIEWPORT_SIZE * c.w;
	c.z -= 0.0003 * c.w;
	if (COLOR.a < 0.01) { c = vec4(2.0, 2.0, 2.0, 1.0); }
	VERTEX = v.xyz; POSITION = c;
}
void fragment() { ALBEDO = linear(mix(vec3(0.075, 0.06, 0.12), nevoa, neb)); }
