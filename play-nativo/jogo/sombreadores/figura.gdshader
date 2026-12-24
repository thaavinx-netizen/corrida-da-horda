shader_type spatial;
// horizonte e nuvens: sem neblina e atrás de tudo
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled;
#include "comum.gdshaderinc"
#include "tom.gdshaderinc"
uniform sampler2D tex : filter_linear_mipmap;
void fragment() { vec4 t = texture(tex, UV); ALBEDO = linear(tinge(t.rgb)); ALPHA = t.a; }
