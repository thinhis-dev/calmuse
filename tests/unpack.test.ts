// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { unpack } from '../scripts/unpack.ts';

let dir: string;
let zip: string;
let folder: string;

function pack(files: Record<string, string>, version = '1.2.0') {
  const all = { 'manifest.json': JSON.stringify({ name: 'Calmuse', version }), ...files };
  writeFileSync(zip, zipSync(Object.fromEntries(Object.entries(all).map(([name, text]) => [name, strToU8(text)]))));
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'calmuse-unpack-'));
  zip = join(dir, 'calmuse-1.2.0.zip');
  folder = join(dir, 'projects');
  mkdirSync(folder);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('unpack', () => {
  it('copies the zip and extracts it to a folder named after the version', () => {
    pack({ 'content.js': 'one', 'popup/index.html': '<p>' });
    const target = unpack(zip, '1.2.0', folder);
    expect(target).toBe(join(folder, '1.2.0'));
    expect(readFileSync(join(folder, 'calmuse-1.2.0.zip')).equals(readFileSync(zip))).toBe(true);
    expect(readFileSync(join(target, 'popup/index.html'), 'utf8')).toBe('<p>');
  });

  it('updates an older build in place and removes files it no longer has', () => {
    pack({ 'content.js': 'one', 'assets/old.js': 'old' });
    unpack(zip, '1.2.0', folder);
    pack({ 'content.js': 'two' });
    const target = unpack(zip, '1.2.0', folder);
    expect(readFileSync(join(target, 'content.js'), 'utf8')).toBe('two');
    expect(existsSync(join(target, 'assets/old.js'))).toBe(false);
  });

  it('leaves a folder that is not a Calmuse build alone', () => {
    pack({});
    mkdirSync(join(folder, '1.2.0'));
    writeFileSync(join(folder, '1.2.0/notes.txt'), 'mine');
    expect(() => unpack(zip, '1.2.0', folder)).toThrow('Nothing was changed');
    expect(readFileSync(join(folder, '1.2.0/notes.txt'), 'utf8')).toBe('mine');
    expect(existsSync(join(folder, 'calmuse-1.2.0.zip'))).toBe(false);
  });

  it('refuses a missing zip, a missing folder and a zip of another version', () => {
    expect(() => unpack(zip, '1.2.0', folder)).toThrow('calmuse-1.2.0.zip is missing');
    pack({}, '1.1.3');
    expect(() => unpack(zip, '1.2.0', join(dir, 'nowhere'))).toThrow('does not exist');
    expect(() => unpack(zip, '1.2.0', folder)).toThrow('holds version 1.1.3');
  });
});
