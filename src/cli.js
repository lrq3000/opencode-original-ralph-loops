import { RalphBundleInstaller } from './installer.js';

export async function runCli(argv, io) {
  // Parsing is centralized so both direct tests and the bin entrypoint share identical command semantics.
  const parsed = CliArguments.parse(argv);
  const installer = new RalphBundleInstaller(io);

  try {
    if (parsed.command === 'install') {
      await installer.install(parsed.mode, parsed.force);
      return 0;
    }

    if (parsed.command === 'uninstall') {
      await installer.uninstall(parsed.mode);
      return 0;
    }

    if (parsed.command === 'doctor') {
      return await installer.doctor(parsed.mode);
    }

    printUsage(io.stdout);
    return 1;
  } catch (error) {
    io.stderr.write(`${formatError(error)}\n`);
    return 1;
  }
}

class CliArguments {
  static parse(argv) {
    const command = argv[0] ?? '';
    // Project mode is the safe default because it avoids accidental global installation unless explicitly requested.
    const mode = argv.includes('--global') ? 'global' : 'project';
    const force = argv.includes('--force');

    if (command !== 'install' && command !== 'uninstall' && command !== 'doctor') {
      return { command: 'help', mode, force };
    }

    return { command, mode, force };
  }
}

function printUsage(stdout) {
  stdout.write('Usage:\n');
  stdout.write('  opencode-original-ralph install [--project|--global] [--force]\n');
  stdout.write('  opencode-original-ralph uninstall [--project|--global]\n');
  stdout.write('  opencode-original-ralph doctor [--project|--global]\n');
}

function formatError(error) {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
