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

  const ralphStopCommand = await fs.readFile(ralphStopCommandPath, 'utf8');
  assert.match(ralphStopCommand, /loop.pid/i);
  assert.match(ralphStopCommand, /STATUS: stopped \| not running/i);

  const loopScript = await fs.readFile(loopScriptPath, 'utf8');
  assert.match(loopScript, /opencode run/);
  assert.doesNotMatch(loopScript, /--continue/);

  assert.match(stdout.buffer, /\/ralph and \/ralph-stop/);

  exitCode = await runCli(['doctor', '--project'], io);
  assert.equal(exitCode, 0);

  exitCode = await runCli(['uninstall', '--project'], io);
  assert.equal(exitCode, 0);

  exitCode = await runCli(['doctor', '--project'], io);
  assert.equal(exitCode, 1);
});

test('inline comments remain minimal and focused on decision points', async () => {
  const installerFilePath = path.resolve('src', 'installer.js');
  const cliFilePath = path.resolve('src', 'cli.js');

  const installerSource = await fs.readFile(installerFilePath, 'utf8');
  const cliSource = await fs.readFile(cliFilePath, 'utf8');

  const installerComments = installerSource.match(/^\s*\/\/.*$/gm) ?? [];
  assert.equal(installerComments.length, 2);
  assert.match(installerComments[0], /OPENCODE_CONFIG_DIR/i);
  assert.match(installerComments[1], /overwrite conflict/i);

  const cliComments = cliSource.match(/^\s*\/\/.*$/gm) ?? [];
  assert.equal(cliComments.length, 0);
});
