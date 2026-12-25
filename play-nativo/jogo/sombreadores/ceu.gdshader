shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, ambient_light_disabled, depth_draw_never;
#include "comum.gdshaderinc"
uniform vec3 a = vec3(0.059, 0.435, 0.988);
uniform vec3 b = vec3(0.165, 0.608, 0.992);
uniform vec3 c = vec3(0.302, 0.890, 0.988);
void vertex() { POSITION = vec4(VERTEX.xy * 2.0, 0.0000001, 1.0); }
void fragment() { float y = SCREEN_UV.y; ALBEDO = linear(y < 0.16 ? mix(a, b, y / 0.16) : mix(b, c, min(1.0, (y - 0.16) / 0.14))); }
