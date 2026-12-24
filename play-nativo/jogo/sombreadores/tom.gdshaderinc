// muda só os verdes das figuras, para a neve, o deserto e o vulcão. tom: saturação x, brilho x, matiz em graus
uniform vec3 tom = vec3(0.0);
vec3 tinge(vec3 c) {
	if (tom.y == 0.0) { return c; }
	float a = max(c.r, max(c.g, c.b)), b = min(c.r, min(c.g, c.b)), d = a - b, l = (a + b) * 0.5;
	if (d < 0.001) { return c; }
	float s = l > 0.5 ? d / (2.0 - a - b) : d / (a + b);
	float h = a == c.r ? mod((c.g - c.b) / d, 6.0) : a == c.g ? (c.b - c.r) / d + 2.0 : (c.r - c.g) / d + 4.0;
	h *= 60.0;
	if (s < 0.18 || h < 55.0 || h > 185.0) { return c; }
	s = min(1.0, s * tom.x); l = min(0.96, l * tom.y); h = tom.z / 60.0;
	vec3 k = clamp(vec3(abs(h - 3.0) - 1.0, 2.0 - abs(h - 2.0), 2.0 - abs(h - 4.0)), 0.0, 1.0);
	return l + s * (1.0 - abs(2.0 * l - 1.0)) * (k - 0.5);
}
