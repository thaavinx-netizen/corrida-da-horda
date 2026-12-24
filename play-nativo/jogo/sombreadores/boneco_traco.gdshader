shader_type spatial;
render_mode unshaded, cull_front, fog_disabled, shadows_disabled, ambient_light_disabled, skip_vertex_transform;
#include "boneco.gdshaderinc"
global uniform float grossura;
void vertex() {
	int a, b; float m; quadros(INSTANCE_CUSTOM, a, b, m);
	vec3 p = mix(texelFetch(vat, onde(a, VERTEX_ID), 0).xyz, texelFetch(vat, onde(b, VERTEX_ID), 0).xyz, m);
	vec3 n = normalize(mat3(MODEL_MATRIX) * (texelFetch(vat_n, onde(a, VERTEX_ID), 0).xyz * 2.0 - 1.0));
	vec4 v = VIEW_MATRIX * (MODEL_MATRIX * vec4(p, 1.0));
	neb = smoothstep(longe.x, longe.y, -v.z);
	vec4 c = PROJECTION_MATRIX * v;
	vec2 d = (PROJECTION_MATRIX * vec4(mat3(VIEW_MATRIX) * n, 0.0)).xy * VIEWPORT_SIZE;
	// de longe o traço afina, para não virar um borrão preto
	c.xy += d / max(length(d), 1e-4) * COLOR.a * grossura * clamp(16.0 / c.w, 0.3, 1.0) * 2.0 / VIEWPORT_SIZE * c.w;
	c.z -= 0.0003 * c.w; // o Godot guarda a profundidade invertida: menor é mais longe
	if (COLOR.a < 0.01 || UV.x > nivel + 0.5) { c = vec4(2.0, 2.0, 2.0, 1.0); }
	VERTEX = v.xyz; POSITION = c;
}
void fragment() { ALBEDO = linear(mix(vec3(0.075, 0.06, 0.12), nevoa, neb)); }
