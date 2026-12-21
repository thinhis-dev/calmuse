/** Packages dist/ into calmuse-<version>.zip for the Chrome Web Store. Run after a production build. */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { zipSync, type Zippable } from 'fflate';
import pkg from '../package.json' with { type: 'json' };

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}dist`;

if (!existsSync(`${dist}/manifest.json`)) {
  console.error('dist/manifest.json is missing: run `npm run build` first.');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(`${dist}/manifest.json`, 'utf8')) as { version: string };
if (manifest.version !== pkg.version) {
  console.error(`dist/ holds version ${manifest.version}, package.json says ${pkg.version}: rebuild first.`);
  process.exit(1);
}

function collect(dir: string, prefix = ''): Zippable {
  const files: Zippable = {};
  for (const name of readdirSync(dir).sort()) {
    const path = `${dir}/${name}`;
    if (statSync(path).isDirectory()) Object.assign(files, collect(path, `${prefix}${name}/`));
    else files[`${prefix}${name}`] = readFileSync(path);
  }
  return files;
}

const out = `${root}calmuse-${pkg.version}.zip`;
writeFileSync(out, zipSync(collect(dist), { level: 9 }));
console.log(`Wrote ${out.slice(root.length)}`);
