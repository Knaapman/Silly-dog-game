import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

test('extensionless imports identify a single module on Windows', () => {
  // On case-insensitive disks Vite can resolve ./Workshop to workshop.ts
  // before trying Workshop.tsx. Check all source modules even on Linux.
  const paths = new Map<string, string>();
  for (const file of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    if (!/\.[cm]?[jt]sx?$/i.test(file) || file.endsWith('.d.ts')) continue;
    const key = file.toLowerCase().replace(/\.[^.]+$/, '');
    expect(paths.get(key), 'Ambiguous module name for ' + file).toBeUndefined();
    paths.set(key, file);
  }
});
