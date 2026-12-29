import { cpSync, mkdirSync, rmSync } from 'node:fs';
const here = new URL('.', import.meta.url), out = new URL('public/', here);
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of ['index.html', 'game.js', 'rules.js', 'fonts', 'web']) cpSync(new URL('../' + f, here), new URL(f, out), { recursive: true });
