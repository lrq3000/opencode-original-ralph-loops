import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { RalphTemplateCatalog } from './templates.js';

export class RalphBundleInstaller {
  constructor(options) {
    this.cwd = options.cwd;
    this.env = options.env;
    this.stdout = options.stdout;
    this.stderr = options.stderr;
  }

  resolveTargetRoot(mode) {
    // Respecting OPENCODE_CONFIG_DIR first keeps the installer compatible with non-default OpenCode setups.
    const explicitConfigDir = this.env.OPENCODE_CONFIG_DIR;
    if (explicitConfigDir && explicitConfigDir.trim().length > 0) {
      return explicitConfigDir;
    }

    if (mode === 'global') {
      return path.join(os.homedir(), '.config', 'opencode');
    }

    return path.join(this.cwd, '.opencode');
  }

  async install(mode, force) {
    const root = this.resolveTargetRoot(mode);
    const writes = this.computeWriteMap(root);

    await fs.mkdir(path.join(root, 'commands'), { recursive: true });
    await fs.mkdir(path.join(root, 'scripts'), { recursive: true });
    await fs.mkdir(path.join(root, 'templates'), { recursive: true });

    for (const [filePath, content] of writes.entries()) {
      await this.writeFileGuarded(filePath, content, force);
    }

    if (process.platform !== 'win32') {
      const scriptPath = path.join(root, 'scripts', 'ralph-loop.sh');
      await fs.chmod(scriptPath, 0o755);
    }

    this.stdout.write(`Installed Original Ralph suite in: ${root}\n`);
    this.stdout.write('Available commands: /ralph and /ralph-stop\n');
    this.stdout.write('Suggested next step: /ralph Goal: ...\\n\\nPlan:\\n- [ ] ...\n');
  }

  async uninstall(mode) {
    const root = this.resolveTargetRoot(mode);
    const writes = this.computeWriteMap(root);

    for (const filePath of writes.keys()) {
      await fs.rm(filePath, { force: true });
    }

    this.stdout.write(`Removed Original Ralph suite from: ${root}\n`);
  }

  async doctor(mode) {
    const root = this.resolveTargetRoot(mode);
    const writes = this.computeWriteMap(root);

    let allGood = true;
    this.stdout.write(`Checking installation at: ${root}\n`);

    for (const filePath of writes.keys()) {
      try {
        await fs.access(filePath);
        this.stdout.write(`OK   ${filePath}\n`);
      } catch {
        allGood = false;
        this.stdout.write(`MISS ${filePath}\n`);
      }
    }

    if (!allGood) {
      this.stderr.write('Doctor detected missing files. Re-run install.\n');
      return 1;
    }

    this.stdout.write('Doctor check passed.\n');
    return 0;
  }

  computeWriteMap(root) {
    return new Map([
      [path.join(root, 'commands', 'ralph.md'), RalphTemplateCatalog.commandRalph()],
      [path.join(root, 'commands', 'ralph-stop.md'), RalphTemplateCatalog.commandRalphStop()],
      [path.join(root, 'scripts', 'ralph-loop.sh'), RalphTemplateCatalog.loopScript()],
      [path.join(root, 'templates', 'ralph-brief.md'), RalphTemplateCatalog.briefTemplate()]
    ]);
  }

  async writeFileGuarded(filePath, content, force) {
    if (!force) {
      try {
        await fs.access(filePath);
        throw new Error(`File already exists (use --force to overwrite): ${filePath}`);
      } catch (error) {
        // Missing file is the only acceptable access error here; any explicit overwrite conflict must bubble up.
        if (error instanceof Error && error.message.startsWith('File already exists')) {
          throw error;
        }
      }
    }

    await fs.writeFile(filePath, content, 'utf8');
  }
}
