shader_type spatial;
// sombra redonda no chão; usa a mesma lista de posições da multidão
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled, skip_vertex_transform;
uniform vec2 tamanho = vec2(0.62, 0.372);
void vertex() {
	float hx = length(MODEL_MATRIX[0].xyz), hz = length(MODEL_MATRIX[2].xyz);
	vec3 p = vec3(MODEL_MATRIX[3].x + VERTEX.x * hx * tamanho.x, 0.03, MODEL_MATRIX[3].z + VERTEX.z * hz * tamanho.y);
	VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
}
void fragment() {
	vec2 u = UV - 0.5; if (dot(u, u) > 0.25) { discard; }
	 ALBEDO = vec3(0.0116, 0.0048, 0.0685); ALPHA = 0.3; }
