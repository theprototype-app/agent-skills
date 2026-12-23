// trees.glb + nature.glb from Poly Haven CC0 scans, placed by scene.json: node forest.cjs
const { SCENE, OUT, SRC } = require('./config.cjs');
const fs = require('fs'),
	path = require('path'),
	PH = SRC + '/',
	sharp = require('sharp'),
	{ NodeIO } = require('@gltf-transform/core'),
	{ write } = require('./glb.cjs');
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
	rr = (a, b) => a + (b - a) * rnd(),
	lerp = (a, b, t) => a + (b - a) * t,
	nz = (v) => {
		const l = Math.hypot(...v) || 1;
		return v.map((x) => x / l);
	},
	cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const { height: gy, contact, clearing } = require('./height.cjs');
const geo = () => ({ p: [], n: [], u: [], c: [], i: [] });
const quad = (g, o, f, s, len, wid, nrm, col, bend = 0) => {
	const k = g.p.length / 3;
	for (const [a, b] of [
		[-0.5, 0],
		[0.5, 0],
		[0.5, 1],
		[-0.5, 1]
	]) {
		g.p.push(...[0, 1, 2].map((i) => o[i] + f[i] * len * b + s[i] * wid * a - (i === 1 ? bend * b * b * len : 0)));
		g.n.push(...nrm);
		g.u.push(a + 0.5, 1 - b);
		const q = b ? 1 : 0.6;
		g.c.push(col[0] * q, col[1] * q, col[2] * q);
	}
	g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
};
const tube = (g, P, r, seg, tile, col = [1, 1, 1]) => {
	let k = g.p.length / 3,
		L = 0;
	const n = P.length;
	for (let i = 0; i < n; i++) {
		const d = nz([0, 1, 2].map((a) => P[Math.min(n - 1, i + 1)][a] - P[Math.max(0, i - 1)][a])),
			a = nz(cr(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
			b = cr(d, a);
		if (i) L += Math.hypot(...[0, 1, 2].map((q) => P[i][q] - P[i - 1][q]));
		const R = r(i / (n - 1)),
			T = Math.max(1, Math.round((r(0) * 6.283) / tile));
		for (let j = 0; j <= seg; j++) {
			const t = (j / seg) * 6.283,
				m = [0, 1, 2].map((q) => a[q] * Math.cos(t) + b[q] * Math.sin(t));
			g.p.push(...m.map((v, q) => P[i][q] + v * R));
			g.n.push(...m);
			g.u.push((j / seg) * T, L / tile);
			g.c.push(...col);
		}
	}
	for (let i = 0; i < n - 1; i++)
		for (let j = 0; j < seg; j++) {
			const a = k + i * (seg + 1) + j,
				b = a + seg + 1;
			g.i.push(a, a + 1, b, a + 1, b + 1, b);
		}
};
// a fir of scanned twigs: whorls of boughs that droop below and rise at the top, twigs left and right along each
const fir = (H, sd, dens) => {
	seed = sd * 7919 + 1;
	const T = geo(),
		B = geo(),
		lean = [rr(-0.1, 0.1), rr(-0.1, 0.1)],
		ax = (y) => [lean[0] * Math.sin((y / H) * 2.2), y, lean[1] * Math.sin((y / H) * 2.6)];
	tube(
		B,
		Array.from({ length: 14 }, (_, i) => ax((i / 13) * H - 0.25)),
		(t) => 0.021 * H * (1 - t) ** 0.9 + 0.012 + 0.07 * Math.max(0, 1 - t * 14) ** 2,
		11,
		0.7
	);
	let y = 0.7 + rr(0, 0.4);
	while (y < H * 0.985) {
		const t = y / H,
			RM = (0.215 * H * (1 - t) ** 0.8 + 0.12) * (t < 0.16 ? 0.72 + t * 1.8 : 1),
			nb = Math.round(lerp(7.5, 4.6, t)),
			a0 = rnd() * 6.283;
		for (let b = 0; b < nb; b++) {
			if (t < 0.2 && rnd() < 0.3) continue;
			const a = a0 + ((b + rr(-0.3, 0.3)) / nb) * 6.283,
				L = RM * rr(0.62, 1.15),
				d = [Math.cos(a), 0, Math.sin(a)],
				sl = lerp(-0.42, 0.62, Math.pow(t, 1.3)) + rr(-0.12, 0.12),
				at = (q) => {
					const o = ax(y);
					return [o[0] + d[0] * L * q, o[1] + sl * L * q + 0.2 * L * q * q * q - 0.1 * L * q, o[2] + d[2] * L * q];
				};
			tube(B, [at(0), at(0.5), at(0.9)], (q) => 0.011 * (1 - q * 0.8) * (0.6 + L * 0.5), 4, 0.5, [0.7, 0.65, 0.6]);
			const st = 0.165 / dens,
				m = Math.max(2, Math.round((L * 0.9) / st));
			for (let k = 0; k <= m; k++) {
				const q = 0.12 + 0.86 * (k / m),
					o = at(q),
					o2 = at(q + 0.05),
					f0 = nz(o2.map((v, i) => v - o[i])),
					side = [-d[2], 0, d[0]];
				for (const s of k === m ? [0] : [1, -1]) {
					const w = lerp(0.62, 0.42, q) * (0.75 + 0.25 * Math.min(1, L)) * rr(0.8, 1.1),
						sp = s * lerp(0.95, 0.6, q),
						f = nz(f0.map((v, i) => v + side[i] * sp - (i === 1 ? 0.18 + 0.25 * rnd() * (1 - t) : 0))),
						up = nz([d[0] * 0.25 + rr(-0.35, 0.35), 1, d[2] * 0.25 + rr(-0.35, 0.35)]),
						sd2 = nz(cr(f, up)),
						nn = nz([d[0] * (0.35 + q * 0.6), 0.75, d[2] * (0.35 + q * 0.6)]),
						c = lerp(0.42, 1.2, Math.pow(q, 1.1)) * rr(0.82, 1.15),
						wm = rr(0.94, 1.1);
					quad(T, o, f, sd2, w, w * 0.95, nn, [c * wm * 0.8, c * 0.98, c * 0.9], 0.12);
					if (rnd() < 0.35 * dens)
						quad(
							T,
							[o[0], o[1] - 0.02, o[2]],
							nz([f[0] * 0.6, -0.75, f[2] * 0.6]),
							sd2,
							w * 0.7,
							w * 0.62,
							nn,
							[c * 0.6, c * 0.62, c * 0.6],
							0
						);
				}
			}
		}
		y += (lerp(0.27, 0.15, t) / Math.sqrt(dens)) * (H / 8) * rr(0.8, 1.2);
	}
	for (const a of [0, 1.05, 2.1])
		quad(T, [ax(H)[0], H * 0.965, ax(H)[2]], [0, 1, 0], [Math.cos(a), 0, Math.sin(a)], 0.5, 0.36, [0, 1, 0], [1.1, 1.15, 1]);
	return { T, B };
};
// a birch / a bush out of leaf sprays
const leafy = (H, sd) => {
	seed = sd * 7919 + 3;
	const T = geo(),
		B = geo(),
		tips = [],
		grow = (o, d, L, r, lv) => {
			const P = [o];
			let q = o,
				e = d;
			const n = lv === 0 ? 9 : 4;
			for (let i = 0; i < n; i++) {
				e = nz(e.map((v, a) => v + rr(-0.13, 0.13) + (a === 1 ? 0.06 : 0)));
				q = q.map((v, a) => v + (e[a] * L) / n);
				P.push(q);
			}
			tube(B, P, (t) => r * (1 - t * 0.72), lv === 0 ? 12 : 6, lv === 0 ? 0.55 : 0.4);
			if (lv < 3) {
				const m = lv === 0 ? 11 : 4;
				for (let i = 0; i < m; i++) {
					const t = lv === 0 ? lerp(0.36, 1, i / (m - 1)) : lerp(0.35, 1, i / (m - 1)),
						k = Math.min(n - 1, Math.floor(t * n)),
						f = t * n - k,
						p = P[k].map((v, a) => v + (P[Math.min(n, k + 1)][a] - v) * f),
						a = i * 2.4 + rnd(),
						sp = lv === 0 ? 1.15 : 0.9;
					grow(
						p,
						nz([e[0] * 0.5 + Math.cos(a) * sp, 0.62, e[2] * 0.5 + Math.sin(a) * sp]),
						L * (lv === 0 ? lerp(0.42, 0.26, t) : 0.6) * rr(0.8, 1.15),
						r * 0.42 * (1 - t * 0.3),
						lv + 1
					);
				}
			}
			if (lv >= 2) for (let i = 1; i < P.length; i++) tips.push([P[i], e]);
		};
	grow([0, -0.1, 0], [0.04, 1, 0], H * 0.86, 0.018 * H, 0);
	const C = [0, H * 0.68, 0];
	for (const [p, e] of tips)
		for (let i = 0; i < 5; i++) {
			const a = rnd() * 6.283,
				f = nz([e[0] * 0.5 + Math.cos(a), rr(-0.7, 0.35), e[2] * 0.5 + Math.sin(a)]),
				s = nz(cr(f, [rr(-0.5, 0.5), 1, rr(-0.5, 0.5)])),
				o = nz(p.map((v, k) => v - C[k])),
				n = nz([o[0], o[1] * 0.7 + 0.55, o[2]]),
				r = Math.hypot(...p.map((v, k) => v - C[k])) / (H * 0.36),
				q = lerp(0.55, 1.15, Math.min(1, r)) * rr(0.8, 1.15),
				g = rnd(),
				c = g < 0.3 ? [1.9, 1.25, 0.42] : g < 0.6 ? [1.4, 1.2, 0.55] : [0.95, 1.05, 0.6];
			quad(
				T,
				p,
				f,
				s,
				rr(0.3, 0.44),
				rr(0.17, 0.25),
				n,
				c.map((v) => v * q),
				0.25
			);
		}
	return { T, B };
};
const bush = (sd, n = 420, h = 0.85) => {
	seed = sd * 7919 + 9;
	const T = geo();
	for (let i = 0; i < n; i++) {
		const a = rnd() * 6.283,
			y = Math.pow(rnd(), 0.8),
			rad = 0.62 * Math.sqrt(1 - (y * 0.92) ** 2) * Math.pow(rnd(), 0.4) * (0.8 + 0.35 * Math.sin(a * 3 + sd)),
			p = [Math.cos(a) * rad, y * h * 0.85, Math.sin(a) * rad],
			f = nz([Math.cos(a) + rr(-0.5, 0.5), rr(0.1, 1.1), Math.sin(a) + rr(-0.5, 0.5)]),
			s = nz(cr(f, [rr(-0.4, 0.4), 1, rr(-0.4, 0.4)])),
			q = lerp(0.4, 1.1, y * 0.6 + rad * 0.6) * rr(0.8, 1.2);
		quad(T, p, f, s, rr(0.2, 0.32), rr(0.12, 0.17), nz([p[0], 0.7, p[2]]), [0.72 * q, 0.95 * q, 0.5 * q], 0.3);
	}
	return T;
};
(async () => {
	const { MeshoptSimplifier: S } = await import('meshoptimizer');
	await S.ready;
	const io = new NodeIO();
	const jpg = (f, s = 1024, q = 84, mod) => {
			let x = sharp(f).resize(s, s).removeAlpha();
			if (mod) x = x.modulate(mod);
			return x.jpeg({ quality: q }).toBuffer();
		},
		cut = async (d, a, s, crop) => {
			let A = sharp(a),
				D = sharp(d).removeAlpha();
			if (crop) {
				const m = await sharp(d).metadata(),
					k = await sharp(a).metadata(),
					c = (w) => ({
						left: Math.round(crop[0] * w),
						top: Math.round(crop[1] * w),
						width: Math.round(crop[2] * w),
						height: Math.round(crop[3] * w)
					});
				D = D.extract(c(m.width));
				A = A.extract(c(k.width));
			}
			const al = await A.resize(...s, { fit: 'fill' })
				.greyscale()
				.extractChannel(0)
				.raw()
				.toBuffer();
			return sharp(
				await D.resize(...s, { fit: 'fill' })
					.toColourspace('srgb')
					.toBuffer()
			)
				.joinChannel(al, { raw: { width: s[0], height: s[1], channels: 1 } })
				.png({ compressionLevel: 9 })
				.toBuffer();
		};
	const scan = async (n, tris, pick) => {
		const d = await io.read(PH + n + '/' + n + '.gltf'),
			out = [];
		for (const nd of d.getRoot().listNodes()) {
			const m = nd.getMesh();
			if (!m || (pick && !pick.test(m.getName() + nd.getName()))) continue;
			for (const pr of m.listPrimitives()) {
				let p = Float32Array.from(pr.getAttribute('POSITION').getArray()),
					nn = pr.getAttribute('NORMAL').getArray(),
					u = pr.getAttribute('TEXCOORD_0').getArray(),
					i = Uint32Array.from(pr.getIndices().getArray());
				if (tris && i.length / 3 > tris) {
					const [q] = S.simplify(i, p, 3, tris * 3, 0.2, []);
					i = q.length / 3 > tris * 1.6 ? S.simplifySloppy(i, p, 3, null, tris * 3, 0.2)[0] : q;
				}
				const q = nd.getRotation(),
					map = new Map(),
					g = { p: [], n: [], u: [], i: [] },
					sc = nd.getScale(),
					rot = (v) => {
						const [x, y, z, w] = q,
							t = cr([x, y, z], v).map((k) => k * 2),
							c = cr([x, y, z], t);
						return v.map((k, a) => k + w * t[a] + c[a]);
					};
				for (const v of i) {
					if (!map.has(v)) {
						map.set(v, g.p.length / 3);
						g.p.push(...rot([p[v * 3] * sc[0], p[v * 3 + 1] * sc[1], p[v * 3 + 2] * sc[2]]));
						g.n.push(...rot([nn[v * 3], nn[v * 3 + 1], nn[v * 3 + 2]]));
						g.u.push(u[v * 2], u[v * 2 + 1]);
					}
					g.i.push(map.get(v));
				}
				const mn = [1e9, 1e9, 1e9],
					mx = [-1e9, -1e9, -1e9];
				g.p.forEach((v, k) => {
					mn[k % 3] = Math.min(mn[k % 3], v);
					mx[k % 3] = Math.max(mx[k % 3], v);
				});
				g.size = mx.map((v, k) => v - mn[k]);
				if (!/Lantern/.test(n)) g.p = g.p.map((v, k) => v - (k % 3 === 1 ? mn[1] : (mn[k % 3] + mx[k % 3]) / 2));
				g.mat = pr.getMaterial().getName();
				out.push(g);
			}
		}
		return out;
	};
	const put = (g, s, [x, y, z], yaw, sc, tilt = 0, sy = 1, col) => {
		const k = g.p.length / 3,
			c = Math.cos(yaw),
			q = Math.sin(yaw),
			ct = Math.cos(tilt),
			st = Math.sin(tilt),
			F = (v, o, f) => {
				let [a, b, d] = v;
				const b2 = b * ct - d * st;
				d = b * st + d * ct;
				b = b2;
				return [a * c + d * q, b, -a * q + d * c].map((e, i) => e * f + o[i]);
			};
		for (let i = 0; i < s.p.length; i += 3) {
			g.p.push(...F([s.p[i], s.p[i + 1] * sy, s.p[i + 2]], [x, y, z], sc));
			g.n.push(...nz(F([s.n[i], s.n[i + 1] / sy, s.n[i + 2]], [0, 0, 0], 1)));
			if (g.c) g.c.push(...(col || [1, 1, 1]));
		}
		g.u.push(...s.u);
		for (const i of s.i) g.i.push(i + k);
	};
	const tex = (n, s, q, mod) =>
		Promise.all([
			jpg(PH + n + '/textures/' + fs.readdirSync(PH + n + '/textures').find((f) => /_diff_/.test(f)), s, q, mod),
			jpg(PH + n + '/textures/' + fs.readdirSync(PH + n + '/textures').find((f) => /_nor_gl_/.test(f)), s, 82)
		]);
	const mat = async (name, n, s = 1024, o = {}) => {
		if (o.flat) {
			const [col] = await tex(n, s, 82, o.mod);
			return { name, col, rough: 0.92, ...o };
		}
		const [col, nor] = await tex(n, s, 82, o.mod);
		return { name, col, nor, rough: 0.92, ...o };
	};
	// TREES
	const twig = await cut(
			PH + 'fir_tree_01/textures/fir_tree_01_twig_diff_2k.jpg',
			PH + 'fir_tree_01/alpha.png',
			[512, 512],
			[0.3, 0.398, 0.35, 0.382]
		),
		LV = PH + 'tree_small_02/',
		spray = await cut(LV + 'textures/tree_small_02_leaves_diff_1k.jpg', LV + 'alpha.png', [256, 512], [0.535, 0.02, 0.34, 0.66]);
	const FB = PH + 'fir_tree_01/textures/fir_tree_01_bark_',
		mTwig = { name: 'Fir needles', col: twig, png: true, rough: 0.85, cut: 0.32 },
		mBark = {
			name: 'Fir bark',
			col: await jpg(FB + 'diff_2k.jpg', 1024, 82, { brightness: 1.35 }),
			nor: await jpg(FB + 'nor_gl_2k.jpg', 512, 80),
			rough: 0.95
		},
		mLeaf = { name: 'Leaf sprays', col: spray, png: true, rough: 0.7, cut: 0.4 },
		mBirch = {
			name: 'Light bark',
			col: await jpg(LV + 'textures/tree_small_02_diff_1k.jpg', 1024, 82, { brightness: 1.5, saturation: 0.5 }),
			nor: await jpg(LV + 'textures/tree_small_02_nor_gl_1k.jpg', 512, 80),
			rough: 0.9
		};
	const T = SCENE.firs;
	const V = [fir(7.6, 1, 1.05), fir(7.0, 2, 1), fir(8.2, 3, 0.95)];
	const treeObjs = [];
	V.forEach((v, k) => {
		const at = T.filter((t) => t[3] === k).map(([x, z, s], i) => ({ t: [x, gy(x, z) - 0.05, z], yaw: i * 2.1 + k, s }));
		treeObjs.push(
			{ name: 'Fir ' + (k + 1) + ' needles', geo: v.T, mat: mTwig, at },
			{ name: 'Fir ' + (k + 1) + ' trunk', geo: v.B, mat: mBark, at }
		);
		console.log('fir', k, 'verts', v.T.p.length / 3, v.B.p.length / 3);
	});
	const bi = leafy(5.4, 4),
		bt = SCENE.birches.map(([x, z, s, yaw]) => ({ t: [x, gy(x, z) - 0.05, z], yaw, s }));
	treeObjs.push({ name: 'Birch leaves', geo: bi.T, mat: mLeaf, at: bt }, { name: 'Birch trunk', geo: bi.B, mat: mBirch, at: bt });
	console.log('birch', bi.T.p.length / 3, bi.B.p.length / 3);
	const b1 = bush(1),
		b2 = bush(2, 360, 0.7);
	treeObjs.push(
		{ name: 'Bush', geo: b1, mat: mLeaf, at: SCENE.bushes.map(([x, z, s, yaw]) => ({ t: [x, gy(x, z) - 0.05, z], yaw, s })) },
		{ name: 'Low bush', geo: b2, mat: mLeaf, at: SCENE.lowBushes.map(([x, z, s, yaw]) => ({ t: [x, gy(x, z) - 0.05, z], yaw, s })) }
	);
	{
		// one mesh per surface: the importer would give every tree its own copy of the pictures
		const by = new Map();
		for (const o of treeObjs) {
			const g = by.get(o.mat) || by.set(o.mat, geo()).get(o.mat);
			for (const a of o.at) {
				const k = g.p.length / 3,
					c = Math.cos(a.yaw),
					s = Math.sin(a.yaw);
				for (let i = 0; i < o.geo.p.length; i += 3) {
					const [x, y, z] = [o.geo.p[i], o.geo.p[i + 1], o.geo.p[i + 2]],
						[p, q, r] = [o.geo.n[i], o.geo.n[i + 1], o.geo.n[i + 2]];
					g.p.push((x * c + z * s) * a.s + a.t[0], y * a.s + a.t[1], (-x * s + z * c) * a.s + a.t[2]);
					g.n.push(p * c + r * s, q, -p * s + r * c);
				}
				for (const v of o.geo.u) g.u.push(v);
				for (const v of o.geo.c) g.c.push(v);
				for (const v of o.geo.i) g.i.push(v + k);
			}
		}
		write(
			path.join(OUT, 'trees.glb'),
			[...by].map(([mat, g]) => ({
				name: { 'Fir needles': 'Firs', 'Fir bark': 'Fir trunks', 'Leaf sprays': 'Leaves', 'Light bark': 'Birch trunks' }[mat.name],
				geo: g,
				mat,
				q: 128
			})),
			[mTwig, mBark, mLeaf, mBirch]
		);
	}
	// GROUND LIFE
	seed = 77;
	const N = [],
		MA = [],
		open = (x, z) => clearing(x, z) > 0.5,
		item = (name, m, g) => {
			MA.includes(m) || MA.push(m);
			N.push({ name, geo: g, mat: m, q: /Lantern/.test(name) ? 4096 : 1024, qu: 1024 });
		};
	{
		const s = await scan('fern_02'),
			d = PH + 'fern_02/',
			m = {
				name: 'Fern',
				col: await cut(d + 'textures/fern_02_diff_1k.jpg', d + 'alpha.png', [512, 512]),
				png: true,
				rough: 0.8,
				cut: 0.4
			},
			g = geo();
		for (const [x, z, k, sc] of SCENE.ferns) put(g, s[k], [x, gy(x, z) - 0.03, z], rnd() * 6.28, sc, 0, 1, Array(3).fill(rr(0.8, 1.15)));
		item('Ferns', m, g);
	}
	{
		const s = await scan('dry_branches_medium_01', 700),
			m = await mat('Dry branches', 'dry_branches_medium_01', 512, { flat: true, mod: { brightness: 0.95 } }),
			g = geo();
		for (const [x, z, k, yaw, sc] of SCENE.branches) put(g, s[k], [x, gy(x, z) - 0.012, z], yaw, sc, 0, 0.6);
		for (let i = 0; i < 26; i++) {
			const a = rnd() * 6.283,
				r = rr(3.4, 8),
				x = Math.cos(a) * r,
				z = Math.sin(a) * r * 0.9;
			put(g, s[i % 3], [x, gy(x, z) - 0.01, z], rnd() * 6.28, rr(0.4, 0.85), 0, 0.6);
		}
		item('Branches', m, g);
	}
	{
		const s = await scan('bark_debris_01', 420),
			m = await mat('Bark litter', 'bark_debris_01', 512, { flat: true }),
			g = geo();
		for (let i = 0; i < 260; i++) {
			const a = rnd() * 6.283,
				r = 1 + 5.5 * Math.sqrt(rnd()),
				x = Math.cos(a) * r,
				z = Math.sin(a) * r,
				d = contact(x, z);
			if (d < 0.04 || (i > 60 && d > 0.22)) continue;
			put(g, s[i % 4], [x, gy(x, z) - 0.008, z], rnd() * 6.28, rr(0.12, 0.38), 0, 0.6);
		}
		item('Bark litter', m, g);
	}
	{
		const s = await scan('rock_moss_set_02', 420),
			m = await mat('Small stones', 'rock_moss_set_02', 512, { flat: true }),
			g = geo();
		for (let i = 0; i < 420; i++) {
			const a = rnd() * 6.283,
				r = 1.3 + 6 * Math.sqrt(rnd()),
				x = Math.cos(a) * r,
				z = Math.sin(a) * r,
				d = contact(x, z);
			if (d < 0.05 || (i > 90 && d > 0.3)) continue;
			const sc = i > 90 ? rr(0.008, 0.03) : open(x, z) ? rr(0.015, 0.05) : rr(0.04, 0.16);
			put(g, s[i % s.length], [x, gy(x, z) - 0.25 * sc, z], rnd() * 6.28, sc);
		}
		item('Small stones', m, g);
	}
	{
		const s = await scan('boulder_01', 9000),
			m = await mat('Boulder', 'boulder_01', 1024, { mod: { saturation: 0.3, brightness: 1.25 } }),
			g = geo();
		for (const [x, z, yaw, sc, sy, dn] of SCENE.boulders) put(g, s[0], [x, gy(x, z) - dn, z], yaw, sc, 0, sy);
		item('Boulders', m, g);
	}
	{
		const s = await scan('namaqualand_boulder_05', 6000),
			m = await mat('Red boulder', 'namaqualand_boulder_05', 1024, { mod: { saturation: 0.5, brightness: 1.05 } }),
			g = geo();
		for (const [x, z, yaw, sc, sy, dn] of SCENE.redBoulders) put(g, s[0], [x, gy(x, z) - dn, z], yaw, sc, 0, sy);
		item('Red boulders', m, g);
	}
	{
		const s = await scan('dead_tree_trunk', 5000),
			m = await mat('Fallen trunk', 'dead_tree_trunk', 512),
			g = geo();
		for (const [x, z, yaw, sc] of SCENE.fallenTrunks) put(g, s[0], [x, gy(x, z) - 0.05, z], yaw, sc);
		item('Fallen trunks', m, g);
	}
	{
		const s = await scan('Lantern_01', 9000),
			[col, nor] = await tex('Lantern_01', 1024, 84),
			orm = await jpg(PH + 'Lantern_01/textures/Lantern_01_brass_arm_1k.jpg', 512, 84),
			L = [SCENE.lantern[0], gy(...SCENE.lantern) - 0.002, SCENE.lantern[1]],
			K = 1.85,
			m = { name: 'Lantern metal', col, nor, orm, metal: 1, rough: 1 },
			gl = { name: 'Lantern glass', blend: true, two: true, tint: [1, 0.86, 0.62, 0.16], rough: 0.05 },
			fl = { name: 'Lantern flame', tint: [1, 0.7, 0.3, 1], glow: [1, 0.62, 0.2], rough: 1 };
		let mn = 1e9;
		for (const q of s) for (let i = 1; i < q.p.length; i += 3) mn = Math.min(mn, q.p[i]);
		let gc = [0, 0, 0];
		for (const q of s) {
			const isG = /glass/.test(q.mat),
				g = { p: [], n: [], u: [], i: [] };
			put(g, { ...q, p: q.p.map((v, k) => (k % 3 === 1 ? v - mn : v)) }, L, 0.5, K);
			if (isG) {
				for (let i = 0; i < g.p.length; i += 3) for (let k = 0; k < 3; k++) gc[k] += g.p[i + k] / (g.p.length / 3);
			}
			item(isG ? 'Lantern glass' : 'Lantern', isG ? gl : m, g);
		}
		const g = { p: [], n: [], u: [], i: [] };
		for (let a = 0; a <= 8; a++)
			for (let b = 0; b <= 10; b++) {
				const t = a / 8,
					r = 0.013 * Math.sin(Math.PI * Math.pow(t, 0.6)),
					q = (b / 10) * 6.283;
				g.p.push(gc[0] + Math.cos(q) * r, gc[1] - 0.035 + t * 0.085, gc[2] + Math.sin(q) * r);
				g.n.push(Math.cos(q), 0, Math.sin(q));
				g.u.push(0, 0);
				if (a < 8 && b < 10) {
					const k = a * 11 + b;
					g.i.push(k, k + 11, k + 1, k + 1, k + 11, k + 12);
				}
			}
		item('Lantern flame', fl, g);
		console.log('lantern flame at', gc.map((v) => v.toFixed(2)).join());
	}
	write(path.join(OUT, 'nature.glb'), N, MA);
})();
