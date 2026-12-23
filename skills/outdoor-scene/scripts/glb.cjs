// a small .glb writer: objs [{name, geo:{p,n,u,c?,i}, mat, at?:[{t,yaw,s}]}], mats [{name, col, nor, orm, png, alpha, extra}]
const fs = require('fs');
exports.write = (file, objs, mats) => {
	const bins = [],
		views = [],
		acc = [],
		images = [],
		textures = [],
		meshes = [],
		nodes = [];
	let off = 0;
	const add = (b, t) => {
		views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(t ? { target: t } : {}) });
		const pad = (4 - (b.length % 4)) % 4;
		bins.push(b, Buffer.alloc(pad));
		off += b.length + pad;
		return views.length - 1;
	};
	const F = (a, type, w) => {
			const f = Float32Array.from(a),
				r = { bufferView: add(Buffer.from(f.buffer), 34962), componentType: 5126, count: f.length / w, type };
			if (type === 'VEC3') {
				const mn = [1e9, 1e9, 1e9],
					mx = [-1e9, -1e9, -1e9];
				for (let i = 0; i < f.length; i++) {
					const k = i % 3;
					if (f[i] < mn[k]) mn[k] = f[i];
					if (f[i] > mx[k]) mx[k] = f[i];
				}
				r.min = mn;
				r.max = mx;
			}
			acc.push(r);
			return acc.length - 1;
		},
		X = (a) => {
			acc.push({ bufferView: add(Buffer.from(Uint32Array.from(a).buffer), 34963), componentType: 5125, count: a.length, type: 'SCALAR' });
			return acc.length - 1;
		};
	const im = new Map(),
		T = (b, png) => {
			if (!im.has(b)) {
				images.push({ bufferView: add(b), mimeType: png ? 'image/png' : 'image/jpeg' });
				textures.push({ source: images.length - 1, sampler: 0 });
				im.set(b, textures.length - 1);
			}
			return { index: im.get(b) };
		};
	const M = mats.map((m) => ({
		name: m.name,
		doubleSided: !!m.png || !!m.two,
		...(m.png && !m.blend ? { alphaMode: 'MASK', alphaCutoff: m.cut ?? 0.35 } : {}),
		...(m.blend ? { alphaMode: 'BLEND' } : {}),
		pbrMetallicRoughness: {
			...(m.col ? { baseColorTexture: T(m.col, m.png) } : {}),
			baseColorFactor: m.tint ?? (m.unlit ? [0.1, 0.1, 0.1, 1] : [1, 1, 1, 1]),
			metallicFactor: m.metal ?? 0,
			roughnessFactor: m.rough ?? 1,
			...(m.orm ? { metallicRoughnessTexture: T(m.orm) } : {})
		},
		...(m.nor ? { normalTexture: { ...T(m.nor), scale: m.bump ?? 1 } } : {}),
		...(m.glow ? { emissiveFactor: m.glow } : {}),
		...(m.unlit
			? {
					emissiveTexture: T(m.col, m.png),
					emissiveFactor: [1, 1, 1],
					extensions: { KHR_materials_emissive_strength: { emissiveStrength: 2.2 } }
				}
			: {})
	}));
	const Q = (a, k) => a.map((v) => Math.round(v * k) / k); // short decimals: the app saves numbers as text
	let tris = 0;
	for (const o of objs) {
		const q = o.q || 512,
			g = { p: Q(o.geo.p, q), n: Q(o.geo.n, 16), u: Q(o.geo.u, o.qu || 512), i: o.geo.i, ...(o.geo.c ? { c: Q(o.geo.c, 16) } : {}) };
		meshes.push({
			name: o.name,
			primitives: [
				{
					attributes: {
						POSITION: F(g.p, 'VEC3', 3),
						NORMAL: F(g.n, 'VEC3', 3),
						TEXCOORD_0: F(g.u, 'VEC2', 2),
						...(g.c ? { COLOR_0: F(g.c, 'VEC3', 3) } : {})
					},
					indices: X(g.i),
					material: mats.indexOf(o.mat)
				}
			]
		});
		const at = o.at || [{ t: [0, 0, 0], yaw: 0, s: 1 }];
		tris += (g.i.length / 3) * at.length;
		at.forEach((a, k) =>
			nodes.push({
				mesh: meshes.length - 1,
				name: o.name + (o.at ? ' ' + (k + 1) : ''),
				translation: a.t,
				rotation: [0, Math.sin(a.yaw / 2), 0, Math.cos(a.yaw / 2)],
				scale: [a.s, a.s * (a.sy || 1), a.s]
			})
		);
	}
	const g = {
		asset: { version: '2.0', generator: 'outdoor-scene' },
		...(mats.some((m) => m.unlit) ? { extensionsUsed: ['KHR_materials_emissive_strength'] } : {}),
		scene: 0,
		scenes: [{ nodes: nodes.map((_, i) => i) }],
		nodes,
		meshes,
		accessors: acc,
		bufferViews: views,
		buffers: [{ byteLength: off }],
		images,
		samplers: [{ wrapS: 10497, wrapT: 10497, minFilter: 9987, magFilter: 9729 }],
		textures,
		materials: M
	};
	let j = Buffer.from(JSON.stringify(g));
	j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
	const b = Buffer.concat(bins),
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
	fs.writeFileSync(file, Buffer.concat([H, a, j, c, b]));
	console.log(file.split('/').pop(), 'MB', ((28 + j.length + b.length) / 1e6).toFixed(1), 'nodes', nodes.length, 'drawn tris', tris | 0);
};
