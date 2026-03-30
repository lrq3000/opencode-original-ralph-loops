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

## Original Ralph Loops vs Claude-style Ralph Loops (aka Continuation Loops) Plugins

Original Ralph Loop are loops that follow very closely what is described in the [original blog post](https://ghuntley.com/ralph/).

There are two families of "Ralph loop" workflows in practice, and they optimize for different outcomes. Although the Anthropic Claude's style of Ralph Loops popularized the concept, it was a very different implementation that botched some of the key principles. Indeed, the original Ralph Loops are more engineering oriented, it is a coding principle using AI coding agents, whereas Claude's Ralph Loops are convenience automated control workflows.

### 1) Original Ralph style (this project)

This implementation follows the original model closely:

- **Fresh context every iteration**: each cycle is a new `opencode run`, so the model does not carry a long conversational history by default.
- **One-task iteration contract**: each pass should complete or explicitly resolve one item, then stop.
- **Plan-file convergence**: the loop checks the markdown plan and stops when no unchecked tasks remain.
- **Explicit backpressure**: validation instructions are part of the operator contract, not implicit model behavior.

Why this can be powerful:

- **Context quality control**: resetting context reduces drift and reduces the chance that stale earlier discussion dominates later work.
- **More predictable iteration boundaries**: one task per pass makes failures easier to localize and replay.
- **Easily parallelizable**: since the prompt defines one iteration, such as picking and fixing one task in a todo file, it is usually very straightforward to parallelize with subagents or agent teams.
- **Operator control**: you can tune plan quality, validation strictness, and stop rules explicitly.

Trade-offs:

- **Higher operator burden**: you must provide and maintain a solid plan/brief.
- **More orchestration work**: you are managing an outer loop plus artifacts (plan, brief, logs).

### 2) Continuation-style plugins (common Anthropic/Claude-inspired pattern)

Many continuation plugins use a persistent session model:

- Keep one long-running conversation/session alive.
- Nudge the model with prompts like "continue from where you left off."
- Often stop when a completion token/promise is emitted.

Why this can be attractive:

- **Lower setup friction**: start quickly with a broad objective.
- **Convenient for short-to-medium tasks**: less explicit loop scaffolding is needed.

Trade-offs:

- **Context accumulation risk**: long sessions can degrade precision as history grows.
- **Termination sensitivity**: success may depend on promise detection or exact stop-token behavior.
- **Blurrier task boundaries**: without hard one-task passes, debugging iteration-level regressions can be harder.

### When to use Original Ralph Loops

Use this project when you want stronger context hygiene, explicit engineering control, reproducible, and potentially almost embarassingly parallelizable one-task iterations. Use continuation plugins when speed of setup matters more than strict per-iteration control. Both are useful; they are just different control systems.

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
