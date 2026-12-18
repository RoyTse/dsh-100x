---
name: 100x-dsh
description: "DSH adapter notes for the 100x skill suite. Load it once before running any 100x skill in DeepSeek Harness, so the run follows DSH tools and conventions instead of Claude Code or Cursor ones. Covers skill invocation, judge subagents, shells and background servers, approval modes, owner rules, and Windows specifics."
---

# 100x on DSH

You are running the 100x suite inside DeepSeek Harness (DSH). The 100x skills describe "your app" in general terms; this note replaces those app-specific passages with DSH facts. Everything else in each 100x skill stays in force.

## Calling skills

- The owner starts a mode the same ways the 100x skills name: by typing `/100x`, `/100x-mockup` and so on in the DSH chat, or by asking in words and having you load the skill with the `skill` tool before acting.
- One skill per load. When a 100x skill names another mode, load that skill's file with the `skill` tool when you enter it, exactly as the skill says to read its references.
- A word inside a brief never picks a mode, on DSH like everywhere else.

## Subagents, judges and helpers

- DSH has a `subagent` tool. A judge is a fresh `subagent` call pinned to a different route, which is what `100x-judge` requires. Run `100x review-call --json` (and `100x review-call --json --loop <name>` for a polish/fill loop); without `--json` the output is prose for the owner, not a payload to copy. The JSON uses `via: "harness"` and carries a `delegateTask` when a judge role is configured. Translate it field by field:
  - `delegateTask.task` → `prompt`
  - `delegateTask.title` → `description` (trim to 5 words; keep "100x" and the round name in the prompt)
  - `delegateTask.target.model` → `model`
  - `delegateTask.target.providerInstanceId` → `provider` (a DSH provider id such as `opendesign` or `commandcode`, not a literal field name)
  - `delegateTask.target.options.effort` or `reasoning_effort` → `reasoning_effort`, only when set
  - Never omit the provider/model so the judge inherits the builder's model. Ignore the Cursor-only "run `100x helper run`" sentence that `review-call` may print; on DSH the judge is always a `subagent` call. If the route is rejected, log the start failure and continue as the skill says for a failed start (UNREVIEWED), rather than silently switching models.
  - The judge may write only its findings file under `.100x/review`. Let it finish; the completion notice gives its reply. Then continue the 100x loop as the skill says (`answers.md` before the next loop, `100x review-verify` where the skill asks for it).
- If the primary judge cannot start and `review-call --json` supplies `fallbackTarget`, retry with that backup route: `fallbackTarget.model` → `model`; `provider` is `fallbackTarget.options.dshProvider` when present, otherwise `fallbackTarget.providerInstanceId`. DSH writes the backup provider chosen on the plugin page into `fallbackOptions.dshProvider` because upstream 100x stores only `review.fallbackModel`; that is how a backup may use a provider different from the primary judge. Treat `dshProvider` as the DSH provider, not as a reasoning effort; only `effort` / `reasoning_effort` map to `reasoning_effort`. Use the same `delegateTask.task` and `title` for the backup. If `fallbackSameAsBuilder` is true, report the backup review as a self-review.
- Read the configured roles with `100x config target review`, `100x config target fallback`, or `100x config`; `target` prints the same `providerInstanceId`/`model` object that `review-call` uses. On DSH the review roles are edited on the plugin page: **Plugins → 100x Engineer 适配器 → 评审模型**. The page shows the builder read-only (the first agent, this main DSH thread; it is not switched there), the primary judge provider/model, and the backup judge provider/model. The backup may use any provider allowed for subagents, not only the primary provider; picking "Follow primary" tracks the primary provider. The form offers only routes the DSH Subagent settings currently allow for subagents (the same routes `list_subagent_models` reports), saves them to the plugin's `100x-config` entry, and the Host plugin mirrors the primary route with `100x config role review --provider <dsh-provider> --model <model> --global` and the backup with `100x config role fallback --model <model> --option dshProvider=<dsh-provider> --global`. Do not hand-edit DSH or 100x settings to change the judges when the page is available, and never save a route marked not allowed: choose an allowed route on the page, or ask the owner to allow the route in the Subagent settings first. `100x config` shows the recorded builder and review roles.
- A child build brief is an ordinary `subagent` call with a self-contained prompt: the brief, the project folder, the `.100x/` target, and the reminder to read this skill's siblings as needed.
- `max N subagents` maps to the number of concurrent `subagent` calls; the platform cap is 8, so a larger number still runs at most 8 at once.
- `subagent_fork` inherits this conversation; prefer plain `subagent` for judges and children so they start clean.

## Shells, servers and screenshots

- The shell tool is `pwsh` on Windows and bash elsewhere. Long-lived dev servers: use `run_in_background: true` and collect with `job_output`; stop them with `job_kill` before review and at finish, as the 100x skills require.
- A persistent terminal (`terminal_open`) works for interactive needs; prefer background jobs for servers.
- Playwright 1.65.1 and its Chromium build are installed under `~/.100x` and the browser cache; `100x shots` works and `100x doctor --deep` confirms headless Chromium renders a page. If a future machine reports them missing, run `100x browsers` once in the foreground (pinned versions and hashes). A Python `playwright` package is a separate runtime and does not satisfy 100x.

## Approvals and questions

- DSH approval policy may be "never ask". When it is, behave like the owner is away for anything that would need approval: prefer the allowed path, and log a decision row instead of stopping.
- `ask_user_question` is the way to ask the owner the one short question the "When you are not sure" section describes; it is not blocked by the approval policy.

## Owner rules and state

- DSH's instruction loader reads `AGENTS.md` first and also accepts `CLAUDE.md` in the project, plus the user-global `~/.dsh/AGENTS.md` and `~/.agents/AGENTS.md`. It does not read `.cursor/rules`, so open those files by hand when the project has one; read `~/.100x/profile.md` alongside them.
- The DSH goal and Timeline tools can track the run, but `.100x/STATE.md`, the ledger and the log stay the source of truth; keep them current first.
- The project root is the nearest ancestor with `.git`, which matches how 100x settles a project folder.

## Windows notes

- `100x` is on PATH via `100x.cmd`; judge `review.command` lines run through Git for Windows' `sh.exe`, which is installed here.
- Skill folders are junctions under `%USERPROFILE%\.agents\skills` pointing into the npm package; read them normally, but never edit them — an update replaces the package. Local changes belong in `~/.100x/profile.md` and `~/.100x/config.json`.

Load the specific 100x mode skill next; this note never replaces one.
