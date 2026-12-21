/**
 * Builds the extension into dist/: the popup (HTML entry), the content script as
 * one classic IIFE file (content scripts cannot be ES modules, and must run
 * synchronously at document_start), the content stylesheet and manifest.json.
 *
 * Usage: node scripts/build.ts [--mode development]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import pkg from '../package.json' with { type: 'json' };
import { buildManifest, CONTENT_SCRIPT_FILE, CONTENT_STYLE_FILE } from '../src/manifest.ts';
import { buildContentCss } from './content-css.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = `${root}dist`;
const { values } = parseArgs({ options: { mode: { type: 'string', default: 'production' } } });
const mode = values.mode ?? 'production';
const dev = mode === 'development';

await build({
  root: `${root}src`,
  base: '/',
  mode,
  publicDir: `${root}public`,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    rolldownOptions: { input: { popup: `${root}src/popup/index.html` } },
  },
});

await build({
  root,
  mode,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: false,
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    lib: {
      entry: `${root}src/content/early.ts`,
      formats: ['iife'],
      name: 'calmuse',
      fileName: () => CONTENT_SCRIPT_FILE,
    },
  },
});

mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/${CONTENT_STYLE_FILE}`, buildContentCss());
writeFileSync(`${outDir}/manifest.json`, `${JSON.stringify(buildManifest(pkg.version, pkg.description), null, 2)}\n`);
console.log(`Calmuse ${pkg.version} built (${mode}) into dist/`);
