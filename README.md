# opencode-original-ralph

`opencode-original-ralph` is a small installer CLI that scaffolds an OpenCode command suite for running an Original Ralph Loop workflow.

The installed suite provides:

- `/ralph`: validates a Ralph brief and launches a fresh-context loop workflow.
- `/ralph-stop`: stops a running Ralph loop by PID.
- `ralph-loop.sh`: detached loop launcher used by the suite.
- `ralph-brief.md`: starter brief template.

## How It Works

The suite follows Original Ralph Loop principles:

- Fresh context each iteration (`opencode run` each loop pass).
- One task per iteration.
- Plan-driven stopping (loop stops when no unchecked items remain).
- Explicit validation/backpressure guidance in the generated command contract.

Install places command templates and helper scripts into OpenCode discovery paths, so the commands become available in OpenCode UI as slash commands.

## Installation

You can install with `npx` or `bunx`.

### Project-local install

Installs into `./.opencode` in the current repository.

```bash
npx opencode-original-ralph install --project
```

or

```bash
bunx opencode-original-ralph install --project
```

### Global install

Installs into your OpenCode config directory (or `OPENCODE_CONFIG_DIR` if set).

```bash
npx opencode-original-ralph install --global
```

or

```bash
bunx opencode-original-ralph install --global
```

### Optional flags

- `--force`: overwrite existing suite files.

## Usage

After install, in OpenCode:

- Run `/ralph` with either an inline brief or a brief-file path.
- Run `/ralph-stop` to stop a running loop.

Example inline start shape:

```text
/ralph Goal: Improve reliability of X

Plan:
- [ ] investigate highest-priority issue
- [ ] implement fix
- [ ] add regression test
```

## Maintenance Commands

```bash
opencode-original-ralph doctor --project
opencode-original-ralph uninstall --project
```

Use `--global` with the same commands for global installations.
