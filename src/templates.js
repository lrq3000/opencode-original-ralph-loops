export class RalphTemplateCatalog {
  static commandRalph() {
    return `---
description: Validate user input and launch a fresh-context Original Ralph Loop
agent: build
subtask: true
---

You are launching a faithful Original Ralph Loop.

Interpret \`$ARGUMENTS\` as either:
1. a path to a brief file, if it points to an existing file, or
2. an inline Ralph brief, if it is not a file path.

Accepted input model:

Required:
- Goal
- Plan

Optional:
- Specifications
- Codebase Scope
- Validation Guidance
- VCS Policy

Accepted plan forms:
- Plan File: a path to an existing markdown task list
- Plan: an inline markdown task list using unchecked items like \`- [ ] task\`

Default Ralph invariants that must always be enforced:
- exactly one task per iteration
- fresh context every iteration using a new \`opencode run\`
- deterministic reloading every iteration of the goal, the plan file, optional specs, and \`AGENT.md\`
- search before making changes; never assume an item is not implemented
- validation must use exactly one worker
- search/reading/planning/writing may use parallel subagents
- after each iteration, update the plan file and \`AGENT.md\`
- stop the outer loop when the plan file has no unchecked markdown tasks remaining

Default validation/backpressure if user does not provide custom guidance:
- for any functional code change, add or update at least one focused unit test for the changed behavior
- run the most relevant obvious local validation command if it is clearly discoverable
- inspect outputs, logs, traces, or generated artifacts when useful for loop-back evaluation

Preflight validation:
1. Extract Goal.
2. Extract either:
  - Plan File, or
  - inline Plan.
3. If Plan File is given, verify it exists and contains markdown tasks with unchecked items represented as \`- [ ]\` or \`* [ ]\`.
4. If inline Plan is given, verify it includes at least one unchecked markdown task item.
5. Specifications are optional. If provided, normalize them. If absent, continue without them.
6. Codebase Scope, Validation Guidance, and VCS Policy are optional.

If the input is insufficient or malformed, do not launch anything.
Instead, return a detailed guidance report with this exact structure:

STATUS: missing information

What is missing:
- list every missing or malformed required item

Why it is needed:
- explain in practical Ralph-loop terms why each missing item matters
- specifically explain that Ralph needs a stable task list so it can do one task per fresh iteration and know when to stop

How to provide it:
- show the exact section names and acceptable formats
- if Plan is missing, explain both accepted forms:
  - \`Plan File: path/to/file.md\`
  - \`Plan:\` followed by markdown tasks like \`- [ ] first task\`

Minimal valid example:
- provide a short concrete example using only Goal and inline Plan
- if useful, also provide an example using Goal plus Plan File

If the input is valid:
1. Normalize it into \`.opencode/ralph/config.env\`.
2. If the user supplied inline Plan instead of Plan File, write it to \`.opencode/ralph/plan.md\` and use that as the plan file.
3. Ensure \`.opencode/ralph/specs.md\` exists:
  - if Specifications were provided, write a normalized reference list there
  - otherwise write a short note saying no explicit specs were provided
4. Ensure \`AGENT.md\` exists; create it if missing with a short header explaining that it stores concise build/run/test learnings for future Ralph iterations.
5. Write \`.opencode/ralph/iteration-prompt.md\` with this exact contract:

You are running one iteration of an Original Ralph Loop.

Reload this same stack every iteration:
- Goal:
  \${GOAL}

- Plan file:
  @\${PLAN_FILE}

- Specifications:
  @.opencode/ralph/specs.md

- Learning file:
  @AGENT.md

- Codebase scope:
  \${CODEBASE_SCOPE_BLOCK}

Rules:
1. Study the plan file first, then optional specs, then AGENT.md, then relevant code.
2. Choose exactly one highest-priority remaining unchecked task from the plan file.
3. Do not work on a second task in this iteration.
4. Before making changes, search the codebase carefully. Do not assume the task is unimplemented.
5. Parallel subagents may be used for search, reading, planning, and writing.
6. Validation must remain single-worker.
7. Implement or explicitly resolve exactly one selected task.
8. Apply validation/backpressure:
  - if custom validation guidance exists, follow it
  - otherwise, for any functional code change, add or update at least one focused unit test for the changed behavior
  - run the most relevant obvious local validation command if clearly discoverable
9. Use loop-back evaluation: inspect outputs, logs, traces, artifacts, or other direct evidence before declaring success.
10. Update the plan file:
  - mark completed items complete
  - add newly discovered follow-up issues
  - remove obsolete items
  - keep priority ordering useful
11. Update AGENT.md briefly with useful build/run/test/inspection learnings.
12. Apply optional VCS policy if provided.

Exit this iteration after exactly one task has been completed or explicitly resolved.
Do not continue to a second task. The outer loop will start the next fresh-context iteration.
6. Write \`.opencode/scripts/ralph-loop.sh\` as an executable detached loop launcher.
7. Launch it via bash.
8. Return:
  - STATUS: launched
  - pid
  - log path
  - stop command
  - plan file path actually used
  - whether specs were provided or omitted
  - the Ralph defaults currently in effect

Important implementation constraints:
- do not use session continuation
- do not use promise-based completion
- each iteration must be a new fresh-context \`opencode run\`
- each iteration must stop after exactly one completed or explicitly resolved task
`;
  }

  static commandRalphStop() {
    return `---
description: Stop a running Original Ralph loop launched by /ralph
agent: build
subtask: true
---

Using bash:
1. Look for a PID file in this order:
   - .opencode/ralph/loop.pid
   - $OPENCODE_CONFIG_DIR/ralph/loop.pid (when OPENCODE_CONFIG_DIR is set)
   - ~/.config/opencode/ralph/loop.pid
2. If no PID file exists, report:
   STATUS: not running
   reason: pid file not found
3. If a PID file exists:
   - read the PID
   - check whether the process exists
   - if running, stop it cleanly
   - remove stale pid file when appropriate
4. Return:
   - STATUS: stopped | not running
   - pid
   - action taken
   - log file path if known
Do not do anything else.
`;
  }

  static loopScript() {
    return `#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PROJECT_RUNTIME_DIR="$PROJECT_ROOT/.opencode/ralph"
GLOBAL_RUNTIME_DIR="$(cd "$SCRIPT_DIR/.." && pwd)/ralph"

if [[ -f "$PROJECT_RUNTIME_DIR/config.env" ]]; then
  RUNTIME_DIR="$PROJECT_RUNTIME_DIR"
elif [[ -f "$GLOBAL_RUNTIME_DIR/config.env" ]]; then
  RUNTIME_DIR="$GLOBAL_RUNTIME_DIR"
else
  RUNTIME_DIR="$PROJECT_RUNTIME_DIR"
fi

CONFIG="$RUNTIME_DIR/config.env"
PROMPT_FILE="$RUNTIME_DIR/iteration-prompt.md"
LOG_DIR="$RUNTIME_DIR"
LOG_FILE="$LOG_DIR/loop.log"
PID_FILE="$LOG_DIR/loop.pid"

mkdir -p "$LOG_DIR"

if [[ ! -f "$CONFIG" ]]; then
  echo "Missing config: $CONFIG" >&2
  exit 1
fi

if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "Missing prompt file: $PROMPT_FILE" >&2
  exit 1
fi

source "$CONFIG"

if [[ -z "\${PLAN_FILE:-}" ]]; then
  echo "PLAN_FILE is not set in $CONFIG" >&2
  exit 1
fi

if [[ ! -f "$PLAN_FILE" ]]; then
  echo "PLAN_FILE does not exist: $PLAN_FILE" >&2
  exit 1
fi

has_open_items() {
  grep -Eq '^[[:space:]]*[-*][[:space:]]+\\[[[:space:]]\\][[:space:]]+' "$PLAN_FILE"
}

run_iteration() {
  opencode run "$(cat "$PROMPT_FILE")"
}

(
  echo $$ > "$PID_FILE"

  if ! has_open_items; then
    echo "$(date -Is) no open plan items; nothing to do" >> "$LOG_FILE"
    rm -f "$PID_FILE"
    exit 0
  fi

  while has_open_items; do
    echo "$(date -Is) starting Ralph iteration" >> "$LOG_FILE"
    if ! run_iteration >> "$LOG_FILE" 2>&1; then
      echo "$(date -Is) iteration failed; loop continues" >> "$LOG_FILE"
    fi
    sleep "\${SLEEP_SECONDS:-2}"
  done

  echo "$(date -Is) plan complete; stopping Ralph loop" >> "$LOG_FILE"
  rm -f "$PID_FILE"
) >/dev/null 2>&1 &

echo "STATUS: launched"
echo "pid: $(cat "$PID_FILE")"
echo "log: $LOG_FILE"
echo "stop: kill $(cat "$PID_FILE")"
`;
  }

  static briefTemplate() {
    return `Goal: Improve reliability of [your system].

Plan:
- [ ] inspect current behavior and identify the highest-priority issue
- [ ] implement the fix for that issue
- [ ] add or update tests that protect against regression

Specifications:
- optional path or notes

Codebase Scope:
- optional scope (for example: src/**, tests/**)

Validation Guidance:
- optional project-specific checks

VCS Policy:
- optional (for example: no automatic commit)
`;
  }
}
