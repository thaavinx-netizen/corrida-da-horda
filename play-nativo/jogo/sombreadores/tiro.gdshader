shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled;
#include "comum.gdshaderinc"
uniform sampler2D tex : filter_linear;
void fragment() {
	vec4 t = texture(tex, UV);
	if (t.a < 0.3) { discard; }
	ALBEDO = linear(min(vec3(max(t.r, max(t.g, t.b)) * 1.1), 1.0) * COLOR.rgb);
}
