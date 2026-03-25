import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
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
  const ralphCommandPath = path.join(tempDir, '.opencode', 'commands', 'ralph.md');
  const ralphStopCommandPath = path.join(tempDir, '.opencode', 'commands', 'ralph-stop.md');
  const loopScriptPath = path.join(tempDir, '.opencode', 'scripts', 'ralph-loop.sh');
  const briefTemplatePath = path.join(tempDir, '.opencode', 'templates', 'ralph-brief.md');

  await fs.access(ralphCommandPath);
  await fs.access(ralphStopCommandPath);
  await fs.access(loopScriptPath);
  await fs.access(briefTemplatePath);

  const ralphCommand = await fs.readFile(ralphCommandPath, 'utf8');
  assert.match(ralphCommand, /fresh context every iteration/i);
  assert.match(ralphCommand, /do not use session continuation/i);
  assert.match(ralphCommand, /STATUS: missing information/);
  assert.match(ralphCommand, /\.opencode\/ralph\/plan\.md/);
  assert.match(ralphCommand, /\.opencode\/ralph\/specs\.md/);
  assert.match(ralphCommand, /Ensure `AGENT\.md` exists/);
  assert.match(ralphCommand, /You are running one iteration of an Original Ralph Loop/);
  assert.match(ralphCommand, /Exit this iteration after exactly one task has been completed or explicitly resolved/);

  const ralphStopCommand = await fs.readFile(ralphStopCommandPath, 'utf8');
  assert.match(ralphStopCommand, /loop.pid/i);
  assert.match(ralphStopCommand, /STATUS: stopped \| not running/i);
  assert.match(ralphStopCommand, /OPENCODE_CONFIG_DIR/);

  const loopScript = await fs.readFile(loopScriptPath, 'utf8');
  assert.match(loopScript, /opencode run/);
  assert.doesNotMatch(loopScript, /--continue/);
  assert.match(loopScript, /GLOBAL_RUNTIME_DIR/);
  assert.match(loopScript, /RUNTIME_DIR/);

  assert.match(stdout.buffer, /\/ralph and \/ralph-stop/);

  exitCode = await runCli(['doctor', '--project'], io);
  assert.equal(exitCode, 0);

  exitCode = await runCli(['uninstall', '--project'], io);
  assert.equal(exitCode, 0);

  exitCode = await runCli(['doctor', '--project'], io);
  assert.equal(exitCode, 1);
});

test('bin entrypoint propagates non-zero exit status', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ralph-bin-'));
  const binPath = path.resolve('bin', 'opencode-original-ralph.js');

  const invalid = spawnSync(process.execPath, [binPath, 'unknown-command'], {
    cwd: tempDir,
    encoding: 'utf8'
  });

  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout, /Usage:/);

  const doctorMissing = spawnSync(process.execPath, [binPath, 'doctor', '--project'], {
    cwd: tempDir,
    encoding: 'utf8'
  });

  assert.equal(doctorMissing.status, 1);
  assert.match(doctorMissing.stderr, /Doctor detected missing files/);
});
