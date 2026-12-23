// where the props touch the ground: node contact.cjs <session.json from the saved .tpscene> <group name>  -> out/contact.json
// a 2.5 cm grid over +-7 m: distance (cm) to the nearest thing that stands on the ground, 0 = under it
const { SCENE, OUT, SRC } = require('./config.cjs');
const fs = require('fs'),
	path = require('path');
(async () => {
	const T = await import('three');
	const j = JSON.parse(fs.readFileSync(process.argv[2])),
		want = process.argv[3] || 'Camp',
		shared = j.sharedGeometries || [];
	const R = 7,
		C = 0.025,
		N = Math.round((2 * R) / C),
		g = new Float32Array(N * N).fill(1e9),
		top = 0.07,
		seen = {};
	const mark = (x, z) => {
		const a = Math.round((x + R) / C),
			b = Math.round((z + R) / C);
		if (a >= 0 && b >= 0 && a < N && b < N) g[b * N + a] = 0;
	};
	for (const el of j.objects) {
		if (el.object?.name !== want) continue;
		const geo = new Map(el.geometries.map((q) => [q.uuid, q.sharedGeometry !== undefined ? { ...shared[q.sharedGeometry] } : q]));
		const walk = (o, m, tag) => {
			const w = m.clone().multiply(new T.Matrix4().fromArray(o.matrix || new T.Matrix4().toArray()));
			if (/^(Ground|Grass)/i.test(o.name || '')) return;
			const q = o.geometry && geo.get(o.geometry),
				P = q?.data?.attributes?.position?.array;
			if (P) {
				const I = q.data.index?.array,
					n = I ? I.length : P.length / 3,
					V = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
				for (let i = 0; i + 2 < n; i += 3) {
					V.forEach((v, k) => {
						const a = I ? I[i + k] : i + k;
						v.set(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]).applyMatrix4(w);
					});
					if (Math.min(V[0].y, V[1].y, V[2].y) > top) continue;
					const s = Math.min(60, Math.ceil(Math.max(V[0].distanceTo(V[1]), V[1].distanceTo(V[2]), V[2].distanceTo(V[0])) / C));
					for (let a = 0; a <= s; a++)
						for (let b = 0; b <= s - a; b++) {
							const u = s ? a / s : 0,
								v = s ? b / s : 0,
								t = 1 - u - v;
							if (V[0].y * t + V[1].y * u + V[2].y * v < top) {
								mark(V[0].x * t + V[1].x * u + V[2].x * v, V[0].z * t + V[1].z * u + V[2].z * v);
								seen[tag] = (seen[tag] || 0) + 1;
							}
						}
				}
			}
			for (const c of o.children || []) walk(c, w, tag || c.name);
		};
		walk(el.object, new T.Matrix4(), '');
	}
	const D = 1.4142;
	for (let b = 0; b < N; b++)
		for (let a = 0; a < N; a++) {
			const i = b * N + a;
			if (a) g[i] = Math.min(g[i], g[i - 1] + 1);
			if (b) {
				g[i] = Math.min(g[i], g[i - N] + 1);
				if (a) g[i] = Math.min(g[i], g[i - N - 1] + D);
				if (a < N - 1) g[i] = Math.min(g[i], g[i - N + 1] + D);
			}
		}
	for (let b = N - 1; b >= 0; b--)
		for (let a = N - 1; a >= 0; a--) {
			const i = b * N + a;
			if (a < N - 1) g[i] = Math.min(g[i], g[i + 1] + 1);
			if (b < N - 1) {
				g[i] = Math.min(g[i], g[i + N] + 1);
				if (a) g[i] = Math.min(g[i], g[i + N - 1] + D);
				if (a < N - 1) g[i] = Math.min(g[i], g[i + N + 1] + D);
			}
		}
	fs.writeFileSync(
		path.join(OUT, 'contact.json'),
		JSON.stringify({ R, C, N, d: Array.from(g, (v) => Math.min(250, Math.round(v * C * 100))) })
	);
	console.log(
		Object.keys(seen).length,
		Object.entries(seen)
			.map(([k, v]) => k + ':' + v)
			.join(' '),
		'covered',
		(g.filter((v) => v === 0).length * C * C).toFixed(1),
		'm2'
	);
	if (process.argv[4])
		await require('sharp')(Buffer.from(Array.from(g, (v) => Math.min(255, v * 4))), { raw: { width: N, height: N, channels: 1 } })
			.png()
			.toFile(process.argv[4]);
})();
