shader_type spatial;
// obstáculos no mesmo traço dos personagens, sem animação
render_mode unshaded, cull_back, fog_disabled, shadows_disabled, ambient_light_disabled;
#include "comum.gdshaderinc"
global uniform vec3 luz;
global uniform vec3 nevoa;
global uniform vec2 longe;
varying vec3 nor;
varying float neb;
void vertex() { nor = mat3(MODEL_MATRIX) * NORMAL; neb = smoothstep(longe.x, longe.y, -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z); }
void fragment() {
	float d = dot(normalize(nor), luz);
	vec3 c = mix(COLOR.rgb * vec3(0.60, 0.58, 0.78), COLOR.rgb, smoothstep(0.10, 0.17, d));
	c = mix(c, min(COLOR.rgb * 1.12 + 0.10, 1.0), smoothstep(0.86, 0.90, d) * 0.75);
	ALBEDO = linear(mix(c, nevoa, neb));
}
