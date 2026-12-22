import { describe, expect, it } from 'vitest';
import { buildManifest, CONTENT_SCRIPT_FILE, CONTENT_STYLE_FILE } from '../src/manifest.ts';
import pkg from '../package.json' with { type: 'json' };

describe('manifest', () => {
  const m = buildManifest(pkg.version, pkg.description);

  it('asks only for storage plus Facebook host access', () => {
    expect(m.permissions).toEqual(['storage']);
    expect(m.host_permissions).toEqual(['https://*.facebook.com/*']);
    expect(m).not.toHaveProperty('optional_permissions');
    expect(m).not.toHaveProperty('background');
  });

  it('injects the stylesheet and script at document_start in the top frame only', () => {
    const [cs] = m.content_scripts!;
    expect(cs).toMatchObject({
      matches: ['https://*.facebook.com/*'],
      js: [CONTENT_SCRIPT_FILE],
      css: [CONTENT_STYLE_FILE],
      run_at: 'document_start',
      all_frames: false,
    });
  });

  it('exposes only the font files, and only to Facebook', () => {
    expect(m.web_accessible_resources).toEqual([{ resources: ['fonts/*.woff2'], matches: ['https://*.facebook.com/*'] }]);
  });

  it('uses no Meta branding in its name', () => {
    expect(m.name).toBe('Calmuse');
    expect(`${m.name} ${m.short_name}`).not.toMatch(/facebook|meta/i);
  });

  it('is Manifest V3 with the package version', () => {
    expect(m.manifest_version).toBe(3);
    expect(m.version).toBe(pkg.version);
  });
});
