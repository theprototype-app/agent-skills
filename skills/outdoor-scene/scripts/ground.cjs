// ground.glb: real relief + scanned leaf litter picture + loose leaves + grass. node ground.cjs
const { SCENE, OUT, SRC } = require('./config.cjs');
const fs = require('fs'),
	path = require('path'),
	sharp = require('sharp'),
	{ write } = require('./glb.cjs'),
	H = require('./height.cjs');
const { clamp, ss, fbm, noise, contact, clearing, height } = H;
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
	rr = (a, b) => a + (b - a) * rnd(),
	mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
	nz = (v) => {
		const l = Math.hypot(...v) || 1;
		return v.map((x) => x / l);
	};
const TEX = SCENE.ground.texture,
	FX = SCENE.fire[0],
	FZ = SCENE.fire[1],
	D = path.join(SRC, TEX + '/'),
	U = 'https://dl.polyhaven.org/file/ph-assets/Textures/',
	TILE = SCENE.ground.tile,
	get = async (u, f) => {
		fs.mkdirSync(D, { recursive: true });
		if (!fs.existsSync(D + f)) fs.writeFileSync(D + f, Buffer.from(await (await fetch(U + u)).arrayBuffer()));
		return D + f;
	};
(async () => {
	const [cf, nf, hf] = await Promise.all([
		get(`jpg/2k/${TEX}/${TEX}_diff_2k.jpg`, 'diff.jpg'),
		get(`jpg/2k/${TEX}/${TEX}_nor_gl_2k.jpg`, 'nor.jpg'),
		get(`png/2k/${TEX}/${TEX}_disp_2k.png`, 'disp.png')
	]);
	const S = 256,
		dp = await sharp(hf).greyscale().resize(S, S).extractChannel(0).raw().toBuffer(),
		mean = dp.reduce((a, b) => a + b, 0) / dp.length,
		lit = (x, z) => {
			const w = (v) => (((v % 1) + 1) % 1) * S,
				a = w(x / TILE),
				b = w(z / TILE),
				i = a | 0,
				j = b | 0,
				u = a - i,
				v = b - j,
				g = (p, q) => dp[(q % S) * S + (p % S)];
			return ((g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v - mean) / 255;
		};
	const surf = (x, z) => height(x, z) + 0.1 * lit(x, z) * ss(0.02, 0.2, contact(x, z)) * (1 - ss(7, 12, Math.hypot(x, z)));
	// GROUND: 4 cm squares in the camp, wider and wider outside it
	const ax = [0];
	for (let s = 0.04, x = 0; x < 24;) {
		if (x > 5.2) s *= 1.105;
		x += s;
		ax.push(+Math.min(24, x).toFixed(3));
	}
	const A = [
			...ax
				.slice(1)
				.reverse()
				.map((v) => -v),
			...ax
		],
		n = A.length,
		g = { p: [], n: [], u: [], c: [], i: [] };
	const Y = A.map((z) => A.map((x) => surf(x, z)));
	const at = (i, j) => Y[clamp(j, 0, n - 1)][clamp(i, 0, n - 1)];
	for (let j = 0; j < n; j++)
		for (let i = 0; i < n; i++) {
			const x = A[i],
				z = A[j],
				y = Y[j][i],
				i0 = Math.max(0, i - 1),
				i1 = Math.min(n - 1, i + 1),
				j0 = Math.max(0, j - 1),
				j1 = Math.min(n - 1, j + 1);
			g.p.push(x, y, z);
			g.n.push(...nz([-(at(i1, j) - at(i0, j)) / (A[i1] - A[i0]), 1, -(at(i, j1) - at(i, j0)) / (A[j1] - A[j0])]));
			g.u.push(x / TILE, z / TILE);
			const c = clearing(x, z),
				d = contact(x, z),
				q = fbm(x * 0.45, z * 0.45, 1) * 0.5 + 0.5,
				damp = ss(0.1, 0.45, fbm(x * 0.8, z * 0.8, 61)),
				cav = clamp(0.5 + (at(i, j) - (at(i - 4, j) + at(i + 4, j) + at(i, j - 4) + at(i, j + 4)) / 4) * 14, 0, 1),
				r = Math.hypot(x - FX, z - FZ);
			let m = mix(mix([0.13, 0.2, 0.07], [0.32, 0.33, 0.15], q), mix([0.66, 0.5, 0.36], [0.92, 0.76, 0.58], q), c);
			m = mix(
				m,
				m.map((v) => v * 0.5),
				damp * 0.7
			); // damp, darker patches
			let k = (0.55 + 0.7 * cav) * (1 - 0.72 * Math.exp(-d / 0.07) - 0.24 * Math.exp(-d / 0.32));
			k *= 1 - 0.8 * (1 - ss(0.45, 1.15, r)); // dark where things meet the soil, soot by the fire
			g.c.push(...m.map((v) => clamp(v * k, 0.02, 1)));
			if (i < n - 1 && j < n - 1) {
				const a = j * n + i;
				g.i.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
			}
		}
	// LOOSE LEAVES: two folded halves with a lifted tip; they gather against props and in hollows
	const L = { p: [], n: [], u: [], c: [], i: [] };
	let leaves = 0;
	for (let t = 0; t < 400000 && leaves < SCENE.ground.leaves; t++) {
		const a = rnd() * 6.283,
			R = 7 * Math.sqrt(rnd()),
			x = Math.cos(a) * R,
			z = Math.sin(a) * R,
			d = contact(x, z);
		if (d < 0.02 || Math.hypot(x - FX, z - FZ) < 0.95) continue;
		const heap = Math.exp(-d / 0.09),
			low = clamp(-height(x, z) * 6, 0, 0.5),
			p = 0.05 + 0.75 * heap + 0.25 * low + 0.12 * ss(0.05, 0.4, fbm(x * 1.7, z * 1.7, 71));
		if (rnd() > p) continue;
		const s = rr(0.022, 0.05),
			yaw = rnd() * 6.283,
			f = [Math.cos(yaw), Math.sin(yaw)],
			e = [-f[1], f[0]],
			y = surf(x, z) + 0.004 + heap * rnd() * 0.045,
			up = rr(0.1, 0.55) * s,
			curl = rr(-0.1, 0.8) * s,
			w = rr(0.3, 0.46) * s,
			k = L.p.length / 3,
			P = (u, v, h) => L.p.push(x + f[0] * u + e[0] * v, y + h, z + f[1] * u + e[1] * v);
		P(-s * 0.5, 0, 0);
		P(0, w, up);
		P(0, -w, up * rr(0.3, 1));
		P(s * 0.55, 0, curl);
		const tl = [rr(-0.5, 0.5), rr(-0.5, 0.5)];
		for (let q = 0; q < 4; q++) {
			L.n.push(...nz([tl[0], 1, tl[1]]));
			L.u.push(0, 0);
		}
		const h = rnd(),
			col = (h < 0.45 ? [0.3, 0.155, 0.065] : h < 0.75 ? [0.44, 0.25, 0.09] : h < 0.92 ? [0.2, 0.11, 0.06] : [0.5, 0.36, 0.12]).map(
				(v) => v * rr(0.4, 0.85)
			);
		for (const b of [0.6, 1, 1, 0.8]) L.c.push(...col.map((v) => v * b));
		L.i.push(k, k + 1, k + 3, k, k + 3, k + 2);
		leaves++;
	}
	// GRASS: tufts; thick on the turf, a few tufts against logs, stones and the tent
	const G = { p: [], n: [], u: [], c: [], i: [] };
	let blades = 0;
	const tuft = (tx, tz, cnt, hh) => {
		for (let b = 0; b < cnt; b++) {
			const a = rnd() * 6.283,
				q = Math.sqrt(rnd()) * 0.075,
				x = tx + Math.cos(a) * q,
				z = tz + Math.sin(a) * q;
			if (contact(x, z) < 0.015) continue;
			const h = hh * rr(0.45, 1.1),
				w = rr(0.0028, 0.0052) * (1 + h),
				o = a + rr(-0.7, 0.7),
				l = h * rr(0.15, 0.8),
				y = surf(x, z) - 0.008,
				m = rnd() * 6.283,
				wx = Math.cos(m) * w,
				wz = Math.sin(m) * w,
				k = G.p.length / 3,
				dry = rnd() < 0.1,
				base = [0.03, 0.055, 0.014],
				tip = dry ? [0.34, 0.29, 0.12] : mix([0.075, 0.17, 0.03], [0.17, 0.27, 0.06], rnd());
			for (const [t, s, c] of [
				[0, 1, 0],
				[0.55, 0.75, 0.6]
			])
				for (const v of [-1, 1]) {
					G.p.push(x + Math.cos(o) * l * t * t + wx * s * v, y + h * t, z + Math.sin(o) * l * t * t + wz * s * v);
					G.c.push(...mix(base, tip, c));
				}
			G.p.push(x + Math.cos(o) * l, y + h * 0.9, z + Math.sin(o) * l);
			G.c.push(...tip);
			for (let v = 0; v < 5; v++) {
				G.n.push(...nz([Math.cos(o) * 0.5, 1, Math.sin(o) * 0.5]));
				G.u.push(0, 0);
			}
			G.i.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
			blades++;
		}
	};
	for (let t = 0; t < 90000 && blades < SCENE.ground.blades; t++) {
		const far = rnd() < 0.3,
			x = far ? rr(-11, 11) : rr(-7.5, 7.5),
			z = far ? rr(-12, -4.5) : rr(-5.5, 6.8),
			c = clearing(x, z),
			d = contact(x, z),
			cl = fbm(x * 1.1, z * 1.1, 9) * 0.5 + 0.5;
		if (d < 0.02 || Math.hypot(x - FX, z - FZ) < 1.25) continue;
		const edge = d < 0.13 && d > 0.025 && Math.hypot(x - FX, z - FZ) > 1.5;
		if (!(edge ? rnd() < 0.2 : rnd() > c * 1.15 && rnd() < ss(0.22, 0.6, cl) + 0.12)) continue;
		tuft(x, z, Math.round(edge ? rr(5, 13) : rr(9, 22)), (edge ? 0.11 : 0.1 + 0.13 * cl) * (far ? 1.4 : 1));
	}
	const M = [
		{
			name: 'Forest soil',
			col: await sharp(cf).resize(2048, 2048).jpeg({ quality: 82 }).toBuffer(),
			nor: await sharp(nf).resize(1024, 1024).jpeg({ quality: 82 }).toBuffer(),
			rough: 0.95,
			bump: 1.3
		},
		{ name: 'Dry leaf', rough: 0.75, two: true },
		{ name: 'Grass blade', rough: 0.6, two: true }
	];
	write(
		path.join(OUT, 'ground.glb'),
		[
			{ name: 'Ground', geo: g, mat: null, q: 1024, qu: 256 },
			{ name: 'Loose leaves', geo: L, mat: null, q: 1024 },
			{ name: 'Grass', geo: G, mat: null, q: 1024 }
		].map((o, i) => ({ ...o, mat: M[i] })),
		M
	);
	console.log('ground', n * n, 'leaves', leaves, 'blades', blades, 'MB', (fs.statSync(path.join(OUT, 'ground.glb')).size / 1e6).toFixed(1));
})();
