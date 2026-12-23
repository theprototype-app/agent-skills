// soft light shafts, turned to the film camera, along the sun: node beams.cjs
const { SCENE, OUT, SRC } = require('./config.cjs');
const fs = require('fs'),
	path = require('path'),
	sharp = require('sharp');
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const s = ((d) => {
		const l = Math.hypot(...d);
		return d.map((v) => -v / l);
	})(SCENE.sun),
	cam = SCENE.camera,
	X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
	U = (a) => {
		const l = Math.hypot(...a);
		return a.map((v) => v / l);
	};
(async () => {
	const w = 256,
		h = 512,
		B = Buffer.alloc(w * h * 4),
		st = Array.from({ length: 9 }, () => [rnd(), 0.03 + 0.12 * rnd(), rnd()]);
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const u = x / (w - 1),
				v = y / (h - 1),
				side = Math.sin(Math.PI * u) ** 2;
			let k = 0.45;
			for (const [c, q, a] of st) k += a * 0.5 * Math.exp(-(((u - c) / q) ** 2));
			const a = side * k * Math.min(1, v / 0.22) ** 1.5 * (1 - v) ** 0.9,
				i = (y * w + x) * 4;
			B[i] = 255;
			B[i + 1] = 178;
			B[i + 2] = 112;
			B[i + 3] = Math.min(255, 255 * a * 0.4);
		}
	const png = await sharp(B, { raw: { width: w, height: h, channels: 4 } })
			.png()
			.toBuffer(),
		P = [],
		N = [],
		T = [],
		I = [];
	for (let i = 0; i < 15; i++) {
		const foot = [-6.5 + 12 * (i / 14) + (rnd() - 0.5) * 1.2, -0.2, -2.6 - 7 * rnd()],
			L = 10 + 4 * rnd(),
			wd = 0.3 + 0.8 * rnd(),
			top = foot.map((v, k) => v + s[k] * L),
			mid = foot.map((v, k) => (v + top[k]) / 2),
			r = U(X(s, U(cam.map((v, k) => v - mid[k])))).map((v) => v * wd),
			k = P.length / 3;
		for (const [q, m] of [
			[top, -0.75],
			[top, 0.75],
			[foot, 1.25],
			[foot, -1.25]
		])
			P.push(...q.map((v, j) => v + r[j] * m));
		for (let j = 0; j < 4; j++) N.push(0, 1, 0);
		T.push(0, 0, 1, 0, 1, 1, 0, 1);
		I.push(k, k + 1, k + 2, k, k + 2, k + 3);
	}
	const mk = async (seed) => {
		const w = 512,
			h = 128,
			M = Buffer.alloc(w * h * 4),
			G = (x, y) => {
				const f = (a, b) => {
						let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + seed) | 0;
						n = Math.imul(n ^ (n >>> 13), 1274126177);
						return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
					},
					X = Math.floor(x),
					Y = Math.floor(y);
				let p = x - X,
					q = y - Y;
				p = p * p * (3 - 2 * p);
				q = q * q * (3 - 2 * q);
				return (f(X, Y) * (1 - p) + f(X + 1, Y) * p) * (1 - q) + (f(X, Y + 1) * (1 - p) + f(X + 1, Y + 1) * p) * q;
			};
		for (let y = 0; y < h; y++)
			for (let x = 0; x < w; x++) {
				const u = x / (w - 1),
					v = y / (h - 1),
					n = G(u * 7, v * 2.4) * 0.55 + G(u * 15 + 5, v * 5) * 0.3 + G(u * 31, v * 11) * 0.15,
					e = Math.min(1, Math.min(u, 1 - u) / 0.22),
					a = Math.max(0, n * 1.7 - 0.42) * e * e * (3 - 2 * e) * Math.sin(Math.PI * Math.pow(v, 1.5)) ** 1.3,
					i = (y * w + x) * 4;
				M[i] = 200;
				M[i + 1] = 160;
				M[i + 2] = 172;
				M[i + 3] = 255 * Math.min(1, a) * 0.25;
			}
		return sharp(M, { raw: { width: w, height: h, channels: 4 } })
			.png()
			.toBuffer();
	};
	const mist = await mk(5),
		P2 = [],
		N2 = [],
		T2 = [],
		I2 = [];
	for (const [x, y, z, w, h] of [
		[-3, 0.9, -8.5, 15, 1.9],
		[6, 0.8, -11.5, 17, 2.2],
		[-7, 1.1, -13, 18, 2.6],
		[2, 0.9, -17, 24, 3],
		[-4, 1.3, -24, 40, 4.5],
		[12, 1.5, -34, 60, 6],
		[-10, 2, -52, 90, 8],
		[16, 4, -85, 150, 13],
		[-20, 8, -120, 210, 16]
	]) {
		const k = P2.length / 3,
			f = rnd() < 0.5;
		for (const [a, b] of [
			[-0.5, 0.5],
			[0.5, 0.5],
			[0.5, -0.5],
			[-0.5, -0.5]
		]) {
			P2.push(x + a * w, y + b * h, z);
			N2.push(0, 0, 1);
			T2.push(f ? 0.5 - a : a + 0.5, 0.5 - b);
		}
		I2.push(k, k + 1, k + 2, k, k + 2, k + 3);
	}
	const bin = [
		Buffer.from(new Float32Array(P).buffer),
		Buffer.from(new Float32Array(N).buffer),
		Buffer.from(new Float32Array(T).buffer),
		Buffer.from(new Uint32Array(I).buffer),
		png,
		Buffer.alloc((4 - (png.length % 4)) % 4 || 4),
		Buffer.from(new Float32Array(P2).buffer),
		Buffer.from(new Float32Array(N2).buffer),
		Buffer.from(new Float32Array(T2).buffer),
		Buffer.from(new Uint32Array(I2).buffer),
		mist
	];
	let off = 0;
	const views = bin.map((b) => {
			const v = { buffer: 0, byteOffset: off, byteLength: b.length };
			off += b.length;
			return v;
		}),
		n = P.length / 3,
		mn = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))),
		mnm = (A, f) => [0, 1, 2].map((k) => Math.fround(f(...A.filter((_, i) => i % 3 === k)))),
		mx = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
	while (off % 4) {
		bin.push(Buffer.from([0]));
		off++;
	}
	const g = {
		asset: { version: '2.0' },
		extensionsUsed: ['KHR_materials_unlit'],
		scene: 0,
		scenes: [{ nodes: [0, 1] }],
		nodes: [
			{ mesh: 0, name: 'Shafts' },
			{ mesh: 1, name: 'Mist' }
		],
		meshes: [
			{ name: 'Light shafts', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] },
			{ name: 'Mist', primitives: [{ attributes: { POSITION: 4, NORMAL: 5, TEXCOORD_0: 6 }, indices: 7, material: 1 }] }
		],
		accessors: [
			{ bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: mn.map(Math.fround), max: mx.map(Math.fround) },
			{ bufferView: 1, componentType: 5126, count: n, type: 'VEC3' },
			{ bufferView: 2, componentType: 5126, count: n, type: 'VEC2' },
			{ bufferView: 3, componentType: 5125, count: I.length, type: 'SCALAR' },
			{ bufferView: 6, componentType: 5126, count: P2.length / 3, type: 'VEC3', min: mnm(P2, Math.min), max: mnm(P2, Math.max) },
			{ bufferView: 7, componentType: 5126, count: P2.length / 3, type: 'VEC3' },
			{ bufferView: 8, componentType: 5126, count: P2.length / 3, type: 'VEC2' },
			{ bufferView: 9, componentType: 5125, count: I2.length, type: 'SCALAR' }
		],
		bufferViews: views,
		buffers: [{ byteLength: off }],
		images: [
			{ bufferView: 4, mimeType: 'image/png' },
			{ bufferView: 10, mimeType: 'image/png' }
		],
		textures: [{ source: 0 }, { source: 1 }],
		materials: [
			{
				name: 'Light shafts',
				alphaMode: 'BLEND',
				doubleSided: true,
				pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 },
				extensions: { KHR_materials_unlit: {} }
			},
			{
				name: 'Mist',
				alphaMode: 'BLEND',
				doubleSided: true,
				pbrMetallicRoughness: { baseColorTexture: { index: 1 }, metallicFactor: 0, roughnessFactor: 1 },
				extensions: { KHR_materials_unlit: {} }
			}
		]
	};
	let j = Buffer.from(JSON.stringify(g));
	while (j.length % 4) j = Buffer.concat([j, Buffer.from(' ')]);
	const b = Buffer.concat(bin),
		H = Buffer.alloc(12),
		a = Buffer.alloc(8),
		c = Buffer.alloc(8);
	H.write('glTF');
	H.writeUInt32LE(2, 4);
	H.writeUInt32LE(28 + j.length + b.length, 8);
	a.writeUInt32LE(j.length, 0);
	a.write('JSON', 4);
	c.writeUInt32LE(b.length, 0);
	c.write('BIN\0', 4);
	fs.writeFileSync(path.join(OUT, 'beams.glb'), Buffer.concat([H, a, j, c, b]));
	console.log('sun', s.map((v) => v.toFixed(2)).join(), 'beams KB', (b.length / 1e3) | 0);
})();
