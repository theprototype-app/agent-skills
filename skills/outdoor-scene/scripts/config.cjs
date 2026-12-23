// scene.json is the only file you edit for a new place. SCENE=<file> picks another one.
const fs = require('fs'),
	path = require('path');
const OUT = path.resolve(process.env.OUT || 'out'),
	SRC = path.resolve(process.env.SCANS || 'scans');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(SRC, { recursive: true });
module.exports = { SCENE: JSON.parse(fs.readFileSync(process.env.SCENE || path.join(__dirname, 'scene.json'))), OUT, SRC };
