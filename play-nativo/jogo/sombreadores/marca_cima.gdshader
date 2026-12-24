shader_type spatial;
// golpe do chefe: igual a marca.gdshader, mas aparece por cima do exército, que esconderia o aviso
render_mode unshaded, blend_mix, depth_draw_never, depth_test_disabled, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled;
#include "comum.gdshaderinc"
uniform vec4 cor = vec4(1.0, 0.12, 0.12, 0.5);
uniform float dentro = 0.0; // raio vazio no meio; menor que 0: retângulo cheio
void fragment() {
	float r = length(UV - 0.5) * 2.0;
	if (dentro >= 0.0 && (r > 1.0 || r < dentro)) { discard; }
	ALBEDO = linear(cor.rgb); ALPHA = cor.a;
}
