// fire.glb: flames painted as heat (curling tongues), glowing cards round the logs: node fire.cjs
const { SCENE, OUT, SRC } = require('./config.cjs');
const path = require('path'),
	sharp = require('sharp'),
	{ write } = require('./glb.cjs');
let seed = 21;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
	cl = (x) => Math.max(0, Math.min(1, x)),
	ss = (a, b, x) => {
		x = cl((x - a) / (b - a));
		return x * x * (3 - 2 * x);
	};
const h21 = (x, y) => {
		let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
		n = Math.imul(n ^ (n >>> 13), 1274126177);
		return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
	},
	vn = (x, y) => {
		const X = Math.floor(x),
			Y = Math.floor(y);
		let f = x - X,
			g = y - Y;
		f = f * f * (3 - 2 * f);
		g = g * g * (3 - 2 * g);
		return (h21(X, Y) * (1 - f) + h21(X + 1, Y) * f) * (1 - g) + (h21(X, Y + 1) * (1 - f) + h21(X + 1, Y + 1) * f) * g;
	},
	fb = (x, y) => vn(x, y) * 0.5 + vn(x * 2 + 9, y * 2) * 0.27 + vn(x * 4 + 3, y * 4) * 0.15 + vn(x * 8, y * 8) * 0.08;
const W = 512,
	H = 768,
	one = async (k) => {
		const A = new Float32Array(W * H),
			tongues = Array.from({ length: 15 }, (_, i) => {
				const c = (rnd() + rnd()) / 2;
				return {
					x: 0.2 + 0.6 * c,
					h: (0.34 + 0.6 * rnd()) * (1 - Math.abs(c - 0.5) * 0.9),
					w: 0.05 + 0.06 * rnd(),
					a: 0.05 + 0.08 * rnd(),
					f: 4 + 4 * rnd(),
					p: rnd() * 6
				};
			});
		const B = Buffer.alloc(W * H * 4);
		for (let y = 0; y < H; y++)
			for (let x = 0; x < W; x++) {
				const v = 1 - y / H,
					u0 = x / W,
					wx = fb(u0 * 4 + k * 7, v * 5 - k) - 0.5,
					wy = fb(u0 * 5 + 40, v * 5 + k * 3) - 0.5,
					u = u0 + wx * 0.2 * ss(0, 0.5, v);
				let heat = 0;
				for (const t of tongues) {
					const q = (v + wy * 0.08) / t.h;
					if (q > 1 || q < 0) continue;
					const cx = t.x + (0.5 - t.x) * q * 0.45 + t.a * q * Math.sin(q * t.f + t.p),
						w = t.w * Math.pow(1 - q, 0.72) * (0.7 + 0.6 * Math.sin(Math.min(1, q * 2.2 + 0.25) * 2.2)),
						d = Math.abs(u - cx) / (w + 0.002);
					if (d < 1.6) {
						const g = Math.exp(-d * d * 1.9) * (1 - q * 0.45);
						heat = heat + g * 0.72 * (1 - heat * 0.55);
					}
				}
				const st = fb(u * 16 + k, v * 5 - 3);
				heat *= 0.62 + 0.75 * st;
				heat *= ss(0, 0.05, v);
				const i = (y * W + x) * 4,
					a = ss(0.12, 0.6, heat),
					c = heat;
				const ramp = [
					[0.12, 150, 22, 4],
					[0.32, 232, 70, 10],
					[0.55, 255, 138, 28],
					[0.8, 255, 205, 92],
					[1.15, 255, 243, 190]
				];
				let r = ramp[0];
				for (let j = 0; j < 4; j++)
					if (c >= ramp[j][0]) {
						const t = cl((c - ramp[j][0]) / (ramp[j + 1][0] - ramp[j][0]));
						r = [0, 1, 2, 3].map((m) => ramp[j][m] + (ramp[j + 1][m] - ramp[j][m]) * t);
					}
				B[i] = r[1];
				B[i + 1] = r[2];
				B[i + 2] = r[3];
				B[i + 3] = 255 * a * 0.93;
			}
		return sharp(B, { raw: { width: W, height: H, channels: 4 } })
			.png()
			.toBuffer();
	};
(async () => {
	const T = await Promise.all([one(1), one(2), one(3)]),
		mats = T.map((col, i) => ({ name: 'Flame ' + (i + 1), col, png: true, blend: true, two: true, rough: 1, unlit: true })),
		objs = mats.map((m, i) => ({ name: 'Flames ' + (i + 1), mat: m, geo: { p: [], n: [], u: [], i: [] } }));
	const C = [
		[0, 0, 0.02, 1.0, 1.25, 0],
		[1, 0.03, 0.1, 0.85, 1.0, 0.35],
		[2, -0.05, -0.1, 0.85, 1.05, -0.4],
		[1, 0, 0, 0.9, 1.1, 1.35],
		[2, 0.12, 0.06, 0.5, 0.58, 0.9],
		[0, -0.13, 0.08, 0.5, 0.55, -0.8]
	];
	for (const [k, x, z, w, h, yaw] of C) {
		const g = objs[k].geo,
			o = g.p.length / 3,
			c = (Math.cos(yaw) * w) / 2,
			s = (Math.sin(yaw) * w) / 2;
		g.p.push(
			SCENE.fire[0] + x - c,
			0.05,
			SCENE.fire[1] + z - s,
			SCENE.fire[0] + x + c,
			0.05,
			SCENE.fire[1] + z + s,
			SCENE.fire[0] + x + c,
			0.05 + h,
			SCENE.fire[1] + z + s,
			SCENE.fire[0] + x - c,
			0.05 + h,
			SCENE.fire[1] + z - s
		);
		for (let i = 0; i < 4; i++) g.n.push(0, 0, 1);
		g.u.push(0, 1, 1, 1, 1, 0, 0, 0);
		g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
	}
	write(path.join(OUT, 'fire.glb'), objs, mats);
})();
