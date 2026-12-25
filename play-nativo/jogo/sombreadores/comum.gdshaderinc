// Cores do jogo são pensadas em sRGB, como no visual original; o Godot trabalha em linear.
vec3 linear(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
