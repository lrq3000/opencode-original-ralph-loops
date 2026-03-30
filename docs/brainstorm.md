#### Vous avez dit :

I tried to use /ralph-loop in oh-my-openagent but it doesn't loop. I also tried to use /ralphy-opencode but same outcome. Here is my prompt:

```
Please read `../TODO.md` then pick a single most pertinent element that remains to do, and implement/fix it if necessary (or if counterproductive, please say why this should not be implemented). Do not search for TODO markers in the repository, only read TODO.md (or other TODO markdown) files. Comment the nontrivial changes you do with inline comments, following literal programming convention. When you are done, add a unit test to check if the feature works fine and try to build an APK. If all works, please make a github commit, following conventional commit convention for the first line, and then add a after two newline returns a complete but concise extended description, and then mention this was committed by OpenCode with ChatGPT-Codex-5.3, like so:
```

fix(gui): Fixed an issue in the reactor engine The reactor engine was calling an undefined function when some conditions were met, this is now fixed by a doing a differential call on function B. Coded using Opencode with ChatGPT-Codex-5.3

```
Finally, before terminating, please update the ../TODO.md file to checkmark the todo item you completed.
```

  

#### ChatGPT a dit :

I will verify how `/ralph-loop` and `/ralphy-opencode` are supposed to behave in Oh My OpenAgent / OpenCode, then I will isolate whether the problem is the slash-command wrapper, the prompt itself, or a loop/approval constraint.

I found two likely failure classes already: there have been loop-related bugs in Oh My OpenAgent itself, including completion-promise detection and slash-command argument handling, and both were reported in early 2026. Your prompt can also make termination ambiguous because it asks for many sequential actions with no explicit completion token.

Réflexion durant 46s

I am answering as a **CLI agent-workflow engineer** focused on OpenCode / Oh My OpenAgent orchestration.

The most likely explanation is that you are hitting a **combination of product-side loop bugs and prompt-side termination ambiguity**.

## What is most likely happening

1.  **`/ralphy-opencode` does not appear to be an official built-in Oh My OpenAgent command.**  
    The current built-in command list I could verify includes `init-deep`, `ralph-loop`, `ulw-loop`, `cancel-ralph`, `refactor`, `start-work`, `stop-continuation`, and `handoff`, but not `ralphy-opencode`. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/reference/configuration.md)
    
2.  **`/ralph-loop` has had several known regressions around looping behavior.**  
    Reported issues include:
    
    *   slash-command arguments being ignored in chat (`--max-iterations`, `--completion-promise`) [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/900)
        
    *   completion promise not being detected even when the model outputs `<promise>DONE</promise>` [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/1233)
        
    *   the loop running only once instead of continuing, or not starting a fresh next iteration/session correctly [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/622?utm_source=chatgpt.com)
        
    *   a still-open March 2026 report that looping may continue because the agent does not emit the **exact** required completion token [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/2489?utm_source=chatgpt.com)
        
3.  **Your prompt does not explicitly force the exact Ralph termination token.**  
    Ralph/ULW loop behavior depends on the model eventually outputting the literal completion promise, typically `<promise>DONE</promise>`. If the agent instead ends with natural language such as “done”, “completed”, or a commit message summary, the loop may continue or behave inconsistently. This exact problem is documented in current issue reports. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/2489?utm_source=chatgpt.com)
    
4.  **Your prompt bundles several dependent end conditions into one large objective.**  
    It asks the agent to:
    
    *   inspect TODO.md
        
    *   implement one item
        
    *   add inline comments
        
    *   add a unit test
        
    *   build an APK
        
    *   commit to GitHub
        
    *   update TODO.md  
        That is a valid workflow, but from a loop-controller perspective it creates multiple possible failure points. If APK build fails, commit is blocked, or Git state is dirty, the agent may never regard the task as “fully complete”, or it may think it is done without emitting the token.
        

## Why your current prompt is weak for Ralph

Your prompt is good for a one-shot coding agent, but not ideal for a strict completion-token loop.

The missing piece is this:

*   **You never require that the very last line must be `<promise>DONE</promise>` and nothing after it.**
    

Ralph-style loops are usually much more reliable when the prompt includes a hard termination contract such as:

*   “When every required step is complete, output exactly `<promise>DONE</promise>` as the final line.”
    
*   “Do not output that token until all required steps have either succeeded or been explicitly reported as blocked with evidence.”
    

Your current wording says “Finally, before terminating, please update…”, which is a normal-language instruction, not a loop-control protocol.

## What I would change

Use `/ralph-loop` with a prompt more like this:

Read ../TODO.md and choose exactly one still-unchecked item that is the most pertinent to implement next.  
  
Rules:  
1\. Only inspect ../TODO.md and other TODO markdown files for task selection. Do not search the repository for TODO markers.  
2\. Implement the chosen item if it is appropriate. If it is counterproductive, explain briefly in code-review style why it should not be implemented, and do not implement it.  
3\. Add literal-programming style inline comments only for nontrivial changes.  
4\. Add or update a unit test that verifies the implemented behavior.  
5\. Attempt to build the APK.  
6\. If the implementation is complete and tests/build are in a good state, create a git commit using this exact format:  
  
fix(scope): concise summary  
  
Concise extended description of what changed and why.  
  
Coded using OpenCode with ChatGPT-Codex-5.3  
  
7\. After successful completion of the chosen TODO item, update ../TODO.md to check it off.  
  
Completion protocol:  
\- Continue working until the chosen item is fully complete, or until you have a concrete blocker with evidence.  
\- If blocked, state the blocker clearly and what remains.  
\- Only when all required steps above are complete, output exactly this as the final line, with nothing after it:  
  
<promise>DONE</promise>

That change matters because it gives the loop controller a **machine-detectable success condition**.

## What I recommend operationally

1.  **Prefer `/ralph-loop` over `/ralphy-opencode`** unless `/ralphy-opencode` is a command you personally added. I could not verify it as an official Oh My OpenAgent built-in. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/reference/configuration.md)
    
2.  **Make the completion token explicit in your prompt.**  
    This is the single highest-value change for your specific case. Current bug reports show that semantic “done” messages are not enough. [GitHub](https://github.com/code-yeongyu/oh-my-openagent/issues/2489?utm_source=chatgpt.com)
    
3.  **Do not rely heavily on slash-command flags in chat** if you are passing things like `--max-iterations` there. There is a documented report that these arguments were ignored by the chat slash-command path. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/900)
    
4.  **Reduce ambiguity around commit/build failure.**  
    For example, require:
    
    *   commit only if tests pass and APK build succeeds
        
    *   otherwise stop short of commit and explain blocker  
        Without that, the agent may oscillate between “work more” and “cannot finish”.
        

## A stricter version I would actually use

/ralph-loop Read ../TODO.md, select exactly one unchecked item, and complete only that item.  
  
Constraints:  
\- Use only ../TODO.md and other TODO markdown files to identify the work item.  
\- Do not search the repository for TODO markers.  
\- Make the minimal code changes necessary.  
\- Add inline comments only where the logic is non-obvious.  
\- Add a unit test for the implemented behavior.  
\- Attempt APK build.  
\- If tests pass and APK build succeeds, create a conventional commit.  
\- Then update ../TODO.md to mark that item complete.  
  
Stopping rule:  
\- Do not claim completion early.  
\- If blocked, explain the blocker and the exact unfinished step.  
\- When and only when every required step above is complete, output exactly:  
  
<promise>DONE</promise>

## Bottom line

