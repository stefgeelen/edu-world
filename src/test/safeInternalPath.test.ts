import { describe, it, expect } from 'vitest';
import { safeInternalPath } from '@/routes/paths';

// ?redirect= comes from the URL, so anyone can craft a link with it. Only paths
// inside the app may be followed; everything else falls back.
describe('safeInternalPath', () => {
  const fallback = '/app/add-child';

  it.each(['/app/parent', '/app/parent/account', '/app?tab=1'])('keeps the app path %s', (path) => {
    expect(safeInternalPath(path, fallback)).toBe(path);
  });

  it.each([
    null,
    undefined,
    '',
    'https://evil.example',
    'javascript:alert(1)',
    '//evil.example',
    '/\\evil.example',
    '/\tevil',
    '/app\\..\\x',
    'app/parent',
  ])('falls back for %j', (value) => {
    expect(safeInternalPath(value, fallback)).toBe(fallback);
  });
});
