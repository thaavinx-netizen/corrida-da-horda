shader_type spatial;
render_mode unshaded, cull_back, fog_disabled, shadows_disabled, ambient_light_disabled, skip_vertex_transform;
#include "boneco.gdshaderinc"
global uniform vec3 luz;
uniform vec3 tom = vec3(0.0); // luz da dificuldade
varying vec3 cor;
varying vec3 brilho;
varying vec3 nor;
void vertex() {
	int a, b; float m; quadros(INSTANCE_CUSTOM, a, b, m);
	vec3 p = mix(texelFetch(vat, onde(a, VERTEX_ID), 0).xyz, texelFetch(vat, onde(b, VERTEX_ID), 0).xyz, m);
	nor = mat3(MODEL_MATRIX) * (texelFetch(vat_n, onde(a, VERTEX_ID), 0).xyz * 2.0 - 1.0);
	cor = COLOR.rgb; brilho = acende(INSTANCE_CUSTOM) + tom;
	if (nivel > 2.5) { if (UV.x > 1.5 && UV.x < 2.5) { cor = vec3(1.0, 0.80, 0.25); } brilho += vec3(0.16, 0.11, 0.0) * (0.55 + 0.45 * sin(tempo * 4.0 + INSTANCE_CUSTOM.x * 6.0)); }
	VERTEX = (VIEW_MATRIX * (MODEL_MATRIX * vec4(p, 1.0))).xyz;
	neb = smoothstep(longe.x, longe.y, -VERTEX.z);
	if (UV.x > nivel + 0.5) { VERTEX = vec3(0.0, 0.0, 10.0); }
}
void fragment() {
	float d = dot(normalize(nor), luz);
	vec3 c = mix(cor * vec3(0.60, 0.58, 0.78), cor, smoothstep(0.10, 0.17, d));
	c = mix(c, min(cor * 1.12 + 0.10, 1.0), smoothstep(0.86, 0.90, d) * 0.75);
	ALBEDO = linear(mix(min(c + brilho, 1.0), nevoa, neb));
}
