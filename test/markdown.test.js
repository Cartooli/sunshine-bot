import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
  existsSync,
  symlinkSync,
  mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveLogPath } from '../src/channels/markdown.js';

test('resolveLogPath rejects a symlink that points outside the repo root', () => {
  const root = mkdtempSync(join(tmpdir(), 'sunshine-md-root-'));
  const outside = mkdtempSync(join(tmpdir(), 'sunshine-md-out-'));
  const outsideFile = join(outside, 'escape.md');
  const marker = 'OUTSIDE_BEFORE\n';
  try {
    writeFileSync(outsideFile, marker);
    const linkInside = join(root, 'SUNSHINE.md');
    symlinkSync(outsideFile, linkInside);

    assert.throws(
      () => resolveLogPath(root, 'SUNSHINE.md'),
      /escapes repository root/,
    );

    assert.equal(readFileSync(outsideFile, 'utf8'), marker);
    assert.ok(existsSync(linkInside));
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test('resolveLogPath rejects a path under a directory symlink outside the repo', () => {
  const root = mkdtempSync(join(tmpdir(), 'sunshine-md-root-'));
  const outside = mkdtempSync(join(tmpdir(), 'sunshine-md-out-'));
  try {
    mkdirSync(join(root, 'nested'), { recursive: true });
    symlinkSync(outside, join(root, 'nested', 'logs'));

    assert.throws(
      () => resolveLogPath(root, 'nested/logs/SUNSHINE.md'),
      /escapes repository root/,
    );

    assert.equal(existsSync(join(outside, 'SUNSHINE.md')), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
});

test('resolveLogPath accepts a normal in-repo path', () => {
  const root = mkdtempSync(join(tmpdir(), 'sunshine-md-root-'));
  try {
    const path = resolveLogPath(root, 'SUNSHINE.md');
    assert.equal(path, join(root, 'SUNSHINE.md'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
