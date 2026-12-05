// @ts-nocheck -- node built-ins; @types/node is not a project dependency
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('source encoding', () => {
  const files = ['src', 'tests'].flatMap(walk).filter((f) => /\.(ts|svelte|json)$/.test(f));
  it('has files to check', () => expect(files.length).toBeGreaterThan(0));
  it.each(files)('%s is valid UTF-8', (f) => {
    const buf = readFileSync(f);
    expect(() => new TextDecoder('utf-8', { fatal: true }).decode(buf)).not.toThrow();
  });
});
