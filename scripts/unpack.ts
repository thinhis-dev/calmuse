/**
 * Puts a build where Chrome can load it: `npm run unpack -- <folder>`. Copies
 * calmuse-<version>.zip into the folder and extracts it to <folder>/<version>.
 * Run after `npm run build && npm run zip`.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import pkg from '../package.json' with { type: 'json' };

const parseManifest = (json: string) => JSON.parse(json) as { name?: string; version?: string };

const filesIn = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'));

/** Returns the extracted folder. Chrome keeps loading the same path, so an older build in it is updated in place. */
export function unpack(zipPath: string, version: string, folder: string): string {
  if (!existsSync(zipPath)) throw new Error(`${basename(zipPath)} is missing: run \`npm run build && npm run zip\` first.`);
  if (!existsSync(folder)) throw new Error(`${folder} does not exist.`);
  const files = Object.entries(unzipSync(readFileSync(zipPath))).filter(([name]) => !name.endsWith('/'));
  const manifest = files.find(([name]) => name === 'manifest.json');
  const { name, version: built } = parseManifest(manifest ? Buffer.from(manifest[1]).toString() : '{}');
  if (built !== version) throw new Error(`The zip holds version ${built}, not ${version}: rebuild first.`);

  // Files of an older build are removed below, so be sure that is what the folder holds.
  const target = join(folder, version);
  if (existsSync(target) && readdirSync(target).length > 0) {
    const current = join(target, 'manifest.json');
    if (!existsSync(current) || parseManifest(readFileSync(current, 'utf8')).name !== name) {
      throw new Error(`${target} holds something other than a ${name} build. Nothing was changed.`);
    }
  }

  copyFileSync(zipPath, join(folder, basename(zipPath)));
  for (const [file, data] of files) {
    mkdirSync(dirname(join(target, file)), { recursive: true });
    writeFileSync(join(target, file), data);
  }
  const wanted = new Set(files.map(([file]) => file));
  for (const file of filesIn(target)) if (!wanted.has(file)) rmSync(join(target, file));
  for (const [file, data] of files) {
    if (!readFileSync(join(target, file)).equals(data)) throw new Error(`${join(target, file)} does not match the zip.`);
  }
  return target;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const folder = process.argv[2];
    if (!folder) throw new Error('Usage: npm run unpack -- <folder>');
    const zipPath = fileURLToPath(new URL(`../calmuse-${pkg.version}.zip`, import.meta.url));
    console.log(`Extracted to ${unpack(zipPath, pkg.version, folder)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
