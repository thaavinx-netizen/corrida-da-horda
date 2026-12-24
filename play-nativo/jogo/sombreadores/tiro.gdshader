shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled;
#include "comum.gdshaderinc"
uniform sampler2D tex : filter_linear_mipmap;
uniform vec3 cor = vec3(1.0);
uniform float gira = 0.0;
global uniform highp float tempo;
varying flat mat2 volta;
void vertex() { float a = tempo * gira; volta = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))); }
void fragment() {
	vec4 t = texture(tex, volta * (UV - 0.5) + 0.5);
	if (t.a < 0.3) { discard; }
	ALBEDO = linear(t.rgb * COLOR.rgb * cor);
}
