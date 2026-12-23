// the shape of the ground, shared by everything that stands on it. Uses contact.json (where props touch the ground).
const { SCENE, OUT, SRC } = require('./config.cjs');
const fs = require('fs'),
	path = require('path');
const F = path.join(OUT, 'contact.json'),
	K = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : { R: 7, C: 7, N: 2, d: [250, 250, 250, 250] }; // no map yet = nothing stands there
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
	ss = (a, b, v) => {
		const t = clamp((v - a) / (b - a), 0, 1);
		return t * t * (3 - 2 * t);
	};
const h2 = (i, j, s) => {
	let n = (i * 374761393 + j * 668265263 + s * 974711) | 0;
	n = Math.imul(n ^ (n >>> 13), 1274126177);
	return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, z, s = 0) => {
	const i = Math.floor(x),
		j = Math.floor(z),
		u = x - i,
		v = z - j,
		a = u * u * (3 - 2 * u),
		b = v * v * (3 - 2 * v);
	return ((h2(i, j, s) * (1 - a) + h2(i + 1, j, s) * a) * (1 - b) + (h2(i, j + 1, s) * (1 - a) + h2(i + 1, j + 1, s) * a) * b) * 2 - 1;
};
const fbm = (x, z, s = 0, o = 3) => {
	let r = 0,
		a = 0.55;
	for (let k = 0; k < o; k++) {
		r += a * noise(x, z, s + k * 17);
		x = x * 2.03 + 5.1;
		z = z * 2.03 - 3.7;
		a *= 0.5;
	}
	return r;
};
// metres to the nearest prop that stands on the ground (0 = under it)
const contact = (x, z) => {
	const a = clamp((x + K.R) / K.C, 0, K.N - 1.001),
		b = clamp((z + K.R) / K.C, 0, K.N - 1.001),
		i = a | 0,
		j = b | 0,
		u = a - i,
		v = b - j,
		g = (p, q) => K.d[Math.min(K.N - 1, q) * K.N + Math.min(K.N - 1, p)];
	const out = Math.max(0, Math.abs(x) - K.R, Math.abs(z) - K.R);
	return ((g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v) / 100 + out;
};
// 1 = trodden earth, 0 = grown over (scene.json "clearing": centre and the radii where it starts and ends)
const C = SCENE.clearing,
	clearing = (x, z) => 1 - ss(C.r[0], C.r[1], Math.hypot(x - C.at[0], z - C.at[1]) + fbm(x * 0.7, z * 0.7, 5) * 1.5);
const height = (x, z) => {
	const r = Math.hypot(x, z),
		d = contact(x, z),
		free = ss(0.05, 0.6, d),
		c = clearing(x, z);
	let h = ss(6.5, 17, r) * (0.16 + 0.4 * fbm(x * 0.12, z * 0.12, 3)) * (SCENE.hills ?? 1); // the land rises around the camp
	h += free * (0.25 * fbm(x * 0.5, z * 0.5, 21) + 0.1 * fbm(x * 1.6, z * 1.6, 31)) * (0.55 + 0.45 * ss(1.4, 3.6, r)); // hollows and rises
	h += free * (1 - c) * (0.09 + 0.08 * Math.max(0, fbm(x * 1.1, z * 1.1, 41))); // turf stands higher than the trodden middle
	h += d > 0.012 ? (0.04 + 0.045 * (noise(x * 3.1, z * 3.1, 51) * 0.5 + 0.5)) * Math.exp(-((d / 0.2) ** 2)) : -0.012; // earth banked up against what stands on it
	return h;
};
module.exports = { clamp, ss, noise, fbm, contact, clearing, height };
