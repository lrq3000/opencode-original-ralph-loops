import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { runCli } from '../src/cli.js';

class MemoryStream {
  constructor() {
    this.buffer = '';
  }

  write(chunk) {
    this.buffer += chunk;
  }
}

test('install/uninstall/doctor lifecycle in project mode', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ralph-suite-'));
  const stdout = new MemoryStream();
  const stderr = new MemoryStream();
  const io = {
    cwd: tempDir,
    env: {},
    stdout,
    stderr
  };

  let exitCode = await runCli(['install', '--project'], io);
  assert.equal(exitCode, 0);
  await fs.access(path.join(tempDir, '.opencode', 'commands', 'ralph.md'));
  await fs.access(path.join(tempDir, '.opencode', 'commands', 'ralph-stop.md'));
  await fs.access(path.join(tempDir, '.opencode', 'scripts', 'ralph-loop.sh'));
  await fs.access(path.join(tempDir, '.opencode', 'templates', 'ralph-brief.md'));

  exitCode = await runCli(['doctor', '--project'], io);
  assert.equal(exitCode, 0);

  exitCode = await runCli(['uninstall', '--project'], io);
  assert.equal(exitCode, 0);

  exitCode = await runCli(['doctor', '--project'], io);
  assert.equal(exitCode, 1);
});
