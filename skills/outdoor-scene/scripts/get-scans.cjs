// downloads the free (CC0) scans from Poly Haven into scans/: node get-scans.cjs
const { SRC } = require('./config.cjs');
const fs = require('fs'),
	path = require('path');
const SCANS = {
	fern_02: '1k',
	dry_branches_medium_01: '1k',
	bark_debris_01: '1k',
	rock_moss_set_02: '1k',
	dead_tree_trunk: '1k',
	Lantern_01: '1k',
	boulder_01: '2k',
	namaqualand_boulder_05: '2k',
	fir_tree_01: '2k',
	tree_small_02: '1k'
};
const ALPHA = { fern_02: 'Alpha', fir_tree_01: 'twig_alpha', tree_small_02: 'leaves_alpha' }; // the cut-outs are not part of the glTF
const SKIP_BIN = ['fir_tree_01']; // only its pictures are used, the mesh is hundreds of MB

const save = async (url, file, size) => {
	if (fs.existsSync(file) && (!size || fs.statSync(file).size === size)) return;
	const res = await fetch(url);
	if (!res.ok) throw new Error(res.status + ' ' + url);
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
};

Promise.all(
	Object.entries(SCANS).map(async ([name, res]) => {
		const info = await (await fetch('https://api.polyhaven.com/files/' + name)).json(),
			gltf = info.gltf[res].gltf,
			dir = path.join(SRC, name);
		await save(gltf.url, path.join(dir, name + '.gltf'), gltf.size);
		for (const [file, part] of Object.entries(gltf.include)) {
			if (SKIP_BIN.includes(name) && file.endsWith('.bin')) continue;
			await save(part.url, path.join(dir, file), part.size);
		}
		if (ALPHA[name]) await save(info[ALPHA[name]]['1k'].png.url, path.join(dir, 'alpha.png'));
		console.log('ok', name);
	})
).catch((error) => {
	console.error(String(error));
	process.exit(1);
});