Your prompt is **not the only problem**. There are real Oh My OpenAgent / Ralph loop issues around argument parsing, completion detection, and loop/session continuation. But your prompt also lacks the one instruction Ralph most depends on: a **literal final completion promise**. [GitHub+3GitHub+3GitHub+3](https://github.com/code-yeongyu/oh-my-openagent/issues/900)

The most effective next step is to:

*   use `/ralph-loop`
    
*   remove `/ralphy-opencode` unless it is your own custom command
    
*   require the exact final line `<promise>DONE</promise>`
    
*   simplify the success criteria around build and commit
    

I can also rewrite your prompt into a **Ralph-optimized version** and a **ULW-optimized version** side by side.

Sources

  

#### Vous avez dit :

Ok then can you search for a simple and dumb implementation in Opencode or as a skill of the original Ralph Loop method ( https://ghuntley.com/ralph/ ), in other words a simple way to ask opencode to redo my prompt in a loop without seeking termination.

  

#### ChatGPT a dit :

I will check the original Ralph write-up, the current OpenCode documentation, and any loop-related examples or skills that can be adapted into a deliberately non-terminating “redo until interrupted” workflow.

I have confirmed one key architectural point: current `/ralph-loop` is explicitly promise-driven, so it is the wrong primitive for a deliberately non-terminating workflow. I am now checking whether OpenCode’s custom commands or skills can express a “repeat until manually stopped” pattern more directly.

I have the decisive part now: the original Ralph technique is explicitly “a Bash loop,” whereas OpenCode skills are lazy-loaded instructions, not loop controllers. That points to a much simpler design than patching `/ralph-loop`: a shell wrapper or a custom command plus an outer shell loop.

Réflexion durant 2m 2s

I am answering as a **workflow systems engineer** focused on agent orchestration.

Yes. The **closest faithful translation of the original Ralph method** for OpenCode is **not** `/ralph-loop` and **not** a skill. It is an **outer shell loop** that repeatedly calls `opencode run` with the same prompt file. That matches Geoffrey Huntley’s description of “pure Ralph” as a Bash loop, and it also matches his guidance that Ralph should do **one task per loop** and choose the **most important next item**. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## Why a skill is the wrong primitive

OpenCode **skills** are reusable instructions discovered from `SKILL.md` files and loaded **on demand** via the native `skill` tool. That means a skill is a prompt fragment the agent may load when useful; it is **not** itself a deterministic loop scheduler. By contrast, OpenCode **commands** are direct reusable prompt templates, and `opencode run` is explicitly meant for non-interactive scripting and automation. [OpenCode+2OpenCode+2](https://opencode.ai/docs/skills/)

So the simplest design is:

1.  Put your Ralph-style prompt in a file.
    
2.  Run `opencode run "$(cat PROMPT.md)"` inside `while :; do ...; done`.
    
3.  Stop it manually when you want.
    

That is the direct OpenCode analogue of the original Ralph loop. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## The simplest “dumb Ralph” version

Create `PROMPT.md`:

Markdown

Read ../TODO.md and choose exactly one still-unchecked item that is the most pertinent to complete next.  
  
Rules:  
\- Only use ../TODO.md or other TODO markdown files to choose the task. Do not search the repository for TODO markers.  
\- Complete exactly one item in this run.  
\- Make only the minimum necessary code changes.  
\- Add inline comments only for nontrivial logic changes.  
\- Add or update one unit test for the behavior you changed.  
\- Attempt to build the APK.  
\- If the work is in good shape, make one git commit using conventional commit format.  
\- Update ../TODO.md to mark the completed item as done.  
\- Then stop naturally. Do not use any completion token.

Then run:

Bash

while :; do  
 opencode run "$(cat PROMPT.md)"  
done

This is the most faithful “simple and dumb” Ralph implementation for OpenCode: **fresh invocation every loop, same prompt every time, no completion promise, no internal termination detection**. It is very close to Huntley’s original `while :; do ... ; done` pattern. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## Why I recommend this over your current prompt

Your current prompt tries to make the agent finish a long chain of actions in one pass. The original Ralph guidance is the opposite: **one item per loop**, trust the agent to pick the most important next thing, and repeat. That narrower scope is a better fit for dumb repetition. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## A better version of your prompt for repeated looping

I would tighten it to this:

Markdown

Read ../TODO.md and choose exactly one still-unchecked item that is the most pertinent to complete next.  
  
Only use ../TODO.md and other TODO markdown files to select the task. Do not search the repository for TODO markers.  
  
For this run, do exactly one item:  
\- implement or fix it if appropriate;  
\- if it is counterproductive, explain briefly why it should not be implemented;  
\- add inline comments only for nontrivial code changes;  
\- add or update one unit test;  
\- attempt an APK build;  
\- if the result is good, create one conventional commit;  
\- update ../TODO.md to check off the completed item.  
  
Do not try to finish multiple TODO items in one run.  
Do not emit any completion token.  
Stop after this single-item pass.

That is much closer to the original Ralph pattern. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## The more ergonomic OpenCode version

Because OpenCode supports **custom commands** from `.opencode/commands/*.md`, you can package the prompt as a command and loop that command instead of inlining a giant shell string. Commands are first-class reusable prompts in OpenCode. [OpenCode+1](https://opencode.ai/docs/commands/)

Create `.opencode/commands/ralph-redo.md`:

Markdown

\---  
description: Repeat one Ralph-style implementation pass  
agent: build  
\---  
  
Read ../TODO.md and choose exactly one still-unchecked item that is the most pertinent to complete next.  
  
Only use ../TODO.md and other TODO markdown files to select the task. Do not search the repository for TODO markers.  
  
For this run, do exactly one item:  
\- implement or fix it if appropriate;  
\- if it is counterproductive, explain briefly why it should not be implemented;  
\- add inline comments only for nontrivial code changes;  
\- add or update one unit test;  
\- attempt an APK build;  
\- if the result is good, create one conventional commit;  
\- update ../TODO.md to check off the completed item.  
  
Do not emit any completion token.  
Stop after this single-item pass.

Then run:

Bash

while :; do  
 opencode run \--command ralph-redo  
done

OpenCode documents both custom commands and the `--command` flag on `opencode run`. [OpenCode+1](https://opencode.ai/docs/commands/)

## Two variants you can choose from

**1\. Fresh-session loop — closest to original Ralph**

Bash

while :; do  
 opencode run \--command ralph-redo  
done

This starts a new non-interactive run each time. That is the closest analogue to Huntley’s “Bash loop” Ralph. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

**2\. Sticky-session loop — simpler operationally, but less pure**

Bash

while :; do  
 opencode run \--continue  \--command ralph-redo  
done

OpenCode supports `--continue` to resume the last session, but this is **not** the original Ralph shape because the context keeps accumulating across iterations. Use it only if you specifically want the model to retain prior conversational state. [OpenCode+1](https://opencode.ai/docs/cli/)

## A practical speed improvement

If startup overhead is annoying, OpenCode documents `opencode serve` plus `opencode run --attach ...` so repeated runs can attach to a running headless server instead of cold-starting every time. That is the cleanest way to keep the outer shell loop while reducing repeated startup cost. [OpenCode](https://opencode.ai/docs/cli/)

Example:

Bash

\# terminal 1  
opencode serve  
  
\# terminal 2  
while :; do  
 opencode run \--attach http://localhost:4096 \--command ralph-redo  
done

## My recommendation

Use **a custom command plus a shell `while` loop**. That is the simplest, most faithful, least magical implementation.

Do **not** use a skill as the loop driver, because skills are lazily loaded instructions, not a scheduler. Do **not** use `/ralph-loop` if your goal is specifically “redo this forever until I stop it,” because `/ralph-loop` is explicitly built around completion detection such as `<promise>DONE</promise>`. [OpenCode+1](https://opencode.ai/docs/skills/)

The exact setup I would use is:

Bash

mkdir  \-p .opencode/commands  
$EDITOR .opencode/commands/ralph-redo.md  
while :; do opencode run \--command ralph-redo; done

If you want, I will write you a **ready-to-paste `ralph-redo.md`** and a **small `ralph-redo.sh` wrapper** tailored exactly to your repository layout and commit policy.

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

![](https://www.google.com/s2/favicons?domain=https://ghuntley.com&sz=32)

Sources

  

#### Vous avez dit :

I want to be able to run a ralph loop from inside Opencode's webui or desktop ui. How can I do that?

  

#### ChatGPT a dit :

I will verify what can be launched from inside the OpenCode UI itself, and whether custom commands can invoke shell loops or background processes from within the chat/web or desktop interface.

I do not see a documented native “repeat this command forever in the UI” feature. The documented UI primitive is a custom slash command, which is a prompt template, not a scheduler; so the workable route inside Web/Desktop is to make a slash command that asks the agent to start an external background loop via the `bash` tool.

Thought for 33s

I am answering as a **workflow systems engineer** focused on OpenCode UI orchestration.

Yes, but **not as a native in-UI loop primitive**.

## What OpenCode gives you in the UI

From the current documentation, the relevant building blocks are:

*   **Custom slash commands** such as `/my-command`, defined in `.opencode/commands/*.md`. These are prompt templates executed from the UI. [OpenCode](https://opencode.ai/docs/commands/?utm_source=chatgpt.com)
    
*   The agent can use the **`bash` tool** if you allow it in permissions. That lets it execute shell commands in the project environment. [OpenCode+1](https://opencode.ai/docs/tools/)
    
*   The **web UI** is just another interface onto an OpenCode backend server, and the desktop app similarly runs a local OpenCode server in the background. [OpenCode+1](https://opencode.ai/docs/web/)
    

What I did **not** find is any documented built-in feature that says “repeat this slash command forever until manually stopped.” The commands documentation presents commands as templates with arguments, shell-output interpolation, file references, agent/model selection, and optional subtask behavior, but not scheduling or looping semantics. [OpenCode](https://opencode.ai/docs/commands/?utm_source=chatgpt.com)

So the practical answer is:

> Inside the Web/Desktop UI, create a slash command that tells the agent to launch an **external detached shell loop** with `bash`.

That gives you a “Ralph loop from the UI” without relying on `/ralph-loop`.

## The cleanest pattern

### 1\. Allow `bash`

In `opencode.json`:

JSON

{  
 "$schema": "https://opencode.ai/config.json",  
 "permission": {  
 "bash": "allow",  
 "edit": "allow",  
 "read": "allow"  
 }  
}

The `bash` permission is the key requirement. [OpenCode+1](https://opencode.ai/docs/tools/)

### 2\. Create a custom slash command

Create `.opencode/commands/ralph-start.md`:

Markdown

\---  
description: Start a dumb Ralph loop in the background  
agent: build  
\---  
  
Create or update a shell script at .opencode/scripts/ralph-redo.sh that:  
  
1\. Runs forever in a loop.  
2\. On each iteration, invokes \`opencode run\` in the current project directory with a prompt that:  
 - reads ../TODO.md,  
 - selects exactly one unchecked item,  
 - completes exactly one item,  
 - adds a test,  
 - attempts an APK build,  
 - commits if appropriate,  
 - updates ../TODO.md,  
 - then exits naturally without a completion token.  
3\. Logs stdout/stderr to .opencode/logs/ralph.log.  
4\. Writes its PID to .opencode/logs/ralph.pid.  
5\. Sleeps briefly between iterations to avoid hammering the model provider.  
  
Then start that script in the background using bash with nohup or an equivalent detached launch.  
After starting it, report:  
\- the PID,  
\- the log path,  
\- the exact command used to stop it.  
Do not wait on the background job after launching it.

You can invoke that from the UI with:

/ralph-start

Custom commands are explicitly supported via `.opencode/commands/*.md` and are run from the UI with `/name`. [OpenCode](https://opencode.ai/docs/commands/?utm_source=chatgpt.com)

### 3\. Add a matching stop command

Create `.opencode/commands/ralph-stop.md`:

Markdown

\---  
description: Stop the background Ralph loop  
agent: build  
\---  
  
Using bash, if .opencode/logs/ralph.pid exists, read the PID, stop that process, and report whether it was stopped successfully.  
If the PID file is stale or missing, explain that clearly.  
Do not do anything else.

Then from the UI:

/ralph-stop

## Why this works

Because a slash command in OpenCode is just a reusable prompt template, the command itself does not loop; instead it asks the agent to use the **`bash` tool** to launch a **detached external loop**. That detached process keeps running independently of the current UI turn. This is the simplest way to get “run Ralph from inside the Web/Desktop UI” using only documented OpenCode primitives: commands plus bash. [OpenCode+1](https://opencode.ai/docs/commands/?utm_source=chatgpt.com)

## What the generated script should look like

This is the shape I recommend the agent create:

Bash

#!/usr/bin/env bash  
set  \-euo pipefail  
  
ROOT\="$(pwd)"  
mkdir  \-p  "$ROOT/.opencode/logs"  
  
LOG\="$ROOT/.opencode/logs/ralph.log"  
PIDFILE\="$ROOT/.opencode/logs/ralph.pid"  
PROMPT\_FILE\="$ROOT/.opencode/ralph-prompt.md"  
  
cat > "$PROMPT\_FILE"  <<'EOF'  
Read ../TODO.md and choose exactly one still-unchecked item that is the most pertinent to complete next.  
  
Only use ../TODO.md and other TODO markdown files to select the task. Do not search the repository for TODO markers.  
  
For this run, do exactly one item:  
\- implement or fix it if appropriate;  
\- if it is counterproductive, explain briefly why it should not be implemented;  
\- add inline comments only for nontrivial code changes;  
\- add or update one unit test;  
\- attempt an APK build;  
\- if the result is good, create one conventional commit;  
\- update ../TODO.md to check off the completed item.  
  
Do not try to finish multiple TODO items in one run.  
Do not emit any completion token.  
Stop after this single-item pass.  
EOF  
  
(  
  echo  $$ > "$PIDFILE"  
  while :; do  
  cd  "$ROOT"  
 opencode run "$(cat "$PROMPT\_FILE")" >> "$LOG"  2\>&1 || true  
  sleep  5  
  done  
) >/dev/null 2\>&1 &  
  
echo  "Started Ralph loop"  
echo  "PID: $(cat "$PIDFILE")"  
echo  "Log: $LOG"  
echo  "Stop with: kill $(cat "$PIDFILE")"

This is intentionally dumb:

*   one item per iteration,
    
*   no internal completion detection,
    
*   repeat until manually stopped.
    

## Important limitations

1.  **This is not a documented first-class OpenCode loop feature.**  
    It is an implementation pattern built from documented commands and the documented `bash` tool. [OpenCode+1](https://opencode.ai/docs/commands/?utm_source=chatgpt.com)
    
2.  **Nested `opencode run` from inside an OpenCode-run shell is not something I found explicitly documented as guaranteed/supported.**  
    It should generally work if the `opencode` CLI is available in the environment backing your Web/Desktop session, but I cannot claim the docs formally guarantee recursive self-invocation.
    
3.  **An infinite foreground shell command would be a bad idea.**  
    You want the process detached with logging and a PID file. Otherwise the UI turn can hang waiting on the command.
    
4.  **Web/Desktop UI shares backend state, but the detached loop is a separate process.**  
    That is good operationally, because the UI remains usable while the loop runs. The web docs explicitly describe the UI as a browser interface to a backend server. [OpenCode](https://opencode.ai/docs/web/)
    

## My recommendation

Use **two custom commands** in the UI:

*   `/ralph-start` → agent writes and launches a detached shell loop
    
*   `/ralph-stop` → agent kills it using the saved PID
    

That is the simplest reliable way to get a Ralph-style endless redo loop **from inside OpenCode Web/Desktop** without depending on `/ralph-loop` termination semantics.

I can now write the exact contents of `ralph-start.md`, `ralph-stop.md`, and a hardened `ralph-redo.sh` for your repository.

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

Sources

  

#### Vous avez dit :

Ok is there maybe an already made implementation in a github project such as ralphy?

  

#### ChatGPT a dit :

I will check whether there is an existing GitHub project such as Ralphy, or another OpenCode-adjacent project, that already provides an in-UI or reusable Ralph-style endless loop implementation.

Réflexion durant 7s

I am answering as a **software tooling researcher** focused on agent-loop implementations.

Yes. There are already-made implementations on GitHub, and **Ralphy is the strongest candidate** for what you want.

## What I found

### 1\. **`michaelshimeles/ralphy`**

This is the most directly relevant result. Its repository description says it is an **autonomous bash script** that runs **Claude Code, Codex, OpenCode, Cursor agent, Qwen, and Droid in a loop** until the PRD is complete. The repository is tagged with `opencode`, `ralph-wiggum`, `ralph-loop`, and `ralphy`, and appears actively maintained as of February 2026. [GitHub+1](https://github.com/michaelshimeles/ralphy?utm_source=chatgpt.com)

That means it is **not just Ralph-inspired in general**; it explicitly claims **OpenCode support**. Its `ralphy.sh` file also states that it “supports Claude Code, OpenCode, Codex, Cursor, Qwen-Code and Factory Droid” and “runs until PRD is complete.” [GitHub](https://github.com/michaelshimeles/ralphy/blob/main/ralphy.sh?utm_source=chatgpt.com)

For your use case, this is the first project I would inspect.

### 2\. **`KSDaemon/ralphy`**

This is another serious candidate. Its description says it has two parts:

*   `bin/ralphy` — a self-contained shell script that drives the agent loop
    
*   `bin/ralphy-admin` — a terminal UI for monitoring, viewing logs, and managing running sessions  
    It explicitly says it **works with OpenCode, Claude Code, and Amp** as the underlying AI tool. [GitHub](https://github.com/KSDaemon/ralphy?utm_source=chatgpt.com)
    

This looks useful if you want something more operationally mature than a minimal shell loop.

### 3\. **`Th0rgal/open-ralph-wiggum`**

This project describes itself as a CLI tool implementing the Ralph Wiggum technique and explicitly says it works with **Claude Code, Codex, or OpenCode**. It emphasizes the classic Ralph structure: the same prompt is repeatedly given to a supported coding agent, with progress carried via files and git history. [GitHub](https://github.com/Th0rgal/open-ralph-wiggum?utm_source=chatgpt.com)

This is likely closer to the original Huntley pattern than a UI plugin.

### 4\. **`iannuttall/ralph`**

This one describes itself as a **minimal, file-based agent loop** and specifically mentions **OpenCode server mode** with `opencode serve` and `--attach http://localhost:4096` to avoid cold boot on every run. [GitHub](https://github.com/iannuttall/ralph?utm_source=chatgpt.com)

That is relevant because, for OpenCode specifically, server/attach mode is one of the cleaner ways to make repeated looping practical.

### 5\. **`charfeng1/opencode-ralph-loop`**

This one is explicitly branded as a **minimal Ralph Loop plugin for OpenCode** that “auto-continues until task completion.” [GitHub](https://github.com/charfeng1/opencode-ralph-loop?utm_source=chatgpt.com)

However, based only on the surfaced metadata, I am less confident in its maturity than the broader Ralph wrappers above. It may still be worth checking if you specifically want something that feels “plugin-like” for OpenCode.

### 6\. **`wenqingyu/ralphy-openspec`**

This is another OpenCode-adjacent project, described as “Ralph loop + OpenSpec integration for Cursor, OpenCode and ClaudeCode heavy lifting.” [GitHub](https://github.com/wenqingyu/ralphy-openspec?utm_source=chatgpt.com)

This looks more specialized around OpenSpec workflows than a general-purpose dumb loop.

## Which one best matches your need

For your exact requirement — **“a simple way to ask OpenCode to redo my prompt in a loop without seeking termination, ideally usable from Web/Desktop UI”** — I would rank them like this:

1.  **`michaelshimeles/ralphy`** — best first candidate for a ready-made general loop with OpenCode support. [GitHub+1](https://github.com/michaelshimeles/ralphy?utm_source=chatgpt.com)
    
2.  **`KSDaemon/ralphy`** — strong if you want session administration and monitoring. [GitHub](https://github.com/KSDaemon/ralphy?utm_source=chatgpt.com)
    
3.  **`iannuttall/ralph`** — strong if you want a minimal and OpenCode-server-friendly architecture. [GitHub](https://github.com/iannuttall/ralph?utm_source=chatgpt.com)
    
4.  **`charfeng1/opencode-ralph-loop`** — worth a look if you specifically want an OpenCode-labeled plugin. [GitHub](https://github.com/charfeng1/opencode-ralph-loop?utm_source=chatgpt.com)
    

## Important caveat

I did **not** verify from the repositories’ internal docs, code paths, or release notes whether any of these provide a **native in-WebUI/DesktopUI button or slash command** for “repeat forever from inside the UI.” From the search results alone, what is clearly supported is **OpenCode as the underlying agent in a loop**, usually from shell or CLI orchestration. [GitHub+2GitHub+2](https://github.com/michaelshimeles/ralphy?utm_source=chatgpt.com)

So the likely reality is:

*   these projects **already solve the loop orchestration problem**, and
    
*   you would probably integrate them with OpenCode UI indirectly, rather than expecting OpenCode UI to have a built-in loop scheduler.
    

## My recommendation

Start with **`michaelshimeles/ralphy`**. It is the most obviously aligned with your question because it explicitly says it runs **OpenCode in a loop**, and it appears to be the most visible/active “Ralphy” implementation. [GitHub+1](https://github.com/michaelshimeles/ralphy?utm_source=chatgpt.com)

Then compare it with **`iannuttall/ralph`** if you prefer a more minimal, OpenCode-native-feeling setup with `opencode serve` / `--attach`. [GitHub](https://github.com/iannuttall/ralph?utm_source=chatgpt.com)

The most useful next step is to inspect:

*   whether `ralphy` can be launched by a UI-triggered bash command,
    
*   whether it supports a “repeat one-task prompt forever until manual stop” mode,
    
*   whether it can be adapted to your TODO-driven workflow without PRD assumptions.
    

I can do that comparison next and tell you **which of these is actually easiest to embed behind an OpenCode slash command**.

Sources

  

#### Vous avez dit :

How can I update my prompt to fit how /ralph-loop or https://github.com/charfeng1/opencode-ralph-loop is supposed to work? In the original Ralph Loop it's a simple one task per iteration/prompt, but for these implementations it is different?

  

#### ChatGPT a dit :

I will compare the expected control flow of original Ralph, `/ralph-loop`, and `opencode-ralph-loop`, then I will translate your current prompt into the structure these implementations actually expect.

Réflexion durant 20s

I am answering as an **agent-workflow prompt engineer**.

Yes, there is an important difference.

## The original Ralph method vs `/ralph-loop` / `opencode-ralph-loop`

In the original Ralph write-up, Ralph is “in its purest form” a **Bash loop**, and Huntley stresses that Ralph should perform **one task per loop**, with the prompt allocating the same core context each time. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

By contrast, `charfeng1/opencode-ralph-loop` works like this:

1.  `/ralph-loop` stores your original prompt in a state file.
    
2.  When the agent goes idle, the plugin checks whether the assistant output contains `<promise>DONE</promise>`.
    
3.  If not, it injects **“Continue from where you left off”**.
    
4.  It repeats until DONE is found or max iterations is reached. [GitHub](https://github.com/charfeng1/opencode-ralph-loop)
    

So the mental model changes:

*   **Original Ralph:** one fresh run of the prompt = one loop iteration.
    
*   **`/ralph-loop` / `opencode-ralph-loop`:** one slash-command invocation = one long-running task, internally continued until the agent declares completion with `<promise>DONE</promise>`. [GitHub+1](https://github.com/charfeng1/opencode-ralph-loop)
    

## That means your current prompt is mismatched in two ways

Your current prompt is written like a **single-shot autonomous task**. That is good for a plain `opencode run`, but for `/ralph-loop` it is missing two crucial properties:

### 1\. It does not define the **completion contract**

These implementations explicitly rely on the completion promise `<promise>DONE</promise>`. The plugin README says the loop only stops when that exact token is output. [GitHub](https://github.com/charfeng1/opencode-ralph-loop)

### 2\. It mixes **task selection** and **task execution** in a way that is ambiguous across continuations

In original Ralph, the next fresh loop can re-read the plan and choose the next item. In `/ralph-loop`, however, the plugin keeps telling the agent to **continue from where it left off** on the same prompt. [GitHub](https://github.com/charfeng1/opencode-ralph-loop)

So if your prompt says:

> read TODO.md then pick a single most pertinent element

that is fine only if the agent understands that it should:

*   choose **one item once**,
    
*   then stay locked onto that same item across internal continuations,
    
*   and emit DONE only after that one item is fully complete.
    

Without saying that explicitly, the agent can drift, re-evaluate, switch items, or never know when to stop.

## How to adapt your prompt properly

For `/ralph-loop` and `opencode-ralph-loop`, your prompt should be structured in four sections:

1.  **Stable context**  
    What files or docs define the work.
    
2.  **Single work unit**  
    Choose exactly one item and do not switch.
    
3.  **Verification / exit criteria**  
    What must be true before completion.
    
4.  **Completion token**  
    Output exactly `<promise>DONE</promise>` only when all criteria are satisfied.
    

The key idea is:

> In these implementations, the “loop” is not “pick a new TODO every iteration.”  
> The “loop” is “keep working on the same chosen unit until it is actually done.”

## A prompt rewritten for `/ralph-loop`

This is the version I recommend for your case:

Read ../TODO.md and, if present, other TODO markdown files nearby to understand the current plan.  
  
Choose exactly one still-unchecked TODO item that is the most pertinent next step. Lock onto that one item for this entire Ralph loop run. Do not switch to another TODO item later in this run unless the chosen item is proven counterproductive or already complete.  
  
Rules for task selection:  
\- Use only ../TODO.md and other TODO markdown files to choose the item.  
\- Do not search the repository for TODO markers.  
\- Before implementing, verify in the codebase whether the chosen item is already implemented, partially implemented, obsolete, or counterproductive.  
  
Rules for execution:  
\- Complete exactly that one chosen TODO item in this Ralph loop run.  
\- Make only the minimal nontrivial code changes needed.  
\- Add literal-programming style inline comments only where the logic is non-obvious.  
\- Add or update at least one unit test that verifies the implemented behavior.  
\- Attempt to build the APK.  
\- If the chosen TODO item is already done, obsolete, or counterproductive, explain briefly why, and update ../TODO.md accordingly instead of implementing it.  
\- If and only if the chosen TODO item has been completed or properly resolved, update ../TODO.md to check it off.  
  
Git rules:  
\- If code or tests changed and the chosen item is complete, create one git commit.  
\- Use conventional commit format for the first line.  
\- Then add a concise extended description after a blank line.  
\- End the commit message with:  
 Coded using OpenCode with ChatGPT-Codex-5.3  
  
Completion rules:  
\- Do not output the completion promise until the chosen single TODO item has been fully completed or explicitly resolved, tests are updated, the APK build has been attempted, the commit has been made if appropriate, and ../TODO.md has been updated accordingly.  
\- If more work is still needed on the same chosen item, continue working instead of ending.  
\- When everything required above is fully finished, output exactly:  
  
<promise>DONE</promise>

## Why this version fits the plugin

Because it makes the hidden control flow explicit:

*   **choose once**
    
*   **stay on that item**
    
*   **continue until verified done**
    
*   **then emit exact DONE token** [GitHub+1](https://github.com/charfeng1/opencode-ralph-loop)
    

That aligns with how the plugin actually works: it does not relaunch a fresh prompt each time; it keeps nudging the same session forward until the promise appears. [GitHub](https://github.com/charfeng1/opencode-ralph-loop)

## What to remove from your old prompt

Your original prompt has a few phrases that are not ideal for `/ralph-loop`:

### “then pick a single most pertinent element”

Keep this, but add:

*   **“lock onto that one item for this entire Ralph loop run”**
    

That is the most important missing sentence.

### “Finally, before terminating...”

Replace that with an explicit completion protocol tied to `<promise>DONE</promise>`. These loop implementations are promise-driven, not natural-language-termination-driven. [GitHub+1](https://github.com/charfeng1/opencode-ralph-loop)

### “If all works, please make a github commit”

Change this to:

*   commit **if appropriate**
    
*   and define clearly whether build failure blocks completion or not
    

Otherwise the agent can get stuck in an unclear state.

## A stricter version if you want fewer false completions

Because there are known reports that promise-based loops can be bypassed or mishandled, a stricter prompt helps. There are documented issues where the agent can emit `<promise>DONE</promise>` prematurely, and issues where detection itself has been buggy. [GitHub+2GitHub+2](https://github.com/code-yeongyu/oh-my-openagent/issues/1921?utm_source=chatgpt.com)

So you can harden the prompt like this:

You must not output <promise>DONE</promise> merely because you made some progress.  
You may output <promise>DONE</promise> only after you have:  
1\. selected one unchecked TODO item,  
2\. finished or explicitly resolved that same item,  
3\. added or updated a unit test,  
4\. attempted the APK build,  
5\. made the git commit if appropriate,  
6\. updated ../TODO.md accordingly.  
  
If any of these are still pending for the chosen item, continue working.

This reduces premature exit risk, though it cannot eliminate plugin-side bugs. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/1921?utm_source=chatgpt.com)

## The shortest practical rule of thumb

Use this distinction:

*   **Original Ralph prompt:** “Choose the next most important thing.”
    
*   **`/ralph-loop` prompt:** “Choose the next most important thing once, finish that one thing across continuations, then emit `<promise>DONE</promise>`.”
    

That is the core adaptation.

## My recommended final prompt

This is the version I would actually use:

Read ../TODO.md and any nearby TODO markdown files.  
  
Choose exactly one still-unchecked TODO item that is the most pertinent next step. For this entire Ralph loop run, stay focused on that one chosen item only. Do not switch to another TODO item unless the chosen item is proven obsolete, already complete, or counterproductive.  
  
Selection constraints:  
\- Use only TODO markdown files for choosing the item.  
\- Do not search the repository for TODO markers.  
\- Before making changes, verify whether the chosen item is already implemented or partially implemented.  
  
Execution constraints:  
\- Complete or explicitly resolve exactly one chosen TODO item in this run.  
\- Make minimal necessary code changes.  
\- Add inline comments only for nontrivial logic.  
\- Add or update a unit test for the changed behavior.  
\- Attempt an APK build.  
\- If appropriate, create one git commit with a conventional commit subject, a concise extended description, and the final line:  
 Coded using OpenCode with ChatGPT-Codex-5.3  
\- Update ../TODO.md to reflect the completed or resolved chosen item.  
  
Completion:  
\- Do not output the completion promise until every required step above for the chosen item is done.  
\- If there is still unfinished work on the chosen item, continue from where you left off.  
\- When and only when the chosen item is fully completed or properly resolved, output exactly:  
  
<promise>DONE</promise>

That is the prompt shape that best fits `/ralph-loop` and `opencode-ralph-loop` as they are documented today. [GitHub+1](https://github.com/charfeng1/opencode-ralph-loop)

I can also rewrite it into two variants: one optimized for **strict single-item execution**, and one optimized for **more autonomous repo maintenance**.

![](https://www.google.com/s2/favicons?domain=https://ghuntley.com&sz=32)

Sources

  

#### Vous avez dit :

Ok but that is totally different, the original Ralph Loop was very interesting because this solved the accuracy decrease with context overflow issue of coding agents since with the original Ralph Loops we restarted with a fresh context at each iteration, and could even be used with parallel workers (using git worktree). So yes the /ralph-loop Anthropic skill like methods are easier because you can just input the target objective, but then it lacks also all the power that comes with the original Ralph Loop that required the operator to define the exact things to do during each iteration, which involved a lot of software engineering especially the part about knowing how to validate the results automatically.

  

#### ChatGPT a dit :

I will answer directly on the architectural distinction and tie it to how you should think about prompt design, validation, and operator involvement in each model.

Réflexion durant 10s

I am answering as an **agent-systems architect**.

Yes. Your diagnosis is correct.

## What made the original Ralph powerful

The original Ralph method is powerful precisely because it is **not** primarily a convenience wrapper. It is an **operator-controlled control system**.

Huntley describes Ralph “in its purest form” as a **Bash loop**, and he repeatedly emphasizes that Ralph should do **one item per loop**, with the same core plan/specs deterministically reallocated every time. He also explicitly ties that to context-window discipline: as more context accumulates, outcomes get worse, so resetting to a fresh context every iteration is part of the method, not an incidental detail. [Geoffrey Huntley](https://ghuntley.com/ralph/)

He also frames the hard part not as code generation but as **engineering the backpressure**:

*   targeted validation,
    
*   unit-level tests after each change,
    
*   static analysis / scanners / type checks where appropriate,
    
*   and carefully constraining expensive validation work. [Geoffrey Huntley](https://ghuntley.com/ralph/)
    

That is why original Ralph has more “power” in the way you mean:

*   fresh context each turn,
    
*   explicit operator-authored task boundaries,
    
*   explicit validation wiring,
    
*   easier use of parallel workers and worktrees,
    
*   and better observability of failure modes. [Geoffrey Huntley](https://ghuntley.com/ralph/)
    

## What `/ralph-loop` really is

`charfeng1/opencode-ralph-loop` is a different abstraction.

Its README says `/ralph-loop`:

1.  stores the original prompt in `.opencode/ralph-loop.local.md`,
    
2.  checks for `<promise>DONE</promise>`,
    
3.  injects **“Continue from where you left off”** if DONE is absent,
    
4.  and repeats until DONE or max iterations is reached. [GitHub+2GitHub+2](https://github.com/charfeng1/opencode-ralph-loop)
    

That means it is **not** an implementation of the original fresh-context Ralph discipline. It is a **continuation loop**.

So your objection is exactly right:

*   original Ralph = **context reset loop**
    
*   `/ralph-loop` = **same-session continuation loop**
    

Those are not equivalent. They solve different problems.

## Why this distinction matters technically

With original Ralph, the operator is doing real software engineering work outside the model:

*   deciding what goes on the stack every iteration,
    
*   designing the plan/spec files,
    
*   choosing the granularity of “one task,”
    
*   selecting the backpressure pipeline,
    
*   deciding what can be validated cheaply and what cannot,
    
*   and sometimes coordinating parallel subagents or separate worktrees. [Geoffrey Huntley](https://ghuntley.com/ralph/)
    

That external structure is what gives the method its reliability.

With `/ralph-loop`, most of that is collapsed into a convenience layer:

*   you give a broad objective,
    
*   the agent continues in-place,
    
*   termination is model-signaled via `<promise>DONE</promise>`. [GitHub+1](https://github.com/charfeng1/opencode-ralph-loop)
    

That is easier to operate, but it loses three major properties:

1.  **Fresh-context reset**  
    You do not get the same protection against context accretion. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
2.  **Strict one-task-per-iteration discipline**  
    The implementation encourages “continue until done,” not “new clean run over one bounded work unit.” [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
3.  **Operator-owned validation architecture**  
    The plugin defines the loop mechanics, but not the engineering backpressure design that original Ralph depends on. [Geoffrey Huntley](https://ghuntley.com/ralph/)
    

So the right conclusion is not “one is better in all cases.” It is:

*   `/ralph-loop` is a **usability-oriented automation primitive**
    
*   original Ralph is a **workflow architecture**
    

Those are different levels of abstraction.

## What this means for your use case

If your goal is the original Ralph benefits:

*   fresh context,
    
*   explicit per-iteration task framing,
    
*   strong automated validation,
    
*   easy parallelism with worktrees,
    

then `/ralph-loop` is fundamentally the wrong substrate.

It can still be useful, but only for a different mode:

*   “keep pushing on this broad task until done.”
    

That is why it feels “totally different”: because it is.

## The key design choice

You are really choosing between two operator models.

### Model A — Original Ralph

You, the operator, define:

*   the exact iteration contract,
    
*   the exact validation contract,
    
*   the exact files reallocated each turn,
    
*   and often the exact stopping condition for each small unit.
    

This gives better correctness control and better context hygiene, but requires more engineering.

### Model B — Promise/continuation Ralph

You define a broad objective once, then let the plugin keep nudging the same session forward until the model claims completion.

This lowers operator effort, but it gives up most of the original Ralph discipline. [GitHub+1](https://github.com/charfeng1/opencode-ralph-loop)

That is the trade-off in plain terms.

## The practical implication for prompt design

For original Ralph, the prompt should be something like:

*   here is the plan,
    
*   here are the specs,
    
*   here is the one bounded task for this iteration,
    
*   here is the exact validator to run,
    
*   here is the acceptance criterion,
    
*   now do that one thing.
    

For `/ralph-loop`, the prompt instead needs:

*   one chosen task locked for the whole session,
    
*   explicit completion requirements,
    
*   explicit instruction not to emit `<promise>DONE</promise>` until all requirements are met. [GitHub](https://github.com/charfeng1/opencode-ralph-loop)
    

So you were right to resist simply “adapting the original prompt.” That is not enough, because the underlying control loop changed.

## My recommendation

If the part you value most is:

*   context reset,
    
*   bounded tasking,
    
*   and strong validation,
    

then treat `/ralph-loop` as a convenience feature for a different workflow, not as a faithful Ralph implementation.

For your case, the better architecture is likely:

*   **custom OpenCode command** for one strict iteration,
    
*   plus an **outer loop** you control,
    
*   optionally with separate git worktrees or multiple workers,
    
*   and validation encoded explicitly by you.
    

OpenCode’s custom commands are documented as reusable prompt templates run from the UI, which makes them a good fit for the “one iteration contract” part, even though they are not themselves a loop scheduler. [OpenCode](https://opencode.ai/docs/commands/)

So the clean framing is:

> original Ralph is an operator-designed iterative control system;  
> `/ralph-loop` is an agent convenience continuation mechanism.

That is why one preserves the original strengths and the other does not.

The next useful step is not to keep trying to force `/ralph-loop` into being original Ralph. It is to design a **UI-friendly fresh-context iteration command** that you can manually or externally repeat.

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

![](https://www.google.com/s2/favicons?domain=https://ghuntley.com&sz=32)

Sources

  

#### Vous avez dit :

I would like to make an OpenCode command/template/skill that would first check that the user's prompt contain all the necessary informations according to the original Ralph Loop (such as one task per iteration, backpressure, etc -- please check the original blog post again https://ghuntley.com/ralph/ to ensure you include all the important items that make the original Ralph Loop effective), then launch a bash command to launch an opencode subagent in a Ralph Loop. The completion criterion should be that when the todo list is completely done, then the agent should stop the loop. Please make the prompt generalized enough, not specific to my case (no mention of APK, of literal programming etc). Only focus on making the most faithful and robust Original Ralph Loop implementation as an OpenCode's command.

2/2

  

#### ChatGPT a dit :

I am checking the original Ralph article and the current OpenCode command/tooling model so I can give you a command that is faithful to the original method rather than a continuation-style approximation.

I have the key pieces now. The faithful design is not “a smart prompt that keeps continuing,” but “a launcher command that enforces the Ralph contract up front, then writes a fresh-context loop prompt and runs `opencode run` repeatedly until the plan file has no remaining items.”

Réflexion durant 3m 45s

I am answering as an **agent-systems architect**.

The most faithful design is a **custom OpenCode command** plus a **detached shell loop**. I am not recommending a skill for the launcher, because OpenCode skills are on-demand instruction bundles discovered via `SKILL.md`, whereas commands are the UI-invokable slash-command mechanism. Commands can also force a subtask and can use the `bash` tool, which is exactly what you need for a Ralph launcher. Meanwhile, `opencode run` is the non-interactive CLI intended for scripting, which makes it the correct primitive for a fresh-context loop. [OpenCode+4OpenCode+4OpenCode+4](https://opencode.ai/docs/commands/)

This architecture matches the original Ralph method much more closely than continuation-style `/ralph-loop` wrappers, because the original write-up emphasizes a **monolithic single-repo process**, **deterministically re-allocating the same stack every loop**, and **one item per loop**. Huntley also stresses that the plan and the specifications should be reloaded every iteration, that backpressure must be engineered explicitly, that validation should use only one worker while search/write can fan out, that the agent should not assume something is unimplemented before searching, that the todo/plan file must be kept current with complete/incomplete items, and that AGENT/AGENTS instructions should be updated with learned build/run knowledge. [Geoffrey Huntley+7Geoffrey Huntley+7Geoffrey Huntley+7](https://ghuntley.com/ralph/)

## What this command will do

It will do two phases:

1.  **Preflight validation of the operator brief**  
    It will refuse to start unless the brief includes the Ralph essentials:
    
    *   one task per iteration,
        
    *   a plan/todo file,
        
    *   specs or requirements sources,
        
    *   search-before-change,
        
    *   explicit backpressure commands,
        
    *   a single validation worker rule,
        
    *   a learning file such as `AGENTS.md`,
        
    *   loop-back evaluation guidance,
        
    *   and a stop rule based on the todo list becoming empty.  
        This is the right thing to validate because those are the parts Huntley identifies as making Ralph effective. [Geoffrey Huntley+5Geoffrey Huntley+5Geoffrey Huntley+5](https://ghuntley.com/ralph/)
        
2.  **Launch a fresh-context Ralph loop**  
    The command will write a normalized config file, write a stable iteration prompt, and launch a detached `bash` loop that repeatedly runs `opencode run` with that prompt until the plan file has no remaining unchecked items. Using `opencode run` this way is faithful to original Ralph because each iteration is a new non-interactive run instead of a same-session continuation. [Geoffrey Huntley+3OpenCode+3OpenCode+3](https://opencode.ai/docs/cli/)
    

## Required permissions

This needs `bash`, `read`, and `edit` permissions enabled, because the command must read the brief, write the loop files, and start the loop process. OpenCode documents `bash` as the terminal execution tool and `edit`/`write` as the file-modification capability. [OpenCode](https://opencode.ai/docs/tools/)

JSON

{  
 "$schema": "https://opencode.ai/config.json",  
 "permission": {  
 "bash": "allow",  
 "read": "allow",  
 "edit": "allow"  
 }  
}

## 1) Operator brief template

Use a separate brief file. That makes the command robust, because the launcher can validate structure before starting. I recommend a Markdown checklist plan file because Huntley explicitly relies on a maintained plan/todo with complete/incomplete status, and the checkbox convention gives you a deterministic shell stop condition; the checkbox format is my implementation choice. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

Create `docs/RALPH_BRIEF.md`:

Markdown

\# Ralph Brief  
  
\## Goal  
Describe the end-state in one paragraph.  
  
\## Plan File  
Path to the markdown task list that drives the loop.  
Example: docs/fix\_plan.md  
  
\## Specifications  
List the requirement/specification sources that must be reloaded every iteration.  
Example:  
\- specs/\*\*/\*.md  
\- docs/requirements/\*.md  
  
\## Codebase Scope  
List the main code paths Ralph should study before changing code.  
Example:  
\- src/\*\*  
\- tests/\*\*  
\- apps/\*\*  
  
\## One-Item Rule  
Ralph must complete exactly one plan item per iteration.  
Ralph must choose the most important remaining unchecked item.  
Ralph must not switch to a second item in the same iteration.  
  
\## Search-Before-Change Rule  
Before making changes, Ralph must search the codebase and verify whether the chosen item is already implemented, partially implemented, obsolete, or inconsistent with the specs.  
  
\## Backpressure  
\### Targeted validation command  
Command for the fastest unit-level validation relevant to the changed code.  
  
\### Broader validation command  
Command for broader validation when the changed surface requires it.  
  
\### Extra validators  
Optional static analysis, security scanners, schema checks, smoke tests, artifact inspections, or other rejection mechanisms.  
  
\## Parallelism  
\### Research/write worker budget  
Maximum number of parallel workers Ralph may use for searching, reading, planning, and writing.  
  
\### Validation worker budget  
Must be exactly 1.  
  
\## Loop-Back Evaluation  
Describe how Ralph should inspect outputs to evaluate correctness.  
Examples:  
\- inspect generated artifacts  
\- add temporary logging when debugging  
\- compare outputs against specs or fixtures  
  
\## Learning File  
Path to the file Ralph should keep updated with concise operational learnings.  
Example: AGENTS.md  
  
\## Plan Hygiene  
Ralph must update the plan file every iteration:  
\- mark completed items complete  
\- record newly discovered bugs or follow-up work  
\- remove or rewrite obsolete items  
\- keep priority ordering useful  
  
\## Optional VCS Policy  
If you want one commit per successful iteration, describe the rule here.  
Otherwise say: no automatic commit.  
  
\## Stop Rule  
Stop the outer loop when the plan file has no unchecked markdown task items remaining.

## 2) OpenCode command

Create `.opencode/commands/ralph.md`. Commands are supported as markdown files in `.opencode/commands/`, accept arguments like `$1`, and can be configured to run as a subtask so they do not pollute the main context. [OpenCode+1](https://opencode.ai/docs/commands/)

Markdown

\---  
description: Validate a Ralph brief, materialize a fresh-context Ralph loop, and launch it  
agent: build  
subtask: true  
\---  
  
You are launching a faithful Original Ralph Loop, not a continuation loop.  
  
Read the operator brief at path \`$1\`.  
  
Preflight validation requirements:  
1\. Confirm the brief contains all of these sections with meaningful content:  
 - Goal  
 - Plan File  
 - Specifications  
 - Codebase Scope  
 - One-Item Rule  
 - Search-Before-Change Rule  
 - Backpressure  
 - Parallelism  
 - Loop-Back Evaluation  
 - Learning File  
 - Plan Hygiene  
 - Stop Rule  
2\. Reject the launch if any of these Ralph-critical requirements are missing or weak:  
 - exactly one task per iteration  
 - deterministic reloading every iteration of the plan file and spec sources  
 - explicit search-before-change instruction  
 - explicit backpressure commands  
 - validation worker budget equal to 1  
 - plan/todo maintenance after each iteration  
 - learning capture in the learning file  
 - stop rule based on the todo list being empty  
3\. Verify that the referenced plan file exists and is a markdown task list with unchecked items represented as \`- \[ \]\` or \`\* \[ \]\`.  
4\. If validation fails, do not launch anything. Return a concise failure report:  
 - missing or weak sections  
 - exact edits needed  
 - whether the plan file format is acceptable  
  
If validation succeeds:  
1\. Read the brief carefully and normalize its settings.  
2\. Write \`.opencode/ralph/config.env\` with shell-safe variables derived from the brief:  
 - GOAL  
 - PLAN\_FILE  
 - SPECS\_BLOCK  
 - CODEBASE\_SCOPE\_BLOCK  
 - TARGETED\_VALIDATE\_CMD  
 - BROADER\_VALIDATE\_CMD  
 - EXTRA\_VALIDATORS\_BLOCK  
 - RESEARCH\_WRITE\_MAX  
 - VALIDATION\_MAX  
 - LOOPBACK\_BLOCK  
 - LEARNING\_FILE  
 - PLAN\_HYGIENE\_BLOCK  
 - VCS\_POLICY\_BLOCK  
3\. Write \`.opencode/ralph/iteration-prompt.md\` with a stable prompt that:  
 - reloads the same stack every iteration  
 - studies the plan file, specs, code scope, and learning file  
 - selects exactly one highest-priority unchecked task  
 - searches before assuming missing  
 - uses up to the configured research/write worker budget for study and implementation  
 - uses exactly one worker for validation  
 - applies targeted backpressure first, then broader validation when needed  
 - loops back on outputs for evaluation  
 - updates the plan file and learning file  
 - stops after exactly one completed or explicitly resolved plan item  
 - performs no second task in the same iteration  
4\. Write \`.opencode/scripts/ralph-loop.sh\` as an executable detached-loop launcher that:  
 - exits immediately if the plan file has no unchecked items  
 - otherwise repeatedly runs \`opencode run "$(cat .opencode/ralph/iteration-prompt.md)"\`  
 - logs to \`.opencode/ralph/loop.log\`  
 - writes a pid file \`.opencode/ralph/loop.pid\`  
 - sleeps briefly between iterations  
 - stops permanently when the plan file has no unchecked items  
5\. Launch the script detached via bash.  
6\. Report:  
 - status: launched  
 - pid  
 - log file path  
 - stop command  
 - brief summary of the normalized Ralph settings  
  
Important implementation constraints:  
\- This must remain faithful to original Ralph:  
 - fresh context each iteration  
 - one item per iteration  
 - stable stack every iteration  
 - operator-defined backpressure  
 - plan-driven stopping condition  
\- Do not use \`--continue\`, session continuation, or any promise-based completion token.  
\- The loop worker is a fresh \`opencode run\` process each iteration.

## 3) Loop script

Create `.opencode/scripts/ralph-loop.sh`:

Bash

#!/usr/bin/env bash  
set  \-euo pipefail  
  
ROOT\="$(cd "$(dirname "${BASH\_SOURCE\[0\]}")/../.." && pwd)"  
CONFIG\="$ROOT/.opencode/ralph/config.env"  
PROMPT\_FILE\="$ROOT/.opencode/ralph/iteration-prompt.md"  
LOG\_DIR\="$ROOT/.opencode/ralph"  
LOG\_FILE\="$LOG\_DIR/loop.log"  
PID\_FILE\="$LOG\_DIR/loop.pid"  
  
mkdir  \-p  "$LOG\_DIR"  
  
if \[\[ ! \-f  "$CONFIG" \]\]; then  
  echo  "Missing config: $CONFIG" >&2  
  exit  1  
fi  
  
if \[\[ ! \-f  "$PROMPT\_FILE" \]\]; then  
  echo  "Missing prompt file: $PROMPT\_FILE" >&2  
  exit  1  
fi  
  
\# shellcheck disable=SC1090  
source  "$CONFIG"  
  
if \[\[ \-z  "${PLAN\_FILE:-}" \]\]; then  
  echo  "PLAN\_FILE is not set in $CONFIG" >&2  
  exit  1  
fi  
  
has\_open\_items() {  
  grep  \-Eq  '^\[\[:space:\]\]\*\[-\*\]\[\[:space:\]\]+\\\[\[\[:space:\]\]\\\]\[\[:space:\]\]+'  "$PLAN\_FILE"  
}  
  
run\_iteration() {  
  if \[\[ \-n  "${ATTACH\_URL:-}" \]\]; then  
 opencode run \--attach  "$ATTACH\_URL"  "$(cat "$PROMPT\_FILE")"  
  else  
 opencode run "$(cat "$PROMPT\_FILE")"  
  fi  
}  
  
(  
  echo  $$ > "$PID\_FILE"  
  
  if ! has\_open\_items; then  
  echo  "$(date -Is) no open plan items; nothing to do" >> "$LOG\_FILE"  
  rm  \-f  "$PID\_FILE"  
  exit  0  
  fi  
  
  while has\_open\_items; do  
  echo  "$(date -Is) starting Ralph iteration" >> "$LOG\_FILE"  
  if ! run\_iteration >> "$LOG\_FILE"  2\>&1; then  
  echo  "$(date -Is) iteration failed; loop will continue after sleep" >> "$LOG\_FILE"  
  fi  
  sleep  "${SLEEP\_SECONDS:-2}"  
  done  
  
  echo  "$(date -Is) plan complete; stopping Ralph loop" >> "$LOG\_FILE"  
  rm  \-f  "$PID\_FILE"  
) >/dev/null 2\>&1 &

## 4) Iteration prompt template

This is the important part. It encodes the Ralph method itself.

Create `.opencode/ralph/iteration-prompt.md`:

Markdown

You are running one iteration of an Original Ralph Loop.  
  
Stable stack to reload every iteration:  
\- Goal:  
 ${GOAL}  
  
\- Plan file:  
 @${PLAN\_FILE}  
  
\- Specifications:  
 ${SPECS\_BLOCK}  
  
\- Codebase scope:  
 ${CODEBASE\_SCOPE\_BLOCK}  
  
\- Learning file:  
 @${LEARNING\_FILE}  
  
Operating rules for this iteration:  
1\. Study the plan file, specification sources, relevant code paths, and learning file first.  
2\. Choose exactly one highest-priority remaining unchecked task from the plan file.  
3\. Do not work on a second task in this iteration.  
4\. Before making changes, search the codebase. Do not assume the selected task is missing, incomplete, or absent until verified.  
5\. You may use up to ${RESEARCH\_WRITE\_MAX} parallel workers for search, study, planning, and writing.  
6\. You must use exactly ${VALIDATION\_MAX} worker for validation and backpressure. Validation parallelism must remain 1.  
7\. Implement or explicitly resolve exactly one selected task.  
8\. Apply backpressure:  
 - targeted validation first:  
 \`${TARGETED\_VALIDATE\_CMD}\`  
 - broader validation when warranted:  
 \`${BROADER\_VALIDATE\_CMD}\`  
 - extra validators:  
 ${EXTRA\_VALIDATORS\_BLOCK}  
9\. Use loop-back evaluation aggressively. Inspect outputs, generated artifacts, traces, logs, fixtures, or other evidence:  
 ${LOOPBACK\_BLOCK}  
10\. If debugging requires more observability, add temporary logging or diagnostics and use them to evaluate correctness.  
11\. Update the plan file before exiting this iteration:  
 ${PLAN\_HYGIENE\_BLOCK}  
12\. Update the learning file with concise operational learnings that improve future build/run/test loops.  
13\. Apply version-control policy:  
 ${VCS\_POLICY\_BLOCK}  
14\. If the plan file has no remaining unchecked items, make no unnecessary changes and exit cleanly.  
  
Exit condition for this iteration:  
\- Stop after exactly one task has been completed or explicitly resolved and the plan file and learning file have been updated.  
\- Do not continue to a second task; the outer shell loop will start the next fresh-context iteration.

## 5) Config file format

The command should write `.opencode/ralph/config.env` like this:

Bash

GOAL\='...'  
PLAN\_FILE\='docs/fix\_plan.md'  
SPECS\_BLOCK\='- @specs/core.md  
\- @specs/api.md'  
CODEBASE\_SCOPE\_BLOCK\='- src/\*\*  
\- tests/\*\*'  
TARGETED\_VALIDATE\_CMD\='npm test -- --runInBand path/to/changed/unit'  
BROADER\_VALIDATE\_CMD\='npm test && npm run build'  
EXTRA\_VALIDATORS\_BLOCK\='- npm run lint  
\- npm run typecheck'  
RESEARCH\_WRITE\_MAX\='16'  
VALIDATION\_MAX\='1'  
LOOPBACK\_BLOCK\='- inspect generated artifacts  
\- compare outputs to fixtures'  
LEARNING\_FILE\='AGENTS.md'  
PLAN\_HYGIENE\_BLOCK\='- mark completed task complete  
\- add new follow-up bugs or gaps  
\- remove obsolete items  
\- preserve useful priority ordering'  
VCS\_POLICY\_BLOCK\='no automatic commit'  
SLEEP\_SECONDS\='2'  
\# Optional:  
\# ATTACH\_URL='http://localhost:4096'

## Why this is faithful

This design preserves the original Ralph strengths:

*   **fresh context every iteration** because each pass is a new `opencode run`; it does not use session continuation or promise-based looping, and `opencode run` is explicitly the non-interactive automation mode. [OpenCode+1](https://opencode.ai/docs/cli/)
    
*   **one item per loop** because the iteration prompt hard-stops after one completed or explicitly resolved plan item. Huntley repeats that this is essential. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
*   **deterministic stack reload** because the plan, specs, code scope, and learning file are explicitly reallocated every run. Huntley names the plan and specs as the recurring stack. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
*   **operator-owned backpressure** because the brief requires explicit validation commands and loop-back evaluation, matching Huntley’s focus on targeted validation, fast wheel-turning, and extra rejection mechanisms such as static analysis and scanners. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
*   **controlled parallelism** because the prompt allows broader fan-out for research/write but fixes validation at one worker, exactly as Huntley recommends. [Geoffrey Huntley](https://ghuntley.com/ralph/)
    
*   **todo-driven convergence** because the outer loop stops only when the plan file has no unchecked items, while each iteration updates complete/incomplete status and newly discovered issues. That is consistent with Huntley’s description of maintaining the fix plan and looping until the todo list runs out. [Geoffrey Huntley+2Geoffrey Huntley+2](https://ghuntley.com/ralph/)
    

## How to use it

1.  Create `docs/RALPH_BRIEF.md`.
    
2.  Create `.opencode/commands/ralph.md`.
    
3.  Allow `bash`, `read`, and `edit`.
    
4.  In the OpenCode UI, run:
    

/ralph docs/RALPH\_BRIEF.md

If the brief is weak, the command should refuse to launch and tell you exactly what is missing. If it is valid, it should start the detached loop, return the PID, and log to `.opencode/ralph/loop.log`.

One important caveat: Huntley explicitly says this works best for greenfield work and that senior engineering judgment is still required. I would keep this command for projects where you are willing to engineer the plan/spec/backpressure stack carefully rather than treating the agent as a black box. [Geoffrey Huntley](https://ghuntley.com/ralph/)

I can also turn this into a **single copy-paste file set** with the command prompt tightened further so the launcher writes the exact shell files verbatim instead of improvising them.

![](https://www.google.com/s2/favicons?domain=https://ghuntley.com&sz=32)

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

Sources

  

#### Vous avez dit :

Can you simplify a bit by including sane defaults wherever possible? For example, for the validation workers, we don't need the operator to explicitly mention the number of validation workers since we always want them to be just 1, so we should just set that as the default and not even allow the user to change. Another example: for backpressure/validation instructions, we don't need exact commands but just backpressure/validation instructions, and if none are provided, we can provide as the sane default that any functional code change should be tested with a unit test added to the project to avoid future potential regressions.

  

#### ChatGPT a dit :

I will tighten the design so the operator only supplies the parts that truly need human judgment, and I will hard-code the Ralph defaults where that improves robustness.

Thought for 48s

I am answering as an **agent-systems architect**.

Yes. That simplification is the right direction.

For a faithful Original Ralph command, the operator should provide only the parts that require human judgment, while the command should hard-code the Ralph invariants: fresh context each iteration, one task per loop, deterministic reloading of the same stack, search-before-change, explicit plan-file maintenance, loop-back evaluation, and a single validation worker. Those are the parts Huntley emphasizes as the reason Ralph works, while OpenCode commands are the correct UI entry point for packaging this as a reusable slash command. [OpenCode+7Geoffrey Huntley+7Geoffrey Huntley+7](https://ghuntley.com/ralph/)

## What should be fixed as defaults

These should be **hard-coded** and not user-configurable:

*   **One item per iteration**
    
*   **Fresh context each iteration** by using a new `opencode run`
    
*   **Reload the same stack every iteration**: goal, plan file, specs, learning file
    
*   **Search before changing code**
    
*   **Validation parallelism = 1**
    
*   **Plan file must be updated every iteration**
    
*   **Learning file defaults to `AGENT.md`**
    
*   **Stop when the plan file has no unchecked tasks left**  
    These are all directly aligned with the original Ralph write-up. [Geoffrey Huntley+7Geoffrey Huntley+7Geoffrey Huntley+7](https://ghuntley.com/ralph/)
    

## What the operator should still provide

I would reduce the operator brief to just these:

1.  **Goal**
    
2.  **Plan file path**
    
3.  **Spec / requirements sources**
    
4.  **Optional codebase scope**
    
5.  **Optional custom validation guidance**
    
6.  **Optional VCS policy**
    

Everything else should be inferred or defaulted. That keeps the operator focused on the genuinely hard engineering inputs, which in original Ralph are the goal, the specs, the plan, and the validation intent. [Geoffrey Huntley+2Geoffrey Huntley+2](https://ghuntley.com/ralph/)

## Sane defaults I recommend

These are the defaults I would bake in:

*   **Learning file:** `AGENT.md`
    
*   **Validation workers:** exactly `1`
    
*   **Research/read/write workers:** “parallel subagents allowed”
    
*   **Default backpressure:** after any functional code change, add or update at least one focused unit test for the changed behavior
    
*   **Default broader validation:** run the project’s closest obvious test/build command only if a clear project-local command is discoverable; otherwise do not guess wildly
    
*   **Default loop-back evaluation:** inspect test output, runtime output, logs, generated artifacts, or other direct evidence before declaring the task done
    
*   **Default plan hygiene:** mark completed items complete, add newly discovered follow-up issues, remove obsolete items, keep priority ordering useful  
    These defaults are faithful to Huntley’s emphasis on targeted unit-level validation, fast backpressure, loop-back evaluation, and keeping `fix_plan.md` plus `AGENT.md` current with learnings. [Geoffrey Huntley+6Geoffrey Huntley+6Geoffrey Huntley+6](https://ghuntley.com/ralph/)
    

## Simplified operator brief

I would replace the earlier large brief with this:

Markdown

\# Ralph Brief  
  
\## Goal  
Describe the target end-state in one paragraph.  
  
\## Plan File  
Path to the markdown task list that drives the loop.  
Example: docs/fix\_plan.md  
  
\## Specifications  
List the requirement/specification sources that must be reloaded every iteration.  
Example:  
\- specs/\*\*  
\- docs/requirements/\*\*  
  
\## Optional Codebase Scope  
If omitted, Ralph may inspect the whole repository.  
Example:  
\- src/\*\*  
\- tests/\*\*  
  
\## Optional Validation Guidance  
Describe any project-specific backpressure or correctness checks.  
If omitted, default to:  
\- add or update a focused unit test for any functional code change  
\- use obvious local test/build commands if they are clearly discoverable  
\- inspect outputs/logs/artifacts when useful  
  
\## Optional VCS Policy  
Example:  
\- no automatic commit  
\- one commit per successful iteration

This is enough. The rest belongs in the launcher defaults, not in the operator brief. [Geoffrey Huntley+3Geoffrey Huntley+3Geoffrey Huntley+3](https://ghuntley.com/ralph/)

## Revised OpenCode command

This is the version I would actually use for `.opencode/commands/ralph.md`:

Markdown

\---  
description: Validate a Ralph brief and launch a fresh-context Original Ralph Loop  
agent: build  
subtask: true  
\---  
  
You are launching a faithful Original Ralph Loop.  
  
Read the operator brief at path \`$1\`.  
  
Preflight validation:  
1\. Confirm the brief contains meaningful content for:  
 - Goal  
 - Plan File  
 - Specifications  
2\. Accept these sections as optional:  
 - Optional Codebase Scope  
 - Optional Validation Guidance  
 - Optional VCS Policy  
3\. Verify that the referenced plan file exists and is a markdown task list with unchecked items represented as \`- \[ \]\` or \`\* \[ \]\`.  
4\. If validation fails, do not launch anything. Return a concise failure report with the exact missing sections or plan-file problems.  
  
Hard-coded Ralph defaults:  
\- one task per iteration  
\- fresh context every iteration using a new \`opencode run\`  
\- deterministic reloading every iteration of the goal, plan file, specs, and \`AGENT.md\`  
\- search before making changes; do not assume a task is unimplemented  
\- validation must remain single-worker  
\- parallel subagents may be used for search, reading, planning, and writing  
\- after each iteration, update the plan file and \`AGENT.md\`  
\- stop the outer loop when the plan file has no unchecked tasks remaining  
  
Default validation behavior:  
\- if the brief does not provide custom validation guidance, then for any functional code change:  
 - add or update at least one focused unit test for the changed behavior  
 - run the most relevant obvious local validation command if clearly discoverable  
 - inspect outputs, logs, or artifacts when useful for loop-back evaluation  
  
If validation succeeds:  
1\. Normalize the brief into \`.opencode/ralph/config.env\`.  
2\. Write \`.opencode/ralph/iteration-prompt.md\`.  
3\. Write \`.opencode/scripts/ralph-loop.sh\` as an executable detached loop.  
4\. Launch it via bash.  
5\. Report:  
 - status  
 - pid  
 - log path  
 - stop command  
 - normalized defaults in effect  
  
Important constraints:  
\- do not use session continuation  
\- do not use promise-based completion  
\- each iteration must be a new fresh-context \`opencode run\`  
\- each iteration must stop after exactly one completed or explicitly resolved task

This uses the OpenCode command model exactly the way it is documented: markdown-backed custom slash commands with frontmatter, arguments like `$1`, optional agent selection, and optional subtask isolation. [OpenCode+3OpenCode+3OpenCode+3](https://opencode.ai/docs/commands/)

## Revised iteration prompt

This is the important part. It should be simpler and more opinionated:

Markdown

You are running one iteration of an Original Ralph Loop.  
  
Reload this same stack every iteration:  
\- Goal:  
 ${GOAL}  
  
\- Plan file:  
 @${PLAN\_FILE}  
  
\- Specifications:  
 ${SPECS\_BLOCK}  
  
\- Learning file:  
 @AGENT.md  
  
\- Codebase scope:  
 ${CODEBASE\_SCOPE\_BLOCK}  
  
Rules:  
1\. Study the plan file, specs, relevant code, and AGENT.md first.  
2\. Choose exactly one highest-priority unchecked task from the plan file.  
3\. Do not work on a second task in this iteration.  
4\. Before making changes, search the codebase carefully. Do not assume the task is unimplemented.  
5\. Parallel subagents may be used for search, reading, planning, and writing.  
6\. Validation must remain single-worker.  
7\. Implement or explicitly resolve exactly one selected task.  
8\. Apply validation/backpressure:  
 - if custom validation guidance exists, follow it  
 - otherwise, for any functional code change, add or update at least one focused unit test for the changed behavior  
 - run the most relevant obvious local validation command if clearly discoverable  
9\. Use loop-back evaluation: inspect outputs, logs, artifacts, traces, or other direct evidence before declaring success.  
10\. Update the plan file:  
 - mark completed items complete  
 - add newly discovered follow-up issues  
 - remove obsolete items  
 - keep priority ordering useful  
11\. Update AGENT.md briefly if you learned something useful about how to build, run, test, or inspect the project.  
12\. Apply the optional VCS policy if one was provided.  
  
Exit this iteration after exactly one task has been completed or explicitly resolved.  
Do not continue to a second task. The outer loop will start the next fresh-context iteration.

This keeps the essential Ralph behaviors and removes operator burden where the method already has a clear best practice. [Geoffrey Huntley+7Geoffrey Huntley+7Geoffrey Huntley+7](https://ghuntley.com/ralph/)

## Revised shell-loop behavior

The shell launcher should also be simpler:

*   load config
    
*   check whether the plan file still contains unchecked tasks
    
*   if not, stop immediately
    
*   otherwise run one fresh `opencode run`
    
*   sleep briefly
    
*   repeat until no unchecked tasks remain
    

That is faithful to Huntley’s “purest form” Ralph as a Bash loop, while using OpenCode’s CLI automation primitive rather than same-session continuation. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## My recommendation

The clean final shape is:

*   **minimal brief**
    
*   **hard-coded Ralph invariants**
    
*   **default single-worker validation**
    
*   **default unit-test backpressure**
    
*   **fresh-context outer shell loop**
    
*   **stop when the markdown task list has no unchecked items left**
    

That gives you something much closer to the original Ralph discipline, while still being ergonomic enough to launch from an OpenCode slash command. [OpenCode+4Geoffrey Huntley+4Geoffrey Huntley+4](https://ghuntley.com/ralph/)

I can now collapse this into a **single final copy-paste package** containing only:  
`docs/RALPH_BRIEF.md`, `.opencode/commands/ralph.md`, and `.opencode/scripts/ralph-loop.sh`.

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

![](https://www.google.com/s2/favicons?domain=https://ghuntley.com&sz=32)

Sources

  

#### Vous avez dit :

The specs should be optional, and the plan (= what to do at each iteration) can be provided directly in the prompt. Also please modify the prompt so that if the user does not provide enough information to start the ralph loop, the system must guide the user by explicitly mentioning what is missing and explaining in details what needs to be provided and why.

  

#### ChatGPT a dit :

I am updating the design so the brief can be lighter: specs become optional, the per-iteration plan can come directly from the user prompt, and the launcher must fail helpfully by teaching the user what is missing and why it matters for a faithful Ralph loop.

Thought for 47s

I am answering as an **agent-systems architect**.

Yes. The right simplification is:

*   **Specs become optional**
    
*   **The plan can be provided inline in the user prompt**
    
*   **If there is no plan file, the launcher creates one**
    
*   **If the input is insufficient, the command must refuse to launch and explain exactly what is missing, why it matters, and how to provide it**
    

That is still faithful to Original Ralph because the core invariants remain unchanged: one task per loop, fresh context every iteration, deterministic reloading of the same stack each loop, search-before-change, fast backpressure, a single validation worker, and a maintained fix plan that tracks complete/incomplete work. Ralph’s “purest form” is a Bash loop, and `opencode run` is the correct OpenCode primitive for a fresh non-interactive iteration. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)

## Minimum information the user must provide

For a robust generalized Ralph launcher, the minimum should now be only:

1.  **Goal**  
    What end-state is being pursued.
    
2.  **Plan**, in one of two forms
    
    *   a **plan file path**, or
        
    *   an **inline markdown task list** the command can materialize into a plan file
        

Everything else can default.

Why that is enough:

*   Original Ralph requires a stable plan and chooses the most important remaining item from it each loop. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
*   The outer loop needs a concrete todo list to know when to stop, so even inline plans should be written to a file at launch time. That file-backed stop rule is an implementation choice, but it directly supports Ralph’s “keep the plan current with complete/incomplete items” practice. [Geoffrey Huntley](https://ghuntley.com/ralph/)
    

## What remains optional

These can be optional:

*   **Specifications**  
    Original Ralph strongly benefits from specs being reloaded every iteration, but they are not always available at the beginning. When present, they should be reloaded each loop; when absent, the loop should rely on the goal, plan, codebase, and learning file. [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
*   **Codebase scope**
    
*   **Validation guidance**
    
*   **VCS policy**
    

## Hard-coded defaults

These should be fixed inside the command and not user-configurable:

*   one task per iteration [Geoffrey Huntley](https://ghuntley.com/ralph/)
    
*   fresh context each iteration using `opencode run` [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    
*   search before assuming something is missing [Geoffrey Huntley](https://ghuntley.com/ralph/)
    
*   validation worker count = **1** [Geoffrey Huntley](https://ghuntley.com/ralph/)
    
*   maintain the plan with complete/incomplete status every iteration [Geoffrey Huntley](https://ghuntley.com/ralph/)
    
*   maintain `AGENT.md` with concise build/run/test learnings [Geoffrey Huntley](https://ghuntley.com/ralph/)
    
*   if no validation guidance is provided, any functional code change must be protected by at least one focused unit test, and the most relevant obvious validation command should be run if discoverable [Geoffrey Huntley+1](https://ghuntley.com/ralph/)
    

## Revised command prompt

This is the version I would use for `.opencode/commands/ralph.md`:

Markdown

\---  
description: Validate user input and launch a fresh-context Original Ralph Loop  
agent: build  
subtask: true  
\---  
  
You are launching a faithful Original Ralph Loop.  
  
Interpret \`$ARGUMENTS\` as either:  
1\. a path to a brief file, if it points to an existing file, or  
2\. an inline Ralph brief, if it is not a file path.  
  
Accepted input model:  
  
Required:  
\- Goal  
\- Plan  
  
Optional:  
\- Specifications  
\- Codebase Scope  
\- Validation Guidance  
\- VCS Policy  
  
Accepted plan forms:  
\- Plan File: a path to an existing markdown task list  
\- Plan: an inline markdown task list using unchecked items like \`- \[ \] task\`  
  
Default Ralph invariants that must always be enforced:  
\- exactly one task per iteration  
\- fresh context every iteration using a new \`opencode run\`  
\- deterministic reloading every iteration of the goal, the plan file, optional specs, and \`AGENT.md\`  
\- search before making changes; never assume an item is not implemented  
\- validation must use exactly one worker  
\- search/reading/planning/writing may use parallel subagents  
\- after each iteration, update the plan file and \`AGENT.md\`  
\- stop the outer loop when the plan file has no unchecked markdown tasks remaining  
  
Default validation/backpressure if user does not provide custom guidance:  
\- for any functional code change, add or update at least one focused unit test for the changed behavior  
\- run the most relevant obvious local validation command if it is clearly discoverable  
\- inspect outputs, logs, traces, or generated artifacts when useful for loop-back evaluation  
  
Preflight validation:  
1\. Extract Goal.  
2\. Extract either:  
 - Plan File, or  
 - inline Plan.  
3\. If Plan File is given, verify it exists and contains markdown tasks with unchecked items represented as \`- \[ \]\` or \`\* \[ \]\`.  
4\. If inline Plan is given, verify it includes at least one unchecked markdown task item.  
5\. Specifications are optional. If provided, normalize them. If absent, continue without them.  
6\. Codebase Scope, Validation Guidance, and VCS Policy are optional.  
  
If the input is insufficient or malformed, do not launch anything.  
Instead, return a detailed guidance report with this exact structure:  
  
STATUS: missing information  
  
What is missing:  
\- list every missing or malformed required item  
  
Why it is needed:  
\- explain in practical Ralph-loop terms why each missing item matters  
\- specifically explain that Ralph needs a stable task list so it can do one task per fresh iteration and know when to stop  
  
How to provide it:  
\- show the exact section names and acceptable formats  
\- if Plan is missing, explain both accepted forms:  
 - \`Plan File: path/to/file.md\`  
 - \`Plan:\` followed by markdown tasks like \`- \[ \] first task\`  
  
Minimal valid example:  
\- provide a short concrete example using only Goal and inline Plan  
\- if useful, also provide an example using Goal plus Plan File  
  
If the input is valid:  
1\. Normalize it into \`.opencode/ralph/config.env\`.  
2\. If the user supplied inline Plan instead of Plan File, write it to \`.opencode/ralph/plan.md\` and use that as the plan file.  
3\. Ensure \`.opencode/ralph/specs.md\` exists:  
 - if Specifications were provided, write a normalized reference list there  
 - otherwise write a short note saying no explicit specs were provided  
4\. Ensure \`AGENT.md\` exists; create it if missing with a short header explaining that it stores concise build/run/test learnings for future Ralph iterations.  
5\. Write \`.opencode/ralph/iteration-prompt.md\`.  
6\. Write \`.opencode/scripts/ralph-loop.sh\` as an executable detached loop launcher.  
7\. Launch it via bash.  
8\. Return:  
 - STATUS: launched  
 - pid  
 - log path  
 - stop command  
 - plan file path actually used  
 - whether specs were provided or omitted  
 - the Ralph defaults currently in effect  
  
Important implementation constraints:  
\- do not use session continuation  
\- do not use promise-based completion  
\- each iteration must be a new fresh-context \`opencode run\`  
\- each iteration must stop after exactly one completed or explicitly resolved task

This uses documented OpenCode command behavior, including custom commands, `$ARGUMENTS`, and `subtask: true` so the launcher can run as a subagent and avoid polluting the main context. [OpenCode+2OpenCode+2](https://opencode.ai/docs/commands/)

## Revised iteration prompt

This is the simpler, generalized iteration prompt the launcher should write to `.opencode/ralph/iteration-prompt.md`:

Markdown

You are running one iteration of an Original Ralph Loop.  
  
Reload this same stack every iteration:  
\- Goal:  
 ${GOAL}  
  
\- Plan file:  
 @${PLAN\_FILE}  
  
\- Specifications:  
 @.opencode/ralph/specs.md  
  
\- Learning file:  
 @AGENT.md  
  
\- Codebase scope:  
 ${CODEBASE\_SCOPE\_BLOCK}  
  
Rules:  
1\. Study the plan file first, then the optional specs, then AGENT.md, then the relevant code.  
2\. Choose exactly one highest-priority remaining unchecked task from the plan file.  
3\. Do not work on a second task in this iteration.  
4\. Before making changes, search the codebase carefully. Do not assume the task is unimplemented.  
5\. You may use parallel subagents for search, reading, planning, and writing.  
6\. Validation must remain single-worker.  
7\. Implement or explicitly resolve exactly one selected task.  
8\. Apply validation/backpressure:  
 - if custom validation guidance exists, follow it  
 - otherwise, for any functional code change, add or update at least one focused unit test for the changed behavior  
 - run the most relevant obvious local validation command if clearly discoverable  
9\. Use loop-back evaluation: inspect outputs, logs, traces, artifacts, or other direct evidence before declaring success.  
10\. Update the plan file:  
 - mark completed items complete  
 - add newly discovered follow-up issues  
 - remove obsolete items  
 - keep priority ordering useful  
11\. Update AGENT.md briefly if you learned something useful about how to build, run, test, inspect, or debug this project.  
12\. Apply the optional VCS policy if one was provided.  
  
Exit this iteration after exactly one task has been completed or explicitly resolved.  
Do not continue to a second task. The outer loop will start the next fresh-context iteration.

That prompt preserves the specific Ralph behaviors Huntley calls out: one task per loop, stable stack reallocation each loop, search-before-change, targeted validation, and keeping the plan plus learning file current. [Geoffrey Huntley+4Geoffrey Huntley+4Geoffrey Huntley+4](https://ghuntley.com/ralph/)

## How the command should guide the user when input is insufficient

This is the exact response behavior I would require from the launcher.

When invalid, it should produce something like:

STATUS: missing information  
  
What is missing:  
\- Goal is missing  
\- Plan is missing  
  
Why it is needed:  
\- The Goal tells Ralph what end-state the loop is trying to reach.  
\- The Plan is required because Original Ralph does one task per fresh iteration and must keep a stable todo list to choose from and to know when the loop is complete.  
  
How to provide it:  
\- Add:  
 Goal: <one paragraph>  
\- And either:  
 Plan File: path/to/plan.md  
\- Or:  
 Plan:  
 - \[ \] first task  
 - \[ \] second task  
  
Minimal valid example:  
Goal: Add user authentication with session persistence.  
  
Plan:  
\- \[ \] audit the current auth flow and identify missing pieces  
\- \[ \] implement secure session storage  
\- \[ \] add tests for login, logout, and session restore

This satisfies your requirement that the system not merely say “missing info,” but explicitly teach the operator what is absent, what to provide, and why it matters for Original Ralph.

## Suggested user-facing input formats

Two simple ways to invoke it.

### Inline

/ralph Goal: Improve the reliability of the importer.  
  
Plan:  
\- \[ \] inspect the current importer flow and identify the highest-priority defect  
\- \[ \] fix the parser error handling path  
\- \[ \] add focused regression tests for malformed input

### File-based

/ralph docs/RALPH\_BRIEF.md

Where `docs/RALPH_BRIEF.md` can be as small as:

Markdown

Goal: Improve the reliability of the importer.  
  
Plan File: docs/fix\_plan.md

And specs can simply be omitted.

## One implementation note

To launch this from the OpenCode UI, the agent needs `bash`, `read`, and `edit` permissions. OpenCode documents `bash` for shell execution and `edit` as the permission that covers file modifications, including writes. [OpenCode+1](https://opencode.ai/docs/tools/)

If you want, I can turn this into a final copy-paste package with:

*   `.opencode/commands/ralph.md`
    
*   `.opencode/scripts/ralph-loop.sh`
    
*   a tiny example `docs/RALPH_BRIEF.md`
    

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

![](https://www.google.com/s2/favicons?domain=https://ghuntley.com&sz=32)

Sources

  

#### Vous avez dit :

Please read oh my openagent sourcecode and see how they did to make the install very easy, can we do something similar? Package all these files in a very easy to install bundle in one or two commands?

  

#### ChatGPT a dit :

I will inspect the Oh My OpenAgent repository and installation flow, then I will map that pattern onto a packaging strategy for your Ralph command so it can be installed in one or two commands.

I found the key installation pattern. Oh My OpenAgent makes install easy by shipping an npm package with a real CLI entry point, a dedicated `install` command, and a tiny JS wrapper that chooses the right platform binary. That means we can package your Ralph bundle in the same shape rather than asking users to manually copy several files.

I also confirmed an important simplification for your case: unlike Oh My OpenAgent, you do not need a full plugin installer that edits OpenCode’s plugin array. OpenCode already auto-loads custom commands from `.opencode/commands` and from the config directory, so a small installer can just drop the command and helper script into place.

Thought for 2m 16s

I am answering as a **developer tooling / installer engineer**.

Yes. You can make this **much easier than Oh My OpenAgent**, while borrowing the parts of its install UX that are actually useful.

## What Oh My OpenAgent is doing

From the repository and docs, the “easy install” pattern has four main pieces:

1.  It is published as an **npm package with a real CLI entry point** (`bin/oh-my-opencode.js`). `package.json` exposes a `bin`, includes a dedicated `install` subcommand, and ships built artifacts plus a postinstall step. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/package.json)
    
2.  The advertised install UX is a **single command**:
    
    *   `bunx oh-my-openagent install`
        
    *   or `npx oh-my-openagent install`  
        The installation guide presents that as the main manual path. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/guide/installation.md)
        
3.  It uses a **small JS wrapper** that selects the correct platform binary, and the package declares many **optional platform-specific dependencies** so the right binary can be resolved at runtime. [GitHub+1](https://raw.githubusercontent.com/code-yeongyu/oh-my-openagent/dev/bin/oh-my-opencode.js)
    
4.  The installer then **writes and merges configuration** into OpenCode so the plugin is active and configured. The guide explicitly says the CLI installer registers the plugin and configures models. [GitHub](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/guide/installation.md)
    

## What you should copy, and what you should not

You should copy:

*   the **single-command CLI installer UX**
    
*   the idea of an `install` command
    
*   support for both **global** and **project-local** installation
    
*   honoring OpenCode’s config directory conventions
    

You should **not** copy:

*   the platform-binary complexity
    
*   the heavy config mutation
    
*   the plugin-registration path
    

Reason: your Ralph bundle is much simpler. OpenCode already supports **custom commands as Markdown files** in either `~/.config/opencode/commands/` or `.opencode/commands/`, and it also supports a custom config directory via `OPENCODE_CONFIG_DIR`. That means your installer can mostly just **drop files into place**. [OpenCode+1](https://opencode.ai/docs/commands/)

That is actually better than Oh My OpenAgent for your use case.

## The simplest good packaging model

I would package this as a tiny npm CLI, for example:

*   `opencode-original-ralph`
    

with these commands:

*   `install`
    
*   `uninstall`
    
*   `doctor`
    

Then the user installs it with one of:

Bash

bunx opencode-original-ralph install

or

Bash

npx opencode-original-ralph install

That mirrors Oh My OpenAgent’s install UX closely, but your implementation stays much smaller. The CLI can write:

*   `~/.config/opencode/commands/ralph.md`
    
*   `~/.config/opencode/commands/ralph-stop.md`
    
*   `~/.config/opencode/scripts/ralph-loop.sh`
    
*   `~/.config/opencode/templates/ralph-brief.md`
    

or, for project-local install:

*   `.opencode/commands/ralph.md`
    
*   `.opencode/commands/ralph-stop.md`
    
*   `.opencode/scripts/ralph-loop.sh`
    
*   `.opencode/templates/ralph-brief.md`
    

Because OpenCode already discovers commands from those directories, there is no need to register a plugin just to expose `/ralph`. [OpenCode+1](https://opencode.ai/docs/commands/)

## Why I would avoid copying all of Oh My OpenAgent’s installer internals

Their installer is solving a harder problem than yours, and that complexity has already produced real bugs, including:

*   config overwrites without consent
    
*   platform binary resolution/install failures on some systems [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/2064)
    

Your Ralph bundle does not need native binaries, model assignment, plugin registration, or provider auth. So the safest design is:

*   **plain JS CLI**
    
*   **text-file scaffolding only**
    
*   **no binary wrapper**
    
*   **no model config mutation**
    
*   **no plugin array editing**
    

That will be easier to maintain and much less fragile. [GitHub+1](https://github.com/code-yeongyu/oh-my-openagent/issues/2064)

## What I recommend concretely

Use a **two-mode installer**:

### Global install

Installs the slash command for all repositories.

Bash

bunx opencode-original-ralph install \--global

This writes into `~/.config/opencode/...`, which OpenCode uses for global commands. [OpenCode+1](https://opencode.ai/docs/commands/)

### Project install

Installs only into the current repository.

Bash

bunx opencode-original-ralph install \--project

This writes into `.opencode/...`, which OpenCode uses for per-project commands. [OpenCode+1](https://opencode.ai/docs/commands/)

That is the cleanest one-command install story.

## My suggested file layout

For the installed bundle, I would keep it minimal:

commands/  
 ralph.md  
 ralph-stop.md  
scripts/  
 ralph-loop.sh  
templates/  
 ralph-brief.md

And optionally:

docs/  
 INSTALLING\_RALPH.md

## What the installer should do

The installer should:

1.  Resolve install target:
    
    *   `--global` → `~/.config/opencode`
        
    *   `--project` → `.opencode`
        
    *   honor `OPENCODE_CONFIG_DIR` if present [OpenCode](https://opencode.ai/docs/config/)
        
2.  Create needed subdirectories:
    
    *   `commands/`
        
    *   `scripts/`
        
    *   `templates/`
        
3.  Write the bundled files.
    
4.  Make `ralph-loop.sh` executable on Unix.
    
5.  Refuse to overwrite existing files unless `--force` is passed.
    
6.  Print the next-step usage:
    
    *   `/ralph Goal: ...`
        
    *   `/ralph docs/RALPH_BRIEF.md`
        

That is enough.

## One-command vs two-command

You asked whether this can be packaged into one or two commands.

Yes.

### Best one-command UX

Bash

bunx opencode-original-ralph install \--project

### Best two-command audited UX

This is useful for users who want to inspect before running:

Bash

npm view opencode-original-ralph dist.tarball  
npx opencode-original-ralph install \--project

or, if you prefer GitHub raw distribution instead of npm:

Bash

curl  \-fsSLO https://raw.githubusercontent.com/your-org/opencode-original-ralph/main/install.sh  
bash install.sh \--project

But I would choose the **npm CLI route**, not `curl | bash`, because:

*   versioning is cleaner
    
*   updates are easier
    
*   uninstall is easier
    
*   it matches the Oh My OpenAgent pattern users already recognize [GitHub+2GitHub+2](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/guide/installation.md)
    

## The exact pattern I would implement

I would build this:

package name: opencode-original-ralph  
bin command: opencode-original-ralph  
subcommands:  
 install  
 uninstall  
 doctor

Install examples:

Bash

bunx opencode-original-ralph install \--global

Bash

bunx opencode-original-ralph install \--project

Then inside OpenCode, the user gets:

/ralph

immediately, because the command file is already in the location OpenCode scans. [OpenCode+1](https://opencode.ai/docs/commands/)

## Bottom line

Yes, you can absolutely do something similar to Oh My OpenAgent.

But the right move is to copy the **CLI installer UX**, not the **binary/plugin complexity**.

For your Ralph bundle, the best design is:

*   a tiny npm CLI
    
*   `install --global` or `install --project`
    
*   installer writes Markdown command files and one helper shell script into OpenCode’s existing command directories
    
*   no plugin registration
    
*   no platform binaries
    
*   no config mutation beyond creating your own files
    

That gives you the same “one command to install” feel, with far less fragility. [GitHub+3OpenCode+3OpenCode+3](https://opencode.ai/docs/commands/)

I can draft the exact package structure and the installer code next.

![](https://www.google.com/s2/favicons?domain=https://opencode.ai&sz=32)

![](https://www.google.com/s2/favicons?domain=https://raw.githubusercontent.com&sz=32)
